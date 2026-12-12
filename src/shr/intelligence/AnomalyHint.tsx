/**
 * intelligence/AnomalyHint.tsx — نوار هشدار هوشمند تک‌خطی زیر فیلد
 * رنگ‌بندی صرفاً با توکن‌های معنایی (--warn و ترکیب --warn/--danger)
 * قرمز خالص (--danger) منحصراً برای خطاهای مسدودکننده Zod حفظ می‌شود.
 */
import type { Warning } from './types';
import { formatWarning, formatWarningDetail } from './formatWarning';

const TONES = {
  yellow: {
    bg: 'var(--warn-soft)',
    color: 'var(--warn)',
  },
  orange: {
    bg: 'color-mix(in srgb, var(--warn) 18%, transparent)',
    color: 'color-mix(in srgb, var(--warn) 68%, var(--danger))',
  },
  red: {
    bg: 'color-mix(in srgb, var(--warn) 22%, transparent)',
    color: 'color-mix(in srgb, var(--warn) 55%, var(--danger))',
  },
} as const;

export function AnomalyHint({
  warning,
  onConfirm,
}: {
  warning: Warning | null;
  onConfirm?: () => void;
}) {
  if (!warning) return null;
  // Hard min/max handled by Zod schema + Field error (no duplicate)
  if (warning.signals?.some(s => s.type === 'hard_max' || s.type === 'hard_min')) {
    return null;
  }
  const c = TONES[warning.level];
  const msg = formatWarning(warning);
  const detail = formatWarningDetail(warning);

  return (
    <div
      role="status"
      title={detail}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 6,
        padding: '2px 7px',
        marginTop: 2,
        background: c.bg,
        color: c.color,
        borderRadius: 'var(--r-sm)',
        fontSize: 'var(--fs-2xs)',
        fontWeight: 600,
        lineHeight: 1.35,
      }}
    >
      <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
        {msg}
      </span>
      {onConfirm && (
        <button
          type="button"
          onClick={onConfirm}
          style={{
            flexShrink: 0,
            border: 'none',
            background: 'transparent',
            color: 'inherit',
            fontSize: 'inherit',
            fontWeight: 700,
            cursor: 'pointer',
            padding: '0 2px',
            textDecoration: 'underline',
            opacity: 0.85,
          }}
        >
          درست است
        </button>
      )}
    </div>
  );
}
