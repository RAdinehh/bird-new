import { t } from '../../../shr/domain/dictionary';
import { renderMaybeIcon } from '../../../shr/components/OptionIcon';
/**
 * StatementModal.tsx — صورت‌حساب طرف حساب
 * استاندارد: SAP FBL5N | Layout: 3-line mobile-friendly
 */
import { getGlobalFormat } from '../../../shr/units/useFormat';

import { useState, useMemo } from 'react';
import { Modal, Btn, BtnRow, ModalFooter, Field, Grid2, Select } from '../../../shr/components/ui';
import DatePicker from '../../../shr/components/DatePicker';
import { useTra, computeDealBalance, DEAL_LABEL } from '../store';
import type { CheckStatus } from '../types';
import { useCtc, ROLE_LABEL } from '../../ctc/store';
import { useSet } from '../../set/store';
import { toFa, numberToWords } from '../../../shr/utils/fa';
import { printHTML } from '../../../shr/utils/export';
import { getTodayJalali } from '../calc';
import SmartSelect from '../../../shr/components/SmartSelect';

interface Props {
  open: boolean;
  onClose: () => void;
  kind?: 'sale' | 'purchase' | 'deal';
}

type LineKind = 'invoice_sale' | 'invoice_purchase' | 'deal' | 'payment_cash' | 'payment_card' | 'payment_check' | 'advance' | 'refund';

interface StatementLine {
  date: string;
  kind: LineKind;
  docNumber?: string;
  checkNo?: string;
  bank?: string;
  dueDate?: string;
  checkStatus?: CheckStatus;
  description: string;
  debit: number;
  credit: number;
  balance: number;
}

const KIND_INFO: Record<LineKind, { icon: string; label: string; color: string }> = {
  invoice_sale: { icon: 'invoice', label: 'فاکتور فروش', color: 'var(--info)' },
  invoice_purchase: { icon: 'monthly_purchase', label: 'فاکتور خرید', color: 'var(--info)' },
  deal: { icon: 'cash', label: 'معامله خاص', color: 'var(--purple)' },
  payment_cash: { icon: 'cash', label: 'دریافت نقدی', color: 'var(--accent)' },
  payment_card: { icon: 'payment_promise', label: 'دریافت کارت', color: 'var(--accent)' },
  payment_check: { icon: 'daily_log', label: 'دریافت چک', color: 'var(--accent)' },
  advance: { icon: 'profit_trend', label: 'پیش‌پرداخت', color: 'var(--accent)' },
  refund: { icon: 'alert_important', label: 'عودت وجه', color: 'var(--danger)' },
};

const CHECK_INFO: Record<CheckStatus, { label: string; bg: string; color: string }> = {
  pending: { label: 'در انتظار', bg: 'var(--warn-soft)', color: 'var(--warn)' },
  in_transit: { label: t('check_in_progress'), bg: 'var(--info-soft, rgba(2,132,199,.12))', color: 'var(--info, #0284c7)' },
  cleared: { label: 'پاس شده', bg: 'var(--accent-soft)', color: 'var(--accent)' },
  bounced: { label: t('check_bounced'), bg: 'var(--danger-soft)', color: 'var(--danger)' },
};

