import { t } from '../domain/dictionary';
import { AppIcon, type AppIconKey } from '../icons/AppIcons';
import { useEffect, useRef, useCallback, useState } from 'react';
import { useDialog, type DialogType } from '../../cor/store/dialog';
import { Btn } from './ui';
import { useSet } from '../../mod/set/store';
import { playBeep, vibrate } from '../../shr/utils/audio';
import { UI_TOKENS } from '../ui/uiTokens';

function resolveDialogIcon(config?: { type?: DialogType; title?: string } | null): AppIconKey {
  const tType = config?.type || 'info';
  const title = config?.title || '';
  if (title.includes(t('action_archive'))) return 'archive_box';
  if (title.includes(t('action_delete')) || title.includes(t('action_delete'))) return 'alert_critical';
  return TYPE_CONFIG[tType]?.icon || 'alert_info';
}

const TYPE_CONFIG: Record<DialogType, { icon: AppIconKey; color: string }> = {
  alert: { icon: 'alert_important', color: 'warn' },
  confirm: { icon: 'status_active', color: 'accent' },
  success: { icon: 'status_active', color: 'accent' },
  error: { icon: 'alert_critical', color: 'danger' },
  danger: { icon: 'alert_critical', color: 'danger' },
  info: { icon: 'alert_info', color: 'info' },
};

function useNoAnim() {
  const lowPower = useSet((st: any) => st.lowPowerMode);
  const [prefersReduced, setPrefersReduced] = useState(false);
  useEffect(() => {
    try {
      const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
      setPrefersReduced(mq.matches);
      const handler = (e: MediaQueryListEvent) => setPrefersReduced(e.matches);
      mq.addEventListener('change', handler);
      return () => mq.removeEventListener('change', handler);
    } catch {
      /* silent */
    }
  }, []);
  return !!(lowPower || prefersReduced);
}



/** چک ساعت سکوت */
function isQuietHour(): boolean {
  try {
    const s = useSet.getState();
    if (!s.quietHours?.enabled) return false;
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const current = `${hh}:${mm}`;
    const from = s.quietHours.from || '22:00';
    const to = s.quietHours.to || '07:00';
    // اگه from > to (مثل 22 تا 7)
    if (from > to) {
      return current >= from || current <= to;
    }
    return current >= from && current <= to;
  } catch {
    return false;
  }
}

const toFaDigits = (str: string) =>
  str.replace(/[0-9]/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]);

const stripEmojis = (str: string) =>
  str.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\uFE0F\u200D]/gu, "");

const formatDialogText = (raw?: string) => {
  if (!raw) return "";
  return raw
    .split("\n")
    .map((line) => {
      let out = stripEmojis(line).replace(/\s{2,}/g, " ").trim();
      out = out.replace(/\.+(?=\s*$)/, "");
      return toFaDigits(out);
    })
    .join("\n");
};

export default function DialogHost() {
  const { open, config, close } = useDialog();
  const noAnim = useNoAnim();
  const [inputValue, setInputValue] = useState('');

  // sync ورودی با config
  useEffect(() => {
    if (open && config?.input) {
      setInputValue(config.input.defaultValue || '');
    }
  }, [open, config]);

  const modalRef = useRef<HTMLDivElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);
  const confirmBtnId = useRef('dialog-confirm-' + Math.random().toString(36).slice(2, 9));
  const titleId = useRef('dialog-title-' + Math.random().toString(36).slice(2, 9));
  const messageId = useRef('dialog-msg-' + Math.random().toString(36).slice(2, 9));

  const handleConfirm = useCallback(() => {
    try {
      if (config?.input?.required && !inputValue.trim()) return;
      config?.onConfirm?.(config?.input ? inputValue : undefined);
    } catch {
      /* silent */
    }
    close();
  }, [config, close, inputValue]);

  const handleCancel = useCallback(() => {
    try {
      config?.onCancel?.();
    } catch {
      /* silent */
    }
    close();
  }, [config, close]);

  // Focus + Esc + scroll lock
  useEffect(() => {
    if (!open) return;

    previousFocus.current = document.activeElement as HTMLElement;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        handleCancel();
      }
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';

    setTimeout(() => {
      // برای danger، focus روی cancel (امن‌ترین)
      if (type === 'danger' || type === 'confirm') {
        const cancelBtn = modalRef.current?.querySelector('button:not([id])') as HTMLElement;
        if (cancelBtn) { cancelBtn.focus(); return; }
      }
      const btn = document.getElementById(confirmBtnId.current);
      btn?.focus();
    }, 100);

    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
      try {
        previousFocus.current?.focus();
      } catch {
        /* silent */
      }
    };
  }, [open, handleCancel]);

  // Focus trap
  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key !== 'Tab') return;
    const focusables = modalRef.current?.querySelectorAll(
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    );
    if (!focusables || focusables.length === 0) return;

    const first = focusables[0] as HTMLElement;
    const last = focusables[focusables.length - 1] as HTMLElement;
    const active = document.activeElement;

    if (e.shiftKey) {
      if (active === first) {
        e.preventDefault();
        last.focus();
      }
    } else {
      if (active === last) {
        e.preventDefault();
        first.focus();
      }
    }
  }, []);

  // صدای بوق + لرزش هنگام باز شدن دیالوگ
  useEffect(() => {
    if (!open || !config) return;
    try {
      const s = useSet.getState();
      if (s.channels?.sound !== false) playBeep(config.type);
      if (s.channels?.vibration !== false) vibrate(config.type);
    } catch {}
  }, [open, config?.type]);

  if (!open || !config) return null;

  // چک کانال in-app
  try {
    const s = useSet.getState();
    if (s.channels && s.channels.inApp === false) return null;
    if (isQuietHour() && (config.type === 'info' || config.type === 'success')) {
      return null; // ساعات سکوت فقط info/success رو بلاک می‌کنه
    }
  } catch {}

  const type: DialogType = config.type || 'info';
  const cfg = TYPE_CONFIG[type] || TYPE_CONFIG.info;

  const color = `var(--${cfg.color})`;
  const soft = `var(--${cfg.color}-soft)`;

  const isConfirm = type === 'confirm' || type === 'danger';

  return (
    <div
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          handleCancel();
        }
      }}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'var(--overlay)',
        zIndex: 50000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
    >
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId.current}
        aria-describedby={config.message ? messageId.current : undefined}
        onKeyDown={handleKeyDown}
        style={{
          background: 'var(--card-solid)',
          borderRadius: 'var(--r-2xl)',
          width: '100%',
          maxWidth: 320,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          padding: '20px',
          gap: 10,
          animation: noAnim
            ? 'none'
            : 'pmScaleIn var(--dur-enter) var(--ease-out)',
          boxShadow: 'var(--shadow)',
        }}
      >
                  <div
            aria-hidden="true"
            style={{
              width: 36,
              height: 36,
              borderRadius: '50%',
              background: soft,
              color: color,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 18,
              fontWeight: 600,
              flexShrink: 0,
            }}
          >
            <AppIcon name={cfg.icon} size={UI_TOKENS.icon.fieldControl} />
          </div>

