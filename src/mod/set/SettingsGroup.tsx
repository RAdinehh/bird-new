import { OptionIcon } from '../../shr/components/OptionIcon';
import { normalizeIconKey } from '../../shr/icons/AppIcons';
import { useEffect, useState, type ReactNode } from 'react';
import { HelpIcon } from '../../shr/components/ui/HelpIcon';
import { UI_TOKENS } from '../../shr/ui/uiTokens';

interface Props {
  icon: ReactNode;
  title: string;
  subtitle?: string;
  help?: string;
  defaultOpen?: boolean;
  /** اگه ست بشه، فقط یکی از گروه‌های هم‌نام می‌تونه باز باشه */
  exclusiveGroup?: string;
  /** اگه false، از localStorage نمی‌خونه و ذخیره نمی‌کنه */
  persist?: boolean;
  children: ReactNode;
  tone?: 'accent' | 'warn' | 'info' | 'purple' | 'danger';
}

export default function SettingsGroup({
  icon,
  title,
  subtitle,
  help,
  defaultOpen = false,
  exclusiveGroup,
  persist = true,
  children,
  tone = 'accent'
}: Props) {
    const STORAGE_KEY = 'pm-set-group-v3-' + title;
  const [open, setOpen] = useState(() => {
    if (!persist) return defaultOpen;
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved !== null) return saved === '1';
    } catch {}
    return defaultOpen;
  });

  // اگه توی گروه exclusive هستیم، به رویداد بستن گوش بده
  useEffect(() => {
    if (!exclusiveGroup) return;
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail?.group === exclusiveGroup && detail?.title !== title) {
        setOpen(false);
      }
    };
    window.addEventListener('pm-exclusive-close', handler);
    return () => window.removeEventListener('pm-exclusive-close', handler);
  }, [exclusiveGroup, title]);

  const toggle = () => {
    const next = !open;
    setOpen(next);
    if (persist) try { localStorage.setItem(STORAGE_KEY, next ? '1' : '0'); } catch {}
    if (next && exclusiveGroup) {
      window.dispatchEvent(new CustomEvent('pm-exclusive-close', {
        detail: { group: exclusiveGroup, title }
      }));
    }
  };

  const color = 'var(--' + tone + ')';
  const soft = 'var(--' + tone + '-soft)';
  const border = 'var(--' + tone + '-border)';

  return (
    <div className="pm-ui-settings-group" data-open={open ? "true" : "false"} style={{
      background: 'var(--card)',
      border: '1px solid ' + (open ? border : 'var(--border)'),
      borderRadius: 'var(--r-lg)',
      overflow: 'hidden',
      transition: 'border-color .2s'
    }}>
      <div role="button" tabIndex={0}
        onClick={toggle}
        style={{
          padding: '10px 10px',
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          cursor: 'pointer',
          background: open ? soft : 'transparent',
          transition: 'background .2s'
        }}
      >
        <div style={{
          width: 32, height: 32,
          borderRadius: 'var(--r-md)',
          background: open ? 'var(--card-solid)' : soft,
          border: '1px solid ' + (open ? border : 'transparent'),
          color: color,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 'var(--fs-md)',
          flexShrink: 0
        }}>{typeof icon === 'string' ? <OptionIcon icon={normalizeIconKey(icon)} prefer="svg" size={UI_TOKENS.icon.fieldControl} moduleId="set" /> : icon}</div>

        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{
            fontSize: 'var(--fs-base)',
            fontWeight: 700,
            color: open ? color : 'var(--text)'
          }}>{title}{help && <HelpIcon text={help} />}</div>
          {subtitle && !open ? (
            <div style={{
              fontSize: 'var(--fs-xs)',
              color: 'var(--muted)',
              marginTop: 2,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis'
            }}>{subtitle}</div>
          ) : null}
        </div>

        <svg
          width="16" height="16" viewBox="0 0 24 24"
          fill="none"
          stroke={open ? color : 'var(--dim)'}
          strokeWidth="2.5"
          strokeLinecap="round"
          style={{
            transform: open ? 'rotate(180deg)' : 'rotate(0)',
            transition: 'transform .25s',
            flexShrink: 0
          }}
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </div>

      <div style={{
        display: 'grid',
        gridTemplateRows: open ? '1fr' : '0fr',
        transition: 'grid-template-rows 250ms cubic-bezier(.16,1,.3,1)',
      }}>
        <div style={{ overflow: 'hidden' }}>
          <div style={{
            padding: '8px 8px 10px',
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--sp-3)',
            borderTop: '1px dashed var(--border)'
          }}>
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
