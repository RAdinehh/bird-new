import { t } from '../../shr/domain/dictionary';
import { renderMaybeIcon } from '../../shr/components/OptionIcon';
/**
 * helpers.tsx — helperهای مشترک ماژول dlg
 */
import { SectionTitle } from '../../shr/components/ui';
import type { ReactNode } from 'react';

export function LogSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <SectionTitle first>{title}</SectionTitle>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>{children}</div>
    </>
  );
}

export { SectionTitle } from '../../shr/components/ui';

export { Row } from '../../shr/components/ui';


// ═══════════════════════════════════════════════════════════════
// Form Components — گروه‌بندی جدید
// ═══════════════════════════════════════════════════════════════


interface FormGroupProps {
  id: string;
  icon: string;
  title: string;
  sub?: string;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}

export function FormGroup({ id, icon, title, sub, open, onToggle, children }: FormGroupProps) {
  return (
    <div id={'fg-' + id} style={{
      position: 'relative',
      background: 'var(--card)',
      border: '1px solid ' + (open ? 'var(--accent)' : 'var(--border)'),
      borderRadius: 'var(--r-lg)',
      overflow: 'hidden',
      marginBottom: 8,
      flexShrink: 0,
      scrollMarginTop: 120,
      contain: 'layout paint',
      transition: 'border-color 120ms ease',
    }}>
      <div style={{
        position: 'absolute',
        top: 0, right: 0, bottom: 0,
        width: 4,
        background: open ? 'var(--accent)' : 'var(--accent-border)',
        zIndex: 1,
        transition: 'background var(--dur-base)',
      }} />
      <div
        role="button"
        tabIndex={0}
        aria-expanded={open}
        aria-label={(open ? t('action_close') : 'باز کردن ') + title}
        onClick={onToggle}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onToggle();
          }
        }}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          padding: '12px 18px 12px 16px',
          cursor: 'pointer',
          userSelect: 'none',
          outline: 'none',
        }}
      >
        <div style={{
          width: 42, height: 42,
          borderRadius: 'var(--r-md)',
          background: 'var(--accent-soft)',
          color: 'var(--accent)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 18,
          flexShrink: 0,
        }}>{renderMaybeIcon(icon, 18)}</div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{
            fontSize: 'var(--fs-md)',
            fontWeight: 700,
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            color: open ? 'var(--accent)' : 'var(--text)',
            transition: 'color var(--dur-fast)',
          }}>{title}</div>
          {sub && !open ? (
            <div style={{
              fontSize: 'var(--fs-sm)',
              color: 'var(--muted)',
              marginTop: 3,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}>{sub}</div>
          ) : null}
        </div>
        <svg
          width="16" height="16" viewBox="0 0 24 24" fill="none"
          stroke={open ? 'var(--accent)' : 'var(--dim)'}
          strokeWidth="2.5" strokeLinecap="round"
          style={{
            transform: open ? 'rotate(180deg)' : 'rotate(0)',
            transition: 'transform var(--dur-slow)',
            flexShrink: 0,
          }}
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </div>
      <div
        aria-hidden={!open}
        style={{
          maxHeight: open ? 6000 : 0,
          overflow: 'hidden',
          opacity: open ? 1 : 0,
          transition: 'max-height 350ms cubic-bezier(.16,1,.3,1), opacity 250ms ease',
        }}
      >
        <div style={{
          padding: '0 18px 14px 16px',
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
        }}>
          {children}
        </div>
      </div>
    </div>
  );
}

interface FormSubProps {
  icon?: string;
  title: string;
  children: ReactNode;
}

export function FormSub({ icon, title, children }: FormSubProps) {
  return (
    <div style={{
      borderTop: '1px dashed var(--border)',
      paddingTop: 12,
      marginTop: 2,
    }}>
      <div style={{
        fontSize: 'var(--fs-xs)',
        fontWeight: 700,
        color: 'var(--muted)',
        paddingBottom: 6,
        letterSpacing: '.3px',
        display: 'flex',
        alignItems: 'center',
        gap: 4,
      }}>
        {icon && <span>{renderMaybeIcon(icon, 18)}</span>}
        <span>{title}</span>
      </div>
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
      }}>{children}</div>
    </div>
  );
}

/** اولین FormSub نباید border-top داشته باشه */
export function FormSubFirst({ icon, title, children }: FormSubProps) {
  return (
    <div>
      <div style={{
        fontSize: 'var(--fs-xs)',
        fontWeight: 700,
        color: 'var(--muted)',
        paddingBottom: 6,
        letterSpacing: '.3px',
        display: 'flex',
        alignItems: 'center',
        gap: 4,
      }}>
        {icon && <span>{renderMaybeIcon(icon, 18)}</span>}
        <span>{title}</span>
      </div>
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
      }}>{children}</div>
    </div>
  );
}

interface FormTabsProps {
  tabs: { id: string; label: string; icon?: string }[];
  active: string;
  onChange: (id: string) => void;
}

export function FormTabs({ tabs, active, onChange }: FormTabsProps) {
  return (
    <div style={{
      position: 'sticky',
      top: 0,
      zIndex: 100,
      background: 'var(--card-solid)',
      borderBottom: '1px solid var(--border)',
      padding: '14px 0 8px 0',
      margin: '0 0 12px 0',
      display: 'flex',
      gap: 8,
      contain: 'layout style paint',
    }}>
      {tabs.map(t => (
        <button
          key={t.id}
          type="button"
          onClick={() => onChange(t.id)}
          style={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 5,
            padding: '9px 12px',
            background: active === t.id ? 'var(--accent-soft)' : 'var(--btn-bg)',
            border: '1px solid ' + (active === t.id ? 'var(--accent-border)' : 'var(--border)'),
            borderRadius: 'var(--r-md)',
            fontFamily: 'inherit',
            fontSize: 'var(--fs-sm)',
            fontWeight: active === t.id ? 700 : 600,
            color: active === t.id ? 'var(--accent)' : 'var(--muted)',
            cursor: 'pointer',
            whiteSpace: 'nowrap',
            minWidth: 0,
            transition: 'background 120ms ease, border-color 120ms ease, color 120ms ease',
          }}
        >
          {t.icon && <span>{renderMaybeIcon(t.icon, 16)}</span>}
          <span>{t.label}</span>
        </button>
      ))}
    </div>
  );
}

export { useFormGroups } from './hooks/useFormGroups';
export function LogGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <SectionTitle first>{title}</SectionTitle>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, paddingRight: 4 }}>
        {children}
      </div>
    </>
  );
}

export function LogSubSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <div style={{ fontSize: 'var(--fs-sm)', color: 'var(--text)', fontWeight: 700 }}>{title}</div>
      <div style={{ display: 'flex', flexDirection: 'column' }}>{children}</div>
    </div>
  );
}

export function LogItem({ name, detail, warn }: { name: ReactNode; detail?: ReactNode; warn?: boolean }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 2, padding: '5px 0', borderBottom: '1px dashed var(--border)' }}>
      <span style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: warn ? 'var(--warn)' : 'var(--text)' }}>{name}</span>
      {detail && <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--muted)' }}>{detail}</span>}
    </div>
  );
}
