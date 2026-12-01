import { t } from '../../shr/domain/dictionary';
import { useFormat } from '../../shr/units/useFormat';
import { Tag } from '../../shr/components/ui';
/**
 * ChecksPage.tsx — مدیریت چک‌ها
 */
import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  useTra, DEAL_LABEL,
  type PartyPayment, type Invoice, type Deal, type CheckStatus,
} from './store';
import { useCtc } from '../ctc/store';
import { toFa } from '../../shr/utils/fa';
import { daysUntilJalali } from './helpers';
import { showConfirmAsync } from '../../cor/store/dialog';
import { toastMsg } from '../../cor/store/toast';
import { Btn, Empty, PageContainer } from '../../shr/components/ui';
import HelpBanner from '../../shr/components/HelpBanner';

const CAT_LABEL: Record<string, string> = {
  chick: 'جوجه', egg: t('egg'), fertile_egg: t('fertile_egg'),
  adult: t('adult_bird'), feed: t('feed_grain'), medicine: 'دارو',
  vaccine: t('vaccine'), herbal: t('herbal'), equipment: t('equipment'),
  manure: t('manure'), broken: t('broken_egg'), other: t('label_other'),
};

const STATUS_INFO: Record<CheckStatus, { label: string; bg: string; color: string; icon: string }> = {
  pending:    { label: t('check_in_hand'),   bg: 'var(--warn-soft)',   color: 'var(--warn)',   icon: 'clock' },
  in_transit: { label: t('check_in_progress'), bg: 'var(--info-soft, rgba(2,132,199,.12))', color: 'var(--info, #0284c7)', icon: 'other' },
  cleared:    { label: t('check_cleared'), bg: 'var(--accent-soft)', color: 'var(--accent)', icon: 'other' },
  bounced:    { label: t('check_bounced'),   bg: 'var(--danger-soft)', color: 'var(--danger)', icon: 'x' },
};

type FilterKey = 'all' | 'pending' | 'in_transit' | 'cleared' | 'bounced' | 'soon';

interface CheckRow {
  pp: PartyPayment;
  status: CheckStatus;
  partyName: string;
  roleLabel: string;
  subjectLabel: string;
  docNumber: string;
  daysUntilDue: number | null;
}

