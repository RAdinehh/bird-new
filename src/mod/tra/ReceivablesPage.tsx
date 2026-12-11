import { AlertBox } from '../../shr/components/ui/AlertBox';
import { t } from '../../shr/domain/dictionary';
import { OptionIcon } from '../../shr/components/OptionIcon';
import { useFormat } from '../../shr/units/useFormat';
/**
 * ReceivablesPage — مطالبات/بدهی با aging
 */
import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { daysUntilDue, dueLabel, computeUpcoming, computeUpcomingDeals, dueTone } from './helpers';
import DeferModal from './components/DeferModal';
import InvoicePayModal from './components/InvoicePayModal';
import DeferHistoryModal from './components/DeferHistoryModal';
import ReminderModal from './components/ReminderModal';
import { useTra, remaining, paidSumAllocated, WORKFLOW_LABEL, computeDealBalance, dealDaysUntilDue, isDealOpen, computeUnappliedAdvances, type Invoice, type Deal, type Deferral } from './store';
import { useCtc } from '../ctc/store';
import { Btn, Empty, PageContainer } from '../../shr/components/ui';
import EntityLink from '../../shr/components/EntityLink';
import { showSuccess, showConfirmAsync } from '../../cor/store/dialog';
import { toastMsg } from '../../cor/store/toast';
import { Line, tab, CAT_LABEL } from './helpers';
import { useFilterSort, FilterBar, getTraReceivablesConfig, getTraDealsConfig } from '../../shr/filter';
import MultiPayModal from './components/MultiPayModal';
import DealPayModal from './components/DealPayModal';
import SummaryBox from './components/SummaryBox';
import StatementModal from './components/StatementModal';
import ApplyAdvanceModal from './components/ApplyAdvanceModal';
import AgingBuckets from './components/AgingBuckets';
import ChecksModal from './components/ChecksModal';
import { agingBucketFromDue } from './formulas';
import { UI_TOKENS } from '../../shr/ui/uiTokens';
import { agingBucketFromDeal, computeOverpayment, getTodayJalali } from './calc';
import HelpBanner from '../../shr/components/HelpBanner';
import { AppIcon } from '../../shr/icons/AppIcons';


