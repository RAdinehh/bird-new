import { AlertBox } from '../../shr/components/ui/AlertBox';
import { RowGrid } from '../../shr/components/ui/Row';
import { t } from '../../shr/domain/dictionary';
import { OptionIcon } from '../../shr/components/OptionIcon';
import { getSmartFeedIcon, type AppIconKey } from '../../shr/icons/AppIcons';
import { useFormat } from '../../shr/units/useFormat';
import { useState, useMemo, useEffect } from 'react';
import { useFab } from '../../shr/hooks/useFab';
import { useValidation } from '../../shr/validation/useValidation';
import { IngredientSchema } from '../../shr/validation/rules/fed';
import { emptyForm as empty, type F } from './types-ingredients';
import IngredientFormModal from './components/IngredientFormModal';
import { useFed, CATEGORY_LABEL, CATEGORY_ICON, type Ingredient } from './store';
import { useWhs, UNIT_LABEL } from '../whs/store';
import { INGREDIENT_STANDARDS } from './standards';
import { Btn, Empty, Grid2, PageContainer, Tag } from '../../shr/components/ui';
import HelpBanner from '../../shr/components/HelpBanner';;
import ExpandableCard from '../../shr/components/ExpandableCard';
import { useMultiSelect } from '../../shr/multiSelect/useMultiSelect';
import MultiSelectBar from '../../shr/multiSelect/MultiSelectBar';
import { useFilterSort, FilterBar, getFedIngredientsConfig } from '../../shr/filter';
import { toFa, toEn } from '../../shr/utils/fa';
import { Row, SectionTitle } from './helpers';
import UndoBar from '../../cor/ui/UndoBar';
import { toastMsg } from '../../cor/store/toast';
import { showConfirmAsync } from '../../cor/store/dialog';
import { logAction } from '../../cor/logger/auditLog';
import { UI_TOKENS } from '../../shr/ui/uiTokens';
import FedKpiBar from './components/FedKpiBar';

