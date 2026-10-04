import React from 'react';
import { 
  MessageSquareIcon, 
  TerminalIcon, 
  SparklesIcon, 
  HistoryIcon, 
  ColumnsIcon, 
  CodeIcon,
  BotIcon
} from './Icons.jsx';

export default function MasterLauncherBar({
  isChatActive,
  onActivateChat,
  isHistoryOpen,
  onToggleHistory,
  historyCount = 0,
  isWorkspaceOpen,
  onToggleWorkspace,
  selectedModel
}) {
  return (
    <nav className="master-launcher-bar" aria-label="Spaces & Launchers">
      {/* Launcher 1: CHAT */}
      <button
        type="button"
        className={`master-launcher-item launcher-chat ${isChatActive && !isWorkspaceOpen ? 'active' : ''}`}
        onClick={onActivateChat}
        title="ChatGPT Conversation Studio (Ctrl+1)"
      >
        <div className="launcher-icon-wrap">
          <BotIcon size={14} className="launcher-icon" />
          <span className="launcher-pulse-dot" />
        </div>
        <span className="launcher-label">CHAT</span>
        <span className="launcher-meta-badge">{selectedModel ? selectedModel.split(':')[0] : 'LLM'}</span>
        <span className="launcher-kbd-hint">^1</span>
      </button>

      {/* Launcher 2: HISTORY SIDE PANEL */}
      <button
        type="button"
        className={`master-launcher-item launcher-history ${isHistoryOpen ? 'active' : ''}`}
        onClick={onToggleHistory}
        title="Session History & Archives Side Panel (Ctrl+2)"
      >
        <div className="launcher-icon-wrap">
          <HistoryIcon size={14} className="launcher-icon" />
        </div>
        <span className="launcher-label">HISTORY</span>
        <span className="launcher-count-pill">{historyCount}</span>
        <span className="launcher-kbd-hint">^2</span>
      </button>

      {/* Launcher 3: WORKSPACE & CANVAS */}
      <button
        type="button"
        className={`master-launcher-item launcher-workspace ${isWorkspaceOpen ? 'active' : ''}`}
        onClick={onToggleWorkspace}
        title="Neural Workspace & Code Canvas Studio (Ctrl+3)"
      >
        <div className="launcher-icon-wrap">
          <SparklesIcon size={14} className="launcher-icon text-cyan-400" />
        </div>
        <span className="launcher-label">WORKSPACE</span>
        <span className="launcher-glow-badge">CANVAS</span>
        <span className="launcher-kbd-hint">^3</span>
      </button>
    </nav>
  );
}