export default function ReceivablesPage({ active = true }: { active?: boolean } = {}) {
  const fmt = useFormat();
  const { invoices, deals, updateInvoice, updateDeal, allocations, addReminder } = useTra();
  const navigate = useNavigate();
  const { contacts } = useCtc();
  const [multiPayOpen, setMultiPayOpen] = useState(false);
  const [multiPayPrefill, setMultiPayPrefill] = useState<{ partyId: string; invoiceId: string } | null>(null);
  const [kind, setKind] = useState<'sale' | 'purchase' | 'deal'>('sale');
  const [deferModal, setDeferModal] = useState<{ kind: 'invoice' | 'deal'; id: string; oldDate: string } | null>(null);
  const [deferDate, setDeferDate] = useState('');
  const [deferReason, setDeferReason] = useState('');
  const [showUpcoming, setShowUpcoming] = useState(false);
  const [dealPayTarget, setDealPayTarget] = useState<Deal | null>(null);
  const [invoicePayTarget, setInvoicePayTarget] = useState<Invoice | null>(null);
  const [applyAdvanceTarget, setApplyAdvanceTarget] = useState<Invoice | null>(null);
  const [statementOpen, setStatementOpen] = useState(false);
  const [checksOpen, setChecksOpen] = useState(false);
  const [reminderInvoiceId, setReminderInvoiceId] = useState<string | null>(null);
  const [reminderDealId, setReminderDealId] = useState<string | null>(null);
  const [historyTarget, setHistoryTarget] = useState<{ kind: 'invoice' | 'deal'; id: string; label: string; deferrals: Deferral[] | undefined } | null>(null);

  const openInvoices = useMemo(
    () => invoices.filter(i => i.type === kind && remaining(i, allocations) > 0 && i.disputeStatus !== 'open'),
    [invoices, allocations, kind]
  );

  const openDeals = useMemo(
    () => deals.filter(d => isDealOpen(d, invoices)),
    [deals, invoices]
  );




  // فیلتر/مرتب
  const config = useMemo(() => {
    const partyNames: Record<string, string> = {};
    openInvoices.forEach(i => {
      if (i.partyId && !partyNames[i.partyId]) {
        const c = contacts.find(x => x.id === i.partyId);
        if (c) partyNames[i.partyId] = c.name;
      }
    });
    return getTraReceivablesConfig({ partyNames });
  }, [openInvoices, contacts]);

  // 🆕 B7: config معاملات — برای تب «معاملات»
  const dealConfig = useMemo(() => {
    const partyNames: Record<string, string> = {};
    openDeals.forEach(d => {
      if (d.partyId && !partyNames[d.partyId]) {
        const c = contacts.find(x => x.id === d.partyId);
        if (c) partyNames[d.partyId] = c.name;
      }
    });
    return getTraDealsConfig({ partyNames });
  }, [openDeals, contacts]);
  const { filtered, filters, setFilter, clearFilter, sort, setSort, toggleSort,
          resetAll, hasActiveFilters, total: totalFiltered, count, sortStack, appendSort } = useFilterSort<Invoice>({
    items: openInvoices,
    filters: config.filterDefs,
    sorts: config.sortDefs,
    persistKey: config.persistKey,
    initialSort: config.initialSort,
  });

  // 🆕 B7: filter/sort موازی برای معاملات
  const dealFS = useFilterSort<Deal>({
    items: openDeals,
    filters: dealConfig.filterDefs,
    sorts: dealConfig.sortDefs,
    persistKey: dealConfig.persistKey,
    initialSort: dealConfig.initialSort,
  });

  const upcoming = useMemo(() => computeUpcoming(openInvoices), [openInvoices]);
  const upcomingDeals = useMemo(() => computeUpcomingDeals(openDeals), [openDeals]);



  // 🆕 Deal aging buckets (Phase B3) — same pattern as invoice

  const totalOpen = filtered.reduce((a, inv) => a + remaining(inv, allocations), 0);
  const totalInvoiced = filtered.reduce((a, inv) => a + (inv.total || 0), 0);
  const settledAmount = Math.max(0, totalInvoiced - totalOpen);
  const dueSoonAmount = upcoming.reduce((a, u) => a + remaining(u.inv, allocations), 0);
  const overdueCount = openInvoices.filter(i => {
    const d = daysUntilDue(i);
    return d !== null && d < 0;
  }).length;
  const soonCount = openInvoices.filter(i => {
    const d = daysUntilDue(i);
    return d !== null && d >= 0 && d <= 7;
  }).length;

  // Deal computations (Phase 1)
  const dealTotalOpen = openDeals.reduce((s, d) => s + computeDealBalance(d).balance, 0);
  // 🆕 «کل معاملات» = Σ myShare (سهم طرف)، نه مانده — استاندارد Odoo/SAP FI-AR
  const dealTotalMyShare = openDeals.reduce((s, d) => s + computeDealBalance(d).myShare, 0);
  // 🆕 Stage 3-4: پرداخت‌های خالص‌شده معاملات (settledAmount)
  const dealSettledAmount = openDeals.reduce((s, d) => {
    const bal = computeDealBalance(d);
    return s + Math.max(0, bal.paidIn - bal.paidOut);
  }, 0);
  // 🆕 Stage 3-4: معاملات نزدیک سرسید (۰-۷ روز)
  const dealDueSoonAmount = openDeals.reduce((s, d) => {
    const days = dealDaysUntilDue(d);
    if (days === null || days < 0 || days > 7) return s;
    return s + Math.abs(computeDealBalance(d).balance);
  }, 0);
  const dealOverdueCount = openDeals.filter(d => {
    const days = dealDaysUntilDue(d);
    return days !== null && days < 0;
  }).length;
  const dealSoonCount = openDeals.filter(d => {
    const days = dealDaysUntilDue(d);
    return days !== null && days >= 0 && days <= 7;
  }).length;
  const effectiveTotal = kind === 'deal' ? dealTotalOpen : totalOpen;
  const effectiveOverdueCount = kind === 'deal' ? dealOverdueCount : overdueCount;
  const effectiveSoonCount = kind === 'deal' ? dealSoonCount : soonCount;


  const openDefer = (inv: Invoice) => {
    const old = inv.dueDate || inv.date || getTodayJalali();
    setDeferModal({ kind: 'invoice', id: inv.id, oldDate: old });
    setDeferDate(old);
    setDeferReason('');
  };

  const openDealDefer = (d: Deal) => {
    const old = d.dueDate || d.date || getTodayJalali();
    setDeferModal({ kind: 'deal', id: d.id, oldDate: old });
    setDeferDate(old);
    setDeferReason('');
  };

  const doDefer = () => {
    if (!deferModal || !deferDate) return;
    const newDeferral: Deferral = {
      id: crypto.randomUUID(),
      fromDate: deferModal.oldDate,
      toDate: deferDate,
      reason: deferReason,
      createdAt: new Date().toISOString(),
    };
    if (deferModal.kind === 'invoice') {
      const inv = invoices.find(i => i.id === deferModal.id);
      if (!inv) return;
      updateInvoice(inv.id, {
        dueDate: deferDate,
        deferrals: [...(inv.deferrals || []), newDeferral],
        remindersMuted: false,
      });
    } else {
      const d = deals.find(x => x.id === deferModal.id);
      if (!d) return;
      updateDeal(d.id, {
        dueDate: deferDate,
        deferrals: [...(d.deferrals || []), newDeferral],
      });
    }
    showSuccess('سرسید به تعویق افتاد');
    setDeferModal(null);
  };

  const handleVoidLatestDeferral = async () => {
    if (!historyTarget) return;
    const defs = historyTarget.deferrals || [];
    if (defs.length === 0) return;

    const ok = await showConfirmAsync(
      'حذف آخرین تعویق',
      'آخرین تعویق حذف شود؟ تاریخ سرسید به تعویق قبلی بازخواهد گشت.',
      { danger: true, confirmText: t('action_delete') }
    );
    if (!ok) return;

    const remaining = defs.slice(0, -1);
    const newDueDate = remaining.length > 0
      ? remaining[remaining.length - 1].toDate
      : defs[0].fromDate;

    try {
      if (historyTarget.kind === 'invoice') {
        updateInvoice(historyTarget.id, { deferrals: remaining, dueDate: newDueDate });
      } else {
        updateDeal(historyTarget.id, { deferrals: remaining, dueDate: newDueDate });
      }
      toastMsg.success('آخرین تعویق حذف شد');
      setHistoryTarget(null);
    } catch (e) {
      console.error('[void-deferral]', e);
      toastMsg.error('خطا در حذف تعویق');
    }
  };

  return (
    <PageContainer>
      {/* سوییچ نوع — فشرده */}
      <div style={{ display: 'flex', gap: 6, marginBottom: 4 }}>
        <button onClick={() => setKind('sale')} style={tab(kind === 'sale')}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><OptionIcon icon="pay_cash" size={UI_TOKENS.icon.inlineHint} moduleId="tra" /> مطالبات</span>
        </button>
        <button onClick={() => setKind('purchase')} style={tab(kind === 'purchase')}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><OptionIcon icon="pay_check" size={UI_TOKENS.icon.inlineHint} moduleId="tra" /> بدهی</span>
        </button>
        <button onClick={() => setKind('deal')} style={tab(kind === 'deal')}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><OptionIcon icon="handshake_deal_green" size={UI_TOKENS.icon.inlineHint} moduleId="tra" /> {t('trades')}</span>
        </button>
      </div>

                {/* Actions — به سبک tab */}
                <div style={{ display: 'grid', gridTemplateColumns: kind === 'deal' ? '1fr 1fr' : 'repeat(3, 1fr)', gap: 6, marginBottom: 8 }}>
                  {kind !== 'deal' && (
                    <button
                      type="button"
                      onClick={() => { setMultiPayPrefill(null); setMultiPayOpen(true); }}
                      style={tab(multiPayOpen)}
                    >
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>{kind === 'sale' ? 'دریافت گروهی' : 'پرداخت گروهی'}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setStatementOpen(true)}
                    style={tab(statementOpen)}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>صورت‌حساب</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setChecksOpen(true)}
                    style={tab(checksOpen)}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>چک‌ها</span>
                  </button>
                </div>

      {/* خلاصه — یه خط */}
      <SummaryBox kind={kind} totalInvoiced={kind === 'deal' ? dealTotalMyShare : totalInvoiced} totalOpen={effectiveTotal} settledAmount={kind === 'deal' ? dealSettledAmount : settledAmount} dueSoonAmount={kind === 'deal' ? dealDueSoonAmount : dueSoonAmount} openCount={kind === 'deal' ? openDeals.length : openInvoices.length} />

      {/* FilterBar */}
      {kind === 'deal' ? (
        <FilterBar
          filterDefs={dealConfig.filterDefs}
          sortDefs={dealConfig.sortDefs}
          filterState={dealFS.filters}
          sortState={dealFS.sort}
          setFilter={dealFS.setFilter}
          clearFilter={dealFS.clearFilter}
          setSort={dealFS.setSort}
          toggleSort={dealFS.toggleSort}
          sortStack={dealFS.sortStack}
          appendSort={dealFS.appendSort}
          resetAll={dealFS.resetAll}
          hasActiveFilters={dealFS.hasActiveFilters}
          total={dealFS.total}
          count={dealFS.count}
        />
      ) : (
        <FilterBar
          filterDefs={config.filterDefs}
          sortDefs={config.sortDefs}
          filterState={filters}
          sortState={sort}
          setFilter={setFilter}
          clearFilter={clearFilter}
          setSort={setSort}
          toggleSort={toggleSort}
          sortStack={sortStack}
          appendSort={appendSort}
          resetAll={resetAll}
          hasActiveFilters={hasActiveFilters}
          total={totalFiltered}
          count={count}
        />
      )}

      {/* خالی */}
      {effectiveTotal === 0 ? (
        <Empty
          icon={<OptionIcon icon={kind === 'sale' ? 'stock_in' : kind === 'deal' ? 'handshake_deal_green' : 'stock_out'} size={UI_TOKENS.icon.heroEmpty} moduleId="tra" />}
          title={kind === 'sale' ? 'طلبی وجود ندارد' : kind === 'deal' ? 'معامله باز وجود ندارد' : 'بدهی وجود ندارد'}
          desc={kind === 'deal' ? 'همه‌ی معاملات تسویه شده‌اند.' : 'همه‌ی فاکتورها تسویه شده‌اند.'}
        />
      ) : null}

          {/* Deal buckets (Phase B3) */}
      {kind === 'deal' && effectiveTotal !== 0 ? (
        <>
          <AgingBuckets
            items={dealFS.filtered}
            bucketOf={(d) => agingBucketFromDeal(d)}
            sumOf={(d) => computeDealBalance(d).balance}
renderSummary={(d) => {
              const bal = computeDealBalance(d);
              const party = contacts.find(c => c.id === d.partyId);
              const days = dealDaysUntilDue(d);
              const tone = dueTone(days);
              const dueColor = tone === 'green' ? 'var(--accent)' : tone === 'red' ? 'var(--danger)' : 'var(--warn)';
              return (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flex: 1, minWidth: 0 }}>
                      <span style={{ fontSize: 'var(--fs-sm)', fontWeight: 800, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', color: 'var(--text)' }}>
                        {party?.name || '—'}
                      </span>
                      {(() => {
                        const _c = Number(party?.creditBalance) || 0;
                        if (_c <= 0.5) return null;
                        return (
                          <span style={{ fontSize: 'var(--fs-2xs)', fontWeight: 700, padding: '2px 6px', borderRadius: 4, color: 'var(--accent)', background: 'var(--accent-soft)', border: '1px solid var(--accent-border)', whiteSpace: 'nowrap', flexShrink: 0 }}>
                            <AppIcon name="wallet_coins" size={UI_TOKENS.icon.inlineHint} style={{ marginLeft: 4 }} />{fmt.count(_c)}
                          </span>
                        );
                      })()}
                    </div>
                    <span style={{ fontSize: 'var(--fs-sm)', fontWeight: 800, fontVariantNumeric: 'tabular-nums', flexShrink: 0, color: bal.balance > 0 ? 'var(--danger)' : bal.balance < 0 ? 'var(--accent)' : 'var(--muted)' }}>
                      {fmt.money(Math.abs(bal.balance))}
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4, flex: 1, minWidth: 0 }}>
                      <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 500, color: 'var(--muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {d.description || '—'}
                      </span>
                      {days !== null && (
                        <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 600, color: dueColor }}>
                          {dueLabel(days)}
                        </span>
                      )}
                    </div>
                    <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--dim)', fontVariantNumeric: 'tabular-nums', flexShrink: 0 }}>
                      {d.dealNumber || ''}
                    </span>
                  </div>
                </div>
              );
            }}
