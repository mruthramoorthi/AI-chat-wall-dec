import React, { useState, useEffect, useRef } from 'react';
import Sidebar from './components/Sidebar.jsx';
import ChatArea from './components/ChatArea.jsx';
import SettingsModal from './components/SettingsModal.jsx';
import WorkspacePanel from './components/WorkspacePanel.jsx';

export default function App() {
  const [conversations, setConversations] = useState([]);
  const [activeConversationId, setActiveConversationId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [models, setModels] = useState([]);
  const [selectedModel, setSelectedModel] = useState('llama3.2:1b');
  const [isStreaming, setIsStreaming] = useState(false);
  const [currentStreamContent, setCurrentStreamContent] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [workspaceOpen, setWorkspaceOpen] = useState(false);
  const [workspaceFullscreen, setWorkspaceFullscreen] = useState(false);
  const [injectedContent, setInjectedContent] = useState('');
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [systemPrompt, setSystemPrompt] = useState(
    'You are ruts, an elite, hyper-intelligent local AI neural terminal assistant. Provide clear, precise, and highly practical explanations and code solutions.'
  );
  const [temperature, setTemperature] = useState(0.7);
  const [healthData, setHealthData] = useState({
    ollama: { connected: true, available_models: ['llama3.2:latest'] },
    mysql: { connected: true, phpmyadmin_url: 'http://localhost/phpmyadmin' }
  });

  const abortControllerRef = useRef(null);

  // Toggle Dark/Light mode class on HTML body
  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
      document.documentElement.classList.remove('light');
    } else {
      document.documentElement.classList.add('light');
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  // Load models, health & conversations on start
  useEffect(() => {
    fetchHealth();
    fetchModels();
    fetchConversations();

    // Responsive: auto-close sidebar on smaller screens
    if (window.innerWidth < 768) {
      setSidebarOpen(false);
    }

    // Master Keyboard Shortcuts
    // Ctrl+K: New Chat
    // Ctrl+1: Activate Chat Focus
    // Ctrl+2: Toggle History Side Panel
    // Ctrl+3: Toggle Workspace Canvas
    // Ctrl+\: Toggle Workspace Fullscreen
    const handleKeyDown = (e) => {
      const isCmdOrCtrl = e.ctrlKey || e.metaKey;

      if (isCmdOrCtrl && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        handleNewChat();
      } else if (isCmdOrCtrl && e.key === '1') {
        e.preventDefault();
        setWorkspaceFullscreen(false);
        // Focus chat
      } else if (isCmdOrCtrl && e.key === '2') {
        e.preventDefault();
        setSidebarOpen(prev => !prev);
      } else if (isCmdOrCtrl && e.key === '3') {
        e.preventDefault();
        setWorkspaceOpen(prev => !prev);
      } else if (isCmdOrCtrl && (e.key === '\\' || e.key === '|')) {
        e.preventDefault();
        setWorkspaceFullscreen(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const fetchHealth = async () => {
    try {
      const res = await fetch('/api/health');
      if (res.ok) {
        const data = await res.json();
        setHealthData(data);
      }
    } catch (err) {
      console.warn('Backend health check error:', err);
    }
  };

  const fetchModels = async () => {
    try {
      const res = await fetch('/api/models');
      if (res.ok) {
        const data = await res.json();
        if (data.models && data.models.length > 0) {
          setModels(data.models);
          // Default to ultra-fast 1B model if present, or first model
          const fastModel = data.models.find(m => m.name.includes('1b'));
          if (fastModel) {
            setSelectedModel(fastModel.name);
          } else {
            setSelectedModel(data.models[0].name);
          }
        }
      }
    } catch (err) {
      console.warn('Error fetching Ollama models:', err);
    }
  };

  const fetchConversations = async () => {
    try {
      const res = await fetch('/api/conversations');
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) {
          setConversations(data);
        } else {
          setConversations([]);
        }
      }
    } catch (err) {
      console.error('Error fetching conversations:', err);
      setConversations([]);
    }
  };

  const loadConversation = async (convId) => {
    if (isStreaming) return;
    try {
      const res = await fetch(`/api/conversations/${convId}`);
      if (res.ok) {
        const data = await res.json();
        setActiveConversationId(convId);
        setMessages(data.messages || []);
        if (data.conversation?.model) {
          setSelectedModel(data.conversation.model);
        }
      }
    } catch (err) {
      console.error('Error loading conversation:', err);
    }
  };

  const handleNewChat = () => {
    if (isStreaming) {
      handleStopGeneration();
    }
    setActiveConversationId(null);
    setMessages([]);
    setCurrentStreamContent('');
  };

  const handleRenameConversation = async (convId, newTitle) => {
    try {
      const res = await fetch(`/api/conversations/${convId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: newTitle })
      });
      if (res.ok) {
        setConversations(prev => 
          prev.map(c => c.id === convId ? { ...c, title: newTitle } : c)
        );
      }
    } catch (err) {
      console.error('Error renaming conversation:', err);
    }
  };

  const handleDeleteConversation = async (convId) => {
    try {
      const res = await fetch(`/api/conversations/${convId}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        setConversations(prev => prev.filter(c => c.id !== convId));
        if (activeConversationId === convId) {
          handleNewChat();
        }
      }
    } catch (err) {
      console.error('Error deleting conversation:', err);
    }
  };

  const handleStopGeneration = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsStreaming(false);
  };

  const handleSendMessage = async (text, files = []) => {
    if ((!text?.trim() && (!files || files.length === 0)) || isStreaming) return;

    // Create optimistic user message with attachments (including image preview URL)
    const tempUserMsg = {
      id: `temp-${Date.now()}`,
      role: 'user',
      content: text || '',
      attachments: files.map(f => ({
        name: f.name,
        size: f.size,
        type: f.type,
        dataUrl: f.content && (f.type?.startsWith('image/') || f.content.startsWith('data:image/')) ? f.content : null
      })),
      created_at: new Date().toISOString()
    };

    setMessages(prev => [...prev, tempUserMsg]);
    setIsStreaming(true);
    setCurrentStreamContent('');

    abortControllerRef.current = new AbortController();

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'text/event-stream'
        },
        body: JSON.stringify({
          conversation_id: activeConversationId,
          message: text,
          model: selectedModel,
          system_prompt: systemPrompt,
          files: files && files.length > 0 ? files : undefined
        }),
        signal: abortControllerRef.current.signal
      });

      if (!response.ok) {
        throw new Error(`Server returned ${response.status}: ${response.statusText}`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let buffer = '';
      let accumulatedAssistantText = '';
      let assignedConvId = activeConversationId;

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n\n');
        buffer = lines.pop(); // Keep incomplete chunk in buffer

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const eventData = JSON.parse(line.substring(6));

              if (eventData.type === 'init') {
                assignedConvId = eventData.conversation_id;
                setActiveConversationId(assignedConvId);
                // Replace temp user message with DB record if returned
                if (eventData.user_message) {
                  setMessages(prev => [
                    ...prev.slice(0, -1),
                    eventData.user_message
                  ]);
                }
              } else if (eventData.type === 'chunk') {
                accumulatedAssistantText += eventData.delta;
                setCurrentStreamContent(accumulatedAssistantText);
              } else if (eventData.type === 'done') {
                const finalAssistantMsg = eventData.assistant_message || {
                  id: `done-${Date.now()}`,
                  role: 'assistant',
                  content: accumulatedAssistantText,
                  created_at: new Date().toISOString()
                };

                setMessages(prev => [...prev, finalAssistantMsg]);
                setCurrentStreamContent('');
                setIsStreaming(false);

                // Refresh conversation list to get latest titles
                fetchConversations();
              } else if (eventData.type === 'error') {
                setMessages(prev => [
                  ...prev,
                  {
                    id: `err-${Date.now()}`,
                    role: 'assistant',
                    content: `⚠️ **Error from Ollama:** ${eventData.message}`,
                    created_at: new Date().toISOString()
                  }
                ]);
                setCurrentStreamContent('');
                setIsStreaming(false);
              }
            } catch (jsonErr) {
              console.warn('Failed to parse SSE payload:', line);
            }
          }
        }
      }
    } catch (err) {
      if (err.name === 'AbortError') {
        // User pressed Stop
        if (currentStreamContent) {
          setMessages(prev => [
            ...prev,
            {
              id: `stopped-${Date.now()}`,
              role: 'assistant',
              content: currentStreamContent + ' *(stopped)*',
              created_at: new Date().toISOString()
            }
          ]);
        }
      } else {
        console.error('Chat error:', err);
        setMessages(prev => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            role: 'assistant',
            content: `⚠️ **Connection Error:** Could not reach the Ollama backend service. Make sure both Ollama and FastAPI are running. (${err.message})`,
            created_at: new Date().toISOString()
          }
        ]);
      }
      setCurrentStreamContent('');
      setIsStreaming(false);
    } finally {
      abortControllerRef.current = null;
    }
  };

  const handleRegenerate = () => {
    if (messages.length === 0 || isStreaming) return;
    // Find last user message
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].role === 'user') {
        const lastUserPrompt = messages[i].content;
        // Remove trailing assistant message
        setMessages(prev => prev.slice(0, i));
        handleSendMessage(lastUserPrompt);
        break;
      }
    }
  };

  const handleInjectIntoChat = (text) => {
    setInjectedContent(text);
  };

  const currentConversation = conversations.find(c => c.id === activeConversationId);

  return (
    <div className={`app-container ${isDarkMode ? 'dark-theme' : 'light-theme'} ${workspaceOpen ? 'workspace-active' : ''} ${workspaceFullscreen ? 'workspace-fullscreen' : ''}`}>
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        conversations={conversations}
        activeConversationId={activeConversationId}
        onSelectConversation={loadConversation}
        onNewChat={handleNewChat}
        onRenameConversation={handleRenameConversation}
        onDeleteConversation={handleDeleteConversation}
        ollamaStatus={healthData?.ollama}
        phpmyadminUrl={healthData?.mysql?.phpmyadmin_url}
        onOpenSettings={() => setSettingsOpen(true)}
        isDarkMode={isDarkMode}
        onToggleTheme={() => setIsDarkMode(!isDarkMode)}
      />

      <div className={`workspace-stage ${workspaceOpen ? (workspaceFullscreen ? 'mode-fullscreen' : 'mode-split') : 'mode-chat'}`}>
        <ChatArea
          sidebarOpen={sidebarOpen}
          onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
          currentConversation={currentConversation}
          messages={messages}
          isStreaming={isStreaming}
          currentStreamContent={currentStreamContent}
          selectedModel={selectedModel}
          models={models}
          onSelectModel={setSelectedModel}
          onSendMessage={handleSendMessage}
          onStopGeneration={handleStopGeneration}
          onRegenerate={handleRegenerate}
          ollamaStatus={healthData?.ollama}
          isHistoryOpen={sidebarOpen}
          onToggleHistory={() => setSidebarOpen(!sidebarOpen)}
          historyCount={conversations.length}
          isWorkspaceOpen={workspaceOpen}
          onToggleWorkspace={() => setWorkspaceOpen(!workspaceOpen)}
          injectedContent={injectedContent}
          onClearInjectedContent={() => setInjectedContent('')}
        />

        <WorkspacePanel
          isOpen={workspaceOpen}
          onClose={() => setWorkspaceOpen(false)}
          isFullscreen={workspaceFullscreen}
          onToggleFullscreen={() => setWorkspaceFullscreen(!workspaceFullscreen)}
          onInjectIntoChat={handleInjectIntoChat}
          selectedModel={selectedModel}
        />
      </div>

      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        systemPrompt={systemPrompt}
        onChangeSystemPrompt={setSystemPrompt}
        temperature={temperature}
        onChangeTemperature={setTemperature}
        selectedModel={selectedModel}
        models={models}
        healthData={healthData}
      />
    </div>
  );
}
