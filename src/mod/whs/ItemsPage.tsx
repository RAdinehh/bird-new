import { t } from '../../shr/domain/dictionary';
import { WindowedList } from '../../shr/components/ui';
import { useShallow } from 'zustand/react/shallow';
import { OptionIcon } from '../../shr/components/OptionIcon';
import { CATEGORY_ICON } from './store';
import { getWhsItemIcon } from './helpers';
import { normalizeUsageTypes } from '../../shr/utils/whsIoAdapter';
import { useFormat } from '../../shr/units/useFormat';
import { useState, useMemo, useEffect } from 'react';
import { VET_METHOD_LABEL } from '../../shr/constants/vetMethods';
import { recordHistory } from '../../shr/intelligence';
import ItemCard from './components/ItemCard';
import WarehouseKpiBar from './components/WarehouseKpiBar';
import StocktakeModal from './components/StocktakeModal';
import ItemsFormModal from './components/ItemsFormModal';
import { useFab } from '../../shr/hooks/useFab';
import { useFocusParam } from '../../shr/hooks/useFocusParam';
import {
  useWhs, CATEGORY_DEFAULTS,
  UNIT_LABEL, type Item, type ItemCategory, type ItemUnit
} from './store';
import { useCtc } from '../ctc/store';
import { useHal } from '../hal/store';
import { Btn, Empty, PageContainer } from '../../shr/components/ui';
import { exportTableToCSV } from '../../shr/utils/export';
import { useMultiSelect } from '../../shr/multiSelect/useMultiSelect';
import MultiSelectBar from '../../shr/multiSelect/MultiSelectBar';
import { toFa, toEn } from '../../shr/utils/fa';
import { format as formatJ } from 'date-fns-jalali';
const todayJalali = () => formatJ(new Date(), 'yyyy/MM/dd');
import { showConfirmAsync, showPromptAsync } from '../../cor/store/dialog';
import UndoBar from '../../cor/ui/UndoBar';
import { toastMsg } from '../../cor/store/toast';
import HelpBanner from '../../shr/components/HelpBanner';
import { useNavigate } from 'react-router-dom';
import { useFilterSort, FilterBar, getWhsItemsConfig } from '../../shr/filter';
import { UI_TOKENS } from '../../shr/ui/uiTokens';
import {
  IconEgg, IconWheat, IconPill, IconSyringe, IconLeaf, IconTool, IconBox,
} from '../../shr/icons';

// map دسته به SVG
const CATEGORY_SVG: Record<string, (props: { size?: number }) => React.ReactElement> = {
  egg: IconEgg,
  feed: IconWheat,
  medicine: IconPill,
  vaccine: IconSyringe,
  herbal: IconLeaf,
  equipment: IconTool,
  consumable: IconBox,
};
import { useValidation } from '../../shr/validation/useValidation';
import { createItemSchema } from '../../shr/validation/rules/whs';
import { useFormErrors } from '../../shr/hooks/useFormErrors';

interface F {
  id?: string;
  name: string;
  category: ItemCategory;
  subCategory?: string;
  _manual?: Record<string, boolean>;
  icon?: string;
  iconManual?: boolean;
  unit: ItemUnit;
  subUnits?: { name: string; factor: number }[];
  minStock: string;
  initialStock: string;
  supplierId: string;
  expireDate: string;
  withdrawalDays: string;
  storage: string;
  notes: string;
  // ─── تجهیزات ───
  purchaseDate: string;
  purchasePrice: string;
  hallId: string;
  equipmentStatus: string;
  warrantyUntil: string;
  initialPrice: string;
  // ─── آنالیز دان ───
  feedType: string;
  brand: string;
  protein: string;
  energy: string;
  fat: string;
  fiber: string;
  calcium: string;
  phosphorus: string;
  methionine: string;
  lysine: string;
  // ─── دارو/واکسن ───
  usageTypes: string[];
  productionDate: string;
  dosePerBird: string;
  dosePerLiter: string;
  dosePerKgFeed: string;
}

const empty = (): F => ({
  name: '', category: 'feed', subCategory: '', _manual: {}, icon: '', iconManual: false, unit: 'kg', subUnits: [],
  minStock: '', initialStock: '',
  supplierId: '', expireDate: '',
  withdrawalDays: '', storage: 'room',
  notes: '',
  purchaseDate: '', purchasePrice: '', hallId: '', equipmentStatus: 'active', warrantyUntil: '', initialPrice: '',
  usageTypes: [], productionDate: '', dosePerBird: '',
    dosePerLiter: '',
    dosePerKgFeed: '',
    feedType: '', brand: '',
    protein: '', energy: '', fat: '', fiber: '',
    calcium: '', phosphorus: '', methionine: '', lysine: ''
});

