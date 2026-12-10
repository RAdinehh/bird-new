import type { ReactNode } from 'react';
import { t } from '../../domain/dictionary';

const REASON_LABELS_FA: Record<string, string> = {
  culling: 'حذف / گزینش',
  disease: 'بیماری',
  heat_stress: 'تنش گرمایی',
  cold_stress: 'تنش سرمایی',
  predator: 'شکارچی / حیوان',
  injury: 'آسیب / جراحت',
  suffocation: 'خفگی / ازدحام',
  starvation: 'کمبود خوراک / آب',
  unknown: String(t('status_unknown')),
  other: 'سایر موارد',
  sale: String(t('sale')),
  transfer: 'انتقال',
  data_entry_error: 'خطای ثبت',
  found_stock: 'موجودی پیدا شده',
};

export function formatEventReasonFa(reason?: string | null): string {
  if (!reason) return '';
  const trimmed = reason.trim();
  if (!trimmed) return '';
  const key = trimmed.toLowerCase();
  if (REASON_LABELS_FA[key]) return REASON_LABELS_FA[key];
  try {
    const dictVal = t(key as never);
    if (dictVal && dictVal !== key) return dictVal;
  } catch {
    // ignore missing dictionary key
  }
  return trimmed;
}

export function BentoGrid({
  children,
  cols = 2,
  gap = 8,
}: {
  children: ReactNode;
  cols?: 1 | 2 | 3;
  gap?: number;
}) {
  const minColWidth = cols === 3 ? 110 : cols === 2 ? 140 : 200;
  return (
    <div
      className="bento-grid"
      style={{
        display: 'grid',
        gridTemplateColumns: `repeat(auto-fit, minmax(min(${minColWidth}px, 100%), 1fr))`,
        gap,
        minWidth: 0,
      }}
    >
      {children}
    </div>
  );
}

export function BentoStatTile({
  label,
  value,
  sub,
  tone = 'neutral',
}: {
  label: string;
  value: ReactNode;
  sub?: ReactNode;
  tone?: 'neutral' | 'danger' | 'warn' | 'accent';
}) {
  const palette: Record<
    'neutral' | 'danger' | 'warn' | 'accent',
    { bg: string; border: string; valueColor: string }
  > = {
    neutral: {
      bg: 'var(--input-bg)',
      border: 'var(--border)',
      valueColor: 'var(--text)',
    },
    danger: {
      bg: 'var(--danger-soft)',
      border: 'var(--danger)',
      valueColor: 'var(--danger)',
    },
    warn: {
      bg: 'var(--warn-soft)',
      border: 'var(--warn)',
      valueColor: 'var(--warn)',
    },
    accent: {
      bg: 'var(--accent-soft)',
      border: 'var(--accent-border)',
      valueColor: 'var(--accent)',
    },
  };
  const p = palette[tone];

  return (
    <div
      className="bento-stat-tile"
      style={{
        padding: 'var(--sp-3)',
        background: p.bg,
        border: `1px solid ${p.border}`,
        borderRadius: 'var(--r-md)',
        display: 'flex',
        flexDirection: 'column',
        gap: 3,
        alignItems: 'center',
        textAlign: 'center',
        minWidth: 0,
        overflowWrap: 'anywhere',
      }}
    >
      <div
        style={{
          fontSize: 'var(--fs-xl)',
          fontWeight: 700,
          color: p.valueColor,
          lineHeight: 1.25,
          minWidth: 0,
          maxWidth: '100%',
        }}
      >
        {value}
      </div>
      <div
        style={{
          fontSize: 'var(--fs-2xs)',
          color: 'var(--muted)',
          fontWeight: 600,
          lineHeight: 1.35,
          minWidth: 0,
          maxWidth: '100%',
        }}
      >
        {label}
      </div>
      {sub ? (
        <div
          style={{
            fontSize: 'var(--fs-2xs)',
            color: 'var(--muted)',
            lineHeight: 1.3,
            minWidth: 0,
            maxWidth: '100%',
          }}
        >
          {sub}
        </div>
      ) : null}
    </div>
  );
}