renderDetails={(d) => {
                  const bal = computeDealBalance(d);
                  const balColor = bal.balance > 0 ? 'var(--danger)' : bal.balance < 0 ? 'var(--accent)' : 'var(--muted)';
                  return (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
                      <div>
                        <Line l="فروش کل" v={fmt.money(bal.totalSales)} />
                        <Line l="کمیسیون" v={fmt.money(bal.commission)} />
                        <Line l="سهم شما" v={fmt.money(bal.myShare)} />
                      </div>
                      <div>
                        <Line l="دریافت‌شده" v={fmt.money(bal.paidIn)} />
                        <Line l="باقی‌مانده" v={<span style={{ fontWeight: 800, color: balColor }}>{fmt.money(Math.abs(bal.balance))}</span>} />
                      </div>
                      {(d.dueDate || (d.deferrals && d.deferrals.length > 0) || d.nextReminderAt || (d.reminderLog && d.reminderLog.length > 0)) && (
                        <div>
                          {d.dueDate && <Line l="سرسید" v={fmt.date(d.dueDate)} />}
                          {d.deferrals && d.deferrals.length > 0 && (
                            <Line l={<><AppIcon name="reminder" size={UI_TOKENS.icon.inlineHint} style={{ marginLeft: 4 }} />تعویق‌ها</>} v={
                              <button type="button" onClick={(e) => { e.stopPropagation(); setHistoryTarget({ kind: 'deal', id: d.id, label: d.dealNumber || d.id.slice(0,6), deferrals: d.deferrals }); }} style={{ background: 'transparent', border: 'none', color: 'var(--accent)', fontSize: 'var(--fs-sm)', fontWeight: 600, cursor: 'pointer', textDecoration: 'underline', fontFamily: 'inherit', padding: 0 }}>
                                {fmt.count(d.deferrals.length)} بار (مشاهده تاریخچه)
                              </button>
                            } />
                          )}
                          {d.reminderLog && d.reminderLog.length > 0 && (
                            <Line l="آخرین یادآوری" v={`${fmt.date(d.reminderLog[d.reminderLog.length - 1].date)}${d.reminderLog[d.reminderLog.length - 1].methodLabel ? ' — ' + d.reminderLog[d.reminderLog.length - 1].methodLabel : ''}`} />
                          )}
                          {d.nextReminderAt && <Line l="یادآوری بعدی" v={fmt.date(d.nextReminderAt)} />}
                        </div>
                      )}
                      <div style={{ display: 'flex', gap: 6, borderTop: '1px solid var(--border)', paddingTop: 12, marginTop: 8 }}>
                        {bal.balance > 0 ? <Btn size="sm" onClick={(e) => { e.stopPropagation(); setDealPayTarget(d); }}>ثبت دریافت</Btn> : <Btn size="sm" onClick={(e) => { e.stopPropagation(); setDealPayTarget(d); }}>ثبت پرداخت</Btn>}
                        <Btn size="sm" variant="outline" onClick={(e) => { e.stopPropagation(); setReminderDealId(d.id); }}><AppIcon name="alert_bell" size={UI_TOKENS.icon.inlineHint} style={{ marginLeft: 4 }} />یادآوری</Btn>
                        <Btn size="sm" variant="outline" onClick={(e) => { e.stopPropagation(); openDealDefer(d); }}><AppIcon name="reminder" size={UI_TOKENS.icon.inlineHint} style={{ marginLeft: 4 }} />تعویق</Btn>
                      </div>
                    </div>
                  );
                }}
          />
        </>
      ) : null}


      {/* Buckets — فقط اگه پر باشن */}
      {kind !== 'deal' && effectiveTotal > 0 ? (
        <AgingBuckets
          items={filtered}
          bucketOf={(inv) => agingBucketFromDue(inv)}
          sumOf={(inv) => remaining(inv, allocations)}
renderSummary={(inv) => {
            const party = contacts.find(c => c.id === inv.partyId);
            const dUntil = daysUntilDue(inv);
            const subject = inv.items?.[0]?.description || CAT_LABEL[inv.category] || inv.category || '—';
            const verb = inv.type === 'sale' ? t('sale') : t('purchase');
            const rem = remaining(inv, allocations);
            const balColor = rem > 0 ? 'var(--danger)' : rem < 0 ? 'var(--accent)' : 'var(--muted)';
            const tone = dueTone(dUntil);
            const dueColor = tone === 'green' ? 'var(--accent)' : tone === 'red' ? 'var(--danger)' : 'var(--warn)';

            return (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flex: 1, minWidth: 0 }}>
                    <span style={{ fontSize: 'var(--fs-sm)', fontWeight: 800, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', color: 'var(--text)' }}>
                      {party?.name || '—'}
                    </span>
                    {(() => {
                      const _c = Number(party?.creditBalance) || 0;
                      if (_c <= 0.5) return null;
                      return (
                        <span style={{ fontSize: 'var(--fs-2xs)', fontWeight: 700, padding: '2px 6px', borderRadius: 4, color: 'var(--accent)', background: 'var(--accent-soft)', border: '1px solid var(--accent-border)', whiteSpace: 'nowrap', flexShrink: 0 }}>
                          <AppIcon name="wallet_coins" size={UI_TOKENS.icon.inlineHint} style={{ marginLeft: 4 }} />{fmt.count(_c)}
                        </span>
                      );
                    })()}
                  </div>
                  <span style={{ fontSize: 'var(--fs-sm)', fontWeight: 800, fontVariantNumeric: 'tabular-nums', flexShrink: 0, color: balColor }}>
                    {fmt.money(rem)}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4, flex: 1, minWidth: 0 }}>
                    <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 500, color: 'var(--muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {verb} {subject}
                    </span>
                    {dUntil !== null && (
                      <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 600, color: dueColor }}>
                        {dueLabel(dUntil)}
                      </span>
                    )}
                  </div>
                  <span style={{ fontSize: 'var(--fs-xs)', fontVariantNumeric: 'tabular-nums', flexShrink: 0 }}>
                    <EntityLink
                      type="invoice"
                      id={inv.id}
                      label={inv.number || '—'}
                      tab={inv.type === 'sale' ? 'sales' : 'purchases'}
                      edit
                    />
                  </span>
                </div>
              </div>
            );
          }}
