import { t } from '../../shr/domain/dictionary';
import { OptionIcon } from '../../shr/components/OptionIcon';
/**
 * DealsPage — معاملات خاص
 */
import { useFormat, getGlobalFormat } from '../../shr/units/useFormat';
import { scrollToFocusId } from '../../shr/utils/scrollToFocusId';

import { useState, useMemo, useEffect } from 'react';
import { useFab } from '../../shr/hooks/useFab';
import { useTra, DEAL_LABEL, type Deal, type DealType, type SettlementType, type DealGood, type Settlement } from './store';

const DEAL_ICON: Record<string, string> = { consignment: 'deal_consignment', partnership: 'deal_partnership', barter: 'deal_barter', rental: 'deal_rental' };
import { generateDealNumber, dealAgingLevel } from './calc';
import { Row, SectionTitle } from './helpers';
import { useNavigate } from 'react-router-dom';
import { useCtc } from '../ctc/store';
import { useFlk, getAgeDays, getLifecycle } from '../flk/store';
import { useInc } from '../inc/store';
import { useWhs, UNIT_LABEL } from '../whs/store';
import { getUOM, getDefaultUnit } from '../../shr/units/uom';
import { computeGoodsCap, computeDeliveryCap, computeSaleCap, computePaymentCap } from './caps';
import { Btn, BtnRow, CardActions, Empty, Field, Input, MoneyField, PercentField,
  Grid2, Modal, NumField,
  PageContainer, Select, Tag, ErrorBox , Textarea } from '../../shr/components/ui';
import { ACTION_PRESETS } from '../../shr/constants/cardActions';import SmartSelect from '../../shr/components/SmartSelect';
import EntityLink from '../../shr/components/EntityLink';
import { BadgeOverflow, type BadgeItem } from '../../shr/components/ui/BadgeOverflow';
import { FieldHint } from '../../shr/intelligence';;
import ExpandableCard from '../../shr/components/ExpandableCard';
import { useMultiSelect } from '../../shr/multiSelect/useMultiSelect';
import { useFilterSort, FilterBar, getTraDealsConfig } from '../../shr/filter';
import MultiSelectBar from '../../shr/multiSelect/MultiSelectBar';
import DatePicker from '../../shr/components/DatePicker';
import TimePicker from '../../shr/components/TimePicker';
import SettlementModal from './components/SettlementModal';
import SettlementDetailModal from './components/SettlementDetailModal';
import { createInvoiceFromSettlement } from './settlement';
import { applyDealMovements } from './applyDeal';
import DealRecycleBinModal from './components/DealRecycleBinModal';
import SettlementPrint from './components/SettlementPrint';
import DealPrint from './components/DealPrint';
import { toEn } from '../../shr/utils/fa';
import { showConfirmAsync } from '../../cor/store/dialog';
import UndoBar from '../../cor/ui/UndoBar';
import { toastMsg } from '../../cor/store/toast';
import { format as formatJ } from 'date-fns-jalali';
import { logAction } from '../../cor/logger/auditLog';
import { useValidation } from '../../shr/validation/useValidation';
import { useFormErrors } from '../../shr/hooks/useFormErrors';
import { DealSchema } from '../../shr/validation/rules/tra';
import { HELP } from '../../shr/help/helpTexts';
import HelpBanner from '../../shr/components/HelpBanner';

import { useDealCalc, useDealStats } from './deals/useDealCalc';
import { type F, empty, STATUS_LABEL, isSameIdentity } from './deals/types';
import { AppIcon } from '../../shr/icons/AppIcons';
import { UI_TOKENS } from '../../shr/ui/uiTokens';
function resolveUnitLabel(unit: unknown): string {
  if (typeof unit !== "string") return "";
  const validKeys = Object.keys(UNIT_LABEL) as Array<keyof typeof UNIT_LABEL>;
  const matched = validKeys.find((k) => k === unit);
  return matched ? UNIT_LABEL[matched] : unit;
}