{config.title && (
          <div
            id={titleId.current}
            style={{
              fontSize: 'var(--fs-md)',
              fontWeight: 600,
              textAlign: 'center',
              color: 'var(--text)',
              lineHeight: 1.4,
            }}
          >
            {formatDialogText(config.title)}
          </div>
        )}

        {config.message && (
          <div
            id={messageId.current}
            style={{
              fontSize: 'var(--fs-sm)',
              color: 'var(--muted)',
              textAlign: 'center',
              lineHeight: 1.5,
              whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', wordBreak: 'break-word', maxWidth: '100%',
            }}
          >
            {formatDialogText(config.message)}
          </div>
        )}

        {config.input && (
          <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 4 }}>
            {config.input.label && (
              <label style={{ fontSize: 'var(--fs-xs)', color: 'var(--muted)', fontWeight: 600, textAlign: 'right' }}>
                {config.input.label}
                {config.input.required && <span style={{ color: 'var(--danger)', marginRight: 4 }}>*</span>}
              </label>
            )}
            {config.input.multiline ? (
              <textarea
                rows={config.input.rows || 3}
                placeholder={config.input.placeholder}
                value={inputValue}
                onChange={e => setInputValue(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter' && e.ctrlKey) { e.preventDefault(); handleConfirm(); } }}
                style={{
                  width: '100%', minHeight: 60, padding: '8px 10px',
                  background: 'var(--input-bg)', border: '1px solid var(--border)',
                  borderRadius: 'var(--r-sm)', color: 'var(--text)',
                  fontFamily: 'inherit', fontSize: 'var(--fs-sm)',
                  resize: 'vertical', boxSizing: 'border-box',
                }}
              />
            ) : (
              <input
                type="text"
                placeholder={config.input.placeholder}
                value={inputValue}
                onChange={e => setInputValue(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); handleConfirm(); } }}
                style={{
                  width: '100%', padding: '8px 10px',
                  background: 'var(--input-bg)', border: '1px solid var(--border)',
                  borderRadius: 'var(--r-sm)', color: 'var(--text)',
                  fontFamily: 'inherit', fontSize: 'var(--fs-sm)',
                  textAlign: 'right', boxSizing: 'border-box',
                }}
              />
            )}
          </div>
        )}

        <div
          style={{
            display: 'flex',
            gap: 8,
            width: '100%',
            marginTop: 6,
            direction: 'rtl',
          }}
        >
          <Btn
            id={confirmBtnId.current}
            variant={type === 'danger' ? 'danger' : 'primary'}
            onClick={handleConfirm}
            disabled={!!(config.input?.required && !inputValue.trim())}
            style={{ flex: 1, minHeight: 44 }}
          >
            {config.confirmText || t('action_confirm')}
          </Btn>
          {isConfirm && (
            <Btn onClick={handleCancel} style={{ flex: 1, minHeight: 44 }}>
              {config.cancelText || t('action_cancel')}
            </Btn>
          )}
        </div>
      </div>
    </div>
  );
}
