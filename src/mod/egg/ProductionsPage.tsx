import EggKpiBar from './components/EggKpiBar';
import { t } from '../../shr/domain/dictionary';
import { OptionIcon } from '../../shr/components/OptionIcon';
/**
 * ProductionsPage — ثبت تخم‌گذاری
 */
import { useFormat } from '../../shr/units/useFormat';

import { useState, useMemo, useEffect } from 'react';
import ProductionFormModal, { EMPTY_PRODUCTION_FORM, type ProductionFormData } from './components/ProductionFormModal';
import DiscardFormModal, { type DiscardFormData } from './components/DiscardFormModal';
import { format as formatJ } from 'date-fns-jalali';
import { useFab } from '../../shr/hooks/useFab';
import { useWhs } from '../whs/store';
import { useEgg, healthyCount, henDayRate, brokenRate, type EggProduction } from './store';
import { useFlk, getAgeDays } from '../flk/store';
import { useBrd } from '../brd/store';
import { Btn, Empty, PageContainer, Tag, RowGrid } from '../../shr/components/ui';
import HelpBanner from '../../shr/components/HelpBanner';
import { useMultiSelect } from '../../shr/multiSelect/useMultiSelect';
import MultiSelectBar from '../../shr/multiSelect/MultiSelectBar';
import { useFilterSort, FilterBar, getEggProductionsConfig } from '../../shr/filter';
import ExpandableCard from '../../shr/components/ExpandableCard';
import { toFa, toEn } from '../../shr/utils/fa';
import UndoBar from '../../cor/ui/UndoBar';
import { toastMsg } from '../../cor/store/toast';
import { showConfirmAsync } from '../../cor/store/dialog';
import { Row, SectionTitle } from './helpers';
import { logAction } from '../../cor/logger/auditLog';
import { UI_TOKENS } from '../../shr/ui/uiTokens';
import { showToast } from '../../cor/store/toast';

