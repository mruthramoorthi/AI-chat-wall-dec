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
  FileTextIcon
} from './Icons.jsx';
import MarkdownRenderer from './MarkdownRenderer.jsx';

const SUGGESTIONS = [
  {
    title: "Analyze & summarize text",
    desc: "Extract key takeaways, insights or action items",
    prompt: "Summarize the key takeaways and actionable insights from the following text or uploaded file."
  },
  {
    title: "Write & debug code",
    desc: "Python, JavaScript, SQL, Bash and more",
    prompt: "Write a clean Python function with error handling and typing to parse and validate JSON data."
  },
  {
    title: "Explain a concept",
    desc: "Break down complex topics simply",
    prompt: "Explain how Large Language Models and attention mechanisms work in simple, intuitive terms."
  },
  {
    title: "Brainstorm ideas",
    desc: "Creative solutions & project features",
    prompt: "Brainstorm 5 innovative, practical feature ideas for an AI-powered productivity tool."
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
  ollamaStatus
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

  // Auto-resize textarea based on input
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      const scrollH = textareaRef.current.scrollHeight;
      textareaRef.current.style.height = Math.min(scrollH, 200) + 'px';
    }
  }, [input]);

  // Scroll to bottom on new messages or stream chunks
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: isStreaming ? 'auto' : 'smooth' });
  }, [messages, currentStreamContent, isStreaming]);

  // Focus textarea on conversation change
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
    const filesToSend = [...attachedFiles];
    setInput('');
    setAttachedFiles([]);
    if (textareaRef.current) textareaRef.current.style.height = 'auto';
    onSendMessage(text, filesToSend);
  };

  const handleCopyMessage = (id, text) => {
    navigator.clipboard.writeText(text);
    setCopiedMsgId(id);
    setTimeout(() => setCopiedMsgId(null), 2000);
  };

  const handleSelectSuggestion = (prompt) => {
    if (isStreaming) return;
    onSendMessage(prompt);
  };

  const canSubmit = (input.trim().length > 0 || attachedFiles.length > 0) && !isStreaming;

  return (
    <main className="chat-main">
      {/* Top Navbar */}
      <header className="chat-navbar">
        <div className="flex items-center gap-3">
          <button 
            className="navbar-toggle-btn"
            onClick={onToggleSidebar}
            title={sidebarOpen ? "Close sidebar" : "Open sidebar"}
            type="button"
          >
            <MenuIcon size={18} />
          </button>

          {/* Model Selector Dropdown */}
          <div className="relative">
            <button 
              className="model-selector-btn"
              onClick={() => setModelDropdownOpen(!modelDropdownOpen)}
              type="button"
            >
              <SparklesIcon size={15} className="text-emerald-400" />
              <span className="font-semibold text-sm">{selectedModel}</span>
              <ChevronDownIcon size={14} className="text-neutral-400" />
            </button>

            {modelDropdownOpen && (
              <>
                <div 
                  className="fixed inset-0 z-30" 
                  onClick={() => setModelDropdownOpen(false)} 
                />
                <div className="model-dropdown-menu">
                  <div className="dropdown-section-title">Available Ollama Models</div>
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
                            <span className="font-medium text-xs">{m.name}</span>
                            {isVision && (
                              <span className="text-[9px] bg-emerald-950 text-emerald-300 border border-emerald-800 px-1 py-0.2 rounded font-semibold">
                                Vision
                              </span>
                            )}
                          </div>
                          <span className="text-[10px] text-neutral-400 px-1 py-0.5 rounded bg-neutral-800">
                            {m.parameter_size || 'Local'}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                  {models.length === 0 && (
                    <div className="p-3 text-xs text-neutral-400">
                      No models found in Ollama. Run <code>ollama pull llama3.2</code> in terminal.
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Right Info Badges */}
        <div className="flex items-center gap-2">
          {/* Ollama Status Badge */}
          <div className="nav-badge ollama-badge" title="Local Ollama connection status">
            <span className={`status-dot small ${ollamaStatus?.connected ? 'online' : 'offline'}`} />
            <span className="text-[11px] font-medium hidden sm:inline">
              {ollamaStatus?.connected ? 'Ollama Online' : 'Offline'}
            </span>
          </div>
        </div>
      </header>

      {/* Message Feed / Welcome Screen */}
      <div className="chat-scroll-area">
        {messages.length === 0 && !isStreaming ? (
          <div className="welcome-screen">
            <div className="welcome-logo-badge">
              <SparklesIcon size={36} className="text-emerald-400" />
            </div>
            <h1 className="welcome-title">How can I help you today?</h1>
            <p className="welcome-subtitle">
              Running 100% locally with <strong>Ollama</strong> and persistent <strong>MySQL</strong> chat history. Ask questions, analyze code, or attach files to get started.
            </p>

            {/* Quick Suggestions Cards */}
            <div className="suggestions-grid">
              {SUGGESTIONS.map((s, idx) => (
                <button
                  key={idx}
                  className="suggestion-card"
                  onClick={() => handleSelectSuggestion(s.prompt)}
                  type="button"
                >
                  <div className="suggestion-title">{s.title}</div>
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
                  className={`message-row ${isUser ? 'user-row' : 'assistant-row'}`}
                >
                  <div className="message-wrapper">
                    {/* Avatar */}
                    <div className={`message-avatar ${isUser ? 'user-avatar' : 'assistant-avatar'}`}>
                      {isUser ? <UserIcon size={17} /> : <BotIcon size={18} />}
                    </div>

                    {/* Content Box */}
                    <div className="message-content-container">
                      <div className="message-sender-name">
                        {isUser ? 'You' : (currentConversation?.model || selectedModel)}
                      </div>

                      {/* Attachments Preview on User Message */}
                      {isUser && msg.attachments && msg.attachments.length > 0 && (
                        <div className="msg-attachments-container">
                          {msg.attachments.map((att, attIdx) => {
                            const isImg = att.type?.startsWith('image/') || att.dataUrl?.startsWith('data:image/');
                            const imgSrc = att.dataUrl || (att.content?.startsWith('data:image/') ? att.content : null);

                            if (isImg && imgSrc) {
                              return (
                                <div key={attIdx} className="msg-attachment-image-card">
                                  <img 
                                    src={imgSrc} 
                                    alt={att.name} 
                                    className="msg-attachment-img"
                                    onClick={() => setLightboxImage(imgSrc)}
                                    title="Click to view full size"
                                  />
                                  <div className="msg-attachment-img-info">
                                    <span className="truncate max-w-[160px] font-medium">{att.name}</span>
                                    <span>{att.size ? (att.size > 1024 * 1024 ? (att.size / (1024 * 1024)).toFixed(1) + ' MB' : (att.size / 1024).toFixed(1) + ' KB') : ''}</span>
                                  </div>
                                </div>
                              );
                            }

                            return (
                              <div key={attIdx} className="msg-attachment-badge">
                                <FileTextIcon size={14} className="text-emerald-400" />
                                <span className="truncate max-w-[220px] font-medium">{att.name}</span>
                                <span className="text-[10px] opacity-75">
                                  {att.size ? `(${att.size > 1024 * 1024 ? (att.size / (1024 * 1024)).toFixed(1) + ' MB' : (att.size / 1024).toFixed(1) + ' KB'})` : ''}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      <div className="message-body">
                        {isUser ? (
                          <div className="user-message-text">{msg.content}</div>
                        ) : (
                          <MarkdownRenderer content={msg.content} isStreaming={false} />
                        )}
                      </div>

                      {/* Assistant Action Bar */}
                      {!isUser && (
                        <div className="message-actions-bar">
                          <button
                            className="msg-action-btn"
                            onClick={() => handleCopyMessage(msg.id, msg.content)}
                            title="Copy response"
                            type="button"
                          >
                            {copiedMsgId === msg.id ? (
                              <>
                                <CheckIcon size={13} className="text-emerald-400" />
                                <span>Copied</span>
                              </>
                            ) : (
                              <>
                                <CopyIcon size={13} />
                                <span>Copy</span>
                              </>
                            )}
                          </button>

                          {isLastAssistant && !isStreaming && (
                            <button
                              className="msg-action-btn"
                              onClick={onRegenerate}
                              title="Regenerate response"
                              type="button"
                            >
                              <RefreshIcon size={13} />
                              <span>Regenerate</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Currently Streaming Message */}
            {isStreaming && (
              <div className="message-row assistant-row">
                <div className="message-wrapper">
                  <div className="message-avatar assistant-avatar pulse">
                    <BotIcon size={18} />
                  </div>
                  <div className="message-content-container">
                    <div className="message-sender-name">
                      {selectedModel} <span className="streaming-badge">generating...</span>
                    </div>
                    <div className="message-body">
                      <MarkdownRenderer content={currentStreamContent} isStreaming={true} />
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Bottom Chat Input Bar */}
      <footer className="chat-footer">
        <div 
          className={`chat-input-wrapper ${isDragging ? 'dragging' : ''}`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          {/* File Attachment Chip Previews */}
          {attachedFiles.length > 0 && (
            <div className="attached-files-container">
              {attachedFiles.map((file, idx) => {
                const isImg = file.type?.startsWith('image/') || file.content?.startsWith('data:image/');
                return (
                  <div key={idx} className="file-chip">
                    {isImg ? (
                      <div className="chip-img-wrapper">
                        <img src={file.content} alt={file.name} className="chip-thumbnail" />
                      </div>
                    ) : (
                      <div className="chip-icon-wrapper">
                        <FileTextIcon size={16} className="text-emerald-400" />
                      </div>
                    )}
                    <div className="chip-details">
                      <span className="file-chip-name" title={file.name}>{file.name}</span>
                      <span className="file-chip-size">
                        {file.size > 1024 * 1024 ? `${(file.size / (1024 * 1024)).toFixed(1)} MB` : `${(file.size / 1024).toFixed(1)} KB`}
                      </span>
                    </div>
                    <button 
                      type="button" 
                      onClick={() => handleRemoveFile(idx)} 
                      className="file-chip-remove" 
                      title="Remove file"
                    >
                      ✕
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {/* If user attached an image while on a text-only model, offer one-click switch to vision model */}
          {attachedFiles.some(f => f.type?.startsWith('image/')) && 
           !isVisionModel(selectedModel) && 
           models.some(m => isVisionModel(m.name)) && (
            <div className="flex items-center justify-between text-xs px-3 py-2 mb-2 bg-emerald-950/40 border border-emerald-800/60 rounded-xl text-emerald-300 w-full">
              <span>💡 Image attached: Switch to <strong>{models.find(m => isVisionModel(m.name))?.name}</strong> (Vision) to analyze this image visually?</span>
              <button 
                type="button" 
                onClick={() => onSelectModel(models.find(m => isVisionModel(m.name))?.name)}
                className="ml-2 px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold shrink-0 cursor-pointer"
              >
                Switch to Vision
              </button>
            </div>
          )}

          {/* Chat Input Row (Paperclip + Full-Width Textarea + Send) */}
          <div className="chat-input-row">
            <button
              type="button"
              className="attach-file-btn"
              onClick={() => fileInputRef.current?.click()}
              title="Attach files (code, text, csv, json, pdf, images)"
              disabled={isStreaming}
            >
              <PaperclipIcon size={18} />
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
              placeholder={attachedFiles.length > 0 ? "Add instructions for attached files..." : `Message ${selectedModel}...`}
              className="chat-textarea"
            />

            <div className="input-action-buttons">
              {isStreaming ? (
                <button
                  className="input-btn stop-btn"
                  onClick={onStopGeneration}
                  title="Stop generating"
                  type="button"
                >
                  <StopIcon size={14} />
                </button>
              ) : (
                <button
                  className={`input-btn send-btn ${canSubmit ? 'active' : 'disabled'}`}
                  onClick={handleSubmit}
                  disabled={!canSubmit}
                  title="Send message"
                  type="button"
                >
                  <ArrowUpIcon size={18} />
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="chat-disclaimer">
          ChatGPT running locally with Ollama and persistent MySQL storage.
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
