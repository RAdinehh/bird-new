import { t } from '../domain/dictionary';
import { renderMaybeIcon } from './OptionIcon';
import { OptionIcon } from './OptionIcon';
import React, { useEffect, useState } from 'react';
import { useSet } from '../../mod/set/store';
import { UI_TOKENS } from '../ui/uiTokens';

type AccentKey = 'accent' | 'warn' | 'dim' | 'purple' | 'info' | 'green' | 'amber' | 'blue' | 'gray';

interface Props {
  accent?: AccentKey;
  index?: number | string;
  icon?: React.ReactNode;
  iconEmoji?: string;
  title: string;
  subtitle: string;
  badge?: React.ReactNode;
  summary?: React.ReactNode;
  stats?: React.ReactNode;
  compact?: boolean;
  isOpen: boolean;
  onToggle: () => void;
  children: React.ReactNode;
  /** 🆕 شناسه آیتم برای Multi-Select */
  id?: string;
  /** 🆕 دستگیره Multi-Select (اگه پاس بشه، long-press و چک‌باکس فعال می‌شن) */
  ms?: any;
  /** 🆕 اکشن کلیک روی کارت وقتی selectionMode نیست (اختیاری) */
  onTap?: () => void;
  /** 🆕 دکمه/آیکون اضافه در هدر کارت (مثلاً ⋯ برای منو) */
  headerAction?: React.ReactNode;
  /** 🆕 شناسه برای scroll خودکار از URL ?focus=xxx */
  'data-focus-id'?: string;
  /** 🆕 حالت کارت: outer (پیش‌فرض، بیرونی) یا inner (داخلی — بدون آیکون بزرگ/شورون/نوار رنگی، با دکمه حذف) */
  variant?: 'outer' | 'inner';
  /** 🆕 تابع حذف — دکمه X قرمز (فقط در حالت inner) */
  onDelete?: () => void;
}

const COLORS: Record<AccentKey, { c: string; s: string }> = {
  accent: { c: 'var(--accent)', s: 'var(--accent-soft)' },
  green:  { c: 'var(--success)', s: 'var(--success-soft)' },
  warn:   { c: 'var(--warn)',   s: 'var(--warn-soft)' },
  amber:  { c: 'var(--warn)',   s: 'var(--warn-soft)' },
  dim:    { c: 'var(--dim)',    s: 'var(--input-bg)' },
  gray:   { c: 'var(--dim)',    s: 'var(--input-bg)' },
  purple: { c: 'var(--purple)', s: 'var(--purple-soft)' },
  info:   { c: 'var(--info)',   s: 'var(--info-soft)' },
  blue:   { c: 'var(--info)',   s: 'var(--info-soft)' },
};