const EQUIP_STATUS: Record<string, string> = { active: t('status_active'), repair: 'در تعمیر', scrapped: 'اسقاط' };

export default function ItemsPage({ active = true, archiveOnly = false }: { active?: boolean; archiveOnly?: boolean } = {}) {
  const fmt = useFormat();
  const focusId = useFocusParam();
  const navigate = useNavigate();
  const { items, movements, addItem, updateItem, deleteItem, archiveItem, unarchiveItem } = useWhs(useShallow((st) => ({ items: st.items, movements: st.movements, addItem: st.addItem, updateItem: st.updateItem, deleteItem: st.deleteItem, archiveItem: st.archiveItem, unarchiveItem: st.unarchiveItem })));
  const contacts = useCtc((st) => st.contacts);
  const halls = useHal((st) => st.halls);
  const suppliers = contacts.filter(c => c.roles.includes('supplier'));

  const [open, setOpen] = useState(false);
  const [stocktakeOpen, setStocktakeOpen] = useState(false);
  const [form, setForm] = useState<F>(empty());
  const [err, setErr] = useState('');
  const [undoData, setUndoData] = useState<{ item: any | any[] } | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // ─── تعریف مشترک فیلترها و مرتب‌سازی ───
  // ─── فیلتر / جستجو / مرتب‌سازی (از config مرکزی) ───
  const config = useMemo(
    () => getWhsItemsConfig({ suppliers }),
    [suppliers]
  );

  const { filtered: list, filters, setFilter, clearFilter,
          sort, setSort, toggleSort, resetAll, hasActiveFilters,
          total, count } = useFilterSort<Item>({
    items,
    filters: config.filterDefs,
    sorts: config.sortDefs,
    persistKey: config.persistKey,
    initialSort: config.initialSort,
  });

  // ─── Multi-Select ───
  const ms = useMultiSelect({
    items: list,
    getId: (x: any) => x.id,
    onDelete: async (ids: string[]) => {
      // 🆕 تشخیص خودکار: کالاهای دارای تاریخچه → آرشیو، بقیه → حذف کامل
      const withMovements = ids.filter(id => movements.some(m => m.itemId === id));
      const withoutMovements = ids.filter(id => !movements.some(m => m.itemId === id));

      const parts: string[] = [];
      if (withoutMovements.length > 0) parts.push(`${fmt.count(withoutMovements.length)} کالا حذف کامل`);
      if (withMovements.length > 0) parts.push(`${fmt.count(withMovements.length)} کالا آرشیو (تاریخچه حفظ می‌شود)`);
      const msg = parts.join(' و ') + '. ادامه می‌دهید؟';

      const ok = await showConfirmAsync('تأیید عملیات گروهی', msg, { danger: true });
      if (!ok) return;

      const backups: any[] = [];
      for (const id of withoutMovements) {
        const it = items.find(x => x.id === id);
        if (!it) continue;
        backups.push(it);
        try { deleteItem(id); } catch {}
      }
      for (const id of withMovements) {
        try { archiveItem(id); } catch {}
      }

      if (backups.length > 0) {
        setUndoData({ item: backups });
        setTimeout(() => setUndoData((cur: any) => cur && Array.isArray(cur.item) && cur.item.length === backups.length ? null : cur), 8000);
      }
      toastMsg.deletedBulk(withoutMovements.length + withMovements.length, 'کالا');
    },
  });

  useEffect(() => {
    if (ms.selectionMode) setExpandedId(null);
  }, [ms.selectionMode]);

  const undoDelete = () => {
    if (!undoData) return;
    const raw = (undoData as any).item;
    const arr: any[] = Array.isArray(raw) ? raw : [raw];
    try {
      for (const it of arr) {
        try { addItem(it); } catch {}
      }
      toastMsg.restoredBulk(arr.length, t('label_item_count'))
    } catch { toastMsg.error('بازگردانی ناموفق') }
    setUndoData(null);
  };

  const openNew = () => {
    const lastR = items.filter(x => x.category).slice().reverse()[0];
    setForm({ ...empty(), ...(lastR?.category ? { category: lastR.category } : {}) }); setErr(''); reset(); setOpen(true);
  };
  useFab(active && items.length > 0 ? { label: 'افزودن کالا', onClick: openNew } : null);

  /** اصلاح موجودی — از prompt می‌گیره، adjust می‌سازه */
  const adjustStock = async (it: Item) => {
    const current = it.currentStock || 0;
    const input = await showPromptAsync(
      'اصلاح موجودی',
      `موجودی فعلی: ${fmt.num(current)} ${UNIT_LABEL[it.unit]}\n\nموجودی واقعی چقدر است؟`,
      {
        placeholder: '۰',
        confirmText: 'ثبت اصلاح',
        defaultValue: String(current),
      }
    );
    if (input === null || input === undefined) return;
    const val = parseFloat(toEn(String(input)).replace('٫', '.')) || 0;
    if (val === current) { toastMsg.info('موجودی تغییری نکرد'); return; }
    const ok = await showConfirmAsync(
      'تأیید اصلاح',
      `موجودی از ${fmt.num(current)} به ${fmt.num(val)} ${UNIT_LABEL[it.unit]} تغییر کند؟\n(در تاریخچه ثبت می‌شود)`,
      { danger: false }
    );
    if (!ok) return;
    try {
      const { addMovement } = useWhs.getState();
      const newId = addMovement({
        itemId: it.id,
        type: 'adjust',
        quantity: val,
        unitPrice: 0,
        reason: 'adjustment',
        date: todayJalali(),
        partyId: '',
        notes: 'اصلاح موجودی از کارت قلم',
      });
      if (newId) toastMsg.saved('اصلاح موجودی');
    } catch (e: any) {
      toastMsg.error(e.message || 'خطا در اصلاح موجودی');
    }
  };

  const openEdit = (it: Item) => {
    setForm({
      id: it.id, name: it.name, category: it.category, subCategory: it.subCategory || '', _manual: { subCategory: Boolean(it.subCategory), unit: true, storage: true, icon: Boolean(it.icon) }, unit: it.unit, subUnits: it.subUnits || [],
      minStock: it.minStock ? fmt.code(it.minStock) : '',
      initialStock: it.currentStock !== undefined ? fmt.code(it.currentStock) : '',
      supplierId: it.supplierId || '',
      expireDate: it.expireDate || '',
      withdrawalDays: it.withdrawalDays === null || it.withdrawalDays === undefined ? '' : fmt.code(it.withdrawalDays),
      storage: it.storage || 'room',
      notes: it.notes || '',
      purchaseDate: it.purchaseDate || '',
      purchasePrice: it.purchasePrice ? fmt.code(it.purchasePrice) : '',
      hallId: it.hallId || '',
      equipmentStatus: it.equipmentStatus || 'active',
      warrantyUntil: it.warrantyUntil || '',
      initialPrice: it.initialPrice ? fmt.code(it.initialPrice) : (it.lastPrice ? fmt.code(it.lastPrice) : ''),
      usageTypes: normalizeUsageTypes((it as any).usageTypes || ((it as any).usageType ? [(it as any).usageType] : [])),
      productionDate: it.productionDate || '',
      dosePerBird: it.dosePerBird ? fmt.code(it.dosePerBird) : '',
      dosePerLiter: it.dosePerLiter !== null && it.dosePerLiter !== undefined ? fmt.code(it.dosePerLiter) : '',
      dosePerKgFeed: it.dosePerKgFeed !== null && it.dosePerKgFeed !== undefined ? fmt.code(it.dosePerKgFeed) : '',
      feedType: it.feedType || '',
      brand: it.brand || '',
      protein: it.protein ? fmt.code(it.protein) : '',
      energy: it.energy ? fmt.code(it.energy) : '',
      fat: it.fat ? fmt.code(it.fat) : '',
      fiber: it.fiber ? fmt.code(it.fiber) : '',
      calcium: it.calcium ? fmt.code(it.calcium) : '',
      phosphorus: it.phosphorus ? fmt.code(it.phosphorus) : '',
      methionine: it.methionine ? fmt.code(it.methionine) : '',
      lysine: it.lysine ? fmt.code(it.lysine) : ''
    });
    setErr(''); reset(); setOpen(true);
  };

  const num = (s: string) => s ? parseFloat(toEn(s).replace('٫','.')) || 0 : 0;
  const int = (s: string) => s ? parseInt(toEn(s)) || 0 : 0;

  // ═══ اعتبارسنجی زنده ═══
  const { errors: vErrors } = useValidation(
    createItemSchema(),
    {
      name: form.name || '',
      category: form.category,
      unit: form.unit,
      minStock: num(form.minStock),
      currentStock: form.id ? 0 : num(form.initialStock),
      lastPrice: num(form.initialPrice),
      supplierId: form.supplierId || '',
      expireDate: form.expireDate || '',
      withdrawalDays: form.withdrawalDays ? int(form.withdrawalDays) : null,
      storage: form.storage || 'room',
      notes: form.notes || '',
    },
  );

  const { showError, markTouched, attemptSave, reset } = useFormErrors(vErrors);

  const save = () => {
    attemptSave();
    if (Object.keys(vErrors).length > 0) return;

    // جلوگیری قاطع از نام تکراری کالا
    if (!form.id) {
      const _trimmed = form.name.trim();
      const _dup = items.find((x) => x.name.trim() === _trimmed);
      if (_dup) {
        setErr(`کالایی با نام «${_dup.name}» قبلاً ثبت شده. لطفاً نام دیگری انتخاب کنید یا همان را ویرایش کنید.`);
        return;
      }
    }
    const isMed = form.category === 'medicine' || form.category === 'vaccine';
    const hasExpiry = ['medicine', 'vaccine', 'herbal', 'egg'].includes(form.category);

    if (form.id === undefined) {
      // ایجاد جدید: موجودی اولیه از فرم + قیمت صفر
      addItem({
        name: form.name.trim(),
        category: form.category,
        subCategory: form.subCategory || undefined,
        icon: form.icon || getWhsItemIcon(form.name, form.category, (CATEGORY_ICON as any)[form.category]),
        unit: form.unit,
        subUnits: form.subUnits || [],
        minStock: num(form.minStock),
        currentStock: num(form.initialStock),   // ← موجودی اولیه
        initialPrice: num(form.initialPrice),   // ← قیمت هر واحد پایه در موجودی اولیه
        lastPrice: num(form.initialPrice),      // ← هم‌تراز با قیمت اولیه تا زمان اولین خرید
        supplierId: form.supplierId,
        expireDate: hasExpiry ? form.expireDate : '',
        withdrawalDays: isMed && form.withdrawalDays.trim() !== '' ? int(form.withdrawalDays) : null,
        storage: form.storage,
        notes: form.notes.trim(),
        purchaseDate: form.category === 'equipment' ? form.purchaseDate : '',
        purchasePrice: form.category === 'equipment' ? num(form.purchasePrice) : 0,
        hallId: form.category === 'equipment' ? form.hallId : '',
        equipmentStatus: form.category === 'equipment' ? form.equipmentStatus : '',
        warrantyUntil: form.category === 'equipment' ? form.warrantyUntil : '',
        usageTypes: isMed ? form.usageTypes : [],
        productionDate: isMed ? form.productionDate : '',
        dosePerBird: isMed && form.dosePerBird.trim() !== '' ? num(form.dosePerBird) : 0,
        dosePerLiter: isMed && form.dosePerLiter.trim() !== '' ? num(form.dosePerLiter) : null,
        dosePerKgFeed: isMed && form.dosePerKgFeed.trim() !== '' ? num(form.dosePerKgFeed) : null,
        feedType: form.feedType || '',
        brand: form.brand || '',
        protein: num(form.protein),
        energy: num(form.energy),
        fat: num(form.fat),
        fiber: num(form.fiber),
        calcium: num(form.calcium),
        phosphorus: num(form.phosphorus),
        methionine: num(form.methionine),
        lysine: num(form.lysine)
      });
    } else {
      // ویرایش: currentStock و lastPrice نباید تغییر کنن
      updateItem(form.id, {
        ...(!movements.some((m) => m.itemId === form.id)
          ? { initialStock: num(form.initialStock), currentStock: num(form.initialStock), stockByLocation: { stock: num(form.initialStock) } }
          : {}),
        name: form.name.trim(),
        category: form.category,
        icon: form.icon || getWhsItemIcon(form.name, form.category, (CATEGORY_ICON as any)[form.category]),
        unit: form.unit,
        subUnits: form.subUnits || [],
        minStock: num(form.minStock),
        supplierId: form.supplierId,
        expireDate: hasExpiry ? form.expireDate : '',
        withdrawalDays: isMed && form.withdrawalDays.trim() !== '' ? int(form.withdrawalDays) : null,
        storage: form.storage,
        notes: form.notes.trim(),
        purchaseDate: form.category === 'equipment' ? form.purchaseDate : '',
        purchasePrice: form.category === 'equipment' ? num(form.purchasePrice) : 0,
        hallId: form.category === 'equipment' ? form.hallId : '',
        equipmentStatus: form.category === 'equipment' ? form.equipmentStatus : '',
        warrantyUntil: form.category === 'equipment' ? form.warrantyUntil : '',
        usageTypes: isMed ? form.usageTypes : [],
        productionDate: isMed ? form.productionDate : '',
        dosePerBird: isMed && form.dosePerBird.trim() !== '' ? num(form.dosePerBird) : 0,
        dosePerLiter: isMed && form.dosePerLiter.trim() !== '' ? num(form.dosePerLiter) : null,
        dosePerKgFeed: isMed && form.dosePerKgFeed.trim() !== '' ? num(form.dosePerKgFeed) : null,
        feedType: form.feedType || '',
        brand: form.brand || '',
        protein: num(form.protein),
        energy: num(form.energy),
        fat: num(form.fat),
        fiber: num(form.fiber),
        calcium: num(form.calcium),
        phosphorus: num(form.phosphorus),
        methionine: num(form.methionine),
        lysine: num(form.lysine)
      });
    // 🆕 Intelligence — ثبت تاریخچه
    try {
      if (form.category === 'feed') {
        const rn = (p: string, v: number | null) => {
          if (v !== null && Number.isFinite(v) && v > 0) recordHistory(p, v, {});
        };
        rn('feed.protein', num(form.protein));
        rn('feed.energy', num(form.energy));
        rn('feed.fat', num(form.fat));
        rn('feed.fiber', num(form.fiber));
        rn('feed.calcium', num(form.calcium));
        rn('feed.phosphorus', num(form.phosphorus));
        rn('feed.methionine', num(form.methionine));
        rn('feed.lysine', num(form.lysine));
      }
      if (form.category === 'medicine' || form.category === 'vaccine') {
        const dose = form.dosePerBird.trim() !== '' ? num(form.dosePerBird) : null;
        const wd = form.withdrawalDays.trim() !== '' ? int(form.withdrawalDays) : null;
        if (dose !== null && Number.isFinite(dose) && dose > 0) recordHistory('whs.dosePerBird', dose, {});
        if (wd !== null && Number.isFinite(wd) && wd > 0) recordHistory('whs.withdrawalDays', wd, {});
      }
    } catch { /* silent */ }
    }
    setOpen(false);
  };

  // آبشاری: فیلدهای اضافی مستقیماً از CATEGORY_DEFAULTS (منبع واحد حقیقت)
  const currentStockForEdit = form.id ? (items.find(x => x.id === form.id)?.currentStock || 0) : 0;
  const hasMovementsForEdit = form.id ? movements.some((m) => m.itemId === form.id) : false;
  const extras = CATEGORY_DEFAULTS[form.category];
  const hasExtras = !!(extras && (extras.needsExpiry || extras.needsBatch || extras.needsWithdrawal || extras.needsStorage));
  const isMedicine = form.category === 'medicine' || form.category === 'vaccine';

  return (
    <PageContainer>
      {undoData && (
        <UndoBar
          label="حذف شد"
          onUndo={undoDelete}
          onDismiss={() => setUndoData(null)}
        />
      )}
        <HelpBanner
          id="items-intro"
          icon="inventory"
          title="اینجا فقط کالاها تعریف می‌شوند"
          description="موجودی و قیمت از اینجا مدیریت می‌شود. برای ثبت خرید از فروشنده به بخش «معاملات → خرید» بروید. برای ضایعات یا اصلاح دستی به «انبار → ورود/خروج» بروید."
          tone="info"
        />
        {!archiveOnly ? <WarehouseKpiBar items={items} movements={movements} /> : null}
        {!archiveOnly && items.length > 0 ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8, overflowX: 'auto', scrollbarWidth: 'none' }}>
            <Btn size="sm" variant="ghost" onClick={() => setStocktakeOpen(true)}>
              انبارگردانی سریع
            </Btn>
          </div>
        ) : null}
        <StocktakeModal open={stocktakeOpen} onClose={() => setStocktakeOpen(false)} />
