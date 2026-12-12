/** components/ui/Field.tsx */
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { HelpIcon } from './HelpIcon';
import { AppIcon } from '../../icons/AppIcons';
import { UI_TOKENS } from '../../ui/uiTokens';

interface FieldProps {
  label: React.ReactNode;
  required?: boolean;
  /** قفل بودن فیلد — آیکون را جلوی متن عنوان قرار می‌دهد */
  locked?: boolean;
  /** منبع قفل شدن (مثلاً «گله» یا «تسویه») — متن راهنمای ثابت زیر کادر را یکدست می‌سازد */
  lockedFrom?: string;
  hint?: string;
  /** در موارد نادرِ حیاتی، راهنما حتی هنگام نمایش خطا هم حفظ می‌شود (پیش‌فرض: false) */
  persistentHint?: boolean;
  /** 🆕 اگه فیلد خودکار از ماژول دیگه پر شده — نام ماژول */
  autoFrom?: string;
  /** 🆕 پیام خطای اعتبارسنجی — قرمز */
  error?: string;
  /** 🆕 پیام هشدار — زرد */
  warning?: string;
  /** 🆕 وقتی کاربر از فیلد خارج شد (blur) */
  onTouch?: () => void;
  help?: string;
  autoHideMs?: number;
  children: React.ReactNode;
}

export function Field({ label, required, locked, lockedFrom, hint, persistentHint = false, autoFrom, error, warning, onTouch, help, autoHideMs = 4000, children }: FieldProps) {
  const [showError, setShowError] = useState(false);
  const [showWarning, setShowWarning] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const typingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleInput = useCallback(() => {
    setIsTyping(true);
    if (typingTimer.current) clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => setIsTyping(false), 500);
  }, []);

  const handleBlur = useCallback(() => {
    if (typingTimer.current) clearTimeout(typingTimer.current);
    setIsTyping(false);
    onTouch?.();
  }, [onTouch]);

  useEffect(() => () => {
    if (typingTimer.current) clearTimeout(typingTimer.current);
  }, []);
  useEffect(() => {
    if (!error) { setShowError(false); return; }
    setShowError(true);
  }, [error]);
  useEffect(() => {
    if (!warning) { setShowWarning(false); return; }
    if (autoHideMs > 0 && isTyping) { setShowWarning(false); return; }
    setShowWarning(true);
    if (autoHideMs > 0) {
      const t = setTimeout(() => setShowWarning(false), autoHideMs);
      return () => clearTimeout(t);
    }
  }, [warning, autoHideMs, isTyping]);

  const resolvedHint = hint ?? (lockedFrom ? `از ${lockedFrom} انتخاب‌شده` : undefined);
  const activeError = error && showError ? error : undefined;
  const activeWarning = !activeError && warning && showWarning ? warning : undefined;
  const showHintText = Boolean(resolvedHint && (persistentHint || (!activeError && !activeWarning)));
  const hasAssistiveRow = Boolean(activeError || activeWarning || showHintText || autoFrom);

  return (
    <div
      className="pm-ui-field"
      style={{ display: 'flex', flexDirection: 'column', gap: 6, minWidth: 0 }}
      onInput={handleInput}
      onBlurCapture={handleBlur}
    >
      <label style={{
        fontSize: 'var(--fs-sm)',
        color: 'var(--muted)',
        fontWeight: 600,
        display: 'flex',
        alignItems: 'center',
        gap: 4,
        paddingRight: 2,
      }}>
        <span>{label}</span>
        {required && <span style={{ color: 'var(--danger)', fontSize: '1.2em', fontWeight: 700, lineHeight: 1 }} aria-label="اجباری">*</span>}
        {(locked || lockedFrom) && <span style={{ display: 'inline-flex', lineHeight: 1 }} aria-label="قفل"><AppIcon name="ui_privacy_lock" size={UI_TOKENS.icon.inlineHint} /></span>}
        {autoFrom ? (
          <span style={{
            width: 6, height: 6, borderRadius: '50%',
            background: 'var(--accent)', display: 'inline-block',
            flexShrink: 0,
          }} aria-label={'از ' + autoFrom} />
        ) : null}
        {help && <HelpIcon text={help} />}
      </label>
      {React.isValidElement(children)
        ? React.cloneElement(children as React.ReactElement<any>, {
            error: showError ? (typeof error === 'string' ? error : 'error') : undefined,
          })
        : children}
      {hasAssistiveRow && (
        <div
          className="pm-ui-field-assistive"
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            gap: 'var(--sp-2)',
            paddingRight: 2,
          }}
          dir="rtl"
        >
          <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
            {activeError && (
              <div
                role="alert"
                style={{
                  fontSize: 'var(--fs-xs)',
                  color: 'var(--danger)',
                  fontWeight: 600,
                  lineHeight: 1.5,
                  textAlign: 'right',
                }}
              >
                {activeError}
              </div>
            )}
            {activeWarning && (
              <div
                role="status"
                style={{
                  fontSize: 'var(--fs-xs)',
                  color: 'var(--warn)',
                  fontWeight: 600,
                  lineHeight: 1.5,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'flex-start',
                  gap: 4,
                  textAlign: 'right',
                }}
              >
                <AppIcon name="alert_info" size={UI_TOKENS.icon.inlineHint} aria-hidden="true" />
                <span>{activeWarning}</span>
              </div>
            )}
            {showHintText && (
              <span style={{
                fontSize: 'var(--fs-xs)',
                color: 'var(--dim)',
                lineHeight: 1.5,
                textAlign: 'right',
              }}>
                {resolvedHint}
              </span>
            )}
          </div>
          {autoFrom && (
            <span style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              fontSize: 'var(--fs-xs)',
              color: 'var(--accent)',
              background: 'var(--accent-soft)',
              border: '1px solid var(--accent-border)',
              borderRadius: 'var(--r-sm)',
              padding: '2px 8px',
              fontWeight: 700,
              lineHeight: 1.6,
              flexShrink: 0,
            }}>
              <AppIcon name="ui_sparkles" size={UI_TOKENS.icon.inlineHint} aria-hidden="true" />
              <span>از {autoFrom}</span>
            </span>
          )}
        </div>
      )}
    </div>
  );
}

/** کادر نمایشی استاندارد برای فیلدهای قفل‌شده و فقط-خواندنی */
export function LockedValue({ value }: { value: React.ReactNode }) {
  return (
    <div className="pm-ui-locked" style={{
      height: 38,
      display: 'flex',
      alignItems: 'center',
      background: 'var(--input-bg)',
      border: '1px solid var(--border)',
      borderRadius: 'var(--r-md)',
      padding: '0 12px',
      color: 'var(--muted)',
      fontSize: 'var(--fs-sm)',
    }}>
      {value || '—'}
    </div>
  );
}
