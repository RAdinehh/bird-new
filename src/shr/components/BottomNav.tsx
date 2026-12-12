import { useState, useEffect } from 'react';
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
  const [cometPattern, setCometPattern] = useState<number>(() => Math.floor(Math.random() * 4));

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
        @keyframes pmSelectedIconGentle {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          33%      { transform: translateY(-1.2px) rotate(-1.5deg); }
          66%      { transform: translateY(-0.6px) rotate(1.5deg); }
        }
                        @keyframes pmSelectedPillIdle {
          0%, 100% { box-shadow: 0 0 0 0 color-mix(in srgb, var(--accent) 0%, transparent); }
          50%      { box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent) 24%, transparent); }
        }
        @keyframes pmActiveIconIdle {
          0%, 100% { transform: translate3d(0, 0, 0) rotate(0deg) scale(1); }
          32%      { transform: translate3d(0, -2px, 0) rotate(-4.5deg) scale(1.045); }
          68%      { transform: translate3d(0, -1px, 0) rotate(4.5deg) scale(1.04); }
        }
        @keyframes pmNavIconFloat {
          0%, 100% { transform: translateY(0) scale(1) rotate(0deg); }
          35%      { transform: translateY(-2.5px) scale(1.06) rotate(-2.5deg); }
          70%      { transform: translateY(-1.5px) scale(1.03) rotate(2deg); }
        }
        @keyframes pmActiveTabBreath {
          0%, 100% { transform: scale(1); box-shadow: 0 0 0 0 color-mix(in srgb, var(--accent) 24%, transparent); }
          50%      { transform: scale(1.03); box-shadow: 0 0 10px 1px color-mix(in srgb, var(--accent) 34%, transparent); }
        }
                @keyframes pmSelectedIconBackdrop {
          0%, 100% { transform: scale(0.90) rotate(-6deg); opacity: 0.35; }
          50%      { transform: scale(1.16) rotate(6deg); opacity: 0.84; }
        }
        @keyframes pmCometMeetLeft {
          0%   { transform: translateX(-46%); opacity: 0.25; }
          46%  { transform: translateX(-2%);  opacity: 0.92; }
          56%  { transform: translateX(0%);   opacity: 0.96; }
          86%  { transform: translateX(-26%); opacity: 0.24; }
          100% { transform: translateX(-46%); opacity: 0.25; }
        }
        @keyframes pmCometMeetRight {
          0%   { transform: translateX(46%);  opacity: 0.25; }
          46%  { transform: translateX(2%);   opacity: 0.92; }
          56%  { transform: translateX(0%);   opacity: 0.96; }
          86%  { transform: translateX(26%);  opacity: 0.24; }
          100% { transform: translateX(46%);  opacity: 0.25; }
        }
        @keyframes pmCometLeftward {
          0%   { transform: translateX(36%);  opacity: 0.48; }
          55%  { transform: translateX(-44%); opacity: 0.85; }
          100% { transform: translateX(36%);  opacity: 0.48; }
        }
        @keyframes pmBorderCometGlide {
          0%   { transform: translateX(-38%); opacity: 0.52; }
          28%  { transform: translateX(14%);  opacity: 0.72; }
          63%  { transform: translateX(38%);  opacity: 0.58; }
          100% { transform: translateX(-38%); opacity: 0.52; }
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
            transparent 26%,
            color-mix(in srgb, var(--accent) 30%, transparent) 37%,
            color-mix(in srgb, var(--accent) 56%, rgba(255, 255, 255, 0.20)) 47%,
            color-mix(in srgb, rgba(255, 255, 255, 0.48) 56%, var(--accent) 44%) 50%,
            color-mix(in srgb, var(--accent) 56%, rgba(255, 255, 255, 0.20)) 53%,
            color-mix(in srgb, var(--accent) 30%, transparent) 63%,
            transparent 74%,
            transparent 100%
          );
          animation: pmBorderCometGlide 13s cubic-bezier(0.37, 0, 0.63, 1) infinite;
          will-change: transform, opacity;
          pointer-events: none;
        }
        html[data-ui="bento"][data-theme="dark"] .pm-bottom-nav-gradient-comet,
        html[data-theme="dark"] .pm-bottom-nav-gradient-comet {
          background: linear-gradient(
            90deg,
            transparent 0%,
            transparent 26%,
            color-mix(in srgb, var(--accent) 28%, transparent) 37%,
            color-mix(in srgb, var(--accent) 48%, rgba(255, 255, 255, 0.14)) 47%,
            color-mix(in srgb, rgba(255, 255, 255, 0.34) 52%, var(--accent) 48%) 50%,
            color-mix(in srgb, var(--accent) 48%, rgba(255, 255, 255, 0.14)) 53%,
            color-mix(in srgb, var(--accent) 28%, transparent) 63%,
            transparent 74%,
            transparent 100%
          );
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
            pmActiveIconIdle 3.8s ease-in-out 240ms infinite;
          transform-origin: center;
          will-change: transform;
        }

        html[data-ui="bento"].pm-low-power .pm-bottom-nav-shell a[aria-current="page"] svg,
        html.pm-no-anim .pm-bottom-nav-shell a[aria-current="page"] svg,
        html.pm-no-anim .pm-bottom-nav-gradient-comet {
          animation: none !important;
        }
        .pm-bottom-nav-shell a[aria-current="page"] [data-nav-pill="true"] {
          animation: pmActiveTabBreath 3.2s ease-in-out infinite;
        }
        html[data-ui="bento"].pm-low-power .pm-bottom-nav-shell a[aria-current="page"] [data-nav-pill="true"],
        html.pm-no-anim .pm-bottom-nav-shell a[aria-current="page"] [data-nav-pill="true"] {
          animation: none !important;
          filter: none !important;
          box-shadow: none !important;
        }

        html[data-ui="bento"] .pm-bottom-nav-gradient-track::after {
          content: "";
          position: absolute;
          top: -50%;
          bottom: -50%;
          left: -35%;
          right: -35%;
          opacity: 0;
          pointer-events: none;
          background: linear-gradient(
            90deg,
            transparent 0%,
            transparent 31%,
            color-mix(in srgb, var(--accent) 26%, transparent) 42%,
            color-mix(in srgb, rgba(255, 255, 255, 0.42) 55%, var(--accent) 45%) 50%,
            color-mix(in srgb, var(--accent) 26%, transparent) 58%,
            transparent 69%,
            transparent 100%
          );
        }
        html[data-ui="bento"] .pm-bottom-nav-bento-frame[data-comet-pattern="0"] .pm-bottom-nav-gradient-comet {
          animation: pmCometMeetRight 9.5s ease-in-out infinite;
        }
        html[data-ui="bento"] .pm-bottom-nav-bento-frame[data-comet-pattern="0"] .pm-bottom-nav-gradient-track::after {
          animation: pmCometMeetLeft 9.5s ease-in-out infinite;
        }
        html[data-ui="bento"] .pm-bottom-nav-bento-frame[data-comet-pattern="1"] .pm-bottom-nav-gradient-comet {
          animation: pmBorderCometGlide 10.5s ease-in-out infinite;
        }
        html[data-ui="bento"] .pm-bottom-nav-bento-frame[data-comet-pattern="1"] .pm-bottom-nav-gradient-track::after {
          animation: pmBorderCometGlide 10.5s ease-in-out -2.4s infinite;
          opacity: 0.52;
        }
        html[data-ui="bento"] .pm-bottom-nav-bento-frame[data-comet-pattern="2"] .pm-bottom-nav-gradient-comet {
          animation: pmCometLeftward 9s ease-in-out infinite;
        }
        html[data-ui="bento"] .pm-bottom-nav-bento-frame[data-comet-pattern="3"] .pm-bottom-nav-gradient-comet {
          animation: pmBorderCometGlide 11.5s cubic-bezier(0.37, 0, 0.63, 1) -3s infinite;
        }
        .pm-bottom-nav-shell a[aria-current="page"] [data-nav-icon-backdrop="true"] {
          animation: pmSelectedIconBackdrop 4.2s ease-in-out infinite;
        }
        html[data-ui="bento"].pm-low-power .pm-bottom-nav-gradient-track::after,
        html.pm-no-anim .pm-bottom-nav-gradient-track::after,
        html[data-ui="bento"].pm-low-power .pm-bottom-nav-shell a[aria-current="page"] [data-nav-icon-backdrop="true"],
        html.pm-no-anim .pm-bottom-nav-shell a[aria-current="page"] [data-nav-icon-backdrop="true"] {
          animation: none !important;
          opacity: 0;
        }
        @media (prefers-reduced-motion: reduce) {
          .pm-bottom-nav-gradient-track::after,
          .pm-bottom-nav-shell a[aria-current="page"] [data-nav-icon-backdrop="true"] {
            animation: none !important;
            opacity: 0;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .pm-bottom-nav-shell a[aria-current="page"] svg,
          .pm-bottom-nav-shell a[aria-current="page"] [data-nav-pill="true"] {
            animation: none !important;
            filter: none !important;
          }
          html[data-ui="bento"] .pm-bottom-nav-gradient-comet {
            animation: none !important;
            transform: translateX(0%);
            opacity: 0.45;
          }
        }
      `}</style>

      <div className="pm-bottom-nav-wrap">
        <div className="pm-bottom-nav-bento-frame" data-comet-pattern={String(cometPattern)}>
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
                    setCometPattern((prev) => (prev + Math.floor(Math.random() * 3) + 1) % 4);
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
                            data-nav-pill="true"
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
                            animation: isPressed ? 'pmNavPressSubtle 140ms ease-out' : undefined,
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
