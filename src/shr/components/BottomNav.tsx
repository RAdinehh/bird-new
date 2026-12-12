import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { useSet, MODULE_LABELS } from '../../mod/set/store';

import { NAV_ICONS as ICONS } from './navIcons';

const PATHS: Record<string, string> = {
  dsh: '/', brd: '/brd', hal: '/hal', ctc: '/ctc', flk: '/flk',
  inc: '/inc', egg: '/egg', dlg: '/dlg', whs: '/whs', fed: '/fed',
  tra: '/tra', rep: '/rep', alt: '/alt', arc: '/arc', set: '/set',
  cal: '/cal', doc: '/doc'
};

const DEFAULT_NAV = ['dsh', 'dlg', 'flk', 'rep', 'set'];

export default function BottomNav() {
  const bottomNav = useSet(s => s.bottomNav);
  const modules = useSet(s => s.modules);
  const [pressed, setPressed] = useState<string | null>(null);
  const [selectedSoft, setSelectedSoft] = useState<string | null>(null);

  const safeNav = Array.isArray(bottomNav) && bottomNav.length === 5
    ? bottomNav
    : DEFAULT_NAV;

  const activeNav = safeNav
    .filter(id => id && id !== '' && PATHS[id] !== undefined && modules[id] !== false)
    .slice(0, 5);

  const finalNav = activeNav.length > 0 ? activeNav : DEFAULT_NAV;

  return (
    <>
      <style>{`
        @keyframes pmNavPressSubtle {
          0%   { transform: scale(1); }
          50%  { transform: scale(0.95); }
          100% { transform: scale(1); }
        }
        @keyframes pmPillSmoothFade {
          0%   { transform: scale(0.97); opacity: 0.25; }
          100% { transform: scale(1); opacity: 1; }
        }
        @keyframes pmLabelSmoothIn {
          0%   { opacity: 0.45; }
          100% { opacity: 1; }
        }
        @keyframes pmNavIconPop {
          0%   { transform: scale(0.86); }
          55%  { transform: scale(1.09); }
          100% { transform: scale(1); }
        }
        @keyframes pmNavIconFloat {
          0%, 100% { transform: translateY(0) scale(1) rotate(0deg); }
          35%      { transform: translateY(-2.5px) scale(1.06) rotate(-2.5deg); }
          70%      { transform: translateY(-1.5px) scale(1.03) rotate(2deg); }
        }
          50%      { transform: translateY(-1.5px); }
        }
        @keyframes pmBorderCometGlide {
          0%   { transform: translateX(-44%); opacity: 0.62; }
          50%  { transform: translateX(44%); opacity: 0.92; }
          100% { transform: translateX(-44%); opacity: 0.62; }
        }
        /* ─── حالت کلاسیک: نوار پایین ساده، چسبیده به کف و بدون افکت بنتو ─── */
        .pm-bottom-nav-wrap {
          position: fixed;
          bottom: 0;
          left: 0;
          right: 0;
          max-width: 480px;
          margin: 0 auto;
          z-index: 20;
          pointer-events: none;
        }
        .pm-bottom-nav-bento-frame {
          position: relative;
          border-radius: 0;
          padding: 0;
          overflow: hidden;
          pointer-events: auto;
          background: transparent;
          border-top: 1px solid var(--border);
        }
        .pm-bottom-nav-gradient-track {
          display: none;
        }
        .pm-bottom-nav-shell {
          position: relative;
          z-index: 1;
          background: var(--card-solid);
          border-radius: 0;
          display: flex;
          padding: 6px 6px calc(6px + env(safe-area-inset-bottom));
          box-shadow: none;
        }

        /* ─── حالت بنتو: نوار شناور کپسولی با قاب و هاله‌ی متحرک ─── */
        html[data-ui="bento"] .pm-bottom-nav-wrap {
          bottom: calc(14px + env(safe-area-inset-bottom));
          left: 14px;
          right: 14px;
          max-width: 448px;
        }
        html[data-ui="bento"] .pm-bottom-nav-wrap::before {
          content: "";
          position: fixed;
          left: 0;
          right: 0;
          bottom: 0;
          height: calc(96px + env(safe-area-inset-bottom));
          background: linear-gradient(180deg, transparent 0%, color-mix(in srgb, var(--bg) 86%, transparent) 72%, var(--bg) 100%);
          pointer-events: none;
          z-index: -1;
        }
        html[data-ui="bento"] .pm-bottom-nav-bento-frame {
          border-radius: 26px;
          padding: 1.5px;
          border-top: none;
          background: rgba(15, 23, 42, 0.14);
          box-shadow:
            0 6px 16px -4px rgba(15, 23, 42, 0.14),
            0 18px 38px -8px rgba(15, 23, 42, 0.24);
        }
        html[data-ui="bento"][data-theme="dark"] .pm-bottom-nav-bento-frame,
        html[data-theme="dark"] .pm-bottom-nav-bento-frame {
          background: rgba(255, 255, 255, 0.18);
          box-shadow:
            0 6px 18px -4px rgba(0, 0, 0, 0.52),
            0 20px 42px -8px rgba(0, 0, 0, 0.80);
        }
        html[data-ui="bento"] .pm-bottom-nav-gradient-track {
          contain: layout paint;
          display: block;
          position: absolute;
          inset: 0;
          border-radius: inherit;
          overflow: hidden;
          pointer-events: none;
        }
        html[data-ui="bento"] .pm-bottom-nav-gradient-comet {
          position: absolute;
          top: -50%;
          bottom: -50%;
          left: -35%;
          right: -35%;
          background: linear-gradient(
            90deg,
            transparent 0%,
            transparent 23%,
            color-mix(in srgb, var(--accent-soft) 68%, transparent) 34%,
            color-mix(in srgb, var(--accent) 26%, var(--accent-soft) 74%) 46%,
            color-mix(in srgb, var(--accent) 32%, white 18%) 50%,
            color-mix(in srgb, var(--accent) 26%, var(--accent-soft) 74%) 54%,
            color-mix(in srgb, var(--accent-soft) 68%, transparent) 66%,
            transparent 77%,
            transparent 100%
          );
          animation: pmBorderCometGlide 9.5s ease-in-out infinite;
          pointer-events: none;
        }
        html[data-ui="bento"] .pm-bottom-nav-shell {
          -webkit-backdrop-filter: blur(10px) saturate(1.25);
          backdrop-filter: blur(10px) saturate(1.25);
          border-radius: 24.5px;
          min-height: 62px;
          padding: 8px 8px;
          background: var(--card-solid);
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.65);
        }
        html[data-ui="bento"][data-theme="dark"] .pm-bottom-nav-shell,
        html[data-theme="dark"] .pm-bottom-nav-shell {
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08);
        }
        html[data-ui="bento"].pm-low-power .pm-bottom-nav-bento-frame {
          box-shadow: none;
        }
        html[data-ui="bento"].pm-low-power .pm-bottom-nav-gradient-comet {
          animation: none !important;
          transform: translateX(0%);
          opacity: 0.45;
        }
        .pm-bottom-nav-shell a[aria-current="page"] svg {
          animation:
            pmNavIconPop 320ms cubic-bezier(0.34, 1.56, 0.64, 1) 1,
            pmNavIconFloat 2.6s ease-in-out 340ms infinite;
          will-change: transform;
        }
        html[data-ui="bento"].pm-low-power .pm-bottom-nav-shell a[aria-current="page"] svg {
          animation: none !important;
        }
        @media (prefers-reduced-motion: reduce) {
          .pm-bottom-nav-shell a[aria-current="page"] svg {
            animation: none !important;
          }
          html[data-ui="bento"] .pm-bottom-nav-gradient-comet {
            animation: none !important;
            transform: translateX(0%);
            opacity: 0.45;
          }
        }
      `}</style>

      <div className="pm-bottom-nav-wrap">
        <div className="pm-bottom-nav-bento-frame">
          <div className="pm-bottom-nav-gradient-track" aria-hidden="true">
            <span className="pm-bottom-nav-gradient-comet" />
          </div>
          <nav className="pm-bottom-nav-shell" aria-label="ناوبری اصلی">
            {finalNav.map((id) => {
              const path = PATHS[id] || '/';
              const label = (MODULE_LABELS[id] && MODULE_LABELS[id].name) || id;
              const icon = ICONS[id] || ICONS.dsh;
              const isPressed = pressed === id;
              const isSoftSelected = selectedSoft === id;

              return (
                <NavLink
                  key={id}
                  to={path}
                  end={path === '/'}
                  onClick={() => {
                    setPressed(id);
                    setSelectedSoft(id);
                    setTimeout(() => setPressed(null), 150);
                    setTimeout(() => {
                      setSelectedSoft(prev => (prev === id ? null : prev));
                    }, 220);
                  }}
                  style={{
                    flex: 1,
                    textDecoration: 'none',
                    WebkitTapHighlightColor: 'transparent',
                    position: 'relative',
                    minWidth: 0
                  }}
                >
                  {({ isActive }) => (
                    <div style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 2,
                      padding: '2px 0',
                      cursor: 'pointer'
                    }}>
                      {/* Pill / Icon container */}
                      <div style={{
                        position: 'relative',
                        width: 60,
                        height: 32,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}>
                        {/* قرص انتخاب‌شده با ظاهر شدن نرم و بدون پرش */}
                        {isActive ? (
                          <div
                            style={{
                              position: 'absolute',
                              inset: 0,
                              borderRadius: 16,
                              background: 'linear-gradient(135deg, color-mix(in srgb, var(--accent) 88%, white 12%) 0%, var(--accent) 55%, color-mix(in srgb, var(--accent) 78%, black 22%) 100%)',
                              border: '1px solid color-mix(in srgb, var(--accent) 30%, transparent)',
                              boxShadow: 'none',
                              animation: isSoftSelected
                                ? 'pmPillSmoothFade 180ms ease-out'
                                : 'none'
                            }}
                          />
                        ) : null}

                        {/* آیکون */}
                        <svg
                          width="22"
                          height="22"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={isActive ? 2.35 : 1.9}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          style={{
                            position: 'relative',
                            zIndex: 1,
                            color: isActive ? 'var(--on-solid)' : 'var(--muted)',
                            animation: isPressed ? 'pmNavPressSubtle 140ms ease-out' : 'none',
                            transition: 'color 180ms ease, stroke-width 180ms ease',
                            filter: 'none',
                            boxShadow: 'none'
                          }}
                        >
                          {icon.split(' M').map((seg, i) => (
                            <path key={i} d={(i === 0 ? '' : 'M') + seg} />
                          ))}
                        </svg>
                      </div>

                      {/* متن */}
                      <span style={{
                        fontSize: isActive ? 'calc(var(--fs-xs) + 0.5px)' : 'var(--fs-xs)',
                        fontWeight: isActive ? 800 : 500,
                        color: isActive ? 'var(--accent)' : 'var(--muted)',
                        letterSpacing: isActive ? '-.2px' : '0',
                        transition: 'background 180ms ease, border-color 180ms ease, color 180ms ease',
                        lineHeight: 1,
                        animation: isSoftSelected ? 'pmLabelSmoothIn 180ms ease-out' : 'none',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        maxWidth: '100%'
                      }}>
                        {label}
                      </span>
                    </div>
                  )}
                </NavLink>
              );
            })}
          </nav>
        </div>
      </div>
    </>
  );
}