export default function IngredientsPage({ active = true }: { active?: boolean }) {
  const fmt = useFormat();
  const { ingredients, addIngredient, updateIngredient, deleteIngredient } = useFed();
  const { items } = useWhs();

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<F>(empty());
  const [err, setErr] = useState('');
  const [undoData, setUndoData] = useState<{ item: any | any[] } | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showHidden, setShowHidden] = useState(false);

  // === Seed خودکار مواد CORE (فقط یک بار) ===
  useEffect(() => {
    // اول: پاک کردن تکرارها
    useFed.getState().dedupeCore();

    // دوم: اضافه کردن مواد کم
    const state = useFed.getState();
    const existingKeys = state.ingredients
      .filter(i => i.standardKey)
      .map(i => i.standardKey);

    INGREDIENT_STANDARDS.forEach(s => {
      if (existingKeys.includes(s.key)) return;
      state.addIngredient({
        name: s.name,
        category: s.category,
        protein: s.protein, energy: s.energy, fat: s.fat, fiber: s.fiber,
        calcium: s.calcium, phosphorus: s.phosphorus,
        methionine: s.methionine, lysine: s.lysine,
        minPercent: s.minPercent, maxPercent: s.maxPercent,
        price: 0, stockItemId: '',
        isCore: true, standardKey: s.key,
        notes: s.notes || '',
      });
    });
  }, []);

  // مرحله ۱: tab (showHidden نگه‌داشته شده)
  const tabFiltered = useMemo(() => {
    let arr = ingredients;
    if (!showHidden) arr = arr.filter(i => !i.isHidden);
    return arr;
  }, [ingredients, showHidden]);

  // مرحله ۲: FilterBar
  const config = useMemo(() => getFedIngredientsConfig(), []);
  const { filtered: list, filters, setFilter, clearFilter, sort, setSort, toggleSort,
          resetAll, hasActiveFilters, total, count } = useFilterSort<Ingredient>({
    items: tabFiltered,
    filters: config.filterDefs,
    sorts: config.sortDefs,
    persistKey: config.persistKey,
    initialSort: config.initialSort,
  });

  const hiddenCount = useMemo(() => ingredients.filter(i => i.isHidden).length, [ingredients]);

  const openNew = () => {
    const lastR = ingredients.filter(x => x.category).slice().reverse()[0];
    setForm({ ...empty(), ...(lastR?.category ? { category: lastR.category } : {}) }); setErr(''); setOpen(true);
  };
  useFab(active && ingredients.length > 0 ? { label: 'افزودن ماده اولیه', onClick: openNew } : null);

  // === انتخاب از کتابخانه ===
  const pickFromLibrary = (key: string) => {
    const s = INGREDIENT_STANDARDS.find(x => x.key === key);
    if (!s) return;
    setForm({
      name: s.name, category: s.category,
      protein: fmt.num(s.protein), energy: fmt.num(s.energy),
      fat: fmt.num(s.fat), fiber: fmt.num(s.fiber),
      calcium: fmt.num(s.calcium), phosphorus: fmt.num(s.phosphorus),
      methionine: fmt.num(s.methionine), lysine: fmt.num(s.lysine),
      minPercent: fmt.num(s.minPercent), maxPercent: fmt.num(s.maxPercent),
      price: '', stockItemId: '', standardKey: s.key, notes: s.notes || ''
    });
  };

  const openEdit = (it: Ingredient) => {
    setForm({
      id: it.id, name: it.name, category: it.category,
      protein: it.protein ? fmt.num(it.protein) : '',
      energy: it.energy ? fmt.num(it.energy) : '',
      fat: it.fat ? fmt.num(it.fat) : '',
      fiber: it.fiber ? fmt.num(it.fiber) : '',
      calcium: it.calcium ? fmt.num(it.calcium) : '',
      phosphorus: it.phosphorus ? fmt.num(it.phosphorus) : '',
      methionine: it.methionine ? fmt.num(it.methionine) : '',
      lysine: it.lysine ? fmt.num(it.lysine) : '',
      minPercent: it.minPercent ? fmt.num(it.minPercent) : '',
      maxPercent: it.maxPercent ? fmt.num(it.maxPercent) : '',
      price: it.price ? fmt.num(it.price) : '',
      stockItemId: it.stockItemId || '',
      standardKey: it.standardKey || '',
      notes: it.notes || ''
    });
    setErr(''); setOpen(true);
  };

  const toggleHide = (it: Ingredient) => {
    updateIngredient(it.id, { isHidden: !it.isHidden });
  };

  const num = (s: string) => s ? parseFloat(toEn(s).replace('٫','.')) || 0 : 0;

  // ═══ اعتبارسنجی زنده ═══
  const { errors: vErrors } = useValidation(
    IngredientSchema,
    {
      name: form.name || '',
      category: form.category || 'energy',
      protein: num(form.protein),
      energy: num(form.energy),
      fat: num(form.fat),
      fiber: num(form.fiber),
      calcium: num(form.calcium),
      phosphorus: num(form.phosphorus),
      methionine: num(form.methionine),
      lysine: num(form.lysine),
      minPercent: num(form.minPercent),
      maxPercent: num(form.maxPercent),
      price: num(form.price),
      stockItemId: form.stockItemId || '',
      isCore: false,
      isHidden: false,
      standardKey: '',
      notes: form.notes || '',
    },
  );

  // ─── Multi-Select ───
  const ms = useMultiSelect({
    items: list,
    getId: (x: any) => x.id,
    onDelete: async (ids: string[]) => {
      const ok = await showConfirmAsync(t('action_bulk_delete'), fmt.count(ids.length) + ' ماده اولیه حذف شوند؟', { danger: true });
      if (!ok) return;
      const backups: any[] = [];
      for (const id of ids) {
        const it = ingredients.find(x => x.id === id);
        if (!it) continue;
        backups.push(it);
        try { deleteIngredient(id); } catch {}
      }
      if (backups.length > 0) {
        setUndoData({ item: backups });
        setTimeout(() => setUndoData((cur: any) => cur && Array.isArray(cur.item) && cur.item.length === backups.length ? null : cur), 8000);
      }
      toastMsg.deletedBulk(backups.length, 'ماده اولیه')
    },
  });

  useEffect(() => {
    if (ms.selectionMode) setExpandedId(null);
  }, [ms.selectionMode]);

  const save = async () => {

    // جلوگیری قاطع از نام تکراری ماده اولیه
    if (!form.id) {
      const _trimmed = form.name.trim();
      const _dup = ingredients.find((x) => x.name.trim() === _trimmed);
      if (_dup) {
        toastMsg.error(`ماده اولیهای با نام «${_dup.name}» قبلاً ثبت شده. لطفاً نام دیگری انتخاب کنید یا همان را ویرایش کنید.`);
        return;
      }
    }

    if (form.name.trim() === '') { setErr('نام ماده را وارد کنید'); return; }
    const data = {
      name: form.name.trim(), category: form.category,
      protein: num(form.protein), energy: num(form.energy),
      fat: num(form.fat), fiber: num(form.fiber),
      calcium: num(form.calcium), phosphorus: num(form.phosphorus),
      methionine: num(form.methionine), lysine: num(form.lysine),
      minPercent: num(form.minPercent), maxPercent: num(form.maxPercent),
      price: num(form.price), stockItemId: form.stockItemId,
      standardKey: form.standardKey,
      notes: form.notes.trim()
    };
    if (form.id === undefined) addIngredient(data);
    else updateIngredient(form.id, data);
    setOpen(false);
  };

  const undoDelete = () => {
    if (!undoData) return;
    const raw = (undoData as any).item;
    const arr: any[] = Array.isArray(raw) ? raw : [raw];
    try {
      for (const it of arr) {
        try { addIngredient(it); } catch {}
      }
      toastMsg.restoredBulk(arr.length, t('label_item_count'))
    } catch { toastMsg.error('بازگردانی ناموفق') }
    setUndoData(null);
  };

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
          id="ingredients-intro"
          icon="feed"
          title="مواد اولیه جیره"
          description="ذرت، کنجاله، سبوس و... را اینجا تعریف کنید. درصد پروتئین و انرژی هر ماده برای ساخت جیره لازم است."
          tone="info"
        />
      <FedKpiBar activeTab="ingredients" />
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

      {hiddenCount > 0 && (
        <button
          onClick={() => setShowHidden(!showHidden)}
          style={{
            padding: '6px 11px', fontSize: 'var(--fs-sm)',
            background: showHidden ? 'var(--warn-soft)' : 'var(--btn-bg)',
            border: '1px solid ' + (showHidden ? 'var(--warn)' : 'var(--border)'),
            borderRadius: 'var(--r-sm)',
            color: showHidden ? 'var(--warn)' : 'var(--muted)',
            fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit',
            marginTop: 4
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><OptionIcon icon="alert_info" size={UI_TOKENS.icon.inlineHint} moduleId="fed" /> {showHidden ? 'مخفی کردن' : 'نمایش'} پنهان‌شده‌ها ({fmt.count(hiddenCount)})</span>
        </button>
      )}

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

      {list.length === 0 ? (
        <Empty
          icon={<OptionIcon icon="grain_sheaf_gold" size={UI_TOKENS.icon.heroEmpty} moduleId="fed" />}
          title="مواد اولیه ثبت نشده"
          desc="ذرت، سویا، کنجاله، مکمل‌ها را اضافه کنید."
          action={<Btn variant="primary" onClick={openNew}>+ افزودن ماده</Btn>}
        />
      ) : (
        <>
          {list.map((it, i) => {
            const isOpen = !ms.selectionMode && expandedId === it.id;
            const stockItem = items.find(x => x.id === it.stockItemId);
            const livePrice = stockItem?.lastPrice || 0;
            const displayPrice = livePrice > 0 ? livePrice : it.price;

            return (
              <ExpandableCard
                key={it.id}
                id={it.id}
                ms={ms}
                accent={it.isHidden ? 'dim' : (it.isCore ? 'blue' : 'accent')}
                index={fmt.count(i + 1)}
                iconEmoji={getSmartFeedIcon(it.name, (CATEGORY_ICON[it.category] || 'feed') as AppIconKey)}
                title={it.name}
                subtitle={`${CATEGORY_LABEL[it.category]} • پروتئین ${fmt.num(it.protein)}٪`}
                isOpen={isOpen}
                onToggle={() => setExpandedId(isOpen ? null : it.id)}
                badge={
                  it.isHidden
                    ? <Tag tone="gray">پنهان</Tag>
                    : it.isCore
                    ? <Tag tone="blue">پیش‌فرض</Tag>
                    : (displayPrice > 0 ? <Tag tone="green">{fmt.money(displayPrice)} ت</Tag> : undefined)
                }
                stats={
                  <>
                    <span>پروتئین: <b>{fmt.num(it.protein)}٪</b></span>
                    <span>انرژی: <b>{fmt.num(it.energy)}</b></span>
                    {displayPrice > 0 && <span>قیمت: <b>{fmt.money(displayPrice)}</b></span>}
                  </>
                }
              >
 <SectionTitle>ترکیبات</SectionTitle>
 <RowGrid>
 <Row l={t('nutrient_protein')}v={`${fmt.num(it.protein)} ٪`} />
 <Row l={t('nutrient_energy')}v={`${fmt.num(it.energy)} kcal`} />
 </RowGrid>
 <RowGrid>
 <Row l="چربی"v={`${fmt.num(it.fat)} ٪`} />
 <Row l="فیبر"v={`${fmt.num(it.fiber)} ٪`} />
 </RowGrid>
 <RowGrid>
 <Row l={t('calcium')}v={`${fmt.num(it.calcium)} ٪`} />
 <Row l={t('nutrient_phosphorus')}v={`${fmt.num(it.phosphorus)} ٪`} />
 </RowGrid>
 <RowGrid>
 <Row l={t('nutrient_methionine')}v={`${fmt.num(it.methionine)} ٪`} />
 <Row l={t('nutrient_lysine')}v={`${fmt.num(it.lysine)} ٪`} />
 </RowGrid>

 {(it.minPercent >0 || it.maxPercent >0) && (
 <>
 <SectionTitle>محدوده استفاده</SectionTitle>
 {it.minPercent >0 && <Row l="حداقل"v={`${fmt.num(it.minPercent)} ٪`} />}
 {it.maxPercent >0 && <Row l="حداکثر"v={`${fmt.num(it.maxPercent)} ٪`} />}
 </>
 )}

 <SectionTitle><span style={{ fontSize: '1.05em', lineHeight: 1, display: 'inline-block', marginLeft: 4 }}></span>مالی و انبار</SectionTitle>
 {livePrice >0 && <Row l="قیمت انبار"v={`${fmt.money(livePrice)} ت/kg`} />}
 {!livePrice && it.price >0 && <Row l="قیمت دستی"v={`${fmt.money(it.price)} ت/kg`} />}
 {stockItem ? (
 <Row l="کالای انبار"v={`${stockItem.name} (${fmt.num(stockItem.currentStock)} ${UNIT_LABEL[stockItem.unit]})`} />
 ) : (
 <AlertBox tone="warn" variant="flat">
  به انبار وصل نیست — موقع مصرف، موجودی کم نمیشه
  </AlertBox>
 )}

 {it.notes && (
 <>
 <SectionTitle><span style={{ fontSize: '1.05em', lineHeight: 1, display: 'inline-block', marginLeft: 4 }}></span>{t('label_notes')}</SectionTitle>
 <div style={{ fontSize: 'var(--fs-sm)', lineHeight: 1.7,
 padding: 'var(--pad-normal)', background: 'var(--input-bg)',
 borderRadius: 'var(--r-sm)'}}>{it.notes}</div>
 </>
 )}

 <div style={{ display: 'flex', gap: 6, paddingTop: 4 }}>
 <Btn size="sm"onClick={() =>openEdit(it)} style={{ flex: 1 }}>ویرایش مقادیر</Btn>
 {it.isCore ? (
 <Btn size="sm"onClick={() =>toggleHide(it)} style={{ flex: 1 }}>
 {it.isHidden ? 'نمایش': 'پنهان'}
 </Btn>
 ) : (
 <Btn size="sm"onClick={async () =>{
 const ok = await showConfirmAsync(t('action_confirm_delete'), 'این ماده از تمام جیره‌ها هم حذف می‌شود حذف شود؟', { danger: true });
 if (!ok) return;
 deleteIngredient(it.id);
 logAction('delete', 'fed', 'حذف از جیره‌نویسی');
 toastMsg.deleted(it.name)
 }} style={{ flex: 1 }}>{t('action_delete')}</Btn>
 )}
 </div>
 </ExpandableCard>
            );
          })}
        </>
      )}

      <MultiSelectBar ms={ms} deleteLabel={t('action_delete')} />

      {ms.selectionMode && <div style={{ height: 90 }} />}

      <IngredientFormModal
        open={open}
        setOpen={setOpen}
        form={form}
        setForm={setForm}
        err={err}
        vErrors={vErrors}
        items={items}
        pickFromLibrary={pickFromLibrary}
        save={save}
      />
    </PageContainer>
  );
}
