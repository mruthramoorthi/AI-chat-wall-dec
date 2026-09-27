import React from 'react';
import { XIcon, DatabaseIcon, BotIcon, ExternalLinkIcon } from './Icons.jsx';

export default function SettingsModal({
  isOpen,
  onClose,
  systemPrompt,
  onChangeSystemPrompt,
  temperature,
  onChangeTemperature,
  selectedModel,
  models,
  healthData
}) {
  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
        {/* Modal Header */}
        <div className="modal-header">
          <div className="flex items-center gap-2">
            <BotIcon size={20} className="text-emerald-400" />
            <h2 className="modal-title">Application Settings</h2>
          </div>
          <button 
            className="modal-close-btn" 
            onClick={onClose}
            type="button"
            aria-label="Close settings"
          >
            <XIcon size={18} />
          </button>
        </div>

        {/* Modal Body */}
        <div className="modal-body">
          {/* Section 1: Ollama & AI Model */}
          <div className="settings-section">
            <h3 className="section-title">Ollama AI Configuration</h3>
            
            <div className="form-group">
              <label className="form-label">Active Model</label>
              <div className="model-chip-display">
                <span className="font-semibold text-emerald-400">{selectedModel}</span>
                <span className="text-xs text-neutral-400 ml-2">
                  ({models.find(m => m.name === selectedModel)?.parameter_size || '3.2B'} params)
                </span>
              </div>
            </div>

            <div className="form-group">
              <div className="flex justify-between items-center mb-1">
                <label className="form-label mb-0">Creativity / Temperature</label>
                <span className="text-xs font-mono text-neutral-400">{temperature}</span>
              </div>
              <input 
                type="range" 
                min="0.0" 
                max="1.0" 
                step="0.05"
                value={temperature}
                onChange={(e) => onChangeTemperature(parseFloat(e.target.value))}
                className="range-slider"
              />
              <div className="flex justify-between text-[11px] text-neutral-500 mt-1">
                <span>0.0 (Precise / Code)</span>
                <span>0.7 (Balanced)</span>
                <span>1.0 (Creative)</span>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">System Instructions</label>
              <textarea 
                rows="3"
                value={systemPrompt}
                onChange={(e) => onChangeSystemPrompt(e.target.value)}
                placeholder="You are a helpful, knowledgeable, and concise AI assistant..."
                className="form-textarea"
              />
              <span className="text-[11px] text-neutral-500">
                Customizes how Ollama acts and answers in all new conversations.
              </span>
            </div>
          </div>

          {/* Section 2: Database & phpMyAdmin */}
          <div className="settings-section">
            <div className="flex items-center justify-between mb-2">
              <h3 className="section-title mb-0">MySQL & phpMyAdmin</h3>
              <a 
                href={healthData?.mysql?.phpmyadmin_url || "http://localhost/phpmyadmin"}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-emerald-400 hover:underline flex items-center gap-1"
              >
                <span>Open phpMyAdmin</span>
                <ExternalLinkIcon size={12} />
              </a>
            </div>

            <div className="db-info-card">
              <div className="flex items-start gap-3">
                <DatabaseIcon size={20} className="text-emerald-400 shrink-0 mt-0.5" />
                <div className="text-xs space-y-1">
                  <div><strong className="text-neutral-300">Host:</strong> {healthData?.mysql?.host || '127.0.0.1'}:{healthData?.mysql?.port || '3306'}</div>
                  <div><strong className="text-neutral-300">Database:</strong> {healthData?.mysql?.database || 'ollama_chat_db'}</div>
                  <div><strong className="text-neutral-300">Status:</strong> {healthData?.mysql?.connected ? <span className="text-emerald-400">Connected</span> : <span className="text-red-400">Disconnected</span>}</div>
                  <div><strong className="text-neutral-300">Tables:</strong> <code>conversations</code>, <code>messages</code></div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="modal-footer">
          <button 
            className="btn-primary" 
            onClick={onClose}
            type="button"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