export default function DealsPage({ active = true }: { active?: boolean } = {}) {
  const fmt = useFormat();
  const navigate = useNavigate();
  const { deals, invoices, addDeal, updateDeal, deleteDeal, addSettlement, updateSettlement, deleteSettlement, undoSettlement, reopenSettlement, settlements, addInvoice, reopenDeal, listDeletedDeals } = useTra();
  const { flocks } = useFlk();
  const { hatches } = useInc();

  const getSourceInfo = (g: DealGood) => {
    if ((g.source || 'flock') === 'flock' && g.existingFlockId) {
      const f = flocks.find(x => x.id === g.existingFlockId);
      if (f) {
        const age = getAgeDays(f);
        const lc = getLifecycle(f.type, age, f.endOfCycleDay ?? null, null, f.layingStartDay ?? null);
        const typeLabel = f.type === 'layer' ? t('farm_layer') : f.type === 'broiler' ? t('farm_broiler') : t('farm_breeder');
        return {
          available: computeGoodsCap(g, form.id || 'new', deals, Number(f.currentCount || 0), form.id ? undefined : form.goods),
          label: 'گله ' + f.name,
          rows: [
            [t('label_type'), typeLabel],
            ['سن', `${getGlobalFormat().day(age)} روز`],
            ['فاز', lc.label],
            [t('label_status'), f.status === 'active' ? t('status_active') : t('status_inactive')],
          ] as Array<[string, string]>,
        };
      }
    }
    if (g.source === 'hatch' && g.hatchId) {
      const h = hatches.find(x => x.id === g.hatchId);
      if (h) {
        return {
          available: computeGoodsCap(g, form.id || 'new', deals, Number(h.hatched || 0), form.id ? undefined : form.goods),
          label: t('hatch') + h.date,
          rows: [
            [t('flock_hatch_date'), getGlobalFormat().date(h.date)],
            ['هچ موفق', `${getGlobalFormat().count(h.hatched || 0)} جوجه`],
            ['نطفه‌داری نشده', getGlobalFormat().count(h.unhatched || 0)],
          ] as Array<[string, string]>,
        };
      }
    }
    if (g.stockItemId) {
      const it = whsItems.find(x => x.id === g.stockItemId);
      if (it) {
        return {
          available: Number(it.currentStock || 0),
          label: t('inventory') + it.name,
          rows: [
            [t('label_unit'), resolveUnitLabel(it.unit) || it.unit],
            ['قیمت آخرین', (it.lastPrice || 0) > 0 ? getGlobalFormat().money(Number(it.lastPrice)) : '—'],
          ] as Array<[string, string]>,
        };
      }
    }
    if (g.linkedItemId) {
      const it = whsItems.find(x => x.id === g.linkedItemId);
      if (it) {
        return {
          available: Number(it.currentStock || 0),
          label: t('inventory') + it.name,
          rows: [
            [t('label_unit'), resolveUnitLabel(it.unit) || it.unit],
          ] as Array<[string, string]>,
        };
      }
    }
    return null;
  };
  const whsItems = useWhs(s => s.items);
  const { contacts } = useCtc();

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<F>(empty());

  const handleSourceChange = (goodId: string, updates: Partial<DealGood>) => {
    const current = form.goods.find(g => g.id === goodId);
    if (!current) return;

    const updated = { ...current, ...updates };
    const duplicate = form.goods.find(g => g.id !== goodId && isSameIdentity(g, updated));

    if (duplicate) {
      setForm(f => ({
        ...f,
        goods: f.goods
          .filter(g => g.id !== goodId)
          .map(g => g.id === duplicate.id
            ? { ...g, quantity: (g.quantity || 0) + (current.quantity || 0) }
            : g),
      }));
      toastMsg.info('کالای تکراری ادغام شد — مقدار جمع شد');
    } else {
      setForm(f => ({ ...f, goods: f.goods.map(g => g.id === goodId ? updated : g) }));
    }
  };
  const [err, setErr] = useState('');
  const [undoData, setUndoData] = useState<{ item: any | any[] } | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [printDeal, setPrintDeal] = useState<Deal | null>(null);
  const [settlementOpen, setSettlementOpen] = useState(false);
  const [recycleOpen, setRecycleOpen] = useState(false);
  const [printSettlement, setPrintSettlement] = useState<{ settlement: Settlement; deal: Deal } | null>(null);
  const [settlementDeal, setSettlementDeal] = useState<Deal | null>(null);
  const [viewSettlement, setViewSettlement] = useState<{ settlement: Settlement; deal: Deal } | null>(null);

  // فیلتر/مرتب
  const config = useMemo(() => {
    const partyNames: Record<string, string> = {};
    deals.forEach(d => {
      if (d.partyId && !partyNames[d.partyId]) {
        const c = contacts.find(x => x.id === d.partyId);
        if (c) partyNames[d.partyId] = c.name;
      }
    });
    return getTraDealsConfig({ partyNames });
  }, [deals, contacts]);
  const { filtered: list, filters, setFilter, clearFilter, sort, setSort, toggleSort,
          resetAll, hasActiveFilters, total, count, sortStack, appendSort } = useFilterSort<Deal>({
    items: deals,
    filters: config.filterDefs,
    sorts: config.sortDefs,
    persistKey: config.persistKey,
    initialSort: config.initialSort,
  });

  const undoDelete = () => {
    if (!undoData) return;
    const raw = (undoData as any).item;
    const arr: any[] = Array.isArray(raw) ? raw : [raw];
    try {
      for (const it of arr) {
        try { addDeal(it); } catch {}
      }
      toastMsg.restoredBulk(arr.length, t('label_item_count'))
    } catch { toastMsg.error('بازگردانی ناموفق') }
    setUndoData(null);
  };
  // ─── Multi-Select ───
  const ms = useMultiSelect({
    items: list,
    getId: (x: any) => x.id,
    onDelete: async (ids: string[]) => {
      const ok = await showConfirmAsync(t('action_bulk_delete'), `${getGlobalFormat().count(ids.length)} معامله حذف شوند؟`, { danger: true });
      if (!ok) return;
      const _lInvC = ids.filter(id => invoices.some((inv: any) => inv.relatedDealId === id)).length;
      const _lFlkC = ids.filter(id => flocks.some((f: any) => f.dealData?.dealId === id)).length;
      if (_lInvC > 0 || _lFlkC > 0) {
        const _ptB: string[] = [];
        if (_lInvC > 0) _ptB.push(`${getGlobalFormat().count(_lInvC)} معامله به فاکتور`);
        if (_lFlkC > 0) _ptB.push(`${getGlobalFormat().count(_lFlkC)} معامله به گله`);
        const ok2 = await showConfirmAsync('هشدار', _ptB.join(' و ') + ' وصله. با حذف، این ارتباط قطع می‌شه. ادامه؟', { danger: true });
        if (!ok2) return;
      }

      const backups: any[] = [];
      for (const id of ids) {
        const it = deals.find(x => x.id === id);
        if (!it) continue;
        backups.push(it);
        try { handleDeleteDeal(id); } catch {}
      }
      if (backups.length > 0) {
        setUndoData({ item: backups });
        setTimeout(() => setUndoData((cur: any) => cur && Array.isArray(cur.item) && cur.item.length === backups.length ? null : cur), 8000);
      }
      toastMsg.deletedBulk(backups.length, t('trade'))
    },
  });

  useEffect(() => {
    if (ms.selectionMode) setExpandedId(null);
  }, [ms.selectionMode]);


  const openNew = () => {    const lastRec = deals.filter(d => d.partyId).sort((a, b) => (b.date || '').localeCompare(a.date || ''))[0];
    const defaultX = lastRec?.partyId || '';
    const today = formatJ(new Date(), 'yyyy/MM/dd');

    const dealParties = contacts.filter(c => c.roles?.includes('customer') || c.roles?.includes('supplier'));
    if (dealParties.length === 0) { toastMsg.error('اول یک خریدار یا فروشنده بسازید'); return; }
    const defaultDue = (() => {
      const d = new Date();
      d.setDate(d.getDate() + 30);
      return formatJ(d, 'yyyy/MM/dd');
    })();
    setForm({ ...empty(), partyId: defaultX || dealParties[0].id, date: today, dueDate: defaultDue, dealNumber: generateDealNumber(today, deals) });
    resetErrors();
    setErr(''); setOpen(true);
  };
  useFab(active && deals.length > 0 ? { label: 'افزودن معامله', onClick: openNew } : null);

  const openEdit = (d: Deal) => {
    setForm({
      id: d.id, type: d.type, date: d.date, partyId: d.partyId,
      description: d.description,
      value: d.value ? fmt.raw.digits(String(d.value), fmt.units.numberFormat) : '',
      percent: d.percent === null || d.percent === undefined ? '' : fmt.raw.digits(String(d.percent), fmt.units.numberFormat),
      dueDate: d.dueDate || '',
      status: d.status,
      notes: d.notes || '',
      dealNumber: d.dealNumber || '',
      startDate: d.startDate || '',
      endDate: d.endDate || '',
      settlementType: (d.settlementType || '') as SettlementType | '',
      settlementValue: d.settlementValue ? fmt.raw.digits(String(d.settlementValue), fmt.units.numberFormat) : '',
      cancelReason: d.cancelReason || '',
      goods: d.goods || [],
      deliveries: d.deliveries || [],
      sales: d.sales || [],
      payments: d.payments || [],
    });
    setErr(''); resetErrors();
    setOpen(true);
  };

  const num = (s: string) => s ? parseFloat(toEn(s).replace('٫','.')) || 0 : 0;

  const { errors: vErrors } = useValidation(DealSchema, {
    type: form.type,
    date: form.date || '',
    partyId: form.partyId || '',
    description: form.description || '',
    value: form.value.trim() ? num(form.value) : undefined,
    percent: form.percent.trim() ? num(form.percent) : null,
    dueDate: form.dueDate || '',
    status: form.status,
    notes: form.notes || '',
    dealNumber: form.dealNumber || '',
    startDate: form.startDate || '',
    endDate: form.endDate || '',
    settlementType: (form.settlementType || undefined) as SettlementType | undefined,
    settlementValue: form.settlementValue.trim() ? num(form.settlementValue) : null,
    cancelReason: form.cancelReason || '',
    goods: form.goods,
    deliveries: form.deliveries,
    sales: form.sales,
    payments: form.payments,
  });
  const { showError, markTouched, attemptSave, reset: resetErrors } = useFormErrors(vErrors);

  const handleDeleteFromCard = async (d: Deal) => {
    const invCount = invoices.filter((inv: any) => inv.relatedDealId === d.id).length;
    const flkCount = flocks.filter((f: any) => f.dealData?.dealId === d.id).length;
    let extraMsg = '';
    if (invCount > 0 || flkCount > 0) {
      const parts: string[] = [];
      if (invCount > 0) parts.push(`${getGlobalFormat().count(invCount)} فاکتور`);
      if (flkCount > 0) parts.push(`${getGlobalFormat().count(flkCount)} گله`);
      extraMsg = '\n\nاین معامله به ' + parts.join(' و ') + ' وصله. با حذف، این ارتباط قطع می‌شه.';
    }
    const ok = await showConfirmAsync(t('action_confirm_delete'), 'این معامله حذف شود؟' + extraMsg, { danger: true });
    if (!ok) return;
    handleDeleteDeal(d.id);
    logAction('delete', 'tra', 'حذف از معاملات');
    toastMsg.deleted(t('trade'));
  };

  const handleDeleteDeal = (id: string): void => {
    const deal = deals.find(d => d.id === id);
    if (deal?.deliveries && deal.deliveries.length > 0) {
      const whs = useWhs.getState();
      const flkState = useFlk.getState();
      for (const dv of deal.deliveries) {
        if (dv.whsMovementId) {
          try { whs.deleteMovement(dv.whsMovementId); } catch (e) { console.error('[deals->whs] deleteMovement (delete) failed:', e); }
        }
        if (dv.flockDeductedQuantity && dv.flockSourceId) {
          const flock = flkState.flocks.find(f => f.id === dv.flockSourceId);
          if (flock) {
            try { flkState.update(flock.id, { currentCount: (flock.currentCount || 0) - dv.flockDeductedQuantity }); } catch (e) { console.error('[deals->flk] reverse failed:', e); }
          }
        }
      }
    }
    deleteDeal(id);
  };

  // applyDealMovements moved to ./applyDeal (test extraction)


  // 🆕 B1: یکسان‌سازی با ReceivablesPage — منبع واحد در calc.ts
  const dealAging = dealAgingLevel;

  const handleReopenDeal = async (deal: Deal) => {
  const statusLabel = deal.status === 'settled' ? 'تسویه‌شده' : 'لغو‌شده';
  const ok = await showConfirmAsync(
    'بازگشایی معامله',
    'این معامله از حالت «' + statusLabel + '» به «باز» برگردانده شود؟',
    { danger: false }
  );
  if (!ok) return;
  const success = reopenDeal(deal.id, 'بازگشایی توسط کاربر');
  if (!success) {
    toastMsg.error('بازگشایی ناموفق');
    return;
  }
  logAction('update', 'tra', 'بازگشایی معامله ' + (deal.dealNumber || deal.id));
  setTimeout(() => {
    openEdit({ ...deal, status: 'open' } as Deal);
  }, 100);
};

const handleConvertSettlement = async (settlement: Settlement, deal: Deal) => {
    if (settlement.invoiceId) {
      navigate('/tra?tab=sales&relatedDealId=' + deal.id);
      return;
    }
    const okConfirm = await showConfirmAsync('تبدیل به فاکتور', 'تسویه دوره‌ی ' + settlement.periodStart + ' تا ' + settlement.periodEnd + ' به فاکتور فروش تبدیل شود؟', { danger: false });
    if (!okConfirm) return;
    try {
      const invoiceData = createInvoiceFromSettlement(deal, settlement);
      const invId = addInvoice(invoiceData);
      updateSettlement(settlement.id, { status: 'invoiced', invoiceId: invId });
      toastMsg.success('فاکتور با موفقیت صادر شد');
    } catch (e) {
      console.error('[deals] convert settlement failed:', e);
      const msg = e instanceof Error ? e.message : String(e);
      toastMsg.error('خطا در تبدیل: ' + msg);
    }
  };

  const save = () => {
    attemptSave();
    if (Object.keys(vErrors).length > 0) return;

    // 🆕 Duplicate dealNumber check
    if (form.dealNumber.trim()) {
      const _dup = deals.find(d => d.id !== form.id && (d.dealNumber || '').trim() === form.dealNumber.trim());
      if (_dup) {
        setErr('شماره قرارداد «' + form.dealNumber.trim() + '» قبلاً استفاده شده — شماره دیگری انتخاب کنید');
        return;
      }
    }

    const pct: number | null = form.percent.trim() !== '' ? num(form.percent) : null;

    const data = {
      type: form.type,
      date: form.date.trim(),
      partyId: form.partyId,
      description: form.description.trim(),
      value: num(form.value),
      percent: pct,
      dueDate: form.dueDate.trim(),
      status: form.status,
      notes: form.notes.trim(),
      dealNumber: form.dealNumber.trim() || undefined,
      startDate: form.startDate.trim() || undefined,
      endDate: form.endDate.trim() || undefined,
      settlementType: (form.settlementType || undefined) as SettlementType | undefined,
      settlementValue: form.settlementValue.trim() ? num(form.settlementValue) : null,
      cancelReason: form.cancelReason.trim() || undefined,
      goods: form.goods,
      deliveries: form.deliveries,
      sales: form.sales,
      payments: form.payments,
    };
    const oldDeal = form.id ? deals.find(d => d.id === form.id) : undefined;
    try {
      if (form.settlementType !== 'barter' && form.dueDate) {
        if (form.date && form.dueDate < form.date) {
          setErr('سرسید نمی‌تواند قبل از تاریخ ایجاد باشد');
          return;
        }
        if (form.endDate && form.dueDate > form.endDate) {
          // warning only — not blocking, but reasonable to have dueDate >= endDate
          // Skip for now — will add as warning later
        }
      }
      for (const _g of form.goods) {
        const _si = getSourceInfo(_g);
        if (_si && Number(_g.quantity) > _si.available) {
          setErr('موجودی «' + _g.name + '» در ' + _si.label + ' کافی نیست — موجودی: ' + _si.available + '، درخواستی: ' + _g.quantity);
          return;
        }
      }
      applyDealMovements(form, oldDeal);
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      setErr('ذخیره ناموفق: ' + msg);
      return;
    }

    if (form.id === undefined) {
      addDeal(data);
    } else {
      updateDeal(form.id, data);
    }
    setOpen(false);
  };

  const accentFor = (status: string): 'accent' | 'warn' | 'dim' => {
    if (status === 'settled') return 'accent';
    if (status === 'cancelled') return 'dim';
    return 'warn';
  };

  const calc = useDealCalc(form);
  const stats = useDealStats(deals);

  return (
    <PageContainer>
      <HelpBanner
        id="tra-deals-guide"
        icon="cash"
        title="راهنمای معاملات و شراکت‌ها"
        description="معاملات مشارکتی یا قراردادی را با طرف‌های حساب ثبت کنید، سهم هر طرف و وضعیت تسویه را دنبال کنید و در صورت نیاز به مانده‌حساب منتقل شوید."
        tone="info"
      />
      {undoData && (
        <UndoBar
          label="حذف شد"
          onUndo={undoDelete}
          onDismiss={() => setUndoData(null)}
        />
      )}
      {/* KPI row */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 6, marginBottom: 8 }}>
        <div style={{ padding: 'var(--pad-normal)', background: 'var(--accent-soft)', borderRadius: 'var(--r-md)', textAlign: 'center' }}>
          <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--muted)', marginBottom: 2 }}>{t('status_active')}</div>
          <div style={{ fontSize: 'var(--fs-xl)', fontWeight: 700, color: 'var(--accent)' }}>{fmt.count(stats.active)}</div>
        </div>
        <div style={{ padding: 'var(--pad-normal)', background: 'var(--info-soft)', borderRadius: 'var(--r-md)', textAlign: 'center' }}>
          <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--muted)', marginBottom: 2 }}>تسویه‌شده</div>
          <div style={{ fontSize: 'var(--fs-xl)', fontWeight: 700, color: 'var(--info)' }}>{fmt.count(stats.settled)}</div>
        </div>
        <div style={{ padding: 'var(--pad-normal)', background: 'var(--danger-soft)', borderRadius: 'var(--r-md)', textAlign: 'center' }}>
          <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--muted)', marginBottom: 2 }}>لغو‌شده</div>
          <div style={{ fontSize: 'var(--fs-xl)', fontWeight: 700, color: 'var(--danger)' }}>{fmt.count(stats.cancelled)}</div>
        </div>
      </div>
      {stats.totalBalance !== 0 && (
        <div style={{ padding: 'var(--pad-normal)', background: stats.totalBalance > 0 ? 'var(--warn-soft)' : 'var(--accent-soft)', borderRadius: 'var(--r-md)', textAlign: 'center', marginBottom: 8, fontSize: 'var(--fs-sm)' }}>
          مجموع مانده‌های فعال: <b style={{ color: stats.totalBalance > 0 ? 'var(--warn)' : 'var(--accent)' }}>{fmt.money(Math.abs(stats.totalBalance))}</b>
        </div>
      )}

      <FilterBar
        filterDefs={config.filterDefs}
        sortDefs={config.sortDefs}
        filterState={filters}
        sortState={sort}
        setFilter={setFilter}
        clearFilter={clearFilter}
        setSort={setSort}
        toggleSort={toggleSort} sortStack={sortStack} appendSort={appendSort}
        recycleCount={listDeletedDeals().length}
        onOpenRecycleBin={() => setRecycleOpen(true)}
        recycleLabel={t('trade')}
        resetAll={resetAll}
        hasActiveFilters={hasActiveFilters}
        total={total}
        count={count}
      />

      {!ms.selectionMode && list.length > 1 && (
        <div style={{ fontSize: 'var(--fs-2xs)', color: 'var(--dim)', textAlign: 'center', paddingBottom: 2 }}>
          برای انتخاب چندتایی، روی یک کارت نگه دارید
        </div>
      )}

      {ms.selectionMode && list.length > 1 && (
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6 }}>
          <button type="button"
            onClick={ms.selectedIds.size === list.length ? ms.clearSelection : ms.selectAll}
            style={{ padding: '4px 10px', background: 'var(--input-bg)', border: '1px solid var(--border)', borderRadius: 'var(--r-sm)', color: 'var(--muted)', fontFamily: 'inherit', fontSize: 'var(--fs-2xs)', fontWeight: 600, cursor: 'pointer' }}>
            {ms.selectedIds.size === list.length ? t('action_deselect_all') : t('action_select_all')}
          </button>
        </div>
      )}

      {list.length === 0 ? (
        <Empty
          icon={<OptionIcon icon="cash" size={UI_TOKENS.icon.heroEmpty} moduleId="tra" />}
          title="معامله‌ای ثبت نشده"
          desc="امانی، شراکتی، تهاتر، توافقی — همه از این‌جا."
          action={<Btn variant="primary" onClick={openNew}>+ ثبت معامله</Btn>}
        />
      ) : (
        <>
          {list.map((d, i) => {
            const party = contacts.find(c => c.id === d.partyId);
            const relatedInvoices = invoices.filter((inv: any) => inv.relatedDealId === d.id);
            const relatedFlocks = flocks.filter((f: any) => f.dealData?.dealId === d.id);
            const accent = accentFor(d.status);
            const isOpen = !ms.selectionMode && expandedId === d.id;
            const dealBadges: BadgeItem[] = [];
            dealBadges.push({ key: 'status', node: <Tag tone={d.status === 'settled' ? 'green' : d.status === 'cancelled' ? 'gray' : 'amber'}>{STATUS_LABEL[d.status]}</Tag> });
            const _ag = dealAging(d);
            if (_ag) {
              const _tone = _ag.tone === 'ok' ? 'green' : _ag.tone === 'warn' ? 'amber' : 'danger';
              dealBadges.push({ key: 'age', node: <Tag tone={_tone as any}>{fmt.day(_ag.days)} {t('unit_day')}</Tag> });
            }
            if (relatedInvoices.length > 0) {
              dealBadges.push({ key: 'inv', node: <Tag tone="info">{fmt.count(relatedInvoices.length)} {t('invoice')}</Tag> });
            }
            if (relatedFlocks.length > 0) {
              dealBadges.push({ key: 'flk', node: <Tag tone="green">{fmt.count(relatedFlocks.length)} {t('flock')}</Tag> });
            }
            return (
              <ExpandableCard
                key={d.id}
                id={d.id}
                ms={ms}
                accent={accent}
                index={fmt.count(i + 1)}
                iconEmoji={DEAL_ICON[d.type] || 'cash'}
                title={`${DEAL_LABEL[d.type]} — ${d.description}`}
                subtitle={`${party?.name || '—'} • ${fmt.date(d.date)}`}
                isOpen={isOpen}
                onToggle={() => setExpandedId(isOpen ? null : d.id)}
                badge={<BadgeOverflow badges={dealBadges} max={2} modalTitle={`برچسب‌های معامله #${d.dealNumber || '—'}`} />}
                stats={
                  <>
                    {d.value > 0 && <span>ارزش: <b style={{ color: 'var(--text)' }}>{fmt.money(d.value)}</b></span>}
                    {d.percent !== null && d.percent !== undefined && <span>درصد: <b style={{ color: 'var(--text)' }}>{fmt.num(d.percent)}٪</b></span>}
                    {(() => {
                      const salesTotal = (d.sales || []).reduce((s, x) => s + ((Number(x.quantity) || 0) * (Number(x.unitPrice) || 0)), 0);
                      return salesTotal > 0 ? <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><OptionIcon icon="sale" size={UI_TOKENS.icon.inlineHint} moduleId="tra" /> فروش: <b style={{ color: 'var(--text)' }}>{fmt.money(salesTotal)}</b></span> : null;
                    })()}
                    {d.dueDate ? <span>سرسید: <b style={{ color: 'var(--text)' }}>{fmt.date(d.dueDate)}</b></span> : null}
                  </>
                }
              >
 {(d.dealNumber || d.startDate || d.settlementType) && (
 <>
 <SectionTitle><span style={{ fontSize: '1.05em', lineHeight: 1, display: 'inline-block', marginLeft: 4 }}></span>اطلاعات قرارداد</SectionTitle>
 <Grid2>
 {d.dealNumber ? <Row l="شماره قرارداد"v={fmt.code(d.dealNumber)} />: null}
 {d.startDate ? <Row l="دوره"v={d.endDate ? `${fmt.date(d.startDate)} تا ${fmt.date(d.endDate)}`: fmt.date(d.startDate)} />: null}
 {d.settlementType ? <Row l="نوع تسویه"v={d.settlementType === 'percent'? 'کمیسیون درصدی': d.settlementType === 'barter'? 'تهاتر مستقیم': d.settlementType} />: null}
 {d.settlementValue ? <Row l="مقدار تسویه"v={fmt.num(d.settlementValue)} />: null}
 </Grid2>
 </>
 )}

 {(d.goods && d.goods.length >0) && (
 <>
 <SectionTitle><span style={{ fontSize: '1.05em', lineHeight: 1, display: 'inline-block', marginLeft: 4 }}></span>کالاها و موجودی</SectionTitle>
 <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
 {d.goods.map(g =>{
 const out = (d.deliveries || []).filter(dv =>dv.goodId === g.id && dv.type === 'out').reduce((s, dv) =>s + (Number(dv.quantity) || 0), 0);
 const ret = (d.deliveries || []).filter(dv =>dv.goodId === g.id && dv.type === 'return').reduce((s, dv) =>s + (Number(dv.quantity) || 0), 0);
 const loss = (d.deliveries || []).filter(dv =>dv.goodId === g.id && dv.type === 'loss').reduce((s, dv) =>s + (Number(dv.quantity) || 0), 0);
 const delivered = out - ret - loss;
 const sold = (d.sales || []).filter(s =>s.goodId === g.id).reduce((s, x) =>s + (Number(x.quantity) || 0), 0);
 const inHand = delivered - sold;
 return (
 <Row key={g.id} l={g.name} v={`تحویل: ${fmt.count(delivered)} | فروش: ${fmt.count(sold)} | مانده: ${fmt.count(inHand)}`} />
 );
 })}
 </div>
 </>
 )}

 <SectionTitle><span style={{ fontSize: '1.05em', lineHeight: 1, display: 'inline-block', marginLeft: 4 }}></span>خلاصه مالی</SectionTitle>
 <Grid2>
 <Row l="فروش کل"v={fmt.money((d.sales || []).reduce((s, x) =>s + ((Number(x.quantity) || 0) * (Number(x.unitPrice) || 0)), 0))} />
 <Row l="دریافت‌شده"v={fmt.money((d.payments || []).filter(p =>p.direction === 'in').reduce((s, p) =>s + (Number(p.amount) || 0), 0))} />
 </Grid2>
 <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 6 }}>
 <button type="button"onClick={(e) =>{ e.stopPropagation(); setPrintDeal(d); }}
 style={{ padding: '6px 12px', background: 'var(--btn-bg)', color: 'var(--text)', border: '1px solid var(--border)', borderRadius: 'var(--r-sm)', fontFamily: 'inherit', fontSize: 'var(--fs-xs)', fontWeight: 600, cursor: 'pointer'}}>
 چاپ قرارداد
 </button>
 </div>

 {(d.payments || []).length >0 && (
 <>
 <SectionTitle><span style={{ fontSize: '1.05em', lineHeight: 1, display: 'inline-block', marginLeft: 4 }}></span>پرداخت‌ها</SectionTitle>
 <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-1)'}}>
 {(d.payments || []).map(p =>(
 <Row
 key={p.id}
 l={`${p.direction === 'in'? 'دریافت': t('payment')} • ${p.method === 'cash'? t('pay_cash'): p.method === 'card'? 'کارت': t('pay_check')} • ${fmt.date(p.date)}`}
 v={fmt.money(p.amount || 0, { withUnit: false }) + t('unit_toman')}
 />
 ))}
 </div>
 </>
 )}

 <SectionTitle><span style={{ fontSize: '1.05em', lineHeight: 1, display: 'inline-block', marginLeft: 4 }}></span>{t('label_description')}</SectionTitle>
 <div style={{ fontSize: 'var(--fs-sm)', lineHeight: 1.7, padding: 'var(--pad-normal)', background: 'var(--input-bg)', borderRadius: 'var(--r-sm)'}}>{d.description}</div>

 {d.notes ? (
 <>
 <SectionTitle><span style={{ fontSize: '1.05em', lineHeight: 1, display: 'inline-block', marginLeft: 4 }}></span>{t('label_notes')}</SectionTitle>
 <div style={{ fontSize: 'var(--fs-sm)', lineHeight: 1.7, padding: 'var(--pad-normal)', background: 'var(--input-bg)', borderRadius: 'var(--r-sm)'}}>{d.notes}</div>
 </>
 ) : null}
 {(() =>{
 const dealSettlements = settlements.filter(s =>s.dealId === d.id);
 if (dealSettlements.length === 0) return null;
 return (
 <>
 <SectionTitle><span style={{ fontSize: '1.05em', lineHeight: 1, display: 'inline-block', marginLeft: 4 }}></span>تسویه‌های دوره‌ای ({fmt.count(dealSettlements.length)})</SectionTitle>
 {dealSettlements.map((st: any) =>{
 const statusLabel = st.status === 'draft'? 'پیش‌نویس': st.status === 'confirmed'? 'تأییدشده': 'فاکتور شده';
 const statusTone: 'amber'| 'info'| 'green'= st.status === 'draft'? 'amber': st.status === 'confirmed'? 'info': 'green';
 const netTxt = fmt.money(Number(st.netPayable || 0));
 return (
 <div
 key={st.id}
 onClick={(e) =>{ e.stopPropagation(); setViewSettlement({ settlement: st, deal: d }); }}
 style={{ cursor: 'pointer'}}
 >
 <Row
 l={`${fmt.date(st.periodStart)} — ${fmt.date(st.periodEnd)}`}
 v={
 <div style={{ display: 'flex', gap: 6, alignItems: 'center'}}>
 <span style={{ fontWeight: 700, color: 'var(--accent)'}}>خالص: {netTxt} ت</span>
 <Tag tone={statusTone}>{statusLabel}</Tag>
 </div>
 }
 />
 </div>
 );
 })}
 </>
 );
 })()}
 
 <CardActions actions={[
 {
 label: d.status === 'open'? 'تسویه شد': 'بازگشایی',
 variant: d.status === 'open'? 'outline': 'primary',
 onClick: () =>d.status === 'open'? updateDeal(d.id, { status: 'settled'}) : handleReopenDeal(d),
 },
 {
 label: 'تسویه',
 variant: 'outline',
 onClick: () =>{ setSettlementDeal(d); setSettlementOpen(true); },
 },
 { ...ACTION_PRESETS.EDIT, hidden: d.status !== 'open', onClick: () =>openEdit(d) },
 { ...ACTION_PRESETS.DELETE, onClick: () =>{ void handleDeleteFromCard(d); } },
 ]} />
 </ExpandableCard>
            );
          })}
        </>
      )}

            <DealRecycleBinModal open={recycleOpen} onClose={() => setRecycleOpen(false)} />
      {printSettlement && (
        <SettlementPrint
          settlement={printSettlement.settlement}
          deal={printSettlement.deal}
          onClose={() => setPrintSettlement(null)}
        />
      )}
        {printDeal && (
          <DealPrint deal={printDeal} onClose={() => setPrintDeal(null)} />
        )}
      
      <SettlementModal
        key={settlementDeal?.id || 'none'}
        open={settlementOpen}
        deal={settlementDeal}
        onClose={() => { setSettlementOpen(false); setSettlementDeal(null); }}
        onSave={(s) => {
          try {
            addSettlement(s);
            setSettlementOpen(false);
            setSettlementDeal(null);
          } catch (e) {
            toastMsg.error(e instanceof Error ? e.message : 'خطا در ذخیره تسویه');
          }
        }}
      />

      {viewSettlement && (
        <SettlementDetailModal
          open={!!viewSettlement}
          settlement={viewSettlement.settlement}
          deal={viewSettlement.deal}
          onClose={() => setViewSettlement(null)}
          onPrint={() => setPrintSettlement(viewSettlement)}
          onConvert={() => {
            handleConvertSettlement(viewSettlement.settlement, viewSettlement.deal);
            setViewSettlement(null);
          }}
          onUndo={async () => {
            const ok = await showConfirmAsync('لغو تبدیل به فاکتور', 'فاکتور مربوطه حذف می‌شه و تسویه به «تأییدشده» برمی‌گرده. ادامه؟', { danger: true });
            if (!ok) return;
            try {
              undoSettlement(viewSettlement.settlement.id);
              toastMsg.success('تسویه به تأییدشده برگشت');
              setViewSettlement(null);
            } catch (err) {
              toastMsg.error(err instanceof Error ? err.message : 'خطا در لغو');
            }
          }}
          onReopen={async () => {
            const ok = await showConfirmAsync('بازگشت به پیش‌نویس', 'این تسویه به پیش‌نویس برمی‌گرده و قابل ویرایش می‌شه. ادامه؟', { danger: false });
            if (!ok) return;
            try {
              reopenSettlement(viewSettlement.settlement.id);
              toastMsg.success('تسویه به پیش‌نویس برگشت');
              setViewSettlement(null);
            } catch (err) {
              toastMsg.error(err instanceof Error ? err.message : 'خطا');
            }
          }}
          onViewInvoice={() => {
            navigate('/tra?tab=sales&relatedDealId=' + viewSettlement.deal.id);
            setViewSettlement(null);
          }}
          onDelete={async () => {
            const ok = await showConfirmAsync('حذف تسویه', 'این تسویه حذف شود؟', { danger: true });
            if (!ok) return;
            try {
              deleteSettlement(viewSettlement.settlement.id);
              toastMsg.deleted('تسویه');
              setViewSettlement(null);
            } catch (err) {
              toastMsg.error(err instanceof Error ? err.message : 'خطا در حذف');
            }
          }}
        />
      )}
      <MultiSelectBar ms={ms} deleteLabel={t('action_delete')} />

      {ms.selectionMode && <div style={{ height: 90 }} />}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={form.id ? 'ویرایش معامله' : 'ثبت معامله خاص'}
        footer={<BtnRow><Btn variant="primary" onClick={save}>{t('action_save')}</Btn><Btn onClick={() => setOpen(false)}>{t('action_cancel')}</Btn></BtnRow>}
      >
        {/* ═══  اطلاعات قرارداد ═══ */}
        <div style={{ paddingTop: 8, marginTop: 4, borderTop: '1px dashed var(--border)', fontSize: 'var(--fs-base)', fontWeight: 700, color: 'var(--text)', letterSpacing: '.3px' }}><AppIcon name="handshake_deal_green" size={UI_TOKENS.icon.fieldControl} style={{ marginLeft: 6 }} />اطلاعات قرارداد</div>

        <Grid2>
          <Field label="شماره قرارداد" error={showError?.('dealNumber')} onTouch={() => markTouched?.('dealNumber')}>
            <Input placeholder={t('label_number')} value={form.dealNumber} onChange={e => setForm({...form, dealNumber: e.target.value})} />
          </Field>
          <Field label="نوع معامله" required help={HELP.tra.deal.type} error={showError?.('type')} onTouch={() => markTouched?.('type')}>
            <Select modalTitle="نوع معامله" value={form.type} onChange={e => {
                const newType = e.target.value as DealType;
                const updates: Partial<F> = { type: newType };
                if (!form.settlementType) {
                  if (newType === 'consignment') updates.settlementType = 'percent';
                  else if (newType === 'barter') updates.settlementType = 'barter';
                  else if (newType === 'partnership') updates.settlementType = 'percent';
                }
                setForm(f => ({ ...f, ...updates }));
              }}>
              {(Object.keys(DEAL_LABEL) as DealType[]).map(t => <option key={t} value={t}>{DEAL_LABEL[t]}</option>)}
            </Select>
          </Field>
        </Grid2>

        <Grid2>
          <Field label="تاریخ ایجاد" required error={showError?.('date')} onTouch={() => markTouched?.('date')}>
            <DatePicker value={form.date} onChange={v => setForm({...form, date: v})} autoToday />
          </Field>
          <Field label="طرف قرارداد" required error={showError?.('partyId')} onTouch={() => markTouched?.('partyId')}>
            <SmartSelect
              value={form.partyId}
              onChange={v => setForm({...form, partyId: v})}
              options={contacts.filter(c => c.roles?.includes('customer') || c.roles?.includes('supplier')).map(c => ({ value: c.id, label: c.name, subtitle: c.phone || undefined, icon: 'contact_user' }))}
              placeholder={t('label_select_placeholder')}
              modalTitle="انتخاب طرف معامله"
            />
          </Field>
        </Grid2>

        <Field label={t('label_description')} required error={showError?.('description')} onTouch={() => markTouched?.('description')}>
          <Textarea placeholder={t('label_description')} value={form.description} onChange={e => setForm({...form, description: e.target.value})} />
        </Field>

        {/* ═══ محدوده زمانی ═══ */}
        <div style={{ paddingTop: 8, marginTop: 4, borderTop: '1px dashed var(--border)', fontSize: 'var(--fs-base)', fontWeight: 700, color: 'var(--text)', letterSpacing: '.3px' }}><AppIcon name="date" size={UI_TOKENS.icon.fieldControl} style={{ marginLeft: 6 }} />محدوده زمانی</div>

        <Grid2>
          <Field label="تاریخ شروع" error={showError?.('startDate')} onTouch={() => markTouched?.('startDate')}>
            <DatePicker value={form.startDate} onChange={v => setForm({...form, startDate: v})} placeholder={t('label_date_from')} />
          </Field>
          <Field label="تاریخ پایان" error={showError?.('endDate')} onTouch={() => markTouched?.('endDate')}>
            <DatePicker value={form.endDate} onChange={v => setForm({...form, endDate: v})} placeholder={t('label_date_to')} />
          </Field>
        </Grid2>

        {/* ═══  مالی و تسویه ═══ */}
        <div style={{ paddingTop: 8, marginTop: 4, borderTop: '1px dashed var(--border)', fontSize: 'var(--fs-base)', fontWeight: 700, color: 'var(--text)', letterSpacing: '.3px' }}><AppIcon name="coin_stack_gold" size={UI_TOKENS.icon.fieldControl} style={{ marginLeft: 6 }} />مالی و تسویه</div>

        <Grid2>
          <Field label="مبلغ قرارداد" error={showError?.('value')} onTouch={() => markTouched?.('value')}>
            <MoneyField value={form.value} onChange={e => setForm({...form, value: e.target.value})} min={0} max={1_000_000_000_000_000} />
            {Number(form.value) > 0 && <FieldHint fieldPath="tra.deal.value" value={form.value} />}
          </Field>
          {form.settlementType !== 'barter' ? (
            <Field label="مهلت پرداخت" hint="تاریخی که طرف باید پول را پرداخت کند" error={showError?.('dueDate')} onTouch={() => markTouched?.('dueDate')}>
              <DatePicker value={form.dueDate} onChange={v => setForm({...form, dueDate: v})} autoToday />
            </Field>
          ) : <div />}
        </Grid2>

        <Grid2>
          <Field label="نوع تسویه" help={HELP.tra.deal.settlementType} error={showError?.('settlementType')} onTouch={() => markTouched?.('settlementType')}>
            <Select modalTitle="نوع تسویه" value={form.settlementType || 'percent'} onChange={e => setForm({...form, settlementType: e.target.value as SettlementType})}>
              <option value="percent">درصدی</option>
              <option value="per_unit">هر واحد</option>
              <option value="fixed">مبلغ ثابت</option>
              <option value="rental">{t('pay_monthly')}</option>
              <option value="barter">تهاتر</option>
            </Select>
          </Field>
          {form.settlementType && form.settlementType !== 'barter' && (
          <Field label={form.settlementType === 'percent' ? 'درصد کمیسیون' : 'مقدار تسویه'} error={showError?.('settlementValue')} onTouch={() => markTouched?.('settlementValue')}>
            {form.settlementType === 'percent' ? (
              <PercentField
                placeholder="۱۰"
                value={form.settlementValue}
                onChange={e => setForm({...form, settlementValue: e.target.value})}
              />
            ) : (
              <MoneyField
                placeholder="۰"
                value={form.settlementValue}
                onChange={e => setForm({...form, settlementValue: e.target.value})}
                min={0}
                max={1_000_000_000_000}
              />
            )}
          </Field>
        )}

        {form.settlementType === 'percent' && Number(form.settlementValue) > 0 && calc.totalSales > 0 && (
          <div style={{ padding: '8px 12px', background: 'var(--input-bg)', border: '1px solid var(--border)', borderRadius: 'var(--r-sm)', fontSize: 'var(--fs-xs)', display: 'flex', flexDirection: 'column', gap: 4, marginTop: 4 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--muted)', display: 'inline-flex', alignItems: 'center', gap: 4 }}><OptionIcon icon="stats" size={UI_TOKENS.icon.inlineHint} moduleId="tra" /> کمیسیون طرف:</span>
              <span style={{ fontWeight: 700, color: 'var(--warn)' }}>{fmt.money(Math.round(calc.totalSales * Number(form.settlementValue) / 100))}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--muted)', display: 'inline-flex', alignItems: 'center', gap: 4 }}><OptionIcon icon="cash" size={UI_TOKENS.icon.inlineHint} moduleId="tra" /> سهم شما:</span>
              <span style={{ fontWeight: 700, color: 'var(--accent)' }}>{fmt.money(Math.round(calc.totalSales * (100 - Number(form.settlementValue)) / 100))}</span>
            </div>
          </div>
        )}

          {form.type === 'partnership' && (
            <Field label={t('unit_percent')} hint="۰ تا ۱۰۰" error={showError?.('percent')} onTouch={() => markTouched?.('percent')}>
              <PercentField placeholder="۰" value={form.percent} onChange={e => setForm({...form, percent: e.target.value})} />
            </Field>
          )}
        </Grid2>

        

        {/* ═══  وضعیت ═══ */}
        <div style={{ paddingTop: 8, marginTop: 4, borderTop: '1px dashed var(--border)', fontSize: 'var(--fs-base)', fontWeight: 700, color: 'var(--text)', letterSpacing: '.3px' }}><AppIcon name="stats" size={UI_TOKENS.icon.fieldControl} style={{ marginLeft: 6 }} />{t('label_status')}</div>

        <Field label={t('label_status')} help={HELP.tra.deal.status} error={showError?.('status')} onTouch={() => markTouched?.('status')}>
          <Select modalTitle={t('label_status')} value={form.status} onChange={e => setForm({...form, status: e.target.value as 'open' | 'settled' | 'cancelled'})}>
            <option value="open">{t('deal_open')}</option>
            <option value="settled">تسویه‌شده</option>
            <option value="cancelled">لغوشده</option>
          </Select>
        </Field>

        {form.status === 'cancelled' && (
          <Field label="دلیل لغو" required error={showError?.('cancelReason')} onTouch={() => markTouched?.('cancelReason')}>
            <Textarea placeholder={t('label_reason')} value={form.cancelReason} onChange={e => setForm({...form, cancelReason: e.target.value})} />
          </Field>
        )}

              {/* کالاهای تحویلی */}
      <div style={{ paddingTop: 12, marginTop: 4, borderTop: '1px dashed var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
        <span style={{ fontSize: 'var(--fs-base)', fontWeight: 700, color: 'var(--text)', letterSpacing: '.3px' }}><AppIcon name="inventory" size={UI_TOKENS.icon.fieldControl} style={{ marginLeft: 6 }} />کالاهای تحویلی</span>
      </div>

      {form.goods.map((g, gi) => (
        <div key={g.id} style={{ padding: 'var(--pad-normal)', background: 'var(--card-solid)', border: '1px solid var(--border)', borderRadius: 'var(--r-md)', display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--muted)', fontWeight: 700 }}>کالای {fmt.count(gi + 1)}{getSourceInfo(g)?.label ? ' — ' + getSourceInfo(g)?.label : ''}</span>
            <button type="button"onClick={() =>setForm(f =>({ ...f, goods: f.goods.filter(x =>x.id !== g.id), deliveries: f.deliveries.filter(x =>x.goodId !== g.id), sales: f.sales.filter(x =>x.goodId !== g.id) }))} style={{ background:'var(--danger-soft)', border:'1px solid var(--danger)', color:'var(--danger)', cursor:'pointer', borderRadius:'var(--r-sm)', width: 28, height: 28, padding: 0, fontFamily:'inherit', fontWeight: 700 }}>×</button>
          </div>
          <Field label="دسته کالا" hint="انتخاب دسته، منبع کالا را تعیین می‌کند" error={showError?.(`goods.${gi}.category`)} onTouch={() => markTouched?.(`goods.${gi}.category`)}>
            <Select modalTitle="دسته کالا" value={g.category || ''} onChange={e => {
              const newCat = (e.target.value || undefined) as any;
              const DEFAULT_NAMES: Record<string, string> = {
                chick: t('chick'), adult: t('adult_bird'), egg: t('table_egg'), fertile_egg: t('fertile_egg')
              };
              setForm(f => ({
                ...f,
                goods: f.goods.map(x => {
                  if (x.id !== g.id) return x;
                  const DEFAULT_NAMES: Record<string, string> = {
                    chick: t('chick'), adult: t('adult_bird'), egg: t('table_egg'), fertile_egg: t('fertile_egg')
                  };
                  return {
                    id: x.id,
                    category: newCat,
                    name: DEFAULT_NAMES[newCat || ''] || '',
                    quantity: 0,
                    unit: getDefaultUnit(newCat) as any,
                    estimatedPrice: undefined,
                    source: undefined,
                    existingFlockId: undefined,
                    hatchId: undefined,
                    linkedItemId: undefined,
                  };
                }),
                deliveries: f.deliveries.filter(d => d.goodId !== g.id),
                sales: f.sales.filter(sl => sl.goodId !== g.id),
              }));
            }}>
              <optgroup label="طیور و تخم">
                <option value="egg">{t('table_egg')}</option>
                <option value="fertile_egg">{t('fertile_egg')}</option>
                <option value="chick">{t('chick')}</option>
                <option value="adult">{t('adult_bird')}</option>
              </optgroup>
              <optgroup label="انبار و تجهیزات">
                <option value="feed">دان و مواد اولیه</option>
                <option value="medicine">دارو و واکسن</option>
                <option value="equipment">{t('equipment')}</option>
                <option value="other">{t('label_other')}</option>
              </optgroup>
            </Select>
          </Field>
          {(g.category === 'chick') && (
              <Grid2>
                <Field label="منبع جوجه" required>
                  <Select
                    modalTitle="منبع جوجه"
                    value={g.source || 'flock'}
                    onChange={e => {
                      const v = (e.target.value || 'flock') as 'flock' | 'hatch';
                      setForm(f => ({
                        ...f,
                        goods: f.goods.map(x => x.id === g.id ? {
                          ...x,
                          source: v,
                          hatchId: v === 'flock' ? undefined : x.hatchId,
                          existingFlockId: v === 'hatch' ? undefined : x.existingFlockId,
                        } : x)
                      }));
                    }}
                  >
                    <option value="flock">گله موجود</option>
                    <option value="hatch">هچری</option>
                  </Select>
                </Field>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                {(g.source || 'flock') === 'flock' && (
                  <Field label={t('flock_source')} required hint={g.existingFlockId ? (() => {
                    const f = flocks.find(x => x.id === g.existingFlockId);
                    if (!f) return undefined;
                    const age = getAgeDays(f);
                    const lc = getLifecycle(f.type, age, f.endOfCycleDay ?? null, null, f.layingStartDay ?? null);
                    const fType = f.type === 'layer' ? t('farm_layer') : f.type === 'broiler' ? t('farm_broiler') : t('farm_breeder');
                    return 'موجودی: ' + getGlobalFormat().count(f.currentCount || 0) + ' | سن: ' + getGlobalFormat().day(age) + ' روز | ' + fType + ' | ' + lc.label;
                  })() : undefined}>
                    <SmartSelect
                      value={g.existingFlockId || ''}
                      placeholder={t('label_select_placeholder')}
                      modalTitle="انتخاب گله مبدأ"
                      options={flocks.filter(f => f.status === 'active').map(f => {
                        const hasStock = (f.currentCount || 0) > 0;
                        return {
                          value: f.id,
                          label: f.name,
                          subtitle: `${getGlobalFormat().count(f.currentCount || 0)} قطعه${!hasStock ? ' (بدون موجودی)' : ''}`,
                          icon: 'chicken',
                          disabled: !hasStock,
                        };
                      })}
                      onChange={val => handleSourceChange(g.id, { existingFlockId: val || undefined })}
                    />
                  </Field>
                )}
                {g.source === 'hatch' && (
                  <>
                  <Field label="هچ مبدأ" required hint={g.hatchId ? (() => {
                    const h = hatches.find(x => x.id === g.hatchId);
                    if (!h) return undefined;
                    return 'هچ موفق: ' + getGlobalFormat().count(h.hatched || 0) + ' جوجه | نطفه‌داری نشده: ' + getGlobalFormat().count(h.unhatched || 0);
                  })() : undefined}>
                    <SmartSelect
                      value={g.hatchId || ''}
                      placeholder={t('label_select_placeholder')}
                      modalTitle="انتخاب هچ مبدأ"
                      disabled={hatches.length === 0}
                      options={hatches.map(h => {
                        const hasStock = (h.hatched || 0) > 0;
                        return {
                          value: h.id,
                          label: (h as any).batchCode || (h as any).code || (h as any).title || h.id.slice(0, 6),
                          subtitle: `${getGlobalFormat().count(h.hatched || 0)} جوجه${!hasStock ? ' (بدون موجودی)' : ''}`,
                          icon: 'hatch',
                          disabled: !hasStock,
                        };
                      })}
                      onChange={val => handleSourceChange(g.id, { hatchId: val || undefined })}
                    />
                  </Field>
                  </>
                )}
              </div>
                  {g.source === 'hatch' && hatches.length === 0 && (
                    <div style={{ gridColumn: '1 / -1', padding: 'var(--pad-tight)', background: 'var(--danger-soft)', border: '1px solid var(--danger)', borderRadius: 'var(--r-sm)', fontSize: 'var(--fs-xs)', color: 'var(--danger)', fontWeight: 700, marginBottom: 4 }}>
                      هیچ هچری‌ای ثبت نشده — ابتدا از «جوجه‌کشی» جوجه تولید کنید
                    </div>
                  )}
                  {g.source === 'hatch' && hatches.length > 0 && !hatches.some(h => (h.hatched || 0) > 0) && (
                    <div style={{ gridColumn: '1 / -1', padding: 'var(--pad-tight)', background: 'var(--warn-soft)', border: '1px solid var(--warn)', borderRadius: 'var(--r-sm)', fontSize: 'var(--fs-xs)', color: 'var(--warn)', fontWeight: 700, marginBottom: 4 }}>
                      همه هچ‌ها خالی هستن (هچ موفق صفر) — ابتدا از «جوجه‌کشی» ثبت کنید
                    </div>
                  )}
              </Grid2>
            )}
            {g.category === 'adult' && (
              <Field label={t('flock_source')} required>
                <SmartSelect
                      value={g.existingFlockId || ''}
                      placeholder={t('label_select_placeholder')}
                      modalTitle="انتخاب گله مبدأ"
                      options={flocks.filter(f => f.status === 'active').map(f => {
                        const hasStock = (f.currentCount || 0) > 0;
                        return {
                          value: f.id,
                          label: f.name,
                          subtitle: `${getGlobalFormat().count(f.currentCount || 0)} قطعه${!hasStock ? ' (بدون موجودی)' : ''}`,
                          icon: 'chicken',
                          disabled: !hasStock,
                        };
                      })}
                      onChange={val => handleSourceChange(g.id, { existingFlockId: val || undefined })}
                    />
              </Field>
            )}
            {(g.category === 'egg' || g.category === 'fertile_egg') && (() => {
              const eggItems = whsItems.filter((w: any) => w.category === 'egg');
              const noEgg = eggItems.length === 0;
              const noStock = !noEgg && !eggItems.some((it: any) => Number(it.currentStock) > 0);
              return (
                <>
                  {noEgg && (
                    <div style={{ padding: 'var(--pad-tight)', background: 'var(--danger-soft)', border: '1px solid var(--danger)', borderRadius: 'var(--r-sm)', fontSize: 'var(--fs-xs)', color: 'var(--danger)', fontWeight: 700, marginBottom: 4 }}>
                      هیچ تخمی در انبار موجود نیست — ابتدا از «ثبت روزانه» تخم‌گذاری را ثبت کنید یا از «خرید» تخم بخرید
                    </div>
                  )}
                  {noStock && (
                    <div style={{ padding: 'var(--pad-tight)', background: 'var(--warn-soft)', border: '1px solid var(--warn)', borderRadius: 'var(--r-sm)', fontSize: 'var(--fs-xs)', color: 'var(--warn)', fontWeight: 700, marginBottom: 4 }}>
                      موجودی تخم در انبار صفر است — ابتدا از «ثبت روزانه» تخم ثبت کنید
                    </div>
                  )}
                  <Field label="کالای تخم (انبار)" required hint={g.stockItemId ? 'تخم تولیدشده از گله — کاهش از انبار' : undefined}>
                    <SmartSelect
                      value={g.stockItemId || ''}
                      placeholder={noEgg ? '— هیچ تخمی موجود نیست —' : t('label_select_placeholder')}
                      modalTitle="انتخاب کالای تخم"
                      disabled={noEgg}
                      options={eggItems.map((it: any) => ({
                        value: it.id,
                        label: it.name,
                        subtitle: `${getGlobalFormat().num(it.currentStock)} ${resolveUnitLabel(it.unit) || ''}${Number(it.currentStock) <= 0 ? ' (ناموجود)' : ''}`,
                        disabled: Number(it.currentStock) <= 0,
                      }))}
                      onChange={val => { const v = val || undefined; handleSourceChange(g.id, { stockItemId: v, linkedItemId: v }); }}
                    />
                  </Field>
                </>
              );
            })()}
            
                        {(g.category === 'feed' || g.category === 'medicine' || g.category === 'equipment' || g.category === 'other') && (() => {
              const filteredItems = whsItems.filter((w: any) => {
                if (g.category === 'feed') return w.category === 'feed';
                if (g.category === 'medicine') return w.category === 'medicine' || w.category === 'vaccine' || w.category === 'herbal';
                if (g.category === 'equipment') return w.category === 'equipment';
                return true;
              });
              const noItems = filteredItems.length === 0;
              const noStock = !noItems && !filteredItems.some((it: any) => Number(it.currentStock) > 0);
              const catLabelMap: Record<string, string> = { feed: t('feed_grain'), medicine: 'دارو/واکسن', equipment: t('equipment'), other: 'کالای انباری' };
              const catName = catLabelMap[g.category || 'other'] || 'کالا';
              const showEmptyWarning = noItems && g.category !== 'other';
              return (
                <>
                  {showEmptyWarning && (
                    <div style={{ padding: 'var(--pad-tight)', background: 'var(--danger-soft)', border: '1px solid var(--danger)', borderRadius: 'var(--r-sm)', fontSize: 'var(--fs-xs)', color: 'var(--danger)', fontWeight: 700, marginBottom: 4 }}>
                      هیچ «{catName}»ی در انبار موجود نیست — ابتدا از «خرید» ثبت کنید
                    </div>
                  )}
                  {noStock && (
                    <div style={{ padding: 'var(--pad-tight)', background: 'var(--warn-soft)', border: '1px solid var(--warn)', borderRadius: 'var(--r-sm)', fontSize: 'var(--fs-xs)', color: 'var(--warn)', fontWeight: 700, marginBottom: 4 }}>
                      موجودی «{catName}» صفر است — ابتدا از «خرید» ثبت کنید
                    </div>
                  )}
                  <Field label="کالای انبار" required>
                    <SmartSelect
                      value={g.stockItemId || ''}
                      placeholder={showEmptyWarning ? '— هیچ کالایی موجود نیست —' : t('label_select_placeholder')}
                      modalTitle="انتخاب کالای انبار"
                      disabled={showEmptyWarning}
                      options={filteredItems.map((it: any) => ({
                        value: it.id,
                        label: it.name,
                        subtitle: `${getGlobalFormat().num(it.currentStock)} ${resolveUnitLabel(it.unit) || ''}${Number(it.currentStock) <= 0 ? ' (ناموجود)' : ''}`,
                        disabled: Number(it.currentStock) <= 0,
                      }))}
                      onChange={val => { const v = val || undefined; handleSourceChange(g.id, { stockItemId: v, linkedItemId: v }); }}
                    />
                  </Field>
                </>
              );
            })()}
            {!g.category && (
              <Field label="کالای انبار" hint="برای کاهش از موجودی">
                <SmartSelect
                  value={g.linkedItemId || ''}
                  placeholder="— بدون اتصال —"
                  modalTitle="انتخاب کالای انبار"
                  options={whsItems.map((it: any) => ({
                    value: it.id,
                    label: it.name,
                    subtitle: `${getGlobalFormat().num(it.currentStock)} ${resolveUnitLabel(it.unit) || ''}`,
                  }))}
                  onChange={val => setForm(f => ({ ...f, goods: f.goods.map(x => x.id === g.id ? { ...x, linkedItemId: val || undefined } : x) }))}
                />
              </Field>
            )}

          <Field label="نام کالا" required error={showError?.(`goods.${gi}.name`)} onTouch={() => markTouched?.(`goods.${gi}.name`)}>
              <Input placeholder={t('label_name')} value={g.name} onChange={e => setForm(f => ({ ...f, goods: f.goods.map(x => x.id === g.id ? { ...x, name: e.target.value } : x) }))} />
            </Field>
          <Grid2>
            <Field label={t('label_amount')} required error={showError?.(`goods.${gi}.quantity`)} onTouch={() => markTouched?.(`goods.${gi}.quantity`)}>
              <NumField placeholder="۰" value={String(g.quantity || '')} onChange={e => setForm(f => ({ ...f, goods: f.goods.map(x => x.id === g.id ? { ...x, quantity: Number(toEn(e.target.value)) || 0 } : x) }))} min={1} max={(() => { const cap = getSourceInfo(g)?.available; return cap !== undefined ? Math.max(cap, g.quantity || 0) : 1_000_000; })()} />
              {(() => {
                const srcInfo = getSourceInfo(g);
                if (!srcInfo) return null;
                const isEmpty = srcInfo.available === 0;
                const over = Number(g.quantity) > srcInfo.available;
                const danger = over || isEmpty;
                return (
                  <div style={{ fontSize: 'var(--fs-xs)', marginTop: 4, fontWeight: 600, color: danger ? 'var(--danger)' : 'var(--accent)' }}>
                    {isEmpty
                      ? srcInfo.label + ' ناموجود است'
                      : over
                        ? 'بیش از موجودی ' + srcInfo.label + ': ' + getGlobalFormat().num(srcInfo.available)
                        : 'موجودی ' + srcInfo.label + ': ' + getGlobalFormat().num(srcInfo.available)}
                  </div>
                );
              })()}
              {Number(g.quantity) > 0 && <FieldHint fieldPath="tra.deal.quantity" value={g.quantity} />}
            </Field>
            <Field label={t('label_unit')} error={showError?.(`goods.${gi}.unit`)} onTouch={() => markTouched?.(`goods.${gi}.unit`)}>
              {(() => {
                const units = getUOM(g.category)?.units || getUOM('other')?.units || [];
                if (units.length === 1) {
                  return <Input value={units[0].label} disabled />;
                }
                return (
                  <SmartSelect
                    value={g.unit || getDefaultUnit(g.category)}
                    modalTitle="انتخاب واحد"
                    options={units.map(u => ({ value: u.value, label: u.label }))}
                    onChange={val => setForm(f => ({ ...f, goods: f.goods.map(x => x.id === g.id ? { ...x, unit: val as any } : x) }))}
                  />
                );
              })()}
            </Field>
          </Grid2>
        </div>
      ))}

      <button type="button" onClick={() => setForm(f => ({ ...f, goods: [...f.goods, { id: crypto.randomUUID(), name: t('chick'), quantity: 0, unit: 'pcs', category: 'chick', source: 'flock' }] }))} style={{ width: '100%', height: 40, padding: 0, boxSizing: 'border-box', background: 'transparent', border: '1px solid var(--border)', borderRadius: 'var(--r-md)', color: 'var(--text)', fontFamily: 'inherit', fontSize: 'var(--fs-sm)', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 4 }}>+ {form.goods.length === 0 ? 'افزودن اولین کالا' : 'افزودن کالای دیگر'}</button>

      {/* تحویل‌ها */}
      {form.goods.length > 0 && (
        <>
          <div style={{ paddingTop: 12, marginTop: 4, borderTop: '1px dashed var(--border)', fontSize: 'var(--fs-base)', fontWeight: 700, color: 'var(--text)', letterSpacing: '.3px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><OptionIcon icon="transport" size={UI_TOKENS.icon.inlineHint} moduleId="tra" /> تحویل‌ها</span>
          </div>
            {(() => {
              const outs = form.deliveries.filter(d => d.type === 'out').reduce((s, d) => s + (Number(d.quantity) || 0), 0);
              const rets = form.deliveries.filter(d => d.type === 'return').reduce((s, d) => s + (Number(d.quantity) || 0), 0);
              const loss = form.deliveries.filter(d => d.type === 'loss').reduce((s, d) => s + (Number(d.quantity) || 0), 0);
              const net = outs - rets - loss;
              return net !== 0 ? <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--accent)', fontWeight: 700 }}>خالص: {fmt.money(net)}</span> : null;
            })()}
          </div>

          {form.deliveries.map((dv, di) => (
            <div key={dv.id} style={{ padding: 'var(--pad-normal)', background: 'var(--card-solid)', border: '1px solid var(--border)', borderRadius: 'var(--r-md)', display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--muted)', fontWeight: 700 }}>تحویل {fmt.count(di + 1)}</span>
                <button type="button"onClick={() =>setForm(f =>({ ...f, deliveries: f.deliveries.filter(x =>x.id !== dv.id) }))} style={{ background:'var(--danger-soft)', border:'1px solid var(--danger)', color:'var(--danger)', cursor:'pointer', borderRadius:'var(--r-sm)', width: 28, height: 28, padding: 0, fontFamily:'inherit', fontWeight: 700 }}>×</button>
              </div>
              <Grid2>
                <Field label={t('label_date')} required error={showError?.(`deliveries.${di}.date`)} onTouch={() => markTouched?.(`deliveries.${di}.date`)}>
                  <DatePicker value={dv.date} onChange={v => setForm(f => ({ ...f, deliveries: f.deliveries.map(x => x.id === dv.id ? { ...x, date: v } : x) }))} autoToday />
                </Field>
                <Field label="ساعت" hint="برای تمایز چند تحویل هم‌روز" error={showError?.(`deliveries.${di}.time`)} onTouch={() => markTouched?.(`deliveries.${di}.time`)}>
                  <TimePicker placeholder={t('label_select_time')} value={dv.time || ''} onChange={v => setForm(f => ({ ...f, deliveries: f.deliveries.map(x => x.id === dv.id ? { ...x, time: v } : x) }))} />
                </Field>
              </Grid2>
              <Grid2>
                <Field label={t('label_type')} required error={showError?.(`deliveries.${di}.type`)} onTouch={() => markTouched?.(`deliveries.${di}.type`)}>
                  <Select modalTitle={t('label_type')} value={dv.type} onChange={e => setForm(f => ({ ...f, deliveries: f.deliveries.map(x => x.id === dv.id ? { ...x, type: e.target.value as any } : x) }))}>
                    <option value="out">تحویل</option>
                    <option value="return">برگشت</option>
                    <option value="loss">{t('mortality')}</option>
                    <option value="in">دریافت (تهاتر)</option>
                  </Select>
                </Field>
                <Field label="کالا" required error={showError?.(`deliveries.${di}.goodId`)} onTouch={() => markTouched?.(`deliveries.${di}.goodId`)}>
                  <SmartSelect
                    value={dv.goodId}
                    placeholder={t('label_select_placeholder')}
                    modalTitle="انتخاب کالا"
                    options={form.goods.map(g => ({ value: g.id, label: g.name || '—', icon: g.category === 'chick' ? 'chick' : g.category === 'adult' ? 'chicken' : g.category === 'egg' ? 'egg' : g.category === 'fertile_egg' ? 'fertile_egg' : g.category === 'feed' ? 'feed' : g.category === 'medicine' ? 'meds' : g.category === 'equipment' ? 'equip' : g.category === 'other' ? 'other' : 'inventory' }))}
                    onChange={val => setForm(f => ({ ...f, deliveries: f.deliveries.map(x => x.id === dv.id ? { ...x, goodId: val } : x) }))}
                  />
                </Field>
              </Grid2>
              <Field label={t('label_amount')} required error={showError?.(`deliveries.${di}.quantity`)} onTouch={() => markTouched?.(`deliveries.${di}.quantity`)}>
                <NumField placeholder="۰" value={String(dv.quantity || '')} onChange={e => {
                  const raw = Number(toEn(e.target.value)) || 0;
                  const good = form.goods.find(x => x.id === dv.goodId);
                  const cap = good ? computeDeliveryCap(good, form.deliveries, dv.id) : raw;
                  const val = Math.min(raw, cap);
                  setForm(f => ({ ...f, deliveries: f.deliveries.map(x => x.id === dv.id ? { ...x, quantity: val } : x) }));
                }} min={1} max={1_000_000} />
                {(() => {
                  const good = form.goods.find(x => x.id === dv.goodId);
                  if (!good) return null;
                  const cap = computeDeliveryCap(good, form.deliveries, dv.id);
                  return (
                    <div style={{ fontSize: 'var(--fs-xs)', color: cap === 0 ? 'var(--danger)' : 'var(--muted)', marginTop: 4, fontWeight: 600 }}>
                      {cap === 0 ? 'ظرفیت تکمیل — تحویل بیشتری ممکن نیست' : 'باقیمانده: ' + fmt.count(cap) + ' از ' + fmt.count(good.quantity || 0)}
                    </div>
                  );
                })()}
                {Number(dv.quantity) > 0 && <FieldHint fieldPath="tra.deal.quantity" value={dv.quantity} />}
              </Field>
              {dv.type === 'in' && (
                <Field label="در عوض تحویل" hint="این دریافت، در عوض کدام تحویل است؟ (تهاتر)">
                  <SmartSelect
                    value={dv.linkedDeliveryId || ''}
                    placeholder="— بدون لینک —"
                    modalTitle="انتخاب تحویل مرتبط"
                    options={form.deliveries.filter(x => x.id !== dv.id && x.type === 'out').map(x => {
                      const idx = form.deliveries.findIndex(y => y.id === x.id);
                      const linkedGoodName = form.goods.find(g => g.id === x.goodId)?.name || '—';
                      return {
                        value: x.id,
                        label: `تحویل #${fmt.count(idx + 1)}`,
                        subtitle: `${linkedGoodName} (${fmt.count(x.quantity || 0)})`,
                      };
                    })}
                    onChange={val => setForm(f => ({ ...f, deliveries: f.deliveries.map(x => x.id === dv.id ? { ...x, linkedDeliveryId: val || undefined } : x) }))}
                  />
                </Field>
              )}
              {(() => {
                const linkedGood = form.goods.find(x => x.id === dv.goodId);
                if (!linkedGood?.linkedItemId || dv.type === 'in') return null;
                return (
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 'var(--fs-sm)', color: 'var(--muted)', fontWeight: 600, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={!!dv.whsEnabled}
                      onChange={e => setForm(f => ({ ...f, deliveries: f.deliveries.map(x => x.id === dv.id ? { ...x, whsEnabled: e.target.checked } : x) }))}
                      style={{ width: 18, height: 18, accentColor: 'var(--accent)' }}
                    />
                    کاهش از موجودی انبار
                  </label>
                );
              })()}
            </div>
          ))}
          <button type="button" onClick={() => setForm(f => ({ ...f, deliveries: [...f.deliveries, { id: crypto.randomUUID(), goodId: f.goods[0]?.id || '', date: form.date || formatJ(new Date(), 'yyyy/MM/dd'), time: formatJ(new Date(), 'HH:mm'), type: 'out', quantity: 0, notes: '' }] }))} style={{ width: '100%', height: 40, padding: 0, boxSizing: 'border-box', background: 'transparent', border: '1px solid var(--border)', borderRadius: 'var(--r-md)', color: 'var(--text)', fontFamily: 'inherit', fontSize: 'var(--fs-sm)', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 4 }}>+ {form.deliveries.length === 0 ? 'افزودن اولین تحویل' : 'افزودن تحویل دیگر'}</button>
        </>
      )}

      {/* فروش‌ها */}
      {form.goods.length > 0 && form.settlementType !== 'barter' && (
        <>
          <div style={{ paddingTop: 12, marginTop: 4, borderTop: '1px dashed var(--border)', fontSize: 'var(--fs-base)', fontWeight: 700, color: 'var(--text)', letterSpacing: '.3px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><OptionIcon icon="sale" size={UI_TOKENS.icon.inlineHint} moduleId="tra" /> فروش‌ها</span>
          </div>
            {(() => {
              const tot = form.sales.reduce((s, x) => s + ((Number(x.quantity) || 0) * (Number(x.unitPrice) || 0)), 0);
              return tot > 0 ? <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--accent)', fontWeight: 700 }}>{fmt.money(tot)}</span> : null;
            })()}
          </div>

          {form.sales.map((s, si) => {
            const total = (Number(s.quantity) || 0) * (Number(s.unitPrice) || 0);
            return (
              <div key={s.id} style={{ padding: 'var(--pad-normal)', background: 'var(--card-solid)', border: '1px solid var(--border)', borderRadius: 'var(--r-md)', display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--accent)', fontWeight: 700 }}>{t('sale')} {fmt.count(si + 1)} — {fmt.money(total)}</span>
                  <button type="button"onClick={() =>setForm(f =>({ ...f, sales: f.sales.filter(x =>x.id !== s.id) }))} style={{ background:'var(--danger-soft)', border:'1px solid var(--danger)', color:'var(--danger)', cursor:'pointer', borderRadius:'var(--r-sm)', width: 28, height: 28, padding: 0, fontFamily:'inherit', fontWeight: 700 }}>×</button>
                </div>
                <Grid2>
                  <Field label={t('label_date')} required error={showError?.(`sales.${si}.date`)} onTouch={() => markTouched?.(`sales.${si}.date`)}>
                    <DatePicker value={s.date} onChange={v => setForm(f => ({ ...f, sales: f.sales.map(x => x.id === s.id ? { ...x, date: v } : x) }))} autoToday />
                  </Field>
                  <Field label="کالا" required error={showError?.(`sales.${si}.goodId`)} onTouch={() => markTouched?.(`sales.${si}.goodId`)}>
                    <SmartSelect
                      value={s.goodId}
                      placeholder={t('label_select_placeholder')}
                      modalTitle="انتخاب کالا"
                      options={form.goods.map(g => ({ value: g.id, label: g.name || '—', icon: g.category === 'chick' ? 'chick' : g.category === 'adult' ? 'chicken' : g.category === 'egg' ? 'egg' : g.category === 'fertile_egg' ? 'fertile_egg' : g.category === 'feed' ? 'feed' : g.category === 'medicine' ? 'meds' : g.category === 'equipment' ? 'equip' : g.category === 'other' ? 'other' : 'inventory' }))}
                      onChange={val => setForm(f => ({ ...f, sales: f.sales.map(x => x.id === s.id ? { ...x, goodId: val } : x) }))}
                    />
                  </Field>
                </Grid2>
                <Grid2>
                  <Field label={t('label_amount')} required error={showError?.(`sales.${si}.quantity`)} onTouch={() => markTouched?.(`sales.${si}.quantity`)}>
                    <NumField placeholder="۰" value={String(s.quantity || '')} onChange={e => {
                      const raw = Number(toEn(e.target.value)) || 0;
                      const cap = computeSaleCap(s.goodId, form.deliveries, form.sales, s.id);
                      const val = Math.min(raw, cap);
                      setForm(f => ({ ...f, sales: f.sales.map(x => x.id === s.id ? { ...x, quantity: val } : x) }));
                    }} min={1} max={1_000_000} />
                    {(() => {
                      const cap = computeSaleCap(s.goodId, form.deliveries, form.sales, s.id);
                      return (
                        <div style={{ fontSize: 'var(--fs-xs)', color: cap === 0 ? 'var(--danger)' : 'var(--muted)', marginTop: 4, fontWeight: 600 }}>
                          {cap === 0 ? 'فروش بیشتری ممکن نیست' : 'حداکثر فروش: ' + fmt.count(cap)}
                        </div>
                      );
                    })()}
                    {Number(s.quantity) > 0 && <FieldHint fieldPath="tra.deal.quantity" value={s.quantity} />}
                  </Field>
                  <Field label="قیمت هر واحد" required error={showError?.(`sales.${si}.unitPrice`)} onTouch={() => markTouched?.(`sales.${si}.unitPrice`)}>
                    <NumField placeholder="۰" value={String(s.unitPrice || '')} onChange={e => setForm(f => ({ ...f, sales: f.sales.map(x => x.id === s.id ? { ...x, unitPrice: Number(toEn(e.target.value)) || 0 } : x) }))} unit={t('unit_toman')} min={0} max={1_000_000_000_000} />
                    {Number(s.unitPrice) > 0 && <FieldHint fieldPath="tra.deal.unitPrice" value={s.unitPrice} />}
                  </Field>
                </Grid2>
              </div>
            );
          })}
          <button type="button" onClick={() => setForm(f => ({ ...f, sales: [...f.sales, { id: crypto.randomUUID(), goodId: f.goods[0]?.id || '', date: form.date || formatJ(new Date(), 'yyyy/MM/dd'), time: formatJ(new Date(), 'HH:mm'), quantity: 0, unitPrice: 0 }] }))} style={{ width: '100%', height: 40, padding: 0, boxSizing: 'border-box', background: 'transparent', border: '1px solid var(--border)', borderRadius: 'var(--r-md)', color: 'var(--text)', fontFamily: 'inherit', fontSize: 'var(--fs-sm)', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 4 }}>+ {form.sales.length === 0 ? 'افزودن اولین فروش' : 'افزودن فروش دیگر'}</button>
        </>
      )}

      {/* پرداخت‌ها — شرطی */}
      {form.settlementType !== 'barter' && (form.sales.length > 0 || form.payments.length > 0 || form.type === 'conditional') && (
        <>
      <div style={{ paddingTop: 12, marginTop: 4, borderTop: '1px dashed var(--border)', fontSize: 'var(--fs-base)', fontWeight: 700, color: 'var(--text)', letterSpacing: '.3px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><OptionIcon icon="pay_card" size={UI_TOKENS.icon.inlineHint} moduleId="tra" /> پرداخت‌ها</span>
        {(() => {
          const pin = form.payments.filter(p => p.direction === 'in').reduce((s, p) => s + (Number(p.amount) || 0), 0);
          const pout = form.payments.filter(p => p.direction === 'out').reduce((s, p) => s + (Number(p.amount) || 0), 0);
          if (pin === 0 && pout === 0) return null;
          return (
            <span style={{ display: 'flex', gap: 8, fontSize: 'var(--fs-xs)', fontWeight: 700 }}>
              {pin > 0 && <span style={{ color: 'var(--accent)' }}>↑ {fmt.money(pin)}</span>}
              {pout > 0 && <span style={{ color: 'var(--warn)' }}>↓ {fmt.money(pout)}</span>}
            </span>
          );
        })()}
      </div>

      {form.payments.map((p, pi) => (
        <div key={p.id}
        data-focus-id={`tra-deal-payment-${p.id}`} style={{ padding: 'var(--pad-normal)', background: 'var(--card-solid)', border: '1px solid var(--border)', borderRadius: 'var(--r-md)', display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 'var(--fs-xs)', color: p.direction === 'in' ? 'var(--accent)' : 'var(--warn)', fontWeight: 700 }}>
              {p.direction === 'in' ? '↑ دریافت' : '↓ پرداخت'} {fmt.count(pi + 1)}
            </span>
            <button type="button"onClick={() =>setForm(f =>({ ...f, payments: f.payments.filter(x =>x.id !== p.id) }))} style={{ background:'var(--danger-soft)', border:'1px solid var(--danger)', color:'var(--danger)', cursor:'pointer', borderRadius:'var(--r-sm)', width: 28, height: 28, padding: 0, fontFamily:'inherit', fontWeight: 700 }}>×</button>
          </div>
          <Grid2>
            <Field label={t('label_date')} required error={showError?.(`payments.${pi}.date`)} onTouch={() => markTouched?.(`payments.${pi}.date`)}>
              <DatePicker value={p.date} onChange={v => setForm(f => ({ ...f, payments: f.payments.map(x => x.id === p.id ? { ...x, date: v } : x) }))} autoToday />
            </Field>
            <Field label={t('amount_money')} required error={showError?.(`payments.${pi}.amount`)} onTouch={() => markTouched?.(`payments.${pi}.amount`)}>
              <MoneyField showWords={false} placeholder="۰" value={p.amount > 0 ? fmt.raw.digits(String(p.amount), fmt.units.numberFormat) : ''} onChange={e => { 
                const raw = parseFloat(toEn(e.target.value).replace('٫', '.')) || 0; 
                const cap = computePaymentCap(calc.myShare, form.payments, p.id);
                const val = (p.direction === 'in') ? Math.min(raw, cap) : raw;
                setForm(f => ({ ...f, payments: f.payments.map(x => x.id === p.id ? { ...x, amount: val } : x) })); 
              }} />
                {p.direction === 'in' && (() => {
                  const cap = computePaymentCap(calc.myShare, form.payments, p.id);
                  return (
                    <div style={{ fontSize: 'var(--fs-xs)', color: cap <= 0 ? 'var(--danger)' : 'var(--muted)', marginTop: 4, fontWeight: 600 }}>
                      {cap <= 0 ? 'ظرفیت پرداخت تکمیل' : `حداکثر: ${fmt.money(cap)}`}
                    </div>
                  );
                })()}
              {(() => {
                if (p.direction !== 'in') return null;
                const otherPaidIn = form.payments.filter(x => x.direction === 'in' && x.id !== p.id).reduce((s, x) => s + (Number(x.amount) || 0), 0);
                const otherPaidOut = form.payments.filter(x => x.direction === 'out' && x.id !== p.id).reduce((s, x) => s + (Number(x.amount) || 0), 0);
                const rem = calc.myShare - otherPaidIn + otherPaidOut;
                if (rem <= 0.5) return null;
                  // 🆕 اگر کاربر خودش مبلغ را پر کرده، متن «باقی‌مانده» را نشان نده
                  if (Number(p.amount) >= rem - 0.5) return null;
                return (
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 }}>
                    <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--muted)' }}>باقی‌مانده: {fmt.money(rem)}</span>
                    <button type="button" onClick={() => {
                      setForm(f => ({ ...f, payments: f.payments.map(x => x.id === p.id ? { ...x, amount: rem } : x) }));
                    }} style={{ background: 'none', border: 'none', color: 'var(--accent)', fontSize: 'var(--fs-xs)', fontWeight: 800, cursor: 'pointer', fontFamily: 'inherit', textDecoration: 'underline', whiteSpace: 'nowrap' }}>تسویه کل</button>
                  </div>
                );
              })()}
              {Number(p.amount) > 0 && <FieldHint fieldPath="tra.deal.payment" value={p.amount} />}
            </Field>
          </Grid2>
          <Grid2>
            <Field label="جهت" error={showError?.(`payments.${pi}.direction`)} onTouch={() => markTouched?.(`payments.${pi}.direction`)}>
              <Select modalTitle="جهت" value={p.direction} onChange={e => setForm(f => ({ ...f, payments: f.payments.map(x => x.id === p.id ? { ...x, direction: e.target.value as any } : x) }))}>
                <option value="in">دریافت</option>
                <option value="out">{t('payment')}</option>
              </Select>
            </Field>
            <Field label="روش" error={showError?.(`payments.${pi}.method`)} onTouch={() => markTouched?.(`payments.${pi}.method`)}>
              <Select modalTitle="روش" value={p.method} onChange={e => setForm(f => ({ ...f, payments: f.payments.map(x => x.id === p.id ? { ...x, method: e.target.value as any } : x) }))}>
                <option value="cash">{t('pay_cash')}</option>
                <option value="card">کارت</option>
                <option value="check">{t('pay_check')}</option>
              </Select>
            </Field>
          </Grid2>
                {p.method === 'check' && (
                  <>
                    <Grid2>
                      <Field label={t('check_number')} required error={showError?.(`payments.${pi}.checkNo`)} onTouch={() => markTouched?.(`payments.${pi}.checkNo`)}>
                        <Input value={p.checkNo || ''} onChange={e => setForm(f => ({ ...f, payments: f.payments.map(x => x.id === p.id ? { ...x, checkNo: e.target.value } : x) }))} placeholder={t('label_number')} />
                      </Field>
                      <Field label={t('bank')}>
                        <Input value={p.bank || ''} onChange={e => setForm(f => ({ ...f, payments: f.payments.map(x => x.id === p.id ? { ...x, bank: e.target.value } : x) }))} placeholder={t('bank')} />
                      </Field>
                    </Grid2>
                    <Field label="سرسید چک">
                      <DatePicker value={p.dueDate || ''} onChange={v => setForm(f => ({ ...f, payments: f.payments.map(x => x.id === p.id ? { ...x, dueDate: v } : x) }))} />
                    </Field>
                  </>
                )}
                <Field label={t('label_description')}>
                  <Input value={p.notes || ''} onChange={e => setForm(f => ({ ...f, payments: f.payments.map(x => x.id === p.id ? { ...x, notes: e.target.value } : x) }))} placeholder={t('label_description')} />
                </Field>
        </div>
      ))}
      <button type="button" onClick={() => { const newId = crypto.randomUUID(); setForm(f => ({ ...f, payments: [...f.payments, { id: newId, date: form.date || '', amount: 0, direction: 'in', method: 'cash', notes: '' }] })); scrollToFocusId(`tra-deal-payment-${newId}`); }} style={{ background: 'transparent', border: '1px solid var(--border)', borderRadius: 'var(--r-md)', color: 'var(--accent, var(--text))', fontFamily: 'inherit', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, width: '100%', height: 40, padding: 0, boxSizing: 'border-box', fontSize: 'var(--fs-sm)', fontWeight: 600, marginTop: 4 }}>+ {form.payments.length === 0 ? 'افزودن اولین پرداخت' : 'افزودن پرداخت دیگر'}</button>
        </>
      )}

      {/* خلاصه مالی */}
      {(calc.totalDelivered > 0 || calc.totalSold > 0 || calc.totalSales > 0 || calc.paidIn > 0 || calc.paidOut > 0) && (
        <div style={{ padding: '10px 12px', background: 'var(--accent-soft)', border: '1px solid var(--accent-border)', borderRadius: 'var(--r-md)', display: 'flex', flexDirection: 'column', gap: 8, marginTop: 8 }}>
          
          <div style={{ fontWeight: 700, color: 'var(--accent)', fontSize: 'var(--fs-sm)', display: 'inline-flex', alignItems: 'center', gap: 4 }}><OptionIcon icon="stats" size={UI_TOKENS.icon.inlineHint} moduleId="tra" /> خلاصه مالی</div>
          
          {calc.inHand < 0 && (
            <div style={{ padding: '6px', background: 'var(--danger-soft)', color: 'var(--danger)', border: '1px solid var(--danger)', borderRadius: 'var(--r-sm)', fontSize: 'var(--fs-xs)', fontWeight: 700, textAlign: 'center' }}>
              فروش از موجودی بیشتر است — ذخیره ممکن نیست.
            </div>
          )}

          {/* بخش عملیاتی */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 4, paddingBottom: 6, borderBottom: '1px dashed var(--accent-border)' }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
              <span style={{ color: 'var(--muted)', fontSize: 'var(--fs-xs)' }}>کل تحویلی</span>
              <span style={{ fontWeight: 700, fontSize: 'var(--fs-sm)' }}>{fmt.count(calc.totalDelivered)}</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, borderRight: '1px dashed var(--accent-border)', borderLeft: '1px dashed var(--accent-border)' }}>
              <span style={{ color: 'var(--muted)', fontSize: 'var(--fs-xs)' }}>فروش کل</span>
              <span style={{ fontWeight: 700, fontSize: 'var(--fs-sm)' }}>{fmt.count(calc.totalSold)}</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
              <span style={{ color: 'var(--muted)', fontSize: 'var(--fs-xs)' }}>در دست طرف</span>
              <span style={{ fontWeight: 700, fontSize: 'var(--fs-sm)', color: calc.inHand < 0 ? 'var(--danger)' : 'inherit' }}>{fmt.count(calc.inHand)}</span>
            </div>
          </div>

          {/* بخش تفکیک کالاها */}
          {form.goods.length > 0 && (() => {
            const rows = form.goods
              .map(g => ({ g, pg: calc.perGood[g.id] }))
              .filter(r => r.pg && (r.pg.delivered !== 0 || r.pg.sold !== 0));
            if (rows.length === 0) return null;
            return (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4, paddingBottom: 6, borderBottom: '1px dashed var(--accent-border)' }}>
                {rows.map(({ g, pg }) => {
                  if (!pg) return null;
                  return (
                    <div key={g.id} style={{ display: 'flex', alignItems: 'center', gap: 12, width: '100%' }}>
                      <span style={{ fontWeight: 600, fontSize: 'var(--fs-sm)', color: 'var(--text)', flexShrink: 0, maxWidth: '40%', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{pg.name}</span>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flex: 1 }}>
                        <span style={{ color: 'var(--muted)', fontSize: 'var(--fs-xs)' }}>تحویل {fmt.count(pg.delivered)}</span>
                        <span style={{ color: 'var(--muted)', fontSize: 'var(--fs-xs)' }}>{t('sale')} {fmt.count(pg.sold)}</span>
                        <span style={{ fontWeight: 700, fontSize: 'var(--fs-xs)', color: pg.inHand < 0 ? 'var(--danger)' : 'var(--accent)' }}>{t('label_remaining')} {fmt.count(pg.inHand)}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })()}

          {/* بخش مالی */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px 12px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ color: 'var(--muted)', fontSize: 'var(--fs-xs)' }}>فروش (مبلغ):</span>
              <span style={{ fontWeight: 700, fontSize: 'var(--fs-sm)' }}>{fmt.money(calc.totalSales, { withUnit: false })}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ color: 'var(--muted)', fontSize: 'var(--fs-xs)' }}>سهم من:</span>
              <span style={{ fontWeight: 700, fontSize: 'var(--fs-sm)' }}>{fmt.money(calc.myShare, { withUnit: false })}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ color: 'var(--muted)', fontSize: 'var(--fs-xs)' }}>دریافتی:</span>
              <span style={{ fontWeight: 700, fontSize: 'var(--fs-sm)', color: 'var(--accent)' }}>{fmt.money(calc.paidIn, { withUnit: false })}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ color: 'var(--muted)', fontSize: 'var(--fs-xs)' }}>مانده:</span>
              <span style={{ fontWeight: 700, fontSize: 'var(--fs-sm)', color: Math.abs(calc.balance) < 0.01 ? 'var(--accent)' : calc.balance > 0 ? 'var(--warn)' : 'var(--danger)' }}>{fmt.money(Math.abs(calc.balance), { withUnit: false })}</span>
            </div>
          </div>

          {calc.commission > 0 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 4, borderTop: '1px dashed var(--accent-border)' }}>
              <span style={{ color: 'var(--muted)', fontSize: 'var(--fs-xs)' }}>کمیسیون:</span>
              <span style={{ fontWeight: 700, fontSize: 'var(--fs-sm)', color: 'var(--warn)' }}>{fmt.money(calc.commission, { withUnit: false })}</span>
            </div>
          )}

        </div>
      )}

      <Field label={t('label_notes')} error={showError?.('notes')} onTouch={() => markTouched?.('notes')}>
            <Textarea placeholder={t('label_description')} value={form.notes} onChange={e => setForm({...form, notes: e.target.value})} />
          </Field>

        {err && <ErrorBox>{err}</ErrorBox>}
      </Modal>
    </PageContainer>
  );
}
