import React, { useState, useRef, useEffect } from 'react';
import { 
  DatabaseIcon, 
  CodeIcon, 
  CpuIcon, 
  SparklesIcon, 
  ExternalLinkIcon, 
  RocketIcon, 
  ChevronDownIcon,
  ActivityIcon,
  ZapIcon
} from './Icons.jsx';

export const SYSTEM_LAUNCHERS = [
  {
    id: 'fastapi-docs',
    name: 'API Docs',
    badge: 'API: 8088',
    shortBadge: 'API',
    port: '8088',
    category: 'FASTAPI',
    url: 'http://localhost:8088/docs',
    fallbackUrl: 'http://localhost:8088/redoc',
    description: 'Interactive Swagger UI, REST endpoint schemas & API testing',
    accent: 'cyan',
    icon: CodeIcon,
  },
  {
    id: 'ollama-core',
    name: 'Ollama Core',
    badge: 'LLM: 11434',
    shortBadge: 'LLM',
    port: '11434',
    category: 'NEURAL CORE',
    url: 'http://localhost:11434',
    fallbackUrl: 'http://localhost:11434/api/tags',
    description: 'Local neural inference server status, active models & API tags',
    accent: 'emerald',
    icon: CpuIcon,
  },
  {
    id: 'wall-dec',
    name: 'Wall-Dec Studio',
    badge: 'APP: 5173',
    shortBadge: 'STUDIO',
    port: '5173',
    category: 'DESIGN AI',
    url: 'http://localhost:5173',
    fallbackUrl: 'http://localhost/wall-dec',
    description: 'Wall Decor companion generative studio & layout visualizer',
    accent: 'purple',
    icon: SparklesIcon,
  }
];