renderDetails={(inv) => {
            const checkPending = (inv.payments || []).filter(p => p.method === 'check' && (p.status === 'pending' || p.status === 'in_transit'));
            const relatedDeal = inv.relatedDealId ? deals.find(d => d.id === inv.relatedDealId) : null;
            const isLockedFromSettlement = !!inv.relatedSettlementId;
            const op = computeOverpayment(inv, allocations);
            const rem = remaining(inv, allocations);
            const balColor = rem > 0 ? 'var(--danger)' : rem < 0 ? 'var(--accent)' : 'var(--muted)';
            return (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
                {isLockedFromSettlement && (
                  <AlertBox tone="warn" variant="solid" style={{ marginBottom: 8 }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                      <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--warn)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4 }}>از تسویه <AppIcon name="ui_privacy_lock" size={UI_TOKENS.icon.inlineHint} /></span>
                    <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--muted)' }}>برای تغییر، تسویه را ویرایش کنید</span>
                    </div>
                  </AlertBox>
                )}
                <div>
                  <Line l="جمع فاکتور" v={fmt.money(inv.total, { withUnit: false }) + t('unit_toman')} />
                  {op > 0.5 && <Line l="پیش‌پرداخت" v={fmt.money(op, { withUnit: false }) + t('unit_toman')} />}
                </div>
                <div>
                  <Line l="پرداخت‌شده" v={fmt.money(paidSumAllocated(inv, allocations), { withUnit: false }) + t('unit_toman')} />
                  <Line l="باقی‌مانده" v={<span style={{ fontWeight: 800, color: balColor }}>{fmt.money(rem, { withUnit: false })} {t('unit_toman')}</span>} />
                </div>
                {(inv.dueDate || (inv.deferrals && inv.deferrals.length > 0) || inv.nextReminderAt || (inv.reminderLog && inv.reminderLog.length > 0)) && (
                  <div>
                    {inv.dueDate && <Line l="سرسید" v={fmt.date(inv.dueDate)} />}
                    {inv.deferrals && inv.deferrals.length > 0 && (
                      <Line l={<><AppIcon name="reminder" size={UI_TOKENS.icon.inlineHint} style={{ marginLeft: 4 }} />تعویق‌ها</>} v={<button type="button" onClick={(e) => { e.stopPropagation(); setHistoryTarget({ kind: 'invoice', id: inv.id, label: inv.number || inv.id.slice(0,6), deferrals: inv.deferrals }); }} style={{ background: 'transparent', border: 'none', color: 'var(--accent)', fontSize: 'var(--fs-sm)', fontWeight: 600, cursor: 'pointer', textDecoration: 'underline', fontFamily: 'inherit', padding: 0 }}>{fmt.count(inv.deferrals.length)} بار (مشاهده تاریخچه)</button>} />
                    )}
                    {inv.reminderLog && inv.reminderLog.length > 0 && <Line l="آخرین یادآوری" v={`${fmt.date(inv.reminderLog[inv.reminderLog.length - 1].date)}${inv.reminderLog[inv.reminderLog.length - 1].methodLabel ? ' — ' + inv.reminderLog[inv.reminderLog.length - 1].methodLabel : ''}`} />}
                    {inv.nextReminderAt && <Line l="یادآوری بعدی" v={fmt.date(inv.nextReminderAt)} />}
                  </div>
                )}
                {(inv.workflowStatus || relatedDeal || inv.relatedFlockId || checkPending.length > 0) && (
                  <div>
                    {inv.workflowStatus && <Line l={t('label_status')} v={WORKFLOW_LABEL[inv.workflowStatus].replace(/^[^؀-ۿA-Za-z0-9]+/u, '')} />}
                    {relatedDeal && <Line l={t('trade')} v={relatedDeal.dealNumber || relatedDeal.id.slice(0, 6)} />}
                    {inv.relatedFlockId && <Line l={t('flock')} v={inv.items?.[0]?.flockName || 'مشاهده'} />}
                    {checkPending.length > 0 && <Line l="چک‌ها" v={`${fmt.count(checkPending.length)} در جریان (${fmt.money(checkPending.reduce((acc, p) => acc + (p.amount || 0), 0))})`} />}
                  </div>
                )}
                <div style={{ display: 'flex', gap: 6, borderTop: '1px solid var(--border)', paddingTop: 12, marginTop: 8 }}>
                  
                  {!isLockedFromSettlement && rem > 0 && (
                    <Btn size="sm" onClick={(e) => { e.stopPropagation(); setInvoicePayTarget(inv); }}>
                      {inv.type === 'sale' ? 'ثبت دریافت' : 'ثبت پرداخت'}
                    </Btn>
                  )}
                  {!isLockedFromSettlement && rem > 0 && inv.partyId && computeUnappliedAdvances(inv.partyId) > 0.5 && (
                    <Btn size="sm" variant="outline" onClick={(e) => { e.stopPropagation(); setApplyAdvanceTarget(inv); }}><AppIcon name="wallet_coins" size={UI_TOKENS.icon.inlineHint} style={{ marginLeft: 4 }} />پیش‌پرداخت</Btn>
                  )}
                  <Btn size="sm" variant="outline" onClick={(e) => { e.stopPropagation(); setReminderInvoiceId(inv.id); }}><AppIcon name="alert_bell" size={UI_TOKENS.icon.inlineHint} style={{ marginLeft: 4 }} />یادآوری</Btn>
                  <Btn size="sm" variant="outline" onClick={(e) => { e.stopPropagation(); openDefer(inv); }}><AppIcon name="reminder" size={UI_TOKENS.icon.inlineHint} style={{ marginLeft: 4 }} />تعویق</Btn>
                </div>
              </div>
            );
          }}
        />
      ) : null}

      {/* Modal تعویق */}
      <ReminderModal
        open={!!reminderInvoiceId || !!reminderDealId}
        onClose={() => { setReminderInvoiceId(null); setReminderDealId(null); }}
        invoiceId={reminderInvoiceId}
        dealId={reminderDealId}
      />
      <DeferHistoryModal
        open={!!historyTarget}
        onClose={() => setHistoryTarget(null)}
        deferrals={historyTarget?.deferrals}
        invoiceNumber={historyTarget?.label || '—'}
        kind={historyTarget?.kind}
        onVoidLatest={handleVoidLatestDeferral}
      />
      <DeferModal
        deferModal={deferModal}
        onClose={() => setDeferModal(null)}
        deferDate={deferDate}
        setDeferDate={setDeferDate}
        deferReason={deferReason}
        setDeferReason={setDeferReason}
        onConfirm={doDefer}
      />
      <InvoicePayModal
        open={!!invoicePayTarget}
        onClose={() => setInvoicePayTarget(null)}
        invoice={invoicePayTarget}
      />
      <ApplyAdvanceModal
        open={!!applyAdvanceTarget}
        onClose={() => setApplyAdvanceTarget(null)}
        invoice={applyAdvanceTarget}
      />
      <DealPayModal
        open={!!dealPayTarget}
        onClose={() => setDealPayTarget(null)}
        deal={dealPayTarget}
      />
          {kind !== 'deal' && (
            <MultiPayModal
              open={multiPayOpen}
              onClose={() => { setMultiPayOpen(false); setMultiPayPrefill(null); }}
              kind={kind}
              prefillPartyId={multiPayPrefill?.partyId}
              prefillInvoiceId={multiPayPrefill?.invoiceId}
            />
          )}
      <StatementModal
        open={statementOpen}
        onClose={() => setStatementOpen(false)}
        kind={kind}
      />
      <ChecksModal
        open={checksOpen}
        onClose={() => setChecksOpen(false)}
      />
    </PageContainer>
  );
}