export default function ChecksPage({ active = true }: { active?: boolean } = {}) {
  const fmt = useFormat();
  void active;
  const navigate = useNavigate();
  const { partyPayments, invoices, deals, depositPartyPayment, clearPartyPayment, bouncePartyPayment } = useTra();
  const { contacts } = useCtc();
  const [filter, setFilter] = useState<FilterKey>('all');

  const rows = useMemo<CheckRow[]>(() => {
    const partyMap = new Map(contacts.map(c => [c.id, c]));
    const ppToInv = new Map<string, Invoice>();
    for (const inv of invoices) {
      for (const p of inv.payments || []) {
        if (p.partyPaymentId) ppToInv.set(p.partyPaymentId, inv);
      }
    }
    const ppToDeal = new Map<string, Deal>();
    for (const deal of deals) {
      for (const p of deal.payments || []) {
        if (p.partyPaymentId) ppToDeal.set(p.partyPaymentId, deal);
      }
    }
    return partyPayments
      .filter(pp => pp.method === 'check')
      .map(pp => {
        const status: CheckStatus = pp.status || 'pending';
        const party = partyMap.get(pp.partyId);
        const inv = ppToInv.get(pp.id);
        const deal = ppToDeal.get(pp.id);
        const days = pp.dueDate ? daysUntilJalali(pp.dueDate) : null;
        let roleLabel = '—';
        let subjectLabel = pp.notes || '—';
        let docNumber = '';
        if (inv) {
          roleLabel = inv.type === 'sale' ? t('buyer') : t('seller');
          subjectLabel = inv.items?.[0]?.description || CAT_LABEL[inv.category] || inv.category || '—';
          docNumber = inv.number || '';
        } else if (deal) {
          roleLabel = t('trade');
          subjectLabel = deal.description || DEAL_LABEL[deal.type];
          docNumber = deal.dealNumber || '';
        }
        return { pp, status, partyName: party?.name || '—', roleLabel, subjectLabel, docNumber, daysUntilDue: days };
      })
      .sort((a, b) => {
        const order: Record<CheckStatus, number> = { pending: 0, in_transit: 1, cleared: 2, bounced: 3 };
        if (order[a.status] !== order[b.status]) return order[a.status] - order[b.status];
        return (a.daysUntilDue ?? 999) - (b.daysUntilDue ?? 999);
      });
  }, [partyPayments, invoices, deals, contacts]);

  const counts = useMemo(() => {
    const c = { all: rows.length, pending: 0, in_transit: 0, cleared: 0, bounced: 0, soon: 0 };
    for (const r of rows) {
      c[r.status]++;
      if (r.status === 'pending' && r.daysUntilDue !== null && r.daysUntilDue >= 0 && r.daysUntilDue <= 7) c.soon++;
    }
    return c;
  }, [rows]);

  const summary = useMemo(() => {
    let hand = 0, transit = 0, cleared = 0, bounced = 0;
    for (const r of rows) {
      if (r.status === 'pending') hand += r.pp.amount;
      else if (r.status === 'in_transit') transit += r.pp.amount;
      else if (r.status === 'cleared') cleared += r.pp.amount;
      else if (r.status === 'bounced') bounced += r.pp.amount;
    }
    return { hand, transit, cleared, bounced, total: hand + transit };
  }, [rows]);

  const filtered = useMemo(() => {
    if (filter === 'all') return rows;
    if (filter === 'soon') return rows.filter(r => r.status === 'pending' && r.daysUntilDue !== null && r.daysUntilDue >= 0 && r.daysUntilDue <= 7);
    return rows.filter(r => r.status === filter);
  }, [rows, filter]);

  const groups = useMemo(() => {
    const urgent: CheckRow[] = [];
    const open: CheckRow[] = [];
    const closed: CheckRow[] = [];
    for (const r of filtered) {
      if (r.status === 'cleared' || r.status === 'bounced') closed.push(r);
      else if (r.status === 'pending' && r.daysUntilDue !== null && r.daysUntilDue >= 0 && r.daysUntilDue <= 7) urgent.push(r);
      else open.push(r);
    }
    return { urgent, open, closed };
  }, [filtered]);

  const handleAction = async (row: CheckRow, action: 'deposit' | 'clear' | 'bounce') => {
    const { pp } = row;
    const amountFa = fmt.money(pp.amount, { withUnit: false });
    const checkLabel = pp.checkNo ? `چک #${pp.checkNo}` : t('pay_check');
    let title = '', msg = '', confirmText = '', danger = false;
    if (action === 'deposit') {
      title = 'واریز به بانک';
      msg = `${checkLabel} به مبلغ ${amountFa} تومان را به بانک واریز می‌کنید؟`;
      confirmText = 'بله، واریز شد';
    } else if (action === 'clear') {
      title = 'تایید وصول';
      msg = `${checkLabel} به مبلغ ${amountFa} تومان وصول شد؟`;
      confirmText = 'بله، وصول شد';
    } else {
      title = 'تایید برگشت';
      msg = `${checkLabel} به مبلغ ${amountFa} تومان برگشت خورد؟ این عمل اثر مالی دارد.`;
      confirmText = 'بله، برگشت خورد';
      danger = true;
    }
    const ok = await showConfirmAsync(title, msg, { danger, confirmText });
    if (!ok) return;
    try {
      if (action === 'deposit') depositPartyPayment(pp.id);
      else if (action === 'clear') clearPartyPayment(pp.id);
      else bouncePartyPayment(pp.id);
      toastMsg.success('وضعیت چک به‌روز شد');
    } catch (e) {
      toastMsg.error(e instanceof Error ? e.message : 'خطا در ثبت');
    }
  };

  const filters: { key: FilterKey; label: string; count: number }[] = [
    { key: 'all', label: t('label_all'), count: counts.all },
    { key: 'pending', label: t('check_in_hand'), count: counts.pending },
    { key: 'in_transit', label: t('check_in_progress'), count: counts.in_transit },
    { key: 'soon', label: 'نزدیک سرسید', count: counts.soon },
    { key: 'cleared', label: t('check_cleared'), count: counts.cleared },
    { key: 'bounced', label: t('check_bounced'), count: counts.bounced },
  ];

  const renderCard = (row: CheckRow) => {
    const info = STATUS_INFO[row.status];
    const dueLabel = row.daysUntilDue === null ? null
      : row.daysUntilDue < 0 ? `${fmt.day(Math.abs(row.daysUntilDue))} روز گذشته`
      : row.daysUntilDue === 0 ? t('label_today')
      : `${fmt.day(row.daysUntilDue)} روز مانده`;
    const dueTone = row.daysUntilDue !== null && row.daysUntilDue <= 3 ? 'var(--danger)'
      : row.daysUntilDue !== null && row.daysUntilDue <= 7 ? 'var(--warn)'
      : 'var(--muted)';
    const isUrgent = row.status === 'pending' && row.daysUntilDue !== null && row.daysUntilDue >= 0 && row.daysUntilDue <= 7;
    const rightBorder = row.status === 'bounced'
      ? '3px solid var(--danger)'
      : isUrgent ? '3px solid var(--warn)' : '1px solid var(--border)';
    return (
      <div key={row.pp.id} style={{
        background: 'var(--card)',
        borderTop: '1px solid var(--border)',
        borderBottom: '1px solid var(--border)',
        borderLeft: '1px solid var(--border)',
        borderRight: rightBorder,
        borderRadius: 'var(--r-lg)', padding: 12, marginBottom: 8,
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: 'var(--fs-sm)', fontWeight: 800, color: 'var(--text)' }}>{row.partyName}</span>
            {row.roleLabel !== '—' && (
              <span style={{ fontSize: 9, fontWeight: 600, padding: '1px 6px', borderRadius: 4, background: 'var(--input-bg)', color: 'var(--muted)' }}>{row.roleLabel}</span>
            )}
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 4, whiteSpace: 'nowrap' }}>
            <span style={{ fontSize: 'var(--fs-md)', fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>{fmt.money(row.pp.amount, { withUnit: false })}</span>
            <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--muted)', fontWeight: 500 }}>{t('unit_toman')}</span>
          </div>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <span style={{ fontSize: 'var(--fs-sm)', color: 'var(--muted)', fontWeight: 500 }}>{row.subjectLabel}</span>
          {dueLabel && <span style={{ fontSize: 'var(--fs-xs)', color: dueTone, fontWeight: 600, whiteSpace: 'nowrap' }}>{dueLabel}</span>}
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <span style={{ fontSize: 10, color: 'var(--dim)', fontWeight: 400 }}>
            {t('pay_check')} {row.pp.checkNo || '—'}{row.pp.bank ? ` • ${row.pp.bank}` : ''}
          </span>
          {row.docNumber && <span style={{ fontSize: 10, color: 'var(--dim)', fontWeight: 400 }}>{row.docNumber}</span>}
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--border)', paddingTop: 8 }}>
          <Tag style={{ background: info.bg, color: info.color }}>{info.label}</Tag>
          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            {row.status === 'pending' && <Btn size="sm" variant="outline" onClick={() => void handleAction(row, 'deposit')}>↑ واریز به بانک</Btn>}
            {row.status === 'in_transit' && <Btn size="sm" variant="primary" onClick={() => void handleAction(row, 'clear')}>✓ وصول شد</Btn>}
            {(row.status === 'pending' || row.status === 'in_transit') && <Btn size="sm" variant="ghost" onClick={() => void handleAction(row, 'bounce')}>✗</Btn>}
          </div>
        </div>
      </div>
    );
  };

  return (
    <PageContainer>
      <HelpBanner
        id="tra-checks-guide"
        icon="invoice"
        title="راهنمای چک‌ها"
        description="چک‌های ثبت‌شده در فاکتورها و تسویه‌ها را بر اساس وضعیت (در دست، در جریان، وصول‌شده، برگشتی) و تاریخ سررسید بررسی و مدیریت کنید."
        tone="info"
      />
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
        <div>
          <div style={{ fontSize: 'var(--fs-lg)', fontWeight: 800 }}>مدیریت چک‌ها</div>
          <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--muted)', marginTop: 2 }}>{fmt.count(rows.length)} {t('pay_check')}</div>
        </div>
        <Btn size="sm" variant="primary" onClick={() => navigate('/tra?tab=receivables')}>+ ثبت چک</Btn>
      </div>

      {rows.length > 0 && (
        <div style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 'var(--r-md)', padding: 12, marginBottom: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, paddingBottom: 8, borderBottom: '1px solid var(--border)' }}>
            <span style={{ fontSize: 'var(--fs-sm)', fontWeight: 600, color: 'var(--muted)' }}>کل چک‌های باز</span>
            <span style={{ fontSize: 'var(--fs-lg)', fontWeight: 800, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
              {fmt.money(summary.total, { withUnit: false })}
              <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 500, color: 'var(--muted)', marginRight: 4 }}>{t('unit_toman')}</span>
            </span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr' }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: 8, borderLeft: '1px solid var(--border)' }}>
              <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--muted)', fontWeight: 500 }}>{t('check_in_hand')}</span>
              <span style={{ fontSize: 'var(--fs-sm)', fontWeight: 800, fontVariantNumeric: 'tabular-nums', color: 'var(--warn)', whiteSpace: 'nowrap' }}>{fmt.money(summary.hand, { withUnit: false })}</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: 8 }}>
              <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--muted)', fontWeight: 500 }}>{t('check_in_progress')}</span>
              <span style={{ fontSize: 'var(--fs-sm)', fontWeight: 800, fontVariantNumeric: 'tabular-nums', color: 'var(--info, #0284c7)', whiteSpace: 'nowrap' }}>{fmt.money(summary.transit, { withUnit: false })}</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: 8, borderLeft: '1px solid var(--border)', borderTop: '1px solid var(--border)' }}>
              <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--muted)', fontWeight: 500 }}>{t('check_cleared')}</span>
              <span style={{ fontSize: 'var(--fs-sm)', fontWeight: 800, fontVariantNumeric: 'tabular-nums', color: 'var(--accent)', whiteSpace: 'nowrap' }}>{fmt.money(summary.cleared, { withUnit: false })}</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: 8, borderTop: '1px solid var(--border)' }}>
              <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--muted)', fontWeight: 500 }}>{t('check_bounced')}</span>
              <span style={{ fontSize: 'var(--fs-sm)', fontWeight: 800, fontVariantNumeric: 'tabular-nums', color: 'var(--danger)', whiteSpace: 'nowrap' }}>{fmt.money(summary.bounced, { withUnit: false })}</span>
            </div>
          </div>
        </div>
      )}

      {rows.length > 0 && (
        <div style={{ display: 'flex', gap: 6, marginBottom: 12, overflowX: 'auto', scrollbarWidth: 'none', paddingBottom: 2 }}>
          {filters.map(f => (
            <button key={f.key} type="button" onClick={() => setFilter(f.key)} style={{
              padding: '6px 11px', fontSize: 'var(--fs-sm)',
              background: filter === f.key ? 'var(--accent-soft)' : 'var(--btn-bg)',
              border: `1px solid ${filter === f.key ? 'var(--accent-border)' : 'var(--border)'}`,
              borderRadius: 'var(--r-sm)',
              color: filter === f.key ? 'var(--accent)' : 'var(--muted)',
              fontWeight: filter === f.key ? 600 : 500,
              fontFamily: 'inherit', cursor: 'pointer', whiteSpace: 'nowrap', flexShrink: 0,
            }}>{f.label} ({fmt.count(f.count)})</button>
          ))}
        </div>
      )}

      {groups.urgent.length > 0 && (
        <>
          <div style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--danger)', padding: '8px 0', display: 'flex', alignItems: 'center', gap: 6 }}>
            ⚠ نیاز به اقدام فوری — سرسید تا ۷ روز
            <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />
          </div>
          {groups.urgent.map(renderCard)}
        </>
      )}

      {groups.open.length > 0 && (
        <>
          <div style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--muted)', padding: '8px 0', display: 'flex', alignItems: 'center', gap: 6 }}>
            سایر چک‌های باز
            <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />
          </div>
          {groups.open.map(renderCard)}
        </>
      )}

      {groups.closed.length > 0 && (
        <>
          <div style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--muted)', padding: '8px 0', display: 'flex', alignItems: 'center', gap: 6 }}>
            بسته‌شده
            <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />
          </div>
          {groups.closed.map(renderCard)}
        </>
      )}

      {rows.length === 0 && (
        <Empty icon={<span style={{ fontSize: 24 }}>📝</span>} title="هنوز چکی ثبت نشده" desc="برای ثبت چک، از طریق فاکتور یا معامله اقدام کنید" />
      )}

      {rows.length > 0 && filtered.length === 0 && (
        <div style={{ padding: 32, textAlign: 'center', background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 'var(--r-lg)' }}>
          <div style={{ fontSize: 24, marginBottom: 8 }}>📋</div>
          <div style={{ fontSize: 'var(--fs-md)', fontWeight: 700, marginBottom: 4 }}>چکی با این فیلتر پیدا نشد</div>
          <div style={{ fontSize: 'var(--fs-sm)', color: 'var(--muted)' }}>فیلتر را تغییر دهید</div>
        </div>
      )}
    </PageContainer>
  );
}
