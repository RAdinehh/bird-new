import { getWhsItemIcon } from './helpers';
import { OptionIcon } from '../../shr/components/OptionIcon';
import { t } from '../../shr/domain/dictionary';
import { useFlk } from '../flk/store';
import { useTra } from '../tra/store';
import EntityLink from '../../shr/components/EntityLink';
import { useFormat } from '../../shr/units/useFormat';
import { useState, useMemo, useEffect } from 'react';
import MoveFormModal from './components/MoveFormModal';
import { useFab } from '../../shr/hooks/useFab';
import { useWhs, UNIT_LABEL, MOVEMENT_REASON, CATEGORY_ICON, type Movement, type MovementType, type MovementReason } from './store';
import { getMovementMeta } from './movementMeta';
import { formatQty } from '../../shr/utils/fa';
import { useCtc } from '../ctc/store';
import { Btn, CardActions, Empty, PageContainer, Tag } from '../../shr/components/ui';
import ExpandableCard from '../../shr/components/ExpandableCard';
import { useMultiSelect } from '../../shr/multiSelect/useMultiSelect';
import MultiSelectBar from '../../shr/multiSelect/MultiSelectBar';
import { toFa, toEn } from '../../shr/utils/fa';
import { recordHistory } from '../../shr/intelligence';
import { showConfirmAsync } from '../../cor/store/dialog';
import UndoBar from '../../cor/ui/UndoBar';
import { toastMsg } from '../../cor/store/toast';
import HelpBanner from '../../shr/components/HelpBanner';
import { useNavigate } from 'react-router-dom';
import { Row, SectionTitle } from './helpers';
import { logAction } from '../../cor/logger/auditLog';
import { useValidation } from '../../shr/validation/useValidation';
import { useFilterSort, FilterBar, getWhsMovesConfig } from '../../shr/filter';
import { createMovementSchema } from '../../shr/validation/rules/whs';
import { useFormErrors } from '../../shr/hooks/useFormErrors';
import { UI_TOKENS } from '../../shr/ui/uiTokens';
import { BadgeOverflow, type BadgeItem } from '../../shr/components/ui/BadgeOverflow';
import { RowGrid } from '../../shr/components/ui/Row';
import { ACTION_PRESETS } from '../../shr/constants/cardActions';
export interface F {
    id?: string;
    itemId: string;
    type: MovementType;
    quantity: string;
    unitPrice: string;
    reason: MovementReason;
    date: string;
    partyId: string;
    notes: string;
}
const REASONS_BY_TYPE: Record<MovementType, MovementReason[]> = {
    in: ['purchase', 'gift', 'return', 'adjustment'],
    out: ['consumption', 'gift', 'loss', 'return', 'adjustment'],
    adjust: ['adjustment'],
};
export default function MovesPage({ active = true }: {
    active?: boolean;
} = {}) {
    const fmt = useFormat();
    const navigate = useNavigate();
    const { items, movements, addMovement, deleteMovement } = useWhs();
    const { flocks } = useFlk();
    const { invoices } = useTra();
    const { contacts } = useCtc();
    const [open, setOpen] = useState(false);
    const [form, setForm] = useState<F>({
        itemId: '', type: 'in', quantity: '', unitPrice: '',
        reason: 'purchase', date: '', partyId: '', notes: ''
    });
    const [err, setErr] = useState('');
    const [undoData, setUndoData] = useState<{
        item: Movement | Movement[];
    } | null>(null);
    const [expandedId, setExpandedId] = useState<string | null>(null);
    // ─── فیلتر / مرتب‌سازی (از config مرکزی) ───
    const config = useMemo(() => getWhsMovesConfig({ items }), [items]);
    const { filtered: list, filters, setFilter, clearFilter, sort, setSort, toggleSort, resetAll, hasActiveFilters, total, count } = useFilterSort<Movement>({
        items: movements,
        filters: config.filterDefs,
        sorts: config.sortDefs,
        persistKey: config.persistKey,
        initialSort: config.initialSort,
    });
    // ─── Multi-Select ───
    const ms = useMultiSelect({
        items: list,
        getId: (x: Movement) => x.id,
        onDelete: async (ids: string[]) => {
            const ok = await showConfirmAsync(t('action_bulk_delete'), fmt.count(ids.length) + ' تراکنش حذف شوند؟', { danger: true });
            if (!ok)
                return;
            const backups: Movement[] = [];
            for (const id of ids) {
                const it = movements.find(x => x.id === id);
                if (!it)
                    continue;
                backups.push(it);
                try {
                    deleteMovement(id);
                }
                catch { }
            }
            if (backups.length > 0) {
                setUndoData({ item: backups });
                setTimeout(() => setUndoData((cur) => cur && Array.isArray(cur.item) && cur.item.length === backups.length ? null : cur), 8000);
            }
            toastMsg.deletedBulk(backups.length, 'تراکنش');
        },
    });
    useEffect(() => {
        if (ms.selectionMode)
            setExpandedId(null);
    }, [ms.selectionMode]);
    const undoDelete = () => {
        if (!undoData)
            return;
        const raw = undoData?.item;
        const arr: Movement[] = Array.isArray(raw) ? raw : raw ? [raw] : [];
        try {
            for (const it of arr) {
                try {
                    addMovement(it);
                }
                catch { }
            }
            toastMsg.restoredBulk(arr.length, t('label_item_count'));
        }
        catch {
            toastMsg.error('بازگردانی ناموفق');
        }
        setUndoData(null);
    };
    const openNew = () => {
        if (items.length === 0) {
            toastMsg.error('اول یک قلم در انبار بسازید');
            return;
        }
        setForm({
            itemId: items[0].id, type: 'in', quantity: '', unitPrice: '',
            reason: 'purchase', date: '', partyId: '', notes: ''
        });
        setErr('');
        reset();
        setOpen(true);
    };
    useFab(active && movements.length > 0 ? { label: 'ثبت تراکنش', onClick: openNew } : null);
    const openEdit = (m: Movement) => {
        setForm({
            id: m.id, itemId: m.itemId, type: m.type,
            quantity: m.quantity ? fmt.code(m.quantity) : '',
            unitPrice: m.unitPrice ? fmt.code(m.unitPrice) : '',
            reason: m.reason, date: m.date,
            partyId: m.partyId || '', notes: m.notes || ''
        });
        setErr('');
        reset();
        setOpen(true);
    };
    const num = (s: string) => s ? parseFloat(toEn(s).replace('٫', '.')) || 0 : 0;
    // ═══ اعتبارسنجی زنده ═══
    const { errors: vErrors } = useValidation(createMovementSchema(), {
        itemId: form.itemId || '',
        type: form.type,
        quantity: num(form.quantity),
        unitPrice: num(form.unitPrice),
        reason: form.reason,
        date: form.date || '',
        partyId: form.partyId || '',
        notes: form.notes || '',
        flockId: '',
        sourceModule: 'manual',
        sourceId: '',
        batchNo: '',
    });
    const selectedItem = items.find(i => i.id === form.itemId);
    const currentStock = selectedItem ? selectedItem.currentStock : 0;
    const { showError, markTouched, attemptSave, reset } = useFormErrors(vErrors);
    const save = async () => {
        attemptSave();
        if (Object.keys(vErrors).length > 0)
            return;
        const qty = num(form.quantity);
        if (form.type === 'out' && qty > currentStock) {
            const ok = await showConfirmAsync('موجودی کافی نیست', `موجودی فعلی: ${selectedItem ? formatQty(currentStock, selectedItem.unit) : ''}\n` +
                `مقدار خروج: ${fmt.num(qty)}\n\n` +
                `با ثبت این گردش، موجودی منفی می‌شود. ادامه می‌دهید؟`, { danger: true });
            if (!ok)
                return;
        }
        const data = {
            itemId: form.itemId,
            type: form.type,
            quantity: qty,
            unitPrice: num(form.unitPrice),
            reason: form.reason,
            date: form.date.trim(),
            partyId: form.partyId,
            notes: form.notes.trim()
        };
        addMovement(data);
        // 🆕 ثبت تاریخچه برای Intelligence
        try {
            const qty = num(form.quantity);
            if (selectedItem && qty !== null && Number.isFinite(qty) && qty > 0) {
                recordHistory(`whs.qty_${selectedItem.unit}`, qty, { itemId: form.itemId });
            }
        }
        catch { /* silent */ }
        setOpen(false);
    };
    // فیلتر مخاطبین بر اساس دلیل
    const isPurchase = form.reason === 'purchase';
    const isSale = form.reason === 'sale';
    const isAdjustment = form.type === 'adjust';
    const filteredContacts = isPurchase
        ? contacts.filter(c => c.roles.includes('supplier'))
        : isSale
            ? contacts.filter(c => c.roles.includes('customer'))
            : contacts.filter(c => c.roles.includes('customer') || c.roles.includes('supplier'));
    const partyRequired = isPurchase || isSale;
    const partyLabel = isPurchase
        ? t('seller')
        : isSale
            ? 'مشتری'
            : 'طرف معامله';
    return (<PageContainer>
      {undoData && (<UndoBar label={(() => {
                const raw = undoData?.item;
                const arr: Movement[] = Array.isArray(raw) ? raw : raw ? [raw] : [];
                if (arr.length === 1) {
                    const it = arr[0];
                    const name = it?.itemId ? (items.find(x => x.id === it.itemId)?.name || 'گردش') : 'گردش';
                    return `«${name}» حذف شد`;
                }
                return `${fmt.count(arr.length)} گردش حذف شد`;
            })()} onUndo={undoDelete} onDismiss={() => setUndoData(null)}/>)}
        <HelpBanner id="moves-intro" icon="alert_important" title="این صفحه فقط برای اصلاح دستی است" description="موارد استفاده — ضایعات (دان خراب شد)، شمارش دستی، هدیه، مرجوعی. برای خرید از فروشنده یا فروش به مشتری، از بخش «معاملات» استفاده کنید." tone="info"/>
        <FilterBar filterDefs={config.filterDefs} sortDefs={config.sortDefs} filterState={filters} sortState={sort} setFilter={setFilter} clearFilter={clearFilter} setSort={setSort} toggleSort={toggleSort} resetAll={resetAll} hasActiveFilters={hasActiveFilters} total={total} count={count}/>
      {!ms.selectionMode && list.length > 1 && (<div style={{ fontSize: '10px', color: 'var(--dim)', textAlign: 'center', paddingBottom: 2 }}>
          برای انتخاب چندتایی، روی یک کارت نگه دارید
        </div>)}

      {ms.selectionMode && list.length > 1 && (<div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6 }}>
          <button type="button" onClick={ms.selectedIds.size === list.length ? ms.clearSelection : ms.selectAll} style={{ padding: '4px 10px', background: 'var(--input-bg)', border: '1px solid var(--border)', borderRadius: 'var(--r-sm)', color: 'var(--muted)', fontFamily: 'inherit', fontSize: '10px', fontWeight: 600, cursor: 'pointer' }}>
            {ms.selectedIds.size === list.length ? t('action_deselect_all') : t('action_select_all')}
          </button>
        </div>)}

      {list.length === 0 ? (<Empty icon={<OptionIcon icon="moves_empty" size={UI_TOKENS.icon.heroEmpty} moduleId="whs"/>} title="گردشی ثبت نشده" desc="ورود یا خروج کالا از انبار را ثبت کنید." action={<Btn variant="primary" onClick={openNew}>+ ثبت گردش</Btn>}/>) : (<>
          {list.map((m, i) => {
                const item = items.find(x => x.id === m.itemId);
                const party = contacts.find(c => c.id === m.partyId);
                const moveFlock = m.flockId ? flocks.find(f => f.id === m.flockId) : undefined;
                const moveInv = (m.sourceModule === 'tra' && m.sourceId) ? invoices.find(inv => inv.id === m.sourceId) : undefined;
                const isOpen = !ms.selectionMode && expandedId === m.id;
                const meta = getMovementMeta(m.type);
                const accent = meta.accent;
                const total = m.quantity * m.unitPrice;
                return (<ExpandableCard key={m.id} id={m.id} ms={ms} accent={accent} index={fmt.count(i + 1)} iconEmoji={item ? (item.icon || getWhsItemIcon(item.name, item.category, CATEGORY_ICON[item.category])) : (m.type === 'in' ? 'stock_in' : 'stock_out')} title={item?.name || '—'} subtitle={[
                        fmt.date(m.date),
                        MOVEMENT_REASON[m.reason],
                        moveFlock ? moveFlock.name : party ? party.name : null,
                    ].filter(Boolean).join(' • ')} isOpen={isOpen} onToggle={() => setExpandedId(isOpen ? null : m.id)} badge={(() => {
            const moveBadges: BadgeItem[] = [
              { key: 'type', node: <Tag tone={meta.tone}>{meta.label}</Tag> },
            ];
            if (moveInv) {
              moveBadges.push({
                key: 'src-inv',
                node: <Tag tone="blue">{moveInv.number ? `#${fmt.code(moveInv.number)}` : 'سند'}</Tag>,
              });
            } else if (m.sourceModule === 'dlg' && m.sourceId) {
              moveBadges.push({
                key: 'src-dlg',
                node: <Tag tone="purple">{t('action_daily_log')}</Tag>,
              });
            }
            return <BadgeOverflow badges={moveBadges} max={2} modalTitle={`برچسب‌های «${item?.name || 'گردش'}»`} />;
          })()} stats={<>
            <span>مقدار: <b style={{ color: 'var(--text)' }}>{item ? formatQty(m.quantity, item.unit) : fmt.num(m.quantity)}</b></span>
            {m.unitPrice > 0 && m.quantity !== 1 ? <span>قیمت: <b style={{ color: 'var(--text)' }}>{fmt.money(m.unitPrice, { withUnit: false })}</b></span> : null}
            {total > 0 ? <span>جمع: <b style={{ color: 'var(--text)' }}>{fmt.money(total)}</b></span> : null}
          </>}>
 <SectionTitle><span style={{ fontSize: '1.05em', lineHeight: 1, display: 'inline-block', marginLeft: 4 }}></span>اطلاعات گردش</SectionTitle>
 <RowGrid>
<Row l="کالا" v={item ? <EntityLink type="item" id={item.id} label={item.name} /> : '—'} />
 <Row l={t('label_type')} v={meta.label}/>
 <Row l="دلیل" v={MOVEMENT_REASON[m.reason]}/>
 <Row l={t('label_date')} v={fmt.date(m.date)}/>
 <Row l={t('label_amount')} v={item ? formatQty(m.quantity, item.unit) : fmt.num(m.quantity)}/>
 {party ? <Row l="طرف معامله" v={<EntityLink type="party" id={party.id} label={party.name} />} /> : null}
 {moveFlock ? <Row l={t('flock')} v={<EntityLink type="flock" id={moveFlock.id} label={moveFlock.name} />} /> : null}
 {moveInv ? <Row l="فاکتور مبدأ" v={<EntityLink type="invoice" id={moveInv.id} label={moveInv.number ? `فاکتور #${moveInv.number}` : 'مشاهده فاکتور'} />} /> : null}
{m.sourceModule === 'dlg' && m.sourceId ? <Row l={t('action_daily_log')} v={<EntityLink type="log" id={m.sourceId} label="مشاهده ثبت روزانه" />} /> : null}
</RowGrid>

 {m.unitPrice > 0 ? (<>
 <SectionTitle><span style={{ fontSize: '1.05em', lineHeight: 1, display: 'inline-block', marginLeft: 4 }}></span>مالی</SectionTitle>
 <Row l={t('label_unit_price')} v={fmt.money(m.unitPrice)}/>
 <div style={{ display: 'flex', justifyContent: 'space-between',
                            fontSize: 'var(--fs-sm)', padding: 'var(--pad-normal)',
                            background: 'var(--accent-soft)', color: 'var(--accent)',
                            borderRadius: 'var(--r-sm)', fontWeight: 700 }}>
 <span>جمع کل:</span>
 <span>{fmt.money(total)}</span>
 </div>
 </>) : null}

 {m.notes ? (<>
 <SectionTitle><span style={{ fontSize: '1.05em', lineHeight: 1, display: 'inline-block', marginLeft: 4 }}></span>{t('label_notes')}</SectionTitle>
 <div style={{ fontSize: 'var(--fs-sm)', lineHeight: 1.7,
                            padding: 'var(--pad-normal)', background: 'var(--input-bg)',
                            borderRadius: 'var(--r-sm)' }}>{m.notes}</div>
 </>) : null}

 <div style={{ display: 'flex', gap: 6, paddingTop: 4 }}>
      <CardActions actions={[
                        { ...ACTION_PRESETS.EDIT, onClick: () => openEdit(m) },
                        {
                            ...ACTION_PRESETS.DELETE,
                            onClick: async () => {
                                const idToDel = m.id;
                                const ok = await showConfirmAsync(t('action_confirm_delete'), 'این مورد حذف شود؟', { danger: true });
                                if (!ok)
                                    return;
                                const mvItem = movements.find((x) => x.id === idToDel);
                                if (mvItem) {
                                    setUndoData({ item: mvItem });
                                    setTimeout(() => setUndoData((cur) => cur && !Array.isArray(cur.item) && cur.item.id === mvItem.id ? null : cur), 6000);
                                }
                                deleteMovement(idToDel);
                                logAction('delete', 'whs', 'حذف از انبار');
                                const itemName = mvItem ? (items.find((x) => x.id === mvItem.itemId)?.name || 'گردش') : 'گردش';
                                toastMsg.deleted(itemName);
                            },
                        },
                    ]}/>
    </div>
 </ExpandableCard>);
            })}
        </>)}

      <MultiSelectBar ms={ms} deleteLabel={t('action_delete')}/>

      {ms.selectionMode && <div style={{ height: 90 }}/>}

      <MoveFormModal open={open} setOpen={setOpen} form={form} setForm={setForm} err={err} vErrors={vErrors} showError={showError} markTouched={markTouched} items={items} filteredContacts={filteredContacts} onSave={save}/>
    </PageContainer>);
}