export default function ExpandableCard({
  accent = 'accent', index, icon, iconEmoji = 'daily_log', compact = false,
  title, subtitle, badge, summary, stats, isOpen, onToggle, children,
  id, ms, onTap, headerAction,
  'data-focus-id': focusId = id,
  variant = 'outer',
  onDelete,
}: Props) {
  const lowPower = useSet((st: any) => st.lowPowerMode);
  const [prefersReduced, setPrefersReduced] = useState(false);
  useEffect(() => {
    try {
      const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
      setPrefersReduced(mq.matches);
      const handler = (e: MediaQueryListEvent) => setPrefersReduced(e.matches);
      mq.addEventListener('change', handler);
      return () => mq.removeEventListener('change', handler);
    } catch { /* silent */ }
  }, []);
  const noAnim = !!(lowPower || prefersReduced);

  // ─── Inner variant: کارت‌های داخلی (بدون آیکون بزرگ، بدون شورون، با دکمه حذف) ───
  if (variant === 'inner') {
    const innerColor = (COLORS[accent] || COLORS.accent).c;
    return (
      <div className="pm-ui-ec pm-ui-ec--inner" data-open={isOpen ? 'true' : 'false'}
        data-focus-id={focusId}
        style={{
          position: 'relative',
          background: 'var(--card-solid)',
          border: '1px solid ' + (isOpen ? innerColor : 'var(--border)'),
          borderRadius: 'var(--r-md)',
          marginBottom: 8,
          transition: 'border-color var(--dur-base)',
        }}
      >
        <div
          role="button"
          tabIndex={0}
          aria-expanded={isOpen}
          aria-label={(isOpen ? `${t('action_close')} ` : 'باز کردن ') + title}
          onClick={() => { if (onTap) onTap(); else onToggle(); }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              if (onTap) onTap(); else onToggle();
            }
          }}
          style={{
            padding: 'var(--pad-normal)',
            cursor: 'pointer',
            outline: 'none',
            userSelect: 'none',
            WebkitUserSelect: 'none',
            touchAction: 'manipulation',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 'var(--fs-base)', fontWeight: 800, color: 'var(--text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{title}</div>
              {subtitle && (
                <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--muted)', marginTop: 2 }}>{subtitle}</div>
              )}
            </div>
            {badge && (
              <div style={{ display: 'flex', gap: 4, flexShrink: 0, alignItems: 'center', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                {badge}
              </div>
            )}
            {headerAction && (
              <div onClick={(e) => e.stopPropagation()} style={{ flexShrink: 0, display: 'flex', alignItems: 'center' }}>
                {headerAction}
              </div>
            )}
            {onDelete && (
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); onDelete(); }}
                aria-label={t('action_delete')}
                style={{
                  background: 'var(--danger-soft)',
                  border: '1px solid var(--danger)',
                  color: 'var(--danger)',
                  cursor: 'pointer',
                  borderRadius: 'var(--r-sm)',
                  width: 28,
                  height: 28,
                  padding: 0,
                  fontFamily: 'inherit',
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >×</button>
            )}
          </div>
        </div>
        <div className="pm-ui-ec-body"
          style={{
            display: 'grid',
            gridTemplateRows: isOpen ? '1fr' : '0fr',
            transition: noAnim ? 'none' : 'grid-template-rows 250ms cubic-bezier(.16,1,.3,1)',
          }}
        >
          <div style={{ overflow: 'hidden', minHeight: 0 }}>
            <div style={{ padding: 'var(--pad-normal)', display: 'flex', flexDirection: 'column', gap: 8, boxSizing: 'border-box', width: '100%' }}>
              {children}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ─── Multi-Select ───
  const isSelectionMode = !!(ms && ms.selectionMode);
  const isSelected = !!(id && ms && ms.isSelected && ms.isSelected(id));

  const safeAccent = COLORS[accent] ? accent : 'accent';
  const { c: color, s: soft } = COLORS[safeAccent];

  const card = (
    <div className="pm-ui-ec" data-open={isOpen ? 'true' : 'false'} data-accent={safeAccent}
      data-focus-id={focusId}
      style={{
      position: 'relative',
      background: 'var(--card)',
      border: '1px solid ' + (isOpen ? color : 'var(--border)'),
      borderRadius: 'var(--r-lg)',
      overflow: 'hidden',
      marginBottom: 8,
      transition: 'border-color var(--dur-base)',
    }}>
      <div className="pm-ui-ec-rail" style={{ position: 'absolute', top: 0, right: 0, bottom: 0, width: 4, background: color, zIndex: 1 }} />



      <div
        role="button"
        tabIndex={0}
        aria-expanded={isOpen}
        aria-label={(isOpen ? `${t('action_close')} ` : 'باز کردن ') + title}
        onClick={() => {
          // ۱. توی حالت انتخاب → toggle فوری
          if (isSelectionMode && id && ms) {
            ms.toggleSelect(id);
            return;
          }
          // ۲. اگه long-press fire شده بود، فقط flag رو ریست کن
          if (ms && ms.didLongPressFire && ms.didLongPressFire()) {
            ms.resetLongPressFire();
            return;
          }
          // ۳. اگه onTap تعریف شده → همون؛ وگرنه رفتار عادی
          if (onTap) { onTap(); return; }
          onToggle();
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            if (isSelectionMode && id && ms) ms.toggleSelect(id);
            else if (onTap) onTap();
            else onToggle();
          }
        }}
        className="ec-trigger pm-ui-ec-trigger"
        style={{
          padding: compact ? '8px 14px 8px 12px' : '12px 18px 12px 16px',
          cursor: 'pointer',
          outline: 'none',
          userSelect: 'none',
          WebkitUserSelect: 'none',
          touchAction: 'pan-x pan-y',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <div className="pm-ui-ec-avatar" style={{
            width: compact ? 34 : 42, height: compact ? 34 : 42, borderRadius: 'var(--r-md)',
            background: soft, color: color,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 18, flexShrink: 0, position: 'relative',
          }}>
            <OptionIcon
    icon={iconEmoji}
    size={compact ? UI_TOKENS.icon.sectionHeader : UI_TOKENS.icon.cardAvatar}
    frameSize={compact ? 34 : 42}
    safeMargin={2}
    hasBadge={index !== undefined && index !== ''}
  />
            {index !== undefined && index !== '' && (
              <span style={{
                position: 'absolute', top: -4, left: -4, minWidth: 16, height: 16, padding: '0 4px', borderRadius: 999, whiteSpace: 'nowrap', lineHeight: 1,
                background: color, color: 'var(--avatar-text)',
                fontSize: 9, fontWeight: 800, paddingTop: 1.5, boxSizing: 'border-box',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>{index}</span>
            )}
          </div>

          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: compact ? 'var(--fs-sm)' : 'var(--fs-md)', fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{title}</div>
            <div style={{ fontSize: compact ? 'var(--fs-xs)' : 'var(--fs-sm)', color: 'var(--muted)', marginTop: 3, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', lineHeight: 1.4, wordBreak: 'break-word' }}>{subtitle}</div>
          </div>

          {badge && <div style={{ display: 'flex', gap: 4, flexShrink: 0, alignItems: 'center', flexWrap: 'wrap', justifyContent: 'flex-end' }}>{badge}</div>}

          {headerAction && (
            <div onClick={(e) => e.stopPropagation()} style={{ flexShrink: 0, display: 'flex', alignItems: 'center' }}>
              {headerAction}
            </div>
          )}

          {!isSelectionMode && (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={isOpen ? color : 'var(--dim)'} strokeWidth="2.5" strokeLinecap="round"
              style={{ transform: isOpen ? 'rotate(180deg)' : 'rotate(0)', transition: noAnim ? 'none' : 'transform var(--dur-slow)', flexShrink: 0 }}>
              <path d="m6 9 6 6 6-6" />
            </svg>
          )}
        </div>

        {(summary || stats) && !compact && (
          <div className="pm-ui-ec-stats" style={{
            display: 'flex', gap: 10, marginTop: 8, paddingTop: 8,
            borderTop: '1px dashed var(--border)',
            fontSize: 'var(--fs-xs)', color: 'var(--muted)', flexWrap: 'wrap',
            alignItems: 'center',
            lineHeight: 1.6,
          }}>
            {summary}
            {stats}
          </div>
        )}
      </div>

      <div className="pm-ui-ec-body" style={{
        display: 'grid',
        gridTemplateRows: isOpen ? '1fr' : '0fr',
        transition: noAnim ? 'none' : 'grid-template-rows 250ms cubic-bezier(.16,1,.3,1)',
      }}>
        <div style={{ overflow: 'hidden', minHeight: 0 }}>
          <div className="pm-ui-ec-content" style={{ padding: '0 18px 14px 16px', display: 'flex', flexDirection: 'column', gap: 12 }}>
            {children}
          </div>
        </div>
      </div>
    </div>
  );

  // اگه ms و id نداریم → کارت ساده
  if (!ms || !id) return card;

  // ─── حالت Multi-Select (مطابق الگوی FlocksPage) ───
  return (
    <div
      style={{ position: 'relative' }}
      onPointerDown={() => {
        if (isSelectionMode) return;
        ms.startLongPress(id);
      }}
      onPointerUp={() => {
        ms.cancelLongPress();
      }}
      onPointerLeave={ms.cancelLongPress}
      onPointerCancel={ms.cancelLongPress}
      onContextMenu={(e) => e.preventDefault()}
    >
      {isSelectionMode && (
        <div
          role="checkbox"
          aria-checked={isSelected}
          onClick={(e) => { e.stopPropagation(); ms.toggleSelect(id); }}
          style={{
            position: 'absolute', top: 10, right: 10, zIndex: 10,
            width: 22, height: 22, borderRadius: '50%',
            background: isSelected ? '#3b82f6' : 'rgba(255,255,255,0.95)',
            border: '2px solid ' + (isSelected ? '#3b82f6' : 'var(--border)'),
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            cursor: 'pointer',
            transition: 'all 150ms cubic-bezier(.4,0,.2,1)',
            boxShadow: isSelected ? '0 2px 6px rgba(59,130,246,0.35)' : '0 1px 3px rgba(0,0,0,0.12)',
          }}
        >
          {isSelected && (
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12" />
            </svg>
          )}
        </div>
      )}
      {isSelectionMode && isSelected && (
        <div style={{
          position: 'absolute', inset: 0, zIndex: 5,
          background: 'rgba(59,130,246,0.12)',
          borderRadius: 'var(--r-lg)',
          pointerEvents: 'none',
        }} />
      )}
      {card}
    </div>
  );
}

// ─────────── کامپوننت‌های نمایش اطلاعات فشرده ───────────

/** آیتم کوچیک برای ردیف summary — بدون ارتفاع اضافی */
export function InfoItem({ icon, value, tone = 'default' }: { icon?: string; value: string; tone?: 'default' | 'accent' | 'warn' | 'danger' | 'info' | 'purple' }) {
  const colorMap: Record<string, string> = {
    default: 'var(--muted)',
    accent: 'var(--accent)',
    warn: 'var(--warn)',
    danger: 'var(--danger)',
    info: 'var(--info)',
    purple: 'var(--purple)',
  };
  const fg = colorMap[tone] || colorMap.default;
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, whiteSpace: 'nowrap', maxWidth: '35%', overflow: 'hidden' }}>
      {icon && <span style={{ flexShrink: 0 }}>{renderMaybeIcon(icon, 18)}</span>}
      <b style={{ color: fg, fontWeight: 700, direction: 'ltr', overflow: 'hidden', textOverflow: 'ellipsis' }}>{value}</b>
    </span>
  );
}

/** عنصر Label: Value — با رنگ شرطی */
export { StatBox } from './ui/StatBox';

/** جداکننده‌ی نقطه‌ای بین آیتم‌ها */
export function Dot() {
  return <span aria-hidden="true" style={{ color: 'var(--dim)', margin: '0 2px' }}>·</span>;
}
