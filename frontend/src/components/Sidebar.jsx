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
  TerminalIcon,
  ActivityIcon,
  ZapIcon
} from './Icons.jsx';
import LaunchersDock from './LaunchersDock.jsx';

function formatChatDateGroup(dateStr) {
  if (!dateStr) return 'ARCHIVES';
  const d = new Date(dateStr);
  const now = new Date();
  const diffDays = Math.floor((now - d) / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return 'TODAY';
  if (diffDays === 1) return 'YESTERDAY';
  if (diffDays < 7) return 'PAST 7 DAYS';
  if (diffDays < 30) return 'PAST 30 DAYS';
  return 'ARCHIVES';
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
    (c?.title || 'New Session').toLowerCase().includes(search.toLowerCase())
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
    setEditTitle(c.title || 'New Session');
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
        {/* Top Brand Header */}
        <div className="sidebar-header">
          <div className="ruts-brand-wrapper">
            <div className="ruts-logo-container" onClick={onNewChat} title="ruts - Cyber Terminal">
              <div className="ruts-logo-icon">
                <TerminalIcon size={18} />
              </div>
              <div className="ruts-brand-text">
                <span className="ruts-brand-title">
                  ruts<span className="cursor-blink">_</span>
                </span>
                <span className="ruts-brand-tag">v2.4 // CYBER_CORE</span>
              </div>
            </div>

            {/* Mobile close button */}
            <button 
              className="navbar-toggle-btn sm:hidden"
              onClick={onClose}
              aria-label="Close sidebar"
              type="button"
            >
              <XIcon size={16} />
            </button>
          </div>

          {/* New Session Button */}
          <button 
            className="new-chat-btn"
            onClick={onNewChat}
            type="button"
          >
            <div className="flex items-center gap-2">
              <PlusIcon size={16} />
              <span>[ + NEW SESSION ]</span>
            </div>
            <span className="new-chat-badge">CTRL+K</span>
          </button>
        </div>

        {/* Terminal Filter Search Input */}
        <div className="sidebar-search">
          <SearchIcon size={13} className="search-icon" />
          <input 
            type="text" 
            placeholder="[ _ FILTER SESSIONS ]" 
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

        {/* Conversation Sessions List */}
        <div className="sidebar-list">
          {conversations.length === 0 ? (
            <div className="p-6 text-center text-xs opacity-50 font-mono">
              <TerminalIcon size={24} className="mx-auto mb-2 opacity-40 text-emerald-400" />
              <p>[ NO SESSIONS RECORDED ]</p>
              <p className="mt-1 text-[10px]">Execute first prompt below</p>
            </div>
          ) : Object.keys(groups).length === 0 ? (
            <div className="p-4 text-center text-xs opacity-50 font-mono">
              <p>[ NO MATCHES FOUND ]</p>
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
                      <span className="chat-icon shrink-0 text-xs">›</span>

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
                            <CheckIcon size={13} />
                          </button>
                          <button 
                            onClick={handleCancelRename} 
                            className="edit-action-btn cancel"
                            type="button"
                            title="Cancel"
                          >
                            <XIcon size={13} />
                          </button>
                        </div>
                      ) : (
                        <>
                          <span className="chat-title" title={chat.title}>
                            {chat.title || 'New Session'}
                          </span>

                          <div className="chat-actions">
                            {isDeleting ? (
                              <div className="delete-confirm-box" onClick={(e) => e.stopPropagation()}>
                                <button 
                                  onClick={(e) => handleDelete(e, chat.id)} 
                                  className="delete-confirm-btn"
                                  type="button"
                                  title="Confirm Purge"
                                >
                                  PURGE
                                </button>
                                <button 
                                  onClick={(e) => { e.stopPropagation(); setDeleteConfirmId(null); }} 
                                  className="edit-action-btn cancel"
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
                                  title="Rename session"
                                  type="button"
                                >
                                  <EditIcon size={12} />
                                </button>
                                <button 
                                  className="chat-action-btn delete-hover"
                                  onClick={(e) => handleDelete(e, chat.id)}
                                  title="Purge session"
                                  type="button"
                                >
                                  <TrashIcon size={12} />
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

        {/* Sidebar Footer HUD */}
        <div className="sidebar-footer">
          {/* Quick Ecosystem Launchers Dock */}
          <LaunchersDock variant="sidebar" />

          {/* Cyber HUD Card */}
          <div className="ruts-hud-card">
            <div className="ruts-hud-header">
              <div className="ruts-hud-status">
                <span className={`status-dot ${ollamaStatus?.connected ? 'online' : 'offline'}`} />
                <span>{ollamaStatus?.connected ? 'NEURAL CORE ACTIVE' : 'CORE OFFLINE'}</span>
              </div>
              <span className="text-[10px] text-emerald-400 font-bold">:11434</span>
            </div>
            <div className="ruts-hud-meta">
              <span>{ollamaStatus?.available_models?.[0] || 'llama3.2:1b'}</span>
              <span>127.0.0.1</span>
            </div>
          </div>

          {/* Action buttons: Settings & Theme */}
          <div className="footer-controls">
            <button 
              className="footer-btn" 
              onClick={onOpenSettings}
              title="Configure neural parameters"
              type="button"
            >
              <SettingsIcon size={14} />
              <span>[ CONFIG ]</span>
            </button>

            <button 
              className="footer-btn" 
              onClick={onToggleTheme}
              title={isDarkMode ? "Switch to Cyber Lab Light Mode" : "Switch to Cyber Obsidian Dark Mode"}
              type="button"
            >
              {isDarkMode ? <SunIcon size={14} /> : <MoonIcon size={14} />}
              <span>{isDarkMode ? '[ LIGHT ]' : '[ DARK ]'}</span>
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
