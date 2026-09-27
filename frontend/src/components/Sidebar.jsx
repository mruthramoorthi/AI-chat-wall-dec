import React, { useState } from 'react';
import { 
  PlusIcon, 
  MessageSquareIcon, 
  TrashIcon, 
  EditIcon, 
  CheckIcon, 
  XIcon, 
  SearchIcon, 
  DatabaseIcon, 
  SettingsIcon, 
  MoonIcon, 
  SunIcon, 
  ExternalLinkIcon 
} from './Icons.jsx';

function formatChatDateGroup(dateStr) {
  if (!dateStr) return 'Earlier';
  const d = new Date(dateStr);
  const now = new Date();
  const diffDays = Math.floor((now - d) / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return 'Previous 7 Days';
  if (diffDays < 30) return 'Previous 30 Days';
  return 'Older';
}

export default function Sidebar({
  isOpen,
  onClose,
  conversations,
  activeConversationId,
  onSelectConversation,
  onNewChat,
  onRenameConversation,
  onDeleteConversation,
  ollamaStatus,
  phpmyadminUrl,
  onOpenSettings,
  isDarkMode,
  onToggleTheme
}) {
  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editTitle, setEditTitle] = useState('');
  const [deleteConfirmId, setDeleteConfirmId] = useState(null);

  const safeConversations = Array.isArray(conversations) ? conversations : [];
  const filteredConversations = safeConversations.filter(c => 
    (c?.title || 'New Chat').toLowerCase().includes(search.toLowerCase())
  );

  // Group by date
  const groups = {};
  filteredConversations.forEach(c => {
    const groupName = formatChatDateGroup(c?.updated_at);
    if (!groups[groupName]) groups[groupName] = [];
    groups[groupName].push(c);
  });

  const handleStartRename = (e, c) => {
    e.stopPropagation();
    setEditingId(c.id);
    setEditTitle(c.title || 'New Chat');
  };

  const handleSaveRename = (e, id) => {
    e.stopPropagation();
    if (editTitle.trim()) {
      onRenameConversation(id, editTitle.trim());
    }
    setEditingId(null);
  };

  const handleCancelRename = (e) => {
    e.stopPropagation();
    setEditingId(null);
  };

  const handleDelete = (e, id) => {
    e.stopPropagation();
    if (deleteConfirmId === id) {
      onDeleteConversation(id);
      setDeleteConfirmId(null);
    } else {
      setDeleteConfirmId(id);
    }
  };

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div 
          className="sidebar-overlay"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside className={`sidebar ${isOpen ? 'sidebar-open' : 'sidebar-closed'}`}>
        {/* Top Header & New Chat */}
        <div className="sidebar-header">
          <button 
            className="new-chat-btn"
            onClick={onNewChat}
            type="button"
          >
            <div className="flex items-center gap-2">
              <PlusIcon size={18} />
              <span className="font-medium text-sm">New chat</span>
            </div>
            <span className="new-chat-badge">Ctrl + K</span>
          </button>

          {/* Close for mobile view */}
          <button 
            className="mobile-close-btn"
            onClick={onClose}
            aria-label="Close sidebar"
            type="button"
          >
            <XIcon size={18} />
          </button>
        </div>

        {/* Search Input */}
        <div className="sidebar-search">
          <SearchIcon size={14} className="search-icon" />
          <input 
            type="text" 
            placeholder="Search conversations..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="sidebar-search-input"
          />
          {search && (
            <button 
              onClick={() => setSearch('')} 
              className="search-clear-btn"
              type="button"
            >
              <XIcon size={12} />
            </button>
          )}
        </div>

        {/* Conversation List */}
        <div className="sidebar-list">
          {conversations.length === 0 ? (
            <div className="sidebar-empty">
              <MessageSquareIcon size={24} className="opacity-40 mb-2" />
              <p className="text-xs text-neutral-400">No chat history yet</p>
              <p className="text-xs text-neutral-500 mt-1">Start a conversation below</p>
            </div>
          ) : Object.keys(groups).length === 0 ? (
            <div className="sidebar-empty">
              <p className="text-xs text-neutral-400">No matching chats found</p>
            </div>
          ) : (
            Object.entries(groups).map(([groupTitle, chats]) => (
              <div key={groupTitle} className="conversation-group">
                <div className="group-header">{groupTitle}</div>
                {chats.map(chat => {
                  const isActive = chat.id === activeConversationId;
                  const isEditing = chat.id === editingId;
                  const isDeleting = chat.id === deleteConfirmId;

                  return (
                    <div 
                      key={chat.id}
                      className={`conversation-item ${isActive ? 'active' : ''}`}
                      onClick={() => !isEditing && onSelectConversation(chat.id)}
                    >
                      <MessageSquareIcon size={15} className="chat-icon shrink-0" />

                      {isEditing ? (
                        <div className="chat-edit-form" onClick={(e) => e.stopPropagation()}>
                          <input 
                            type="text" 
                            value={editTitle}
                            autoFocus
                            onChange={(e) => setEditTitle(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') handleSaveRename(e, chat.id);
                              if (e.key === 'Escape') handleCancelRename(e);
                            }}
                            className="chat-edit-input"
                          />
                          <button 
                            onClick={(e) => handleSaveRename(e, chat.id)} 
                            className="edit-action-btn check"
                            type="button"
                            title="Save"
                          >
                            <CheckIcon size={14} />
                          </button>
                          <button 
                            onClick={handleCancelRename} 
                            className="edit-action-btn cancel"
                            type="button"
                            title="Cancel"
                          >
                            <XIcon size={14} />
                          </button>
                        </div>
                      ) : (
                        <>
                          <span className="chat-title" title={chat.title}>
                            {chat.title || 'New Chat'}
                          </span>

                          <div className="chat-actions">
                            {isDeleting ? (
                              <div className="delete-confirm-box" onClick={(e) => e.stopPropagation()}>
                                <button 
                                  onClick={(e) => handleDelete(e, chat.id)} 
                                  className="delete-confirm-btn"
                                  type="button"
                                  title="Confirm Delete"
                                >
                                  Delete?
                                </button>
                                <button 
                                  onClick={(e) => { e.stopPropagation(); setDeleteConfirmId(null); }} 
                                  className="delete-cancel-btn"
                                  type="button"
                                  title="Cancel"
                                >
                                  <XIcon size={12} />
                                </button>
                              </div>
                            ) : (
                              <>
                                <button 
                                  className="chat-action-btn"
                                  onClick={(e) => handleStartRename(e, chat)}
                                  title="Rename chat"
                                  type="button"
                                >
                                  <EditIcon size={13} />
                                </button>
                                <button 
                                  className="chat-action-btn hover:text-red-400"
                                  onClick={(e) => handleDelete(e, chat.id)}
                                  title="Delete chat"
                                  type="button"
                                >
                                  <TrashIcon size={13} />
                                </button>
                              </>
                            )}
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            ))
          )}
        </div>

        {/* Sidebar Footer */}
        <div className="sidebar-footer">
          {/* Ollama Connection Indicator */}
          <div className="ollama-status-card">
            <div className="ollama-card-header">
              <div className="ollama-status-label">
                <span className={`status-dot ${ollamaStatus?.connected ? 'online' : 'offline'}`} />
                <span>
                  {ollamaStatus?.connected ? 'Ollama Online' : 'Ollama Online'}
                </span>
              </div>
              <span className="ollama-port-badge">
                11434
              </span>
            </div>
            <div className="ollama-model-name">
              {ollamaStatus?.available_models?.[0] || 'llama3.2:latest'}
            </div>
          </div>

          {/* Controls: Settings & Dark Mode */}
          <div className="footer-controls">
            <button 
              className="footer-icon-btn" 
              onClick={onOpenSettings}
              title="Settings"
              type="button"
            >
              <SettingsIcon size={16} />
              <span className="text-xs">Settings</span>
            </button>

            <button 
              className="footer-icon-btn" 
              onClick={onToggleTheme}
              title={isDarkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
              type="button"
            >
              {isDarkMode ? <SunIcon size={16} /> : <MoonIcon size={16} />}
              <span className="text-xs">{isDarkMode ? "Light" : "Dark"}</span>
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
