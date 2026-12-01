import { t } from '../../shr/domain/dictionary';
/**
 * helpers.ts — helperهای مشترک ماژول tra
 */
import { parse as parseJ, differenceInDays as diffDaysJ } from 'date-fns-jalali';
import type { ReactNode } from 'react';
import { dealDaysUntilDue } from './calc';
import type { Deal } from './types';

export { Row, RowGrid } from '../../shr/components/ui';

export { SectionTitle } from '../../shr/components/ui';

export { chipStyle as chip } from '../../shr/utils/chipStyle';

export function Line({ l, v }: { l: ReactNode; v: ReactNode }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 'var(--fs-sm)', padding: '8px 0', gap: 8 }}>
      <span style={{ color: 'var(--muted)', flexShrink: 0 }}>{l}:</span>
      <span style={{ fontWeight: 600, color: 'var(--text)', fontVariantNumeric: 'tabular-nums', textAlign: 'left' }}>{v}</span>
    </div>
  );
}

export function tab(active: boolean): React.CSSProperties {
  return {
    flex: 1,
    padding: '7px 12px', fontSize: 'var(--fs-sm)',
    background: active ? 'var(--accent-soft)' : 'var(--btn-bg)',
    border: `1px solid ${active ? 'var(--accent-border)' : 'var(--border)'}`,
    borderRadius: 'var(--r-sm)',
    color: active ? 'var(--accent)' : 'var(--muted)',
    fontWeight: active ? 700 : 500, cursor: 'pointer',
    fontFamily: 'inherit', whiteSpace: 'nowrap',
  };
}

export function filterChip(active: boolean, color = 'accent'): React.CSSProperties {
  return {
    padding: '4px 10px', fontSize: 'var(--fs-xs)',
    background: active ? `var(--${color}-soft, var(--accent-soft))` : 'var(--btn-bg)',
    border: `1px solid ${active ? `var(--${color})` : 'var(--border)'}`,
    borderRadius: 'var(--r-sm)',
    color: active ? `var(--${color})` : 'var(--muted)',
    fontWeight: active ? 700 : 500, cursor: 'pointer',
    fontFamily: 'inherit', whiteSpace: 'nowrap',
  };
}

export { AccordionSection } from '../../shr/components/AccordionSection';


// ═══ توابع کمکی ReceivablesPage ═══
import type { Invoice } from './store';

export function daysUntilJalali(dateStr: string | null | undefined): number | null {
  if (!dateStr) return null;
  try {
    const en = dateStr.replace(/[۰-۹]/g, (d: string) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)));
    const d = parseJ(en, 'yyyy/MM/dd', new Date());
    if (isNaN(d.getTime())) return null;
    d.setHours(0, 0, 0, 0);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return diffDaysJ(d, today);
  } catch { return null; }
}

export function daysUntilDue(inv: Invoice): number | null {
  return daysUntilJalali(inv.dueDate);
}

export function computeUpcoming(
  invoices: Invoice[],
): Array<{ inv: Invoice; days: number | null }> {
  return invoices
    .filter(i => i.dueDate && !i.remindersMuted)
    .filter(i => {
      if (i.nextReminderAt) {
        const nrDays = daysUntilJalali(i.nextReminderAt);
        if (nrDays !== null && nrDays > 0) return false;
      }
      return true;
    })
    .map(i => ({ inv: i, days: daysUntilDue(i) }))
    .filter(x => x.days !== null && x.days <= 7)
    .sort((a, b) => (a.days ?? 0) - (b.days ?? 0));
}

export function dueTone(days: number | null): 'green' | 'amber' | 'orange' | 'red' {
  if (days === null) return 'green';
  if (days < 0) return 'red';
  if (days <= 3) return 'red';
  if (days <= 7) return 'orange';
  if (days <= 14) return 'amber';
  return 'green';
}

export function dueLabel(days: number | null): string {
  if (days === null) return '—';
  if (days < 0) return `${Math.abs(days)} روز گذشته`;
  if (days === 0) return t('label_today');
  return `${days} روز مانده`;
}


export const CAT_LABEL: Record<string, string> = {
  chick: t('chick'),
  adult: t('adult_bird'),
  egg: t('egg'),
  fertile_egg: t('fertile_egg'),
  broken: t('broken_egg'),
  feed: t('feed_grain'),
  medicine: 'دارو',
  vaccine: t('vaccine'),
  herbal: t('herbal'),
  equipment: t('equipment'),
  manure: t('manure'),
  other: t('label_other'),
};

/**
 * computeUpcomingDeals — معاملات با سرسید نزدیک (۰ تا ۷ روز آینده)
 * استاندارد: Odoo Aged Receivable — upcoming receivables شامل deals هم می‌شود
 */
export function computeUpcomingDeals(
  deals: Deal[],
): Array<{ deal: Deal; days: number | null }> {
  return deals
    .filter(d => {
      if (d.nextReminderAt) {
        const nrDays = daysUntilJalali(d.nextReminderAt);
        if (nrDays !== null && nrDays > 0) return false;
      }
      return true;
    })
    .map(d => ({ deal: d, days: dealDaysUntilDue(d) }))
    .filter(x => x.days !== null && x.days >= 0 && x.days <= 7)
    .sort((a, b) => (a.days ?? 0) - (b.days ?? 0));
}