export default function LaunchersDock({ variant = 'header', className = '' }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [hoveredLauncher, setHoveredLauncher] = useState(null);
  const menuRef = useRef(null);

  // Close popup menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMobileMenuOpen(false);
      }
    };
    if (mobileMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [mobileMenuOpen]);

  // Close on Escape
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    if (mobileMenuOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileMenuOpen]);

  /* -------------------------------------------------------------
     VARIANT: WELCOME SCREEN QUICK LAUNCH DOCK
     ------------------------------------------------------------- */
  if (variant === 'welcome') {
    return (
      <div className={`welcome-launchers-dock ${className}`}>
        <div className="welcome-launchers-header">
          <div className="flex items-center gap-2">
            <RocketIcon size={14} className="text-emerald-400" />
            <span className="welcome-launchers-label">// QUICK ECOSYSTEM LAUNCHERS</span>
          </div>
          <span className="welcome-launchers-count">{SYSTEM_LAUNCHERS.length} ACTIVE SERVICES</span>
        </div>

        <div className="welcome-launchers-grid">
          {SYSTEM_LAUNCHERS.map((launcher, index) => {
            const Icon = launcher.icon;
            return (
              <a
                key={launcher.id}
                href={launcher.url}
                target="_blank"
                rel="noreferrer"
                className={`welcome-launcher-card launcher-${launcher.accent}`}
                style={{ animationDelay: `${index * 60}ms` }}
                title={launcher.description}
              >
                <div className="launcher-card-top">
                  <div className={`launcher-icon-box ${launcher.accent}`}>
                    <Icon size={18} />
                  </div>
                  <div className="launcher-port-pill">
                    <span className="launcher-dot" />
                    <span>:{launcher.port}</span>
                  </div>
                </div>

                <div className="launcher-card-body">
                  <div className="launcher-card-title-row">
                    <span className="launcher-card-name">{launcher.name}</span>
                    <ExternalLinkIcon size={12} className="launcher-arrow" />
                  </div>
                  <p className="launcher-card-desc">{launcher.description}</p>
                </div>
              </a>
            );
          })}
        </div>
      </div>
    );
  }

  /* -------------------------------------------------------------
     VARIANT: SIDEBAR SECTION
     ------------------------------------------------------------- */
  if (variant === 'sidebar') {
    return (
      <div className={`sidebar-launchers-section ${className}`}>
        <div className="sidebar-section-title">
          <div className="flex items-center gap-1.5">
            <RocketIcon size={12} className="text-emerald-400" />
            <span>[ SYSTEM LAUNCHPAD ]</span>
          </div>
          <span className="text-[10px] text-emerald-400 font-mono font-bold">{SYSTEM_LAUNCHERS.length} ONLINE</span>
        </div>

        <div className="sidebar-launchers-list">
          {SYSTEM_LAUNCHERS.map((launcher) => {
            const Icon = launcher.icon;
            return (
              <a
                key={launcher.id}
                href={launcher.url}
                target="_blank"
                rel="noreferrer"
                className={`sidebar-launcher-item launcher-${launcher.accent}`}
                title={launcher.description}
              >
                <div className="flex items-center gap-2 overflow-hidden">
                  <div className={`sidebar-launcher-icon ${launcher.accent}`}>
                    <Icon size={13} />
                  </div>
                  <div className="truncate">
                    <div className="sidebar-launcher-name">{launcher.name}</div>
                    <div className="sidebar-launcher-cat">{launcher.category}</div>
                  </div>
                </div>
                <div className="sidebar-launcher-port">
                  <span>:{launcher.port}</span>
                  <ExternalLinkIcon size={10} className="sidebar-launcher-arrow" />
                </div>
              </a>
            );
          })}
        </div>
      </div>
    );
  }

  /* -------------------------------------------------------------
     VARIANT: HEADER (DEFAULT)
     Very responsive with animated desktop pills, compact mode & mobile dropdown
     ------------------------------------------------------------- */
  return (
    <div className={`launchers-dock-container ${className}`} ref={menuRef}>
      {/* Desktop & Tablet Launchers Row */}
      <div className="launchers-group-desktop">
        {SYSTEM_LAUNCHERS.map((launcher) => {
          const Icon = launcher.icon;
          const isHovered = hoveredLauncher === launcher.id;

          return (
            <div
              key={launcher.id}
              className="launcher-pill-wrapper"
              onMouseEnter={() => setHoveredLauncher(launcher.id)}
              onMouseLeave={() => setHoveredLauncher(null)}
            >
              <a
                href={launcher.url}
                target="_blank"
                rel="noreferrer"
                className={`cyber-launcher-pill launcher-${launcher.accent}`}
                aria-label={`Open ${launcher.name}`}
              >
                <span className="launcher-indicator" />
                <Icon size={13} className="launcher-icon-anim" />
                <span className="launcher-full-name">{launcher.name}</span>
                <span className="launcher-compact-name">{launcher.shortBadge}</span>
                <span className="launcher-port-tag">:{launcher.port}</span>
                <ExternalLinkIcon size={11} className="launcher-arrow-anim" />
              </a>

              {/* User-friendly Floating Tooltip with Smooth Transition */}
              <div className={`launcher-tooltip ${isHovered ? 'visible' : ''}`}>
                <div className="launcher-tooltip-header">
                  <span className={`launcher-tooltip-cat ${launcher.accent}`}>
                    {launcher.category}
                  </span>
                  <span className="launcher-tooltip-port">PORT :{launcher.port}</span>
                </div>
                <div className="launcher-tooltip-title">{launcher.name}</div>
                <div className="launcher-tooltip-desc">{launcher.description}</div>
                <div className="launcher-tooltip-url">{launcher.url}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Mobile Responsive Trigger Button */}
      <div className="launchers-group-mobile">
        <button
          type="button"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className={`cyber-launcher-pill mobile-trigger ${mobileMenuOpen ? 'active' : ''}`}
          title="Open System Launchers Dock"
        >
          <RocketIcon size={13} className="text-emerald-400 animate-pulse" />
          <span className="font-mono text-xs font-bold">[ LAUNCHERS ]</span>
          <span className="mobile-badge-count">{SYSTEM_LAUNCHERS.length}</span>
          <ChevronDownIcon 
            size={12} 
            className={`transition-transform duration-300 ${mobileMenuOpen ? 'rotate-180' : ''}`} 
          />
        </button>

        {/* Mobile Dropdown Drawer with Smooth Transition */}
        {mobileMenuOpen && (
          <div className="launchers-mobile-dropdown">
            <div className="launchers-dropdown-header">
              <div className="flex items-center gap-2">
                <RocketIcon size={14} className="text-emerald-400" />
                <span className="font-mono text-xs font-bold text-emerald-400">// SYSTEM LAUNCHPAD</span>
              </div>
              <span className="text-[10px] font-mono text-neutral-400">{SYSTEM_LAUNCHERS.length} APPS READY</span>
            </div>

            <div className="launchers-dropdown-list">
              {SYSTEM_LAUNCHERS.map((launcher) => {
                const Icon = launcher.icon;
                return (
                  <a
                    key={launcher.id}
                    href={launcher.url}
                    target="_blank"
                    rel="noreferrer"
                    onClick={() => setMobileMenuOpen(false)}
                    className={`launchers-dropdown-item launcher-${launcher.accent}`}
                  >
                    <div className="flex items-center gap-2.5">
                      <div className={`dropdown-item-icon ${launcher.accent}`}>
                        <Icon size={15} />
                      </div>
                      <div>
                        <div className="dropdown-item-name">{launcher.name}</div>
                        <div className="dropdown-item-desc">{launcher.description}</div>
                      </div>
                    </div>
                    <div className="dropdown-item-right">
                      <span className="dropdown-port-pill">:{launcher.port}</span>
                      <ExternalLinkIcon size={12} className="text-neutral-400" />
                    </div>
                  </a>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