export default function ProductionsPage({ active = true }: { active?: boolean } = {}) {
  const fmt = useFormat();
  const { productions, addProduction, updateProduction, deleteProduction, addDiscard } = useEgg();
  const { flocks } = useFlk();
  const { birds } = useBrd();

  const activeFlocks = flocks.filter(f => f.status === 'active' && !f.paused && (f.type === 'layer' || f.type === 'breeder'));

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<ProductionFormData>(EMPTY_PRODUCTION_FORM);
  const [undoData, setUndoData] = useState<{ item: any | any[] } | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [openDiscard, setOpenDiscard] = useState(false);
  const [discardForm, setDiscardForm] = useState<DiscardFormData>({ date: '', type: 'broken', count: '', reason: 'rotten', notes: '' });

  // فیلتر/مرتب
  const config = useMemo(
    () => getEggProductionsConfig({
      flocks: activeFlocks.map(f => ({ id: f.id, name: f.name })),
    }),
    [activeFlocks]
  );
  const { filtered: list, filters, setFilter, clearFilter, sort, setSort, toggleSort,
          resetAll, hasActiveFilters, total, count } = useFilterSort<EggProduction>({
    items: productions,
    filters: config.filterDefs,
    sorts: config.sortDefs,
    persistKey: config.persistKey,
    initialSort: config.initialSort,
  });

  // ─── Multi-Select ───
  const ms = useMultiSelect({
    items: list,
    getId: (p: any) => p.id,
    onDelete: async (ids: string[]) => {
      const ok = await showConfirmAsync(t('action_bulk_delete'), fmt.count(ids.length) + ' ثبت تخم‌گذاری حذف شوند؟', { danger: true });
      if (!ok) return;
      const backups: any[] = [];
      const { productions: __prevProds } = useEgg.getState();
      const __prevWhsItems = useWhs.getState().items;
      const __prevWhsMovs = useWhs.getState().movements;
      try {
        for (const id of ids) {
          const it = productions.find(p => p.id === id);
          if (!it) continue;
          backups.push(it);
          deleteProduction(id);
        }
      } catch (e) {
        useEgg.setState({ productions: __prevProds });
        useWhs.setState({ items: __prevWhsItems, movements: __prevWhsMovs });
        showToast('خطا در حذف گروهی — همه تغییرات لغو شد: ' + (e instanceof Error ? e.message : String(e)), 'error');
        return;
      }
      if (backups.length > 0) {
        setUndoData({ item: backups });
        setTimeout(() => setUndoData((cur: any) => cur && Array.isArray(cur.item) && cur.item.length === backups.length ? null : cur), 8000);
      }
      toastMsg.deletedBulk(backups.length, 'ثبت')
      logAction('delete', 'egg', 'حذف گروهی تخم‌گذاری: ' + backups.length);
    },
  });

  useEffect(() => {
    if (ms.selectionMode) setExpandedId(null);
  }, [ms.selectionMode]);

  const undoDelete = () => {
    const item = undoData;
    if (!item) return;
    const arr = Array.isArray(item.item) ? item.item : [item.item];
    const { productions: __prevProdsR } = useEgg.getState();
    const __prevWhsItemsR = useWhs.getState().items;
    const __prevWhsMovsR = useWhs.getState().movements;
    try {
      for (const it of arr) addProduction(it);
      toastMsg.restoredBulk(arr.length, 'ثبت')
    } catch (e) {
      useEgg.setState({ productions: __prevProdsR });
      useWhs.setState({ items: __prevWhsItemsR, movements: __prevWhsMovsR });
      toastMsg.error('بازگردانی ناموفق: ' + (e instanceof Error ? e.message : String(e)));
    }
    setUndoData(null);
  };

  const openNew = () => {
    if (activeFlocks.length === 0) { showToast('اول یک گله تخم‌گذار بسازید', 'warn'); return; }
    setForm({ ...EMPTY_PRODUCTION_FORM, flockId: activeFlocks[0].id });
    setOpen(true);
  };
  const openDiscardNew = () => {
    const today = formatJ(new Date(), 'yyyy/MM/dd');
    setDiscardForm({ date: today, type: 'broken', count: '', reason: 'rotten', notes: '' });
    setOpenDiscard(true);
  };

  const handleSaveDiscard = (data: DiscardFormData): string | void => {
    const count = parseInt(toEn(data.count), 10) || 0;
    addDiscard({ date: data.date, type: data.type, count, reason: data.reason, notes: data.notes.trim() });
    toastMsg.saved('دور ریخت تخم');
    setOpenDiscard(false);
  };

  useFab(active && productions.length > 0 ? { label: 'ثبت تخم‌گذاری', onClick: openNew } : null);

  const openEdit = (p: EggProduction) => {
    setForm({
      id: p.id, flockId: p.flockId, date: p.date,
      eatingCount: p.eatingCount ? fmt.code(p.eatingCount) : '',
      fertileCount: p.fertileCount ? fmt.code(p.fertileCount) : '',
      brokenCount: p.brokenCount ? fmt.code(p.brokenCount) : '',
      softCount: p.softCount ? fmt.code(p.softCount) : '',
      dirtyCount: p.dirtyCount ? fmt.code(p.dirtyCount) : '',
      avgWeight: p.avgWeight !== null && p.avgWeight !== undefined ? fmt.code(p.avgWeight) : '',
      notes: p.notes || '',
    });
    setOpen(true);
  };

  const int = (s: string) => s ? parseInt(toEn(s)) || 0 : 0;
  const num = (s: string) => s ? parseFloat(toEn(s).replace('٫','.')) || 0 : 0;

  const save = (formData: ProductionFormData): string | void => {
    const eating = int(formData.eatingCount);
    const fertile = int(formData.fertileCount);
    const broken = int(formData.brokenCount);
    const soft = int(formData.softCount);
    const dirty = int(formData.dirtyCount);
    const total = eating + fertile + broken + soft + dirty;

    const data = {
      flockId: formData.flockId,
      date: formData.date.trim(),
      eatingCount: eating,
      fertileCount: fertile,
      totalCount: total,
      brokenCount: broken,
      softCount: soft,
      dirtyCount: dirty,
      avgWeight: formData.avgWeight ? num(formData.avgWeight) : null,
      notes: formData.notes.trim(),
      sourceType: 'manual' as const,
    };
    if (formData.id === undefined) { addProduction(data); }
    else { updateProduction(formData.id, data); }
    setOpen(false);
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
        id="egg-prod-intro"
        icon="egg"
        title="ثبت تخم‌گذاری روزانه"
        description="هر روز تعداد تخم‌ها را بین خوراکی، نطفه‌دار و مصرفی تقسیم کنید."
        tone="info"
      />
      <EggKpiBar records={productions || []} />
<div style={{ display: 'flex', gap: 6, padding: '0 8px 8px' }}>
        <Btn size="sm" onClick={openDiscardNew}><span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><OptionIcon icon="broken" size={UI_TOKENS.icon.inlineHint} moduleId="egg" /> ثبت دور ریخت</span></Btn>
      </div>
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


      {list.length === 0 ? (
        <Empty
          icon={<OptionIcon icon="egg" size={UI_TOKENS.icon.heroEmpty} moduleId="egg" />}
          title="تخم‌گذاری ثبت نشده"
          desc={activeFlocks.length === 0 ? 'اول یک گله تخم‌گذار بسازید.' : 'اولین تخم‌گذاری امروز را ثبت کنید.'}
          action={<Btn variant="primary" onClick={openNew}>+ ثبت تخم‌گذاری</Btn>}
        />
      ) : (
        <>
          {list.map((p, i) => {
            const flock = flocks.find(f => f.id === p.flockId);
            const bird = flock ? birds.find(b => b.id === flock.birdId) : null;
            const healthy2 = healthyCount(p);
            const flockCount2 = flock ? (flock.currentCount || flock.initialCount || 0) : 0;
            const rate = henDayRate(p, flockCount2);
            const brokenPct = brokenRate(p);
            const isOpen = !ms.selectionMode && expandedId === p.id;
            const ageDays = flock ? getAgeDays(flock) : 0;

            let accent: 'accent' | 'warn' = 'accent';
            let tone: 'green' | 'amber' | 'red' = 'green';
            if (rate > 0 && rate < 60) { accent = 'warn'; tone = 'amber'; }

            return (
              <ExpandableCard
                key={p.id}
                id={p.id}
                ms={ms}
                accent={accent}
                index={fmt.count(i + 1)}
                iconEmoji="egg"
                title={fmt.count(healthy2) + ' تخم سالم — ' + (flock?.name || '—')}
                subtitle={fmt.date(p.date) + (bird ? ' • ' + bird.name : '') + (ageDays > 0 ? ' • ' + fmt.day(ageDays) + t('unit_day') : '')}
                isOpen={isOpen}
                onToggle={() => setExpandedId(isOpen ? null : p.id)}
                badge={rate > 0 ? <Tag tone={tone}>{fmt.code(rate.toFixed(1))}٪</Tag> : undefined}
                stats={
                  <>
                    <span>کل: <b style={{ color: 'var(--text)' }}>{fmt.count(p.totalCount)}</b></span>
                    {p.brokenCount > 0 ? <span style={{ color: 'var(--danger)' }}>شکسته: <b>{fmt.count(p.brokenCount)}</b></span> : null}
                    {brokenPct > 0 ? <span>شکسته: <b style={{ color: 'var(--text)' }}>{fmt.code(brokenPct.toFixed(1))}٪</b></span> : null}
                  </>
                }
              >
 <SectionTitle>آمار تخم‌گذاری</SectionTitle>
 <RowGrid>
 {p.eatingCount >0 && <Row l={t('table_egg')}v={fmt.count(p.eatingCount)} />}
 {p.fertileCount >0 && <Row l={t('fertile_egg')}v={fmt.count(p.fertileCount)} />}
 <Row l="تخم سالم"v={fmt.count(healthy2)} />
 <Row l={t('broken_egg')}v={fmt.count(p.brokenCount)} />
 {p.softCount >0 ? <Row l="تخم نرم"v={fmt.count(p.softCount)} />: null}
 {p.dirtyCount >0 ? <Row l={t('dirty_egg')}v={fmt.count(p.dirtyCount)} />: null}
 <Row l="جمع کل"v={fmt.count((p.totalCount || 0) + (p.brokenCount || 0) + (p.softCount || 0) + (p.dirtyCount || 0))} />
 </RowGrid>

 {rate >0 ? (
 <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--fs-sm)', padding: 'var(--pad-normal)', background: 'var(--accent-soft)', color: 'var(--accent)', borderRadius: 'var(--r-sm)', fontWeight: 700 }}>
 <span>نرخ تخم‌گذاری:</span>
 <span>{fmt.code(rate.toFixed(1))}٪</span>
 </div>
 ) : null}

 {p.avgWeight ? (
 <>
 <SectionTitle>وزن</SectionTitle>
 <Row l="وزن میانگین"v={fmt.num(p.avgWeight) + t('unit_gram')} />
 </>
 ) : null}

 {p.notes ? (
 <>
 <SectionTitle>{t('label_notes')}</SectionTitle>
 <div style={{ fontSize: 'var(--fs-sm)', lineHeight: 1.7, padding: 'var(--pad-normal)', background: 'var(--input-bg)', borderRadius: 'var(--r-sm)'}}>{p.notes}</div>
 </>
 ) : null}

 <div style={{ display: 'flex', gap: 6, paddingTop: 4 }}>
 <Btn size="sm"onClick={() =>openEdit(p)} style={{ flex: 1 }}>{t('action_edit')}</Btn>
 <Btn size="sm"onClick={async () =>{
 const ok = await showConfirmAsync(t('action_confirm_delete'), 'این تخم‌گذاری حذف شود؟', { danger: true });
 if (!ok) return;
 setUndoData({ item: p });
 setTimeout(() =>setUndoData((cur: any) =>cur && cur.item.id === p.id ? null : cur), 6000);
 deleteProduction(p.id);
 logAction('delete', 'egg', 'حذف از تخم‌ها');
 toastMsg.deleted('تخم‌گذاری '+ (p.date || ''))
 }} style={{ flex: 1 }}>{t('action_delete')}</Btn>
 </div>
 </ExpandableCard>
            );
          })}
          
        </>
      )}

      <MultiSelectBar ms={ms} deleteLabel={t('action_delete')} />

      {ms.selectionMode && <div style={{ height: 90 }} />}

      <ProductionFormModal
        open={open}
        onClose={() => setOpen(false)}
        initialData={form}
        activeFlocks={activeFlocks}
        productions={productions}
        onSave={save}
      />

      <DiscardFormModal
        open={openDiscard}
        onClose={() => setOpenDiscard(false)}
        initialData={discardForm}
        onSave={handleSaveDiscard}
      />

    </PageContainer>
  );
}
