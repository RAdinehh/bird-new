import React, { useState } from 'react';
import { SectionHeader } from '../SectionHeader';
import type { ConceptId } from '../../icons/concepts';

export interface FormSectionProps {
  title: React.ReactNode;
  icon?: string | React.ReactNode;
  concept?: ConceptId;
  divided?: boolean;
  extra?: React.ReactNode;
  /** برای بخش‌های نادر/پیشرفته که بهتر است قابل جمع شدن باشند */
  collapsible?: boolean;
  defaultOpen?: boolean;
  /** تعداد خطاهای داخل این بخش (برای نمایش نشانگر قرمز وقتی بخش بسته است) */
  errorCount?: number;
  children: React.ReactNode;
}

export function FormSection({
  title,
  icon,
  concept,
  divided = true,
  extra,
  collapsible = false,
  defaultOpen = true,
  errorCount = 0,
  children,
}: FormSectionProps) {
  const [open, setOpen] = useState(defaultOpen);

  const toggleBtn = collapsible ? (
    <button
      type="button"
      onClick={() => setOpen(v => !v)}
      aria-expanded={open}
      className="pm-ui-sec-toggle"
      style={{
        background: 'transparent',
        border: 'none',
        color: 'var(--muted)',
        fontSize: 'var(--fs-xs)',
        fontWeight: 700,
        cursor: 'pointer',
        padding: '4px 6px',
        fontFamily: 'inherit',
      }}
    >
      {open ? 'بستن ▴' : 'باز کردن ▾'}
    </button>
  ) : null;

  const errorBadge = errorCount > 0 ? (
    <span
      role="status"
      aria-label={`${errorCount} خطا`}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        minWidth: 18,
        height: 18,
        padding: '0 5px',
        borderRadius: 'var(--r-pill, 999px)',
        background: 'var(--danger)',
        color: 'var(--on-solid)',
        fontSize: 'var(--fs-2xs)',
        fontWeight: 700,
        lineHeight: 1,
      }}
    >
      {errorCount}
    </span>
  ) : null;

  const mergedExtra = (extra || errorBadge || toggleBtn) ? (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
      {errorBadge}
      {extra}
      {toggleBtn}
    </div>
  ) : undefined;

  return (
    <div className="pm-ui-form-section" data-collapsed={collapsible && !open ? 'true' : 'false'}>
      <SectionHeader title={title} icon={icon} concept={concept} divided={divided} extra={mergedExtra} />
      {(!collapsible || open) && (
        <div className="pm-ui-form-section-body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {children}
        </div>
      )}
    </div>
  );
}
