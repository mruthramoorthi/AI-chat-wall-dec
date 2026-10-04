import React, { useState, useEffect } from 'react';
import { 
  CodeIcon, 
  FileTextIcon, 
  SparklesIcon, 
  CopyIcon, 
  CheckIcon, 
  SendIcon, 
  TrashIcon, 
  XIcon, 
  MaximizeIcon, 
  MinimizeIcon, 
  ColumnsIcon, 
  TerminalIcon, 
  PlayIcon, 
  BookOpenIcon, 
  SearchIcon,
  RefreshIcon
} from './Icons.jsx';

const DEFAULT_CODE_SNIPPETS = {
  javascript: `// Interactive JavaScript Workspace
function analyzeNeuralTokens(prompt, model = 'llama3.2') {
  const tokens = prompt.trim().split(/\\s+/);
  return {
    model,
    tokenCount: tokens.length,
    estimatedLatencyMs: Math.round(tokens.length * 1.8),
    status: 'OPTIMAL'
  };
}

console.log(analyzeNeuralTokens("Hello Ollama Neural Core"));`,

  python: `# Python Asynchronous Stream Processor
import asyncio
from typing import AsyncGenerator

async def stream_neural_tokens(prompt: str) -> AsyncGenerator[str, None]:
    words = prompt.split()
    for word in words:
        await asyncio.sleep(0.02)
        yield f"{word} "

# Execute test stream
async def main():
    async for chunk in stream_neural_tokens("ruts local ai running 100% private"):
        print(chunk, end="", flush=True)

asyncio.run(main())`,

  sql: `-- MySQL High-Performance Schema & Query
SELECT 
    c.id AS conversation_id,
    c.title,
    c.model,
    COUNT(m.id) AS total_messages,
    MAX(m.created_at) AS last_active
FROM conversations c
LEFT JOIN messages m ON c.id = m.conversation_id
GROUP BY c.id
ORDER BY last_active DESC
LIMIT 10;`,

  html: `<!-- Live UI Component Scaffold -->
<div class="cyber-terminal-card">
  <div class="card-header">
    <span class="status-pulse online"></span>
    <h3>NEURAL RUNTIME v2.4</h3>
  </div>
  <p class="card-body">
    Local air-gapped inference active.
  </p>
  <button class="cyber-button">[ EXECUTE ]</button>
</div>`
};