<FilterBar
          filterDefs={config.filterDefs}
          sortDefs={config.sortDefs}
          filterState={filters}
          sortState={sort}
          setFilter={setFilter}
          clearFilter={clearFilter}
          setSort={setSort}
          toggleSort={toggleSort}
          resetAll={resetAll}
          hasActiveFilters={hasActiveFilters}
          total={total}
          count={count}
        />
      {!ms.selectionMode && list.length > 1 && (
        <div style={{ fontSize: '10px', color: 'var(--dim)', textAlign: 'center', paddingBottom: 2 }}>
          برای انتخاب چندتایی، روی یک کارت نگه دارید
        </div>
      )}

      {ms.selectionMode && list.length > 1 && (
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6 }}>
          <button type="button"
            onClick={ms.selectedIds.size === list.length ? ms.clearSelection : ms.selectAll}
            style={{ padding: '4px 10px', background: 'var(--input-bg)', border: '1px solid var(--border)', borderRadius: 'var(--r-sm)', color: 'var(--muted)', fontFamily: 'inherit', fontSize: '10px', fontWeight: 600, cursor: 'pointer' }}>
            {ms.selectedIds.size === list.length ? t('action_deselect_all') : t('action_select_all')}
          </button>
        </div>
      )}

    {list.filter(it => archiveOnly ? Boolean(it.archived) : !it.archived).length === 0 ? (
        items.length === 0 ? (
          <Empty
            icon={<OptionIcon icon="search_empty" size={UI_TOKENS.icon.heroEmpty} moduleId="whs" />}
            title="انبار خالی است"
            desc="اولین قلم انبار خود را اضافه کنید — دان، دارو، واکسن، تجهیزات."
            action={<Btn variant="primary" onClick={openNew}>+ افزودن قلم</Btn>}
          />
        ) : (
          <Empty
            icon={<OptionIcon icon="inventory" size={UI_TOKENS.icon.heroEmpty} moduleId="whs" />}
            title="نتیجه‌ای پیدا نشد"
            desc="هیچ کالایی با فیلترهای فعلی هم‌خوانی ندارد. فیلترها را تغییر دهید یا پاک کنید."
          />
        )
      ) : (
        <WindowedList
          items={list.filter(it => archiveOnly ? Boolean(it.archived) : !it.archived)}
          getKey={(it) => it.id}
          focusKey={expandedId}
          estimatedItemHeight={108}
          renderItem={(it, i) => {
            const sup = contacts.find(c => c.id === it.supplierId);
            const hall = it.hallId ? halls.find(h => h.id === it.hallId) : null;
            const myMovements = movements.filter(m => m.itemId === it.id);
            const isOpen = !ms.selectionMode && expandedId === it.id;
            return (
              <ItemCard
                key={it.id}
                it={it}
                i={i}
                hall={hall}
                sup={sup}
                myMovements={myMovements}
                isOpen={isOpen}
                ms={ms}
                onToggle={() => setExpandedId(isOpen ? null : it.id)}
                onEdit={() => openEdit(it)}
                onAdjust={() => adjustStock(it)}
                onDelete={deleteItem}
                        onArchive={() => archiveItem(it.id)}
                        onUnarchive={() => unarchiveItem(it.id)}
                onUndo={(item: any) => {
                  setUndoData({ item });
                  setTimeout(() => setUndoData((cur: any) => cur && cur.item.id === item.id ? null : cur), 6000);
                }}
              />
            );
          }}
        />
      )}

      <MultiSelectBar ms={ms} deleteLabel={t('action_delete')} />

      {ms.selectionMode && <div style={{ height: 90 }} />}

      <ItemsFormModal
        open={open}
        setOpen={setOpen}
        form={form}
        setForm={setForm}
        vErrors={vErrors}
        showError={showError}
        markTouched={markTouched}
        err={err}
        suppliers={suppliers}
        halls={halls}
        currentStockForEdit={currentStockForEdit}
        hasMovementsForEdit={hasMovementsForEdit}
        onOpenAdjust={() => {
          const target = items.find((x) => x.id === form.id);
          setOpen(false);
          if (target) adjustStock(target);
        }}
        save={save}
      />
          <div style={{ marginTop: 12 }}>
        <Btn full variant="primary" onClick={() => {
          const headers = [t('label_name'), t('label_category'), t('label_unit'), 'موجودی', 'حداقل', t('label_price')];
          const rows = list.map(it => [
            it.name,
            it.category,
            it.unit,
            it.currentStock || 0,
            it.minStock || 0,
            it.lastPrice || 0,
          ]);
          exportTableToCSV(t('inventory'), headers, rows);
        }}>دانلود CSV</Btn>
      </div>
</PageContainer>
  );
}
