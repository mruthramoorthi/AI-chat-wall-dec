import React, { useState, useRef, useEffect } from 'react';
import { 
  ArrowUpIcon, 
  StopIcon, 
  BotIcon, 
  UserIcon, 
  CopyIcon, 
  CheckIcon, 
  RefreshIcon, 
  MenuIcon, 
  ChevronDownIcon, 
  SparklesIcon,
  PaperclipIcon,
  FileTextIcon,
  TerminalIcon,
  ActivityIcon,
  CpuIcon,
  ShieldIcon,
  ZapIcon,
  ExternalLinkIcon
} from './Icons.jsx';
import MarkdownRenderer from './MarkdownRenderer.jsx';
import LaunchersDock from './LaunchersDock.jsx';
import MasterLauncherBar from './MasterLauncherBar.jsx';

const HACKER_SUGGESTIONS = [
  {
    tag: "[01]",
    title: "CODE_AUDIT & SECURITY",
    desc: "Scan scripts for vulnerabilities, logic leaks, and optimization",
    prompt: "Perform a deep security and performance audit on the following code. Identify vulnerabilities, edge cases, and provide an optimized revision."
  },
  {
    tag: "[02]",
    title: "SYSTEM_ARCHITECTURE",
    desc: "Design resilient relational schemas & high-throughput APIs",
    prompt: "Architect a production-grade database schema and asynchronous API structure for a high-concurrency event-driven service."
  },
  {
    tag: "[03]",
    title: "REVERSE_ENGINEERING",
    desc: "Deconstruct deep algorithms, token mechanics & memory flows",
    prompt: "Explain how transformer self-attention mechanisms and KV caching operate under the hood in intuitive technical detail."
  },
  {
    tag: "[04]",
    title: "AUTOMATION_SCRIPTING",
    desc: "Generate bulletproof Python / Bash shell automation routines",
    prompt: "Write a bulletproof, idempotent Bash automation script with robust error-handling, logging, and color-coded status outputs."
  },
  {
    tag: "[05]",
    title: "FULL_STACK_PROTOTYPE",
    desc: "Generate reactive React components & FastAPI backend endpoints",
    prompt: "Design and implement a full-stack feature with a reactive React frontend UI, seamless state management, and an asynchronous Python FastAPI backend endpoint."
  },
  {
    tag: "[06]",
    title: "SQL_DATABASE_TUNING",
    desc: "Craft high-performance queries, indexing & schema migrations",
    prompt: "Write optimized MySQL queries with proper indexing strategy, explain query plans, and advise schema refactorings for high-throughput transactional tables."
  },
  {
    tag: "[07]",
    title: "LLM_SYSTEM_PROMPTING",
    desc: "Construct rigorous system prompts, guardrails & structured outputs",
    prompt: "Craft a production-grade system prompt with strict guardrails, zero hallucination constraints, few-shot examples, and JSON schema output enforcement."
  }
];

const isVisionModel = (name) => {
  if (!name) return false;
  const n = name.toLowerCase();
  return n.includes('vision') || n.includes('moondream') || n.includes('llava') || n.includes('vl') || n.includes('minicpm');
};

