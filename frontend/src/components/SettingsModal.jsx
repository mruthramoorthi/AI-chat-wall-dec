import React from 'react';
import { XIcon, DatabaseIcon, BotIcon, ExternalLinkIcon, TerminalIcon, CpuIcon, ActivityIcon, ShieldIcon, RocketIcon } from './Icons.jsx';
import { SYSTEM_LAUNCHERS } from './LaunchersDock.jsx';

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
    <div className="modal-overlay" onClick={onClose} style={{
      position: 'fixed',
      inset: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.75)',
      backdropFilter: 'blur(8px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 100,
      padding: '20px'
    }}>
      <div 
        className="modal-dialog" 
        onClick={(e) => e.stopPropagation()}
        style={{
          maxWidth: '560px',
          width: '100%',
          background: 'var(--bg-sidebar)',
          border: '1px solid var(--neon-cyan)',
          borderRadius: '10px',
          boxShadow: '0 20px 50px rgba(0,0,0,0.8), 0 0 25px var(--neon-cyan-glow)',
          overflow: 'hidden',
          animation: 'cyberSlideUp 0.25s var(--ease-spring)'
        }}
      >
        {/* Modal Header */}
        <div style={{
          padding: '16px 20px',
          borderBottom: '1px solid var(--border-subtle)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: 'var(--bg-surface)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <TerminalIcon size={18} className="text-emerald-400" />
            <h2 style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '0.9rem',
              fontWeight: 700,
              color: 'var(--neon-green)',
              letterSpacing: '0.05em'
            }}>
              [ ruts // SYSTEM CONFIGURATION ]
            </h2>
          </div>
          <button 
            onClick={onClose}
            type="button"
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--text-muted)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              padding: '4px'
            }}
            title="Close"
          >
            <XIcon size={16} />
          </button>
        </div>

        {/* Modal Body */}
        <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '20px', maxHeight: '75vh', overflowY: 'auto' }}>
          {/* Section 1: Ollama Neural Engine */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <h3 style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '0.75rem',
              color: 'var(--neon-cyan)',
              letterSpacing: '0.08em',
              textTransform: 'uppercase'
            }}>
              // NEURAL CORE PARAMETERS
            </h3>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                ACTIVE NEURAL CORE:
              </label>
              <div style={{
                padding: '8px 12px',
                background: 'var(--bg-core)',
                border: '1px solid var(--border-cyber)',
                borderRadius: '6px',
                display: 'flex',
                justifyContent: 'space-between',
                fontFamily: 'var(--font-mono)',
                fontSize: '0.8rem'
              }}>
                <span style={{ color: 'var(--neon-green)', fontWeight: 600 }}>{selectedModel}</span>
                <span style={{ color: 'var(--text-muted)' }}>
                  {models.find(m => m.name === selectedModel)?.parameter_size || '3.2B'}
                </span>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'var(--font-mono)', fontSize: '0.75rem' }}>
                <span style={{ color: 'var(--text-secondary)' }}>TEMPERATURE / STOCHASTICITY:</span>
                <span style={{ color: 'var(--neon-green)', fontWeight: 700 }}>{temperature}</span>
              </div>
              <input 
                type="range" 
                min="0.0" 
                max="1.0" 
                step="0.05"
                value={temperature}
                onChange={(e) => onChangeTemperature(parseFloat(e.target.value))}
                style={{ width: '100%', accentColor: 'var(--neon-green)', cursor: 'pointer' }}
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.68rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                <span>0.0 (Deterministic / Code)</span>
                <span>0.7 (Balanced)</span>
                <span>1.0 (Creative)</span>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                SYSTEM PROMPT INSTRUCTIONS:
              </label>
              <textarea 
                rows="3"
                value={systemPrompt}
                onChange={(e) => onChangeSystemPrompt(e.target.value)}
                placeholder="You are ruts, an elite, hyper-intelligent local AI terminal..."
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  background: 'var(--bg-core)',
                  border: '1px solid var(--border-cyber)',
                  borderRadius: '6px',
                  color: 'var(--text-primary)',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.78rem',
                  outline: 'none',
                  resize: 'vertical'
                }}
              />
            </div>
          </div>

          {/* Section 2: Local Ecosystem Launchers */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', borderTop: '1px solid var(--border-subtle)', paddingTop: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <h3 style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '0.75rem',
                color: 'var(--neon-cyan)',
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                display: 'flex',
                alignItems: 'center',
                gap: '6px'
              }}>
                <RocketIcon size={13} className="text-emerald-400" />
                <span>// LOCAL ECOSYSTEM LAUNCHERS ({SYSTEM_LAUNCHERS.length})</span>
              </h3>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem', color: 'var(--neon-green)' }}>
                ALL ACTIVE
              </span>
            </div>

            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, 1fr)',
              gap: '10px',
              fontFamily: 'var(--font-mono)',
              fontSize: '0.72rem'
            }}>
              {SYSTEM_LAUNCHERS.map(launcher => {
                const Icon = launcher.icon;
                return (
                  <a
                    key={launcher.id}
                    href={launcher.url}
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      padding: '10px 12px',
                      background: 'var(--bg-core)',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: '6px',
                      textDecoration: 'none',
                      color: 'inherit',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '4px',
                      transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)'
                    }}
                    className="settings-launcher-card"
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Icon size={14} className="text-emerald-400" />
                        <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{launcher.name}</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.65rem', color: 'var(--neon-cyan)' }}>
                        <span>:{launcher.port}</span>
                        <ExternalLinkIcon size={10} />
                      </div>
                    </div>
                    <span style={{ color: 'var(--text-muted)', fontSize: '0.66rem', lineHeight: '1.2' }}>
                      {launcher.description}
                    </span>
                  </a>
                );
              })}
            </div>

            {/* DB & Knowledge Stats */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, 1fr)',
              gap: '10px',
              fontFamily: 'var(--font-mono)',
              fontSize: '0.72rem',
              marginTop: '4px'
            }}>
              <div style={{ padding: '8px 12px', background: 'var(--bg-core)', border: '1px solid var(--border-subtle)', borderRadius: '6px' }}>
                <span style={{ color: 'var(--text-muted)', display: 'block' }}>DATABASE NAME</span>
                <span style={{ color: 'var(--neon-green)', fontWeight: 600 }}>ollama_chat_db</span>
              </div>
              <div style={{ padding: '8px 12px', background: 'var(--bg-core)', border: '1px solid var(--border-subtle)', borderRadius: '6px' }}>
                <span style={{ color: 'var(--text-muted)', display: 'block' }}>AI BRAIN DB</span>
                <span style={{ color: 'var(--neon-cyan)', fontWeight: 600 }}>software_ai_brain</span>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div style={{
          padding: '12px 20px',
          borderTop: '1px solid var(--border-subtle)',
          display: 'flex',
          justifyContent: 'flex-end',
          background: 'var(--bg-surface)'
        }}>
          <button 
            onClick={onClose}
            type="button"
            style={{
              padding: '6px 14px',
              background: 'var(--neon-green-subtle)',
              border: '1px solid var(--neon-green)',
              borderRadius: '6px',
              color: 'var(--neon-green)',
              fontFamily: 'var(--font-mono)',
              fontSize: '0.75rem',
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            [ CLOSE CONFIG ]
          </button>
        </div>
      </div>
    </div>
  );
}