export default function WorkspacePanel({ 
  isOpen, 
  onClose, 
  isFullscreen, 
  onToggleFullscreen,
  onInjectIntoChat,
  selectedModel
}) {
  const [activeTab, setActiveTab] = useState('canvas'); // 'canvas' | 'scratchpad' | 'brain' | 'prompts'
  const [selectedLanguage, setSelectedLanguage] = useState('javascript');
  const [codeContent, setCodeContent] = useState(DEFAULT_CODE_SNIPPETS.javascript);
  const [scratchpadText, setScratchpadText] = useState(() => {
    return localStorage.getItem('ruts_workspace_scratchpad') || 
`# 📝 AI Scratchpad & Notes

- [x] Air-gapped local Ollama inference
- [x] MySQL persistent conversation database
- [ ] Draft system prompt blueprints
- [ ] Experiment with high-concurrency APIs

Type your notes, ideas, or prompt outlines here. Auto-saved locally!`;
  });
  const [copied, setCopied] = useState(false);
  const [brainData, setBrainData] = useState(null);
  const [brainSearch, setBrainSearch] = useState('');
  const [loadingBrain, setLoadingBrain] = useState(false);

  // Auto-save scratchpad to localStorage
  useEffect(() => {
    localStorage.setItem('ruts_workspace_scratchpad', scratchpadText);
  }, [scratchpadText]);

  // Load Brain data if on brain tab
  useEffect(() => {
    if (activeTab === 'brain' && !brainData) {
      fetchBrainData();
    }
  }, [activeTab]);

  const fetchBrainData = async () => {
    setLoadingBrain(true);
    try {
      const res = await fetch('/api/brain/stats');
      if (res.ok) {
        const data = await res.json();
        setBrainData(data);
      }
    } catch (err) {
      console.warn('Could not fetch brain stats:', err);
    } finally {
      setLoadingBrain(false);
    }
  };

  const handleLanguageChange = (lang) => {
    setSelectedLanguage(lang);
    if (DEFAULT_CODE_SNIPPETS[lang]) {
      setCodeContent(DEFAULT_CODE_SNIPPETS[lang]);
    }
  };

  const handleCopyCode = () => {
    const textToCopy = activeTab === 'canvas' ? codeContent : scratchpadText;
    navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleSendToChat = () => {
    const content = activeTab === 'canvas' 
      ? `\`\`\`${selectedLanguage}\n${codeContent}\n\`\`\``
      : scratchpadText;
    if (onInjectIntoChat) {
      onInjectIntoChat(content);
    }
  };

  if (!isOpen) return null;

  return (
    <aside 
      className={`workspace-panel ${isFullscreen ? 'workspace-fullscreen' : 'workspace-split'}`}
      aria-label="Workspace Canvas"
    >
      {/* Workspace Top Navigation Header */}
      <div className="workspace-header">
        <div className="workspace-brand">
          <div className="workspace-badge-glow">
            <SparklesIcon size={14} className="text-cyan-400 animate-pulse" />
          </div>
          <div className="workspace-title-wrap">
            <span className="workspace-title">WORKSPACE // CANVAS</span>
            <span className="workspace-sub">ACTIVE: {selectedModel || 'llama3.2'}</span>
          </div>
        </div>

        {/* Tab Selector */}
        <div className="workspace-tabs">
          <button
            type="button"
            className={`workspace-tab ${activeTab === 'canvas' ? 'active' : ''}`}
            onClick={() => setActiveTab('canvas')}
            title="Interactive Code Canvas"
          >
            <CodeIcon size={13} />
            <span className="tab-label">CODE</span>
          </button>

          <button
            type="button"
            className={`workspace-tab ${activeTab === 'scratchpad' ? 'active' : ''}`}
            onClick={() => setActiveTab('scratchpad')}
            title="Markdown Scratchpad & Notes"
          >
            <FileTextIcon size={13} />
            <span className="tab-label">SCRATCHPAD</span>
          </button>

          <button
            type="button"
            className={`workspace-tab ${activeTab === 'brain' ? 'active' : ''}`}
            onClick={() => setActiveTab('brain')}
            title="Software AI Brain Knowledge Explorer"
          >
            <BookOpenIcon size={13} />
            <span className="tab-label">BRAIN</span>
          </button>
        </div>

        {/* Header Right Actions */}
        <div className="workspace-actions">
          <button
            type="button"
            className="workspace-action-btn"
            onClick={onToggleFullscreen}
            title={isFullscreen ? "Restore Split View (Ctrl+\\)" : "Maximize Canvas (Ctrl+\\)"}
          >
            {isFullscreen ? <MinimizeIcon size={14} /> : <MaximizeIcon size={14} />}
          </button>

          <button
            type="button"
            className="workspace-action-btn close"
            onClick={onClose}
            title="Collapse Workspace (Ctrl+3)"
          >
            <XIcon size={14} />
          </button>
        </div>
      </div>

      {/* Main Workspace Body */}
      <div className="workspace-body">
        {/* ================= TAB 1: CODE CANVAS ================= */}
        {activeTab === 'canvas' && (
          <div className="workspace-tab-view canvas-view">
            {/* Toolbar */}
            <div className="workspace-toolbar">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-mono text-neutral-400">LANG:</span>
                <select
                  value={selectedLanguage}
                  onChange={(e) => handleLanguageChange(e.target.value)}
                  className="workspace-select"
                >
                  <option value="javascript">JavaScript (ES6)</option>
                  <option value="python">Python 3.11</option>
                  <option value="sql">MySQL / SQL</option>
                  <option value="html">HTML5 / Web</option>
                </select>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="workspace-btn-sm"
                  title="Copy code"
                >
                  {copied ? <CheckIcon size={12} className="text-emerald-400" /> : <CopyIcon size={12} />}
                  <span>{copied ? 'COPIED' : 'COPY'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleSendToChat}
                  className="workspace-btn-sm primary"
                  title="Insert into chat prompt textarea"
                >
                  <SendIcon size={12} />
                  <span>INJECT TO CHAT</span>
                </button>
              </div>
            </div>

            {/* Code Editor Area */}
            <div className="workspace-editor-container">
              <textarea
                value={codeContent}
                onChange={(e) => setCodeContent(e.target.value)}
                spellCheck={false}
                className="workspace-code-textarea"
                placeholder="// Type or paste code here..."
              />
            </div>

            {/* Quick Metrics Bar */}
            <div className="workspace-status-bar">
              <span>LINES: {codeContent.split('\n').length}</span>
              <span>•</span>
              <span>CHARS: {codeContent.length}</span>
              <span>•</span>
              <span>ENCODING: UTF-8</span>
              <span className="ml-auto text-emerald-400 font-bold">READY // SYNCED</span>
            </div>
          </div>
        )}

        {/* ================= TAB 2: SCRATCHPAD ================= */}
        {activeTab === 'scratchpad' && (
          <div className="workspace-tab-view scratchpad-view">
            <div className="workspace-toolbar">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-mono text-emerald-400 font-bold">
                  // LOCAL STORAGE PERSISTENT DRAFT
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setScratchpadText('')}
                  className="workspace-btn-sm"
                  title="Clear scratchpad"
                >
                  <TrashIcon size={12} />
                  <span>CLEAR</span>
                </button>

                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="workspace-btn-sm"
                  title="Copy notes"
                >
                  {copied ? <CheckIcon size={12} className="text-emerald-400" /> : <CopyIcon size={12} />}
                  <span>{copied ? 'COPIED' : 'COPY'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleSendToChat}
                  className="workspace-btn-sm primary"
                  title="Send scratchpad content to chat prompt"
                >
                  <SendIcon size={12} />
                  <span>SEND TO CHAT</span>
                </button>
              </div>
            </div>

            <div className="workspace-editor-container">
              <textarea
                value={scratchpadText}
                onChange={(e) => setScratchpadText(e.target.value)}
                className="workspace-scratchpad-textarea"
                placeholder="# Start typing your prompt notes, system instructions, or ideas..."
              />
            </div>

            <div className="workspace-status-bar">
              <span>WORDS: {scratchpadText.trim() ? scratchpadText.trim().split(/\s+/).length : 0}</span>
              <span>•</span>
              <span>AUTO-SAVED IN BROWSER</span>
            </div>
          </div>
        )}

        {/* ================= TAB 3: AI BRAIN KNOWLEDGE ================= */}
        {activeTab === 'brain' && (
          <div className="workspace-tab-view brain-view">
            <div className="workspace-toolbar">
              <div className="flex items-center gap-2 flex-1">
                <SearchIcon size={13} className="text-neutral-400" />
                <input
                  type="text"
                  value={brainSearch}
                  onChange={(e) => setBrainSearch(e.target.value)}
                  placeholder="Filter brain pages / schemas..."
                  className="workspace-filter-input"
                />
              </div>

              <button
                type="button"
                onClick={fetchBrainData}
                className="workspace-btn-sm"
                title="Refresh brain knowledge stats"
              >
                <RefreshIcon size={12} className={loadingBrain ? 'animate-spin' : ''} />
                <span>REFRESH</span>
              </button>
            </div>

            <div className="brain-scroll-area">
              {/* Summary Cards */}
              <div className="brain-metrics-grid">
                <div className="brain-metric-card">
                  <span className="brain-metric-label">PAGES</span>
                  <span className="brain-metric-val">{brainData?.total_pages ?? 2}</span>
                </div>
                <div className="brain-metric-card">
                  <span className="brain-metric-label">FIELDS</span>
                  <span className="brain-metric-val">{brainData?.total_fields ?? 43}</span>
                </div>
                <div className="brain-metric-card">
                  <span className="brain-metric-label">RULES</span>
                  <span className="brain-metric-val">{brainData?.total_rules ?? 12}</span>
                </div>
                <div className="brain-metric-card">
                  <span className="brain-metric-label">FLOWS</span>
                  <span className="brain-metric-val">{brainData?.total_flows ?? 6}</span>
                </div>
              </div>

              {/* Pages List */}
              <div className="brain-pages-list">
                <span className="brain-list-title">// REGISTERED ENTERPRISE SCHEMAS</span>
                {(brainData?.pages || [
                  { code: 'PAGE_DASHBOARD', name: 'Executive Analytics Hub', route: '/dashboard' },
                  { code: 'PAGE_CATALOG', name: 'Product Catalog & Matrix', route: '/catalog' },
                  { code: 'PAGE_INVOICE', name: 'Tax Invoicing & Accounts', route: '/invoices' }
                ])
                .filter(p => p.name.toLowerCase().includes(brainSearch.toLowerCase()) || p.code.toLowerCase().includes(brainSearch.toLowerCase()))
                .map((page, idx) => (
                  <div key={idx} className="brain-page-item">
                    <div className="flex items-center justify-between">
                      <span className="brain-page-code">{page.code}</span>
                      <span className="brain-page-route">{page.route}</span>
                    </div>
                    <span className="brain-page-name">{page.name}</span>
                    <button
                      type="button"
                      className="brain-inject-btn"
                      onClick={() => onInjectIntoChat && onInjectIntoChat(`Explain the enterprise field behaviors, validation constraints, and business logic for schema [${page.code}] (${page.name}).`)}
                    >
                      <span>INSPECT IN CHAT</span>
                      <SendIcon size={10} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