export default function ChatArea({
  sidebarOpen,
  onToggleSidebar,
  currentConversation,
  messages,
  isStreaming,
  currentStreamContent,
  selectedModel,
  models,
  onSelectModel,
  onSendMessage,
  onStopGeneration,
  onRegenerate,
  ollamaStatus,
  isHistoryOpen,
  onToggleHistory,
  historyCount = 0,
  isWorkspaceOpen = false,
  onToggleWorkspace,
  injectedContent = '',
  onClearInjectedContent
}) {
  const [input, setInput] = useState('');
  const [modelDropdownOpen, setModelDropdownOpen] = useState(false);
  const [copiedMsgId, setCopiedMsgId] = useState(null);
  const [attachedFiles, setAttachedFiles] = useState([]);
  const [isDragging, setIsDragging] = useState(false);
  const [lightboxImage, setLightboxImage] = useState(null);

  const textareaRef = useRef(null);
  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);

  // Injected content from Workspace (Code or Scratchpad)
  useEffect(() => {
    if (injectedContent) {
      setInput(prev => (prev ? prev + '\n\n' + injectedContent : injectedContent));
      if (onClearInjectedContent) onClearInjectedContent();
      setTimeout(() => {
        textareaRef.current?.focus();
      }, 50);
    }
  }, [injectedContent]);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      const scrollH = textareaRef.current.scrollHeight;
      textareaRef.current.style.height = Math.min(scrollH, 180) + 'px';
    }
  }, [input]);

  // Scroll to bottom on updates
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: isStreaming ? 'auto' : 'smooth' });
  }, [messages, currentStreamContent, isStreaming]);

  // Focus textarea on conversation switch
  useEffect(() => {
    textareaRef.current?.focus();
  }, [currentConversation]);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const processFiles = (filesList) => {
    const files = Array.from(filesList);
    if (!files.length) return;

    // Auto-switch to Vision model if user attached an image
    const hasImage = files.some(file => 
      file.type.startsWith('image/') || 
      ['.png', '.jpg', '.jpeg', '.webp', '.bmp', '.gif'].some(ext => file.name.toLowerCase().endsWith(ext))
    );
    if (hasImage && !isVisionModel(selectedModel)) {
      const visionModel = models.find(m => isVisionModel(m.name));
      if (visionModel) {
        onSelectModel(visionModel.name);
      }
    }

    files.forEach(file => {
      const reader = new FileReader();
      const isText = file.type.startsWith('text/') || 
        ['.json', '.csv', '.js', '.jsx', '.ts', '.tsx', '.py', '.html', '.css', '.sql', '.sh', '.md', '.txt', '.env', '.log', '.yaml', '.yml']
        .some(ext => file.name.toLowerCase().endsWith(ext));

      if (isText) {
        reader.onload = () => {
          setAttachedFiles(prev => [
            ...prev,
            {
              name: file.name,
              size: file.size,
              type: file.type || 'text/plain',
              content: reader.result
            }
          ]);
        };
        reader.readAsText(file);
      } else {
        reader.onload = () => {
          setAttachedFiles(prev => [
            ...prev,
            {
              name: file.name,
              size: file.size,
              type: file.type || 'application/octet-stream',
              content: reader.result
            }
          ]);
        };
        reader.readAsDataURL(file);
      }
    });
  };

  const handleFileSelect = (e) => {
    processFiles(e.target.files);
    e.target.value = '';
  };

  const handleRemoveFile = (index) => {
    setAttachedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processFiles(e.dataTransfer.files);
    }
  };

  const handleSubmit = () => {
    const text = input.trim();
    if ((!text && attachedFiles.length === 0) || isStreaming) return;

    onSendMessage(text, attachedFiles);
    setInput('');
    setAttachedFiles([]);
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const handleSelectSuggestion = (promptText) => {
    onSendMessage(promptText, []);
  };

  const handleCopyMessage = async (msgId, content) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedMsgId(msgId);
      setTimeout(() => setCopiedMsgId(null), 2000);
    } catch (err) {
      console.error('Failed to copy text: ', err);
    }
  };

  const insertQuickCommand = (cmd) => {
    if (cmd === '/clear') {
      setInput('');
      return;
    }
    setInput(prev => `${cmd} ${prev}`.trim());
    textareaRef.current?.focus();
  };

  const canSubmit = (input.trim().length > 0 || attachedFiles.length > 0) && !isStreaming;

  return (
    <main className="chat-main" onDragOver={handleDragOver} onDragLeave={handleDragLeave} onDrop={handleDrop}>
      {/* Top Cyber HUD Navbar */}
      <header className="chat-navbar">
        <div className="flex items-center gap-3">
          <button 
            className="navbar-toggle-btn"
            onClick={onToggleSidebar}
            title={sidebarOpen ? "Collapse navigation" : "Expand navigation"}
            type="button"
          >
            <MenuIcon size={16} />
          </button>

          {/* Model Selector HUD Dropdown */}
          <div className="relative">
            <button 
              className="model-selector-btn"
              onClick={() => setModelDropdownOpen(!modelDropdownOpen)}
              type="button"
            >
              <CpuIcon size={14} className="text-emerald-400" />
              <span className="font-semibold text-xs tracking-wider">{selectedModel}</span>
              <ChevronDownIcon size={13} className="text-neutral-400" />
            </button>

            {modelDropdownOpen && (
              <>
                <div 
                  className="fixed inset-0 z-30" 
                  onClick={() => setModelDropdownOpen(false)} 
                />
                <div className="model-dropdown-menu">
                  <div className="dropdown-section-title">// AVAILABLE NEURAL CORES</div>
                  {models.map(m => {
                    const isVision = isVisionModel(m.name);
                    return (
                      <button
                        key={m.name}
                        className={`model-option-btn ${m.name === selectedModel ? 'active' : ''}`}
                        onClick={() => {
                          onSelectModel(m.name);
                          setModelDropdownOpen(false);
                        }}
                        type="button"
                      >
                        <div className="flex items-center justify-between w-full">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono text-xs">{m.name}</span>
                            {isVision && (
                              <span className="text-[9px] bg-emerald-950 text-emerald-300 border border-emerald-800 px-1 rounded font-bold">
                                VISION
                              </span>
                            )}
                          </div>
                          <span className="text-[9px] text-neutral-400 px-1 py-0.5 rounded bg-neutral-800 font-mono">
                            {m.parameter_size || 'LOCAL'}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                  {models.length === 0 && (
                    <div className="p-3 text-xs text-neutral-400 font-mono">
                      No models found in Ollama. Run <code>ollama pull llama3.2</code> in terminal.
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Master Creative Launcher Bar (Chat, History Side Panel, Workspace Canvas) */}
        <MasterLauncherBar
          isChatActive={!isWorkspaceOpen || true}
          onActivateChat={() => textareaRef.current?.focus()}
          isHistoryOpen={isHistoryOpen}
          onToggleHistory={onToggleHistory}
          historyCount={historyCount}
          isWorkspaceOpen={isWorkspaceOpen}
          onToggleWorkspace={onToggleWorkspace}
          selectedModel={selectedModel}
        />

        {/* Right Info Telemetry Badges */}
        <div className="nav-telemetry">
          {/* Real-time Streaming Pulse Indicator */}
          {isStreaming && (
            <div className="cyber-pill streaming">
              <ZapIcon size={12} className="animate-spin" />
              <span>DECODING_STREAM</span>
            </div>
          )}

          {/* Connection Status */}
          <div className={`cyber-pill ${ollamaStatus?.connected ? 'online' : ''}`}>
            <span className={`status-dot ${ollamaStatus?.connected ? 'online' : 'offline'}`} />
            <span className="hidden sm:inline">
              {ollamaStatus?.connected ? 'SYS: ONLINE' : 'SYS: DISCONNECTED'}
            </span>
          </div>

          {/* Simulated Ping */}
          <div className="cyber-pill hidden md:flex">
            <ActivityIcon size={12} className="text-emerald-400" />
            <span>4ms</span>
          </div>

          {/* System Launchers Dock (API Docs, Ollama Core, Wall-Dec Studio) */}
          <LaunchersDock variant="header" />
        </div>
      </header>

      {/* Message Feed / Welcome Screen */}
      <div className="chat-scroll-area">
        {messages.length === 0 && !isStreaming ? (
          <div className="welcome-screen">
            {/* Hacker Glyph Box */}
            <div className="welcome-glyph-box">
              <TerminalIcon size={34} />
            </div>

            <div className="welcome-title-wrap">
              <h1 className="welcome-title">
                ruts <span className="neon-glow">// SYSTEM ONLINE</span>
              </h1>
              <p className="welcome-subtitle">
                Connected to local Ollama neural runtime with persistent MySQL chat storage. Zero cloud transmission • Air-gapped privacy.
              </p>
            </div>

            {/* Creative 3 Spaces Launcher Hub (Chat, History Side Panel, Canvas Workspace) */}
            <div className="spaces-launcher-hub">
              <button 
                type="button" 
                className="space-hub-card active"
                onClick={() => textareaRef.current?.focus()}
              >
                <div className="space-hub-icon chat">
                  <BotIcon size={20} />
                </div>
                <div className="space-hub-info">
                  <div className="space-hub-title">
                    <span>[ 1 ] CHAT CONVERSATION</span>
                    <span className="space-hub-badge green">ACTIVE</span>
                  </div>
                  <p className="space-hub-desc">Local Ollama neural stream with air-gapped privacy</p>
                </div>
              </button>

              <button 
                type="button" 
                className={`space-hub-card ${isHistoryOpen ? 'active' : ''}`}
                onClick={onToggleHistory}
              >
                <div className="space-hub-icon history">
                  <TerminalIcon size={20} />
                </div>
                <div className="space-hub-info">
                  <div className="space-hub-title">
                    <span>[ 2 ] HISTORY SIDE PANEL</span>
                    <span className="space-hub-badge amber">{historyCount} SESSIONS</span>
                  </div>
                  <p className="space-hub-desc">MySQL persistent storage, search & date archives</p>
                </div>
              </button>

              <button 
                type="button" 
                className={`space-hub-card ${isWorkspaceOpen ? 'active' : ''}`}
                onClick={onToggleWorkspace}
              >
                <div className="space-hub-icon workspace">
                  <SparklesIcon size={20} />
                </div>
                <div className="space-hub-info">
                  <div className="space-hub-title">
                    <span>[ 3 ] CANVAS WORKSPACE</span>
                    <span className="space-hub-badge cyan">{isWorkspaceOpen ? 'OPEN' : 'SPLIT/FULL'}</span>
                  </div>
                  <p className="space-hub-desc">Live code editor, markdown scratchpad & AI brain explorer</p>
                </div>
              </button>
            </div>

            {/* Status Telemetry Ribbon */}
            <div className="telemetry-ribbon">
              <span>CORE: <strong className="active-tag">{selectedModel}</strong></span>
              <span>•</span>
              <span>DB: <strong className="active-tag">ollama_chat_db</strong></span>
              <span>•</span>
              <span>BRAIN: <strong className="active-tag">software_ai_brain</strong></span>
              <span>•</span>
              <span>ENCRYPTION: <strong className="active-tag">LOCAL_HOST</strong></span>
            </div>

            {/* Welcome Screen Interactive System Launchers Dock */}
            <LaunchersDock variant="welcome" />

            {/* Quick Suggestions Cards */}
            <div className="suggestions-grid">
              {HACKER_SUGGESTIONS.map((s, idx) => (
                <button
                  key={idx}
                  className="suggestion-card"
                  onClick={() => handleSelectSuggestion(s.prompt)}
                  type="button"
                >
                  <div className="suggestion-title">
                    <span className="tag">{s.tag}</span>
                    <span>{s.title}</span>
                  </div>
                  <div className="suggestion-desc">{s.desc}</div>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="messages-container">
            {messages.map((msg, index) => {
              const isUser = msg.role === 'user';
              const isLastAssistant = !isUser && index === messages.length - 1;

              return (
                <div 
                  key={msg.id || index} 
                  className={`message-row ${isUser ? 'user' : 'assistant'}`}
                >
                  {/* Cyber Avatar */}
                  <div className="message-avatar">
                    {isUser ? 'OP' : 'ruts'}
                  </div>

                  {/* Message Bubble */}
                  <div className="message-bubble">
                    <div className="message-header-tag">
                      <span className={`badge ${isUser ? 'user' : 'ruts'}`}>
                        {isUser ? '[ OPERATOR // 127.0.0.1 ]' : `[ ruts // ${currentConversation?.model || selectedModel} ]`}
                      </span>
                    </div>

                    {/* Attachments Preview */}
                    {isUser && msg.attachments && msg.attachments.length > 0 && (
                      <div className="attachments-preview-row">
                        {msg.attachments.map((att, attIdx) => {
                          const isImg = att.type?.startsWith('image/') || att.dataUrl?.startsWith('data:image/');
                          const imgSrc = att.dataUrl || (att.content?.startsWith('data:image/') ? att.content : null);

                          if (isImg && imgSrc) {
                            return (
                              <div key={attIdx} className="attachment-chip" onClick={() => setLightboxImage(imgSrc)} style={{ cursor: 'pointer' }}>
                                <span>[IMG: {att.name}]</span>
                              </div>
                            );
                          }

                          return (
                            <div key={attIdx} className="attachment-chip">
                              <FileTextIcon size={12} />
                              <span>{att.name}</span>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Content */}
                    <div className="message-content">
                      {isUser ? (
                        <div>{msg.content}</div>
                      ) : (
                        <MarkdownRenderer content={msg.content} isStreaming={false} />
                      )}
                    </div>

                    {/* Action Bar under Assistant Response */}
                    {!isUser && (
                      <div className="message-actions-bar">
                        <button
                          className={`action-icon-btn ${copiedMsgId === msg.id ? 'copied' : ''}`}
                          onClick={() => handleCopyMessage(msg.id, msg.content)}
                          title="Copy response markdown"
                          type="button"
                        >
                          {copiedMsgId === msg.id ? (
                            <>
                              <CheckIcon size={12} />
                              <span>[ COPIED // OK ]</span>
                            </>
                          ) : (
                            <>
                              <CopyIcon size={12} />
                              <span>[ COPY ]</span>
                            </>
                          )}
                        </button>

                        {isLastAssistant && !isStreaming && (
                          <button
                            className="action-icon-btn"
                            onClick={onRegenerate}
                            title="Regenerate response from neural core"
                            type="button"
                          >
                            <RefreshIcon size={12} />
                            <span>[ REGEN ]</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {/* Live Streaming Message Bubble */}
            {isStreaming && (
              <div className="message-row assistant">
                <div className="message-avatar">
                  ruts
                </div>
                <div className="message-bubble">
                  <div className="message-header-tag">
                    <span className="badge ruts">
                      [ ruts // DECODING STREAM... ]
                    </span>
                  </div>
                  <div className="message-content">
                    <MarkdownRenderer content={currentStreamContent} isStreaming={true} />
                    <span className="terminal-cursor" />
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Floating Prompt Composer Dock */}
      <footer className="composer-floating-dock">
        <div className="composer-container">
          {/* Quick Command Chips */}
          <div className="quick-chips-bar">
            <span className="text-[10px] text-muted font-mono mr-1">// CMDS:</span>
            <button type="button" className="command-chip" onClick={() => insertQuickCommand('/code')}>/code</button>
            <button type="button" className="command-chip" onClick={() => insertQuickCommand('/audit')}>/audit</button>
            <button type="button" className="command-chip" onClick={() => insertQuickCommand('/brain')}>/brain</button>
            <button type="button" className="command-chip" onClick={() => insertQuickCommand('/explain')}>/explain</button>
            <button type="button" className="command-chip" onClick={() => insertQuickCommand('/clear')}>/clear</button>
          </div>

          {/* Attached Files Previews */}
          {attachedFiles.length > 0 && (
            <div className="attachments-preview-row">
              {attachedFiles.map((file, idx) => (
                <div key={idx} className="attachment-chip">
                  <FileTextIcon size={12} />
                  <span>{file.name}</span>
                  <button 
                    type="button" 
                    onClick={() => handleRemoveFile(idx)} 
                    className="attachment-remove"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Input Row */}
          <div className="composer-input-row">
            <button
              type="button"
              className="tool-btn"
              onClick={() => fileInputRef.current?.click()}
              title="Attach files (code, SQL, logs, images)"
              disabled={isStreaming}
            >
              <PaperclipIcon size={16} />
            </button>
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileSelect}
              multiple
              style={{ display: 'none' }}
            />

            <textarea
              ref={textareaRef}
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={attachedFiles.length > 0 ? "Add instructions for attached files..." : `Transmitting to ruts (${selectedModel})...`}
              className="composer-textarea"
            />

            <div className="composer-tools">
              {isStreaming ? (
                <button
                  className="stop-action-btn"
                  onClick={onStopGeneration}
                  title="Abort generation"
                  type="button"
                >
                  <StopIcon size={14} />
                </button>
              ) : (
                <button
                  className="send-action-btn"
                  onClick={handleSubmit}
                  disabled={!canSubmit}
                  title="Transmit prompt to ruts"
                  type="button"
                >
                  <ArrowUpIcon size={16} />
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="composer-disclaimer">
          ruts v2.4 • 100% Local Neural Engine • MySQL Persistent Storage • phpMyAdmin Synchronized
        </div>
      </footer>

      {/* Image Lightbox Modal */}
      {lightboxImage && (
        <div className="lightbox-overlay" onClick={() => setLightboxImage(null)}>
          <div className="lightbox-content" onClick={(e) => e.stopPropagation()}>
            <img src={lightboxImage} alt="Full view" className="lightbox-img" />
            <button 
              className="lightbox-close-btn"
              onClick={() => setLightboxImage(null)}
              type="button"
              title="Close"
            >
              ✕
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
