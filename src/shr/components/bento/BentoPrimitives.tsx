import type { ReactNode } from 'react';
import { t } from '../../domain/dictionary';

const EVENT_TYPE_LABELS_FA: Record<string, string> = {
  death: String(t('mortality')),
  mortality: String(t('mortality')),
  sell: String(t('sale')),
  cull: 'حذف / گزینش',
  culling: 'حذف / گزینش',
  transfer: 'انتقال',
  correction: 'اصلاح',
  add: 'افزودن',
};

const REASON_LABELS_FA: Record<string, string> = {
  culling: 'حذف / گزینش',
  cull: 'حذف / گزینش',
  disease: 'بیماری',
  mortality: String(t('mortality')),
  death: String(t('mortality')),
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


const RAW_EVENT_FALLBACK_FA: Record<string, string> = {
  mortality: String(t('mortality')),
  death: String(t('mortality')),
  cull: 'حذف / گزینش',
  culling: 'حذف / گزینش',
  disease: 'بیماری',
  sale: String(t('sale')),
  sell: String(t('sale')),
  transfer: 'انتقال',
  correction: 'اصلاح',
  add: 'افزودن',
  heat_stress: 'تنش گرمایی',
  cold_stress: 'تنش سرمایی',
  predator: 'شکارچی / حیوان',
  injury: 'آسیب / جراحت',
  suffocation: 'خفگی / ازدحام',
  starvation: 'کمبود خوراک / آب',
  unknown: String(t('status_unknown')),
  other: 'سایر موارد',
  data_entry_error: 'خطای ثبت',
  found_stock: 'موجودی پیدا شده',
};

function sanitizeFaLabel(raw: string): string {
  const cleaned = String(raw || '').trim();
  if (!cleaned) return '';
  const lower = cleaned.toLowerCase();
  if (RAW_EVENT_FALLBACK_FA[lower]) return RAW_EVENT_FALLBACK_FA[lower];
  // Strip raw ASCII identifier tokens if mixed with Persian or return mapped fallback
  if (/^[a-z0-9_\s-]+$/i.test(cleaned)) {
    return RAW_EVENT_FALLBACK_FA[lower] || 'رویداد';
  }
  return cleaned;
}

export function formatEventTypeFa(type?: string | null): string {
  if (!type) return '';
  const key = type.trim().toLowerCase();
  if (!key) return '';
  if (EVENT_TYPE_LABELS_FA[key]) return EVENT_TYPE_LABELS_FA[key];
  try {
    const dictVal = t(key as never);
    if (dictVal && dictVal !== key) return String(dictVal);
  } catch {
    // ignore missing dictionary key
  }
  return sanitizeFaLabel(type);
}

export function formatEventReasonFa(reason?: string | null): string {
  if (!reason) return '';
  const trimmed = reason.trim();
  if (!trimmed) return '';
  const key = trimmed.toLowerCase();
  if (REASON_LABELS_FA[key]) return REASON_LABELS_FA[key];
  try {
    const dictVal = t(key as never);
    if (dictVal && dictVal !== key) return String(dictVal);
  } catch {
    // ignore missing dictionary key
  }
  return sanitizeFaLabel(trimmed);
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
      dir="rtl"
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
      data-tone={tone}
      style={{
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