export default function StatementModal({ open, onClose, kind }: Props) {
  const { invoices, deals, partyPayments } = useTra();
  const { contacts } = useCtc();
  const settings: any = useSet();

  const [partyId, setPartyId] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState(getTodayJalali());

  const parties = useMemo(
    () => contacts.filter(c => {
      if (kind === 'sale') return c.roles.includes('customer');
      if (kind === 'purchase') return c.roles.includes('supplier');
      return c.roles.includes('customer') || c.roles.includes('supplier');
    }),
    [contacts, kind],
  );

  const party = contacts.find(c => c.id === partyId);

  const lines = useMemo<StatementLine[]>(() => {
    if (!partyId) return [];
    const raw: Omit<StatementLine, 'balance'>[] = [];

    for (const inv of invoices) {
      if (inv.partyId !== partyId) continue;
      if (fromDate && inv.date < fromDate) continue;
      if (toDate && inv.date > toDate) continue;

      raw.push({
        date: inv.date,
        kind: inv.type === 'sale' ? 'invoice_sale' : 'invoice_purchase',
        docNumber: inv.number || inv.id.slice(0, 6),
        description: inv.notes || '',
        debit: inv.total,
        credit: 0,
      });

      for (const p of (inv.payments || [])) {
        const pType = (p as any).type;
        if (pType === 'advance') {
          raw.push({
            date: p.date,
            kind: 'advance',
            docNumber: inv.number || '',
            checkNo: p.method === 'check' ? p.checkNo : undefined,
            bank: p.method === 'check' ? p.bank : undefined,
            dueDate: p.method === 'check' ? p.dueDate : undefined,
            checkStatus: p.method === 'check' ? (p.status || 'pending') : undefined,
            description: p.notes || 'مصرف از پیش‌پرداخت',
            debit: 0,
            credit: p.amount,
          });
          continue;
        }
        if (pType === 'refund') {
          raw.push({
            date: p.date,
            kind: 'refund',
            docNumber: inv.number || '',
            description: p.notes || 'عودت وجه',
            debit: p.amount,
            credit: 0,
          });
          continue;
        }
        const kind: LineKind = p.method === 'cash' ? 'payment_cash' : p.method === 'card' ? 'payment_card' : 'payment_check';
        raw.push({
          date: p.date,
          kind,
          docNumber: inv.number || '',
          checkNo: p.method === 'check' ? p.checkNo : undefined,
          bank: p.method === 'check' ? p.bank : undefined,
          dueDate: p.method === 'check' ? p.dueDate : undefined,
          checkStatus: p.method === 'check' ? (p.status || 'pending') : undefined,
          description: p.notes || '',
          debit: 0,
          credit: p.amount,
        });
      }
    }

    const invoicedDealIds = new Set(
      invoices.filter(i => i.relatedDealId).map(i => i.relatedDealId as string),
    );

    for (const deal of deals) {
      if (deal.partyId !== partyId) continue;
      if (invoicedDealIds.has(deal.id)) continue;
      if (fromDate && deal.date < fromDate) continue;
      if (toDate && deal.date > toDate) continue;

      const bal = computeDealBalance(deal);
      if (bal.totalSales > 0) {
        raw.push({
          date: deal.date,
          kind: 'deal',
          docNumber: deal.dealNumber || '',
          description: deal.description || DEAL_LABEL[deal.type],
          debit: bal.totalSales,
          credit: 0,
        });
      }

      for (const p of (deal.payments || [])) {
        const kind: LineKind = p.method === 'cash' ? 'payment_cash' : p.method === 'card' ? 'payment_card' : 'payment_check';
        raw.push({
          date: p.date,
          kind,
          docNumber: deal.dealNumber || '',
          checkNo: p.method === 'check' ? p.checkNo : undefined,
          bank: p.method === 'check' ? p.bank : undefined,
          dueDate: p.method === 'check' ? p.dueDate : undefined,
          checkStatus: p.method === 'check' ? (p.status || 'pending') : undefined,
          description: p.notes || (p.direction === 'in' ? 'دریافت از طرف' : 'پرداخت به طرف'),
          debit: p.direction === 'out' ? p.amount : 0,
          credit: p.direction === 'in' ? p.amount : 0,
        });
      }
    }

    const usedByPp = new Map<string, number>();
    for (const inv2 of invoices) {
      for (const p of (inv2.payments || [])) {
        const ppid = (p as any).partyPaymentId;
        if (ppid) usedByPp.set(ppid, (usedByPp.get(ppid) || 0) + (p.amount || 0));
      }
    }
    for (const deal2 of deals) {
      for (const p of (deal2.payments || [])) {
        const ppid = (p as any).partyPaymentId;
        if (ppid) usedByPp.set(ppid, (usedByPp.get(ppid) || 0) + (p.amount || 0));
      }
    }
    for (const pp of (partyPayments || [])) {
      if (pp.partyId !== partyId) continue;
      if ((pp as any).type !== 'advance') continue;
      if (fromDate && pp.date < fromDate) continue;
      if (toDate && pp.date > toDate) continue;
      if ((pp as any).method === 'check' && (pp as any).status !== 'cleared') continue;
      const usedAmt = usedByPp.get(pp.id) || 0;
      const unappliedAmt = (pp.amount || 0) - usedAmt;
      if (unappliedAmt > 0.5) {
        raw.push({
          date: pp.date,
          kind: 'advance',
          docNumber: '',
          description: 'پیش‌پرداخت موجود (استفاده‌نشده)',
          debit: 0,
          credit: unappliedAmt,
        });
      }
    }

    raw.sort((a, b) => a.date.localeCompare(b.date));
    let running = 0;
    return raw.map(l => {
      const isPendingCheck = (l.kind === 'payment_check' || l.kind === 'advance')
        && l.checkStatus !== undefined
        && l.checkStatus !== 'cleared';
      const effectiveCredit = isPendingCheck ? 0 : l.credit;
      running += l.debit - effectiveCredit;
      return { ...l, balance: running };
    });
  }, [invoices, deals, partyPayments, partyId, fromDate, toDate]);

  const totalDebit = lines.reduce((s, l) => s + l.debit, 0);
  const totalCredit = lines.reduce((s, l) => {
    const isPendingCheck = (l.kind === 'payment_check' || l.kind === 'advance')
      && l.checkStatus !== undefined
      && l.checkStatus !== 'cleared';
    if (isPendingCheck) return s;
    return s + l.credit;
  }, 0);
  const netBalance = totalDebit - totalCredit;

  const groupedLines = useMemo(() => {
    const days: Record<string, StatementLine[]> = {};
    lines.forEach(l => {
      if (!days[l.date]) days[l.date] = [];
      days[l.date].push(l);
    });
    return Object.entries(days).map(([date, dayLines]) => {
      const lastLine = dayLines[dayLines.length - 1];
      return {
        date,
        lines: dayLines,
        endBalance: lastLine.balance
      };
    }).sort((a, b) => a.date.localeCompare(b.date));
  }, [lines]);


  const buildHTML = (): string => {
    const farmName = settings?.farm?.name || 'مرغداری';
    const farmAddr = settings?.farm?.address || '';
    const farmCity = settings?.farm?.city || '';
    const farmPhone = settings?.farm?.phone || '';
    const farmPostal = settings?.farm?.postalCode || '';

    const rows = lines.map((l, index) => {
      const isDebit = l.debit > 0;
      const isOutP = isDebit && (l.kind === 'payment_cash' || l.kind === 'payment_card' || l.kind === 'payment_check');
      const info = isOutP ? { label: t('payment') } : KIND_INFO[l.kind];
      
      const metaParts = [info.label];
      if (l.docNumber && !isOutP) metaParts.push(l.docNumber);
      if (l.kind === 'payment_check' && l.checkNo) metaParts.push('#' + l.checkNo);
      
      return `
        <tr>
          <td class="td-center">${getGlobalFormat().count(index + 1)}</td>
          <td class="td-center">${getGlobalFormat().date(l.date)}</td>
          <td class="td-right">
            <div style="font-weight: 600;">${metaParts.join(' - ')}</div>
            ${l.description ? `<div style="font-size: 10px; color: #64748b; margin-top: 2px; font-weight: 400;">${l.description}</div>` : ''}
          </td>
          <td class="td-left" style="color: #dc2626;">${l.debit > 0 ? getGlobalFormat().money(l.debit, { withUnit: false }) : '—'}</td>
          <td class="td-left" style="color: #16a34a;">${l.credit > 0 ? getGlobalFormat().money(l.credit, { withUnit: false }) : '—'}</td>
          <td class="td-left" style="font-weight: 700;">${getGlobalFormat().money(Math.abs(l.balance), { withUnit: false })}</td>
        </tr>
      `;
    }).join('');

    return `<!DOCTYPE html>
<html dir="rtl" lang="fa">
<head>
  <meta charset="UTF-8">
  <title>صورت‌حساب ${party?.name || ''}</title>
  <style>
    @import url('https://cdn.jsdelivr.net/gh/rastikerdar/vazirmatn@v33.003/Vazirmatn-font-face.css');
    @page { size: A4; margin: 10mm; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: Vazirmatn, sans-serif; background: #fff; color: #0f172a; padding: 10px; font-size: 11px; line-height: 1.5; }
    
    .invoice-box { max-width: 800px; margin: auto; border: 1px solid #cbd5e1; padding: 16px; border-radius: 4px; }
    
    .header { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; border-bottom: 2px solid #0284c7; padding-bottom: 12px; margin-bottom: 16px; }
    .header .brand { text-align: right; }
    .header .brand h1 { font-size: 14px; color: #0f172a; font-weight: 800; margin-bottom: 2px; }
    .header .center-title { text-align: center; display: flex; flex-direction: column; align-items: center; justify-content: center; }
    .header .center-title .arq { font-size: 14px; font-weight: 900; color: #0f172a; }
    .header .center-title .desc { font-size: 9px; color: #64748b; font-weight: 600; }
    .header .doc-info { text-align: left; }
    .header .doc-info .meta { font-size: 10px; color: #64748b; font-weight: 600; }
    
    .parties { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 16px; }
    .party-box { border: 1px solid #cbd5e1; border-radius: 4px; padding: 8px 10px; background: #f8fafc; }
    .party-box .title { font-size: 10px; color: #334155; font-weight: 700; border-bottom: 1px solid #cbd5e1; padding-bottom: 4px; margin-bottom: 6px; text-align: right; }
    .info-grid { display: grid; grid-template-columns: 50px 1fr; gap: 4px 8px; }
    .info-lbl { color: #64748b; font-size: 10px; font-weight: 600; text-align: right; }
    .info-val { color: #0f172a; font-size: 11px; font-weight: 500; text-align: right; word-break: break-word; }
    
    /* تنظیمات قفل شده جدول */
    table { width: 100%; border-collapse: collapse; margin-bottom: 16px; table-layout: fixed; }
    th, td { border: 1px solid #cbd5e1; padding: 8px 6px; font-size: 11px; }
    th { background: #f1f5f9; font-weight: 700; color: #334155; font-size: 11px; text-align: center; white-space: nowrap; }
    td { vertical-align: middle; }
    
    /* کلاس‌های ترازبندی */
    .td-center { text-align: center; }
    .td-right { text-align: right; }
    .td-left { text-align: left; direction: ltr; font-variant-numeric: tabular-nums; }
    
    .summary-container { display: flex; flex-direction: column; align-items: flex-end; margin-bottom: 24px; }
    .summary-table { width: 330px; border-collapse: collapse; table-layout: fixed; margin-bottom: 8px; }
    .summary-table td { border: 1px solid #cbd5e1; padding: 8px 10px; font-size: 11px; }
    .summary-table .col-lbl { text-align: right; color: #334155; font-weight: 600; }
    .summary-table .col-val { text-align: left; direction: ltr; font-variant-numeric: tabular-nums; }
    .summary-table .total-row { background: #f1f5f9; font-weight: 700; color: #0f172a; }
    
    .amount-words { width: 330px; font-size: 11px; font-weight: 600; padding: 8px 10px; background: #f8fafc; border: 1px dashed #cbd5e1; border-radius: 4px; text-align: right; color: #0f172a; line-height: 1.6; box-sizing: border-box; }
    .footer { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-top: 30px; padding-top: 16px; border-top: 1px dashed #cbd5e1; }
    .sign-box { text-align: center; font-size: 10px; color: #64748b; }
    .sign-space { height: 60px; }
  </style>
</head>
<body>
<div class="invoice-box">
  
  <div class="header">
    <div class="brand">
      <h1>${farmName}</h1>
    </div>
    
    <div class="center-title">
      <div class="arq">هو الرزاق</div>
      <div class="desc">او روزی‌دهنده است</div>
    </div>

    <div class="doc-info">
      <div class="meta">تاریخ چاپ: ${getGlobalFormat().date(getTodayJalali())}</div>
    </div>
  </div>

  <div class="parties">
    <div class="party-box">
      <div class="title">مشخصات فروشنده</div>
      <div class="info-grid">
        <div class="info-lbl">نام:</div><div class="info-val">${farmName}</div>
        <div class="info-lbl">نشانی:</div><div class="info-val">${farmAddr || '—'} ${farmCity ? `(${farmCity})` : ''}</div>
        <div class="info-lbl">کد پستی:</div><div class="info-val">${farmPostal ? getGlobalFormat().code(farmPostal) : '—'}</div>
        <div class="info-lbl">تلفن:</div><div class="info-val">${farmPhone ? getGlobalFormat().code(farmPhone) : '—'}</div>
      </div>
    </div>
    <div class="party-box">
      <div class="title">مشخصات خریدار</div>
      <div class="info-grid">
        <div class="info-lbl">نام:</div><div class="info-val">${party?.name || '—'}</div>
        <div class="info-lbl">نشانی:</div><div class="info-val">${party?.address || '—'} ${party?.city ? `(${party.city})` : ''}</div>
        <div class="info-lbl">کد ملی:</div><div class="info-val">${party?.nationalId ? getGlobalFormat().code(party.nationalId) : '—'}</div>
        <div class="info-lbl">تلفن:</div><div class="info-val">${party?.phone ? getGlobalFormat().code(party.phone) : '—'}</div>
      </div>
    </div>
  </div>

  <table>
    <thead>
      <tr>
        <th style="width: 40px;">ردیف</th>
        <th style="width: 80px;">تاریخ</th>
        <th>شرح عملیات</th>
        <th style="width: 110px;">بدهی (تومان)</th>
        <th style="width: 110px;">پرداخت (تومان)</th>
        <th style="width: 110px;">مانده (تومان)</th>
      </tr>
    </thead>
    <tbody>
      ${rows}
    </tbody>
  </table>

  <div class="summary-container">
    <table class="summary-table">
      <tr><td class="col-lbl">جمع کل بدهی:</td><td class="col-val">${getGlobalFormat().money(totalDebit, { withUnit: false })}</td></tr>
      <tr><td class="col-lbl">مجموع پرداخت:</td><td class="col-val">${getGlobalFormat().money(totalCredit, { withUnit: false })}</td></tr>
      <tr class="total-row"><td class="col-lbl">مانده نهایی:</td><td class="col-val" style="color: ${netBalance > 0 ? '#dc2626' : '#16a34a'}">${getGlobalFormat().money(Math.abs(netBalance), { withUnit: false })} ${netBalance < 0 ? '(بستانکار)' : ''}</td></tr>
    </table>
    <div class="amount-words">
      <strong>مانده نهایی به حروف:</strong> ${numberToWords(Math.abs(netBalance))} تومان ${netBalance < 0 ? '(بستانکار)' : ''}
    </div>
  </div>

  <div class="footer">
    <div class="sign-box">
      <div>مهر و امضای فروشنده</div>
      <div class="sign-space"></div>
    </div>
    <div class="sign-box">
      <div>امضای خریدار</div>
      <div class="sign-space"></div>
    </div>
  </div>

</div>
</body>
</html>`;
  };

  const handlePrint = () => {
    if (!party || lines.length === 0) return;
    printHTML(buildHTML());
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="🧾 صورت‌حساب طرف حساب"
      size="lg"
      footer={
        <ModalFooter actions={[
          { label: 'چاپ / PDF', role: 'primary', onClick: handlePrint, disabled: !partyId || lines.length === 0 },
          { label: t('action_close'), role: 'secondary', onClick: onClose },
        ]} />
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 8, paddingTop: 12 }}>
        <Field label="طرف حساب" required>
          <SmartSelect
            value={partyId}
            placeholder={t('label_select_placeholder')}
            modalTitle="انتخاب طرف حساب"
            options={parties.map(c => {
              const rolesStr = (c.roles || []).map((r: any) => ROLE_LABEL[r as keyof typeof ROLE_LABEL] || r).join('، ');
              return {
                value: c.id,
                label: c.name,
                subtitle: rolesStr || undefined,
                icon: 'contact_user',
              };
            })}
            onChange={val => setPartyId(val)}
          />
        </Field>
        
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, direction: 'rtl' }}>
          <Field label={t('label_date_from')}>
            <DatePicker value={fromDate} onChange={setFromDate} />
          </Field>
          <Field label={t('label_date_to')}>
            <DatePicker value={toDate} onChange={setToDate} autoToday />
          </Field>
        </div>
      </div>

      {partyId && lines.length === 0 && (
        <div style={{ padding: 24, textAlign: 'center', color: 'var(--muted)', fontSize: 'var(--fs-sm)' }}>
          تراکنشی در این بازه برای این طرف حساب وجود ندارد.
        </div>
      )}

      {partyId && lines.length > 0 && (
        <>
          {/* خلاصه حساب */}
          <div style={{
            display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8,
            padding: 'var(--pad-normal)', background: 'var(--input-bg)',
            borderRadius: 'var(--r-sm)', marginTop: 8, marginBottom: 12, fontSize: 'var(--fs-sm)', textAlign: 'center',
          }}>
            <div>
              <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--muted)' }}>مجموع بدهی</div>
              <div style={{ fontWeight: 700, color: 'var(--danger)' }}>{getGlobalFormat().money(totalDebit, { withUnit: false })} ت</div>
            </div>
            <div>
              <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--muted)' }}>مجموع پرداخت</div>
              <div style={{ fontWeight: 700, color: 'var(--accent)' }}>{getGlobalFormat().money(totalCredit, { withUnit: false })} ت</div>
            </div>
            <div>
              <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--muted)' }}>مانده نهایی</div>
              <div style={{ fontWeight: 700, color: netBalance > 0 ? 'var(--danger)' : 'var(--accent)' }}>
                {getGlobalFormat().money(Math.abs(netBalance), { withUnit: false })} ت
              </div>
            </div>
          </div>

          {/* کارت‌های روزانه */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {groupedLines.map((day, dIdx) => (
              <div key={dIdx} style={{ background: 'var(--card)', borderRadius: 'var(--r-lg)', border: '1px solid var(--border)', overflow: 'hidden' }}>
                
                {/* هدر روز */}
                <div style={{ padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', borderBottom: '2px solid var(--border)', background: 'var(--bg)' }}>
                  <div style={{ fontSize: '14px', fontWeight: 700 }}>{getGlobalFormat().date(day.date)}</div>
                  <div style={{ fontSize: '11px', color: 'var(--muted)' }}>{day.lines.length} تراکنش</div>
                </div>
                
                {/* ردیف‌های تراکنش */}
                <div style={{ padding: '0 16px 8px' }}>
                  {day.lines.map((l, i) => {
                    const isPaymentOut = l.debit > 0 && (l.kind === 'payment_cash' || l.kind === 'payment_card' || l.kind === 'payment_check');
                    const info = isPaymentOut ? { icon: 'cash', label: t('payment'), color: 'var(--danger)' } : KIND_INFO[l.kind];
                    const checkInfo = l.checkStatus ? CHECK_INFO[l.checkStatus] : null;
                    const isDebit = l.debit > 0;
                    const amount = isDebit ? l.debit : l.credit;
                    
                    return (
                      <div key={i} style={{
                        display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) auto',
                        alignItems: 'center', gap: 12, padding: '10px 0',
                        borderTop: i > 0 ? '1px dashed var(--border)' : 'none'
                      }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 3, minWidth: 0 }}>
                          <div style={{ fontSize: '12px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                            <span style={{ flexShrink: 0 }}>{renderMaybeIcon(info.icon, 16)}</span>
                            <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{info.label}</span>
                            {l.docNumber && (l.kind === 'deal' || l.kind === 'invoice_sale' || l.kind === 'invoice_purchase' || l.kind === 'advance') && <span style={{ fontSize: '11px', color: 'var(--dim)', fontWeight: 400 }}>({l.docNumber})</span>}
                          </div>
                          <div style={{ fontSize: '10.5px', color: 'var(--muted)', paddingRight: 22, display: 'flex', alignItems: 'center', gap: 4, minWidth: 0 }}>
                            {l.description ? <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', flex: 1 }}>{l.description}</span> : null}
                            {l.kind === 'payment_check' && (l.checkNo || l.bank) && (
                               <span style={{ color: 'var(--dim)' }}> • #{l.checkNo} {l.bank}</span>
                            )}
                            {checkInfo && (
                              <span style={{ padding: '1px 4px', borderRadius: 'var(--r-sm)', background: checkInfo.bg, color: checkInfo.color, fontSize: '9px', fontWeight: 600, flexShrink: 0 }}>
                                {checkInfo.label}
                              </span>
                            )}
                          </div>
                        </div>
                        
                        <div style={{ minWidth: '110px', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 2 }}>
                           <span style={{ fontSize: '13px', fontWeight: 700, color: isDebit ? 'var(--danger)' : 'var(--accent)', fontVariantNumeric: 'tabular-nums', direction: 'ltr' }}>
                              {isDebit ? '+' : '-'}{getGlobalFormat().money(amount, { withUnit: false })}
                           </span>
                           <span style={{ fontSize: '9px', padding: '1px 5px', borderRadius: '4px', fontWeight: 500, background: isDebit ? 'var(--danger-soft)' : 'var(--accent-soft)', color: isDebit ? 'var(--danger)' : 'var(--accent)' }}>
                              {isDebit ? 'بدهکار' : 'بستانکار'}
                           </span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* فوتر روز */}
                <div style={{ padding: '10px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg)', borderTop: '1px solid var(--border)' }}>
                  <span style={{ fontSize: '11px', color: 'var(--muted)' }}>مانده پایان روز</span>
                  <span style={{ fontSize: '13px', fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
                    {getGlobalFormat().money(day.endBalance)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
      </Modal>
  );
}
