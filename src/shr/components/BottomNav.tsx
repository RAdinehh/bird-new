import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { useSet, MODULE_LABELS } from '../../mod/set/store';

const ICONS: Record<string, string> = {
  dsh: 'M3 11.5 12 3l9 8.5 M5 10v10a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V10',
  dlg: 'M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2 M9 3h6a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z M9 14l2 2 4-4',
  flk: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M3 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2 M16 5a4 4 0 0 1 0 8 M21 21v-2a4 4 0 0 0-3-3.87',
  inc: 'M12 3c-4.2 5-6.2 8.2-6.2 11.5a6.2 6.2 0 0 0 12.4 0C18.2 11.2 16.2 8 12 3z M6.5 13l3.2 2 2.3-2.5 3.8 2',
  egg: 'M12 3a9 9 0 0 0-9 9 9 9 0 0 0 18 0 9 9 0 0 0-9-9z',
  rep: 'M3 3v18h18 M7 14V9 M11 14V5 M15 14v-3 M19 14v-7',
  set: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z',
  whs: 'M21 8v13H3V8 M1 3h22v5H1z M10 12h4',
  fed: 'M12 2v20 M5 8h14 M5 16h14',
  tra: 'M12 2v20 M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6',
  alt: 'M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9 M10.3 21a1.94 1.94 0 0 0 3.4 0',
  arc: 'M21 8v13H3V8 M1 3h22v5H1z',
  cal: 'M8 2v4 M16 2v4 M3 10h18 M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z',
  doc: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z M14 2v6h6',
  brd: 'M12 2v20 M5 8h14 M5 16h14',
  hal: 'M3 3h18v18H3z M3 9h18 M9 21V9',
  ctc: 'M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2 M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M23 21v-2a4 4 0 0 0-3-3.87 M16 3.13a4 4 0 0 1 0 7.75'
};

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
          background: var(--card-solid, #fff);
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
          max-width: 452px;
        }
        html[data-ui="bento"] .pm-bottom-nav-bento-frame {
          border-radius: 25px;
          padding: 1px;
          border-top: none;
          background: color-mix(in srgb, var(--border) 74%, transparent);
          box-shadow: 0 8px 24px -10px rgba(15, 23, 42, 0.16);
        }
        html[data-ui="bento"] .pm-bottom-nav-gradient-track {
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
          -webkit-backdrop-filter: blur(20px) saturate(1.3);
          backdrop-filter: blur(20px) saturate(1.3);
          border-radius: 24px;
          padding: 7px 6px;
          background: linear-gradient(
            180deg,
            color-mix(in srgb, var(--accent) 5%, var(--card-solid, #fff)) 0%,
            var(--card-solid, #fff) 65%
          );
        }
        html[data-ui="bento"].pm-low-power .pm-bottom-nav-bento-frame {
          box-shadow: none;
        }
        html[data-ui="bento"].pm-low-power .pm-bottom-nav-gradient-comet {
          animation: none !important;
          transform: translateX(0%);
          opacity: 0.45;
        }
        @media (prefers-reduced-motion: reduce) {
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
                            color: isActive ? '#ffffff' : 'var(--muted)',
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
