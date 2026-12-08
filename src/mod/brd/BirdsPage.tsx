import { OptionIcon } from '../../shr/components/OptionIcon';
import { t } from '../../shr/domain/dictionary';
import { useFormat } from '../../shr/units/useFormat';
import { useState, useMemo, useEffect } from 'react';
import { useFab } from '../../shr/hooks/useFab';
import { useFocusParam } from '../../shr/hooks/useFocusParam';
import { useFormDraft } from '../../shr/hooks/useFormDraft';
import { useBrd, type Bird } from './store';
import { DEFAULT_SPECIES } from './species';
import { useSet } from '../set/store';
import { useMasterRedirect } from '../../shr/hooks/useMasterRedirect';
import BirdForm, { EMPTY_BIRD_FORM, type BirdFormData } from './BirdForm';
import { BirdSchema } from '../../shr/validation/rules/brd';
import { useValidation } from '../../shr/validation/useValidation';
import { useFormErrors } from '../../shr/hooks/useFormErrors';
import BirdCard from './BirdCard';
import {
  Btn, Empty,
  PageContainer
} from '../../shr/components/ui';import { useMultiSelect } from '../../shr/multiSelect/useMultiSelect';
import MultiSelectBar from '../../shr/multiSelect/MultiSelectBar';
import { useFilterSort, FilterBar, getBrdBirdsConfig } from '../../shr/filter';
import HelpBanner from '../../shr/components/HelpBanner';
import { toFa } from '../../shr/utils/fa';
import UndoBar from '../../cor/ui/UndoBar';
import { toastMsg } from '../../cor/store/toast';
import { getBirdDeleteWarning } from './_deps';
import { showConfirmAsync } from '../../cor/store/dialog';
import { UI_TOKENS } from '../../shr/ui/uiTokens';


export default function BirdsPage({ active = true }: { active?: boolean } = {}) {
  const fmt = useFormat();
  const { birds: _birdsRaw, breeds, addBird, updateBird, deleteBird } = useBrd();
  const customStandards = useSet((st: any) => st.customStandards);
  const customOverrides = useSet((st: any) => st.customOverrides || {});
  const customSpecies = useSet((st: any) => st.customSpecies || []);
  const { redirect: masterRedirect, MasterRedirectModal } = useMasterRedirect();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<BirdFormData>(EMPTY_BIRD_FORM);
  const [error, setError] = useState('');
  const { errors: vErrors } = useValidation(
    BirdSchema,
    { name: form.name || '', standardKey: form.standardKey || undefined, birdKind: form.birdKind || undefined },
  );
  const { showError, markTouched, attemptSave, reset: resetErrors } = useFormErrors(vErrors);
  const [openManageSignal, setOpenManageSignal] = useState(0);
  const [undoData, setUndoData] = useState<{ item: any } | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const draft = useFormDraft('brd-bird', form, (v: any) => setForm(v));
  useFocusParam();

  // فیلتر تکرارها تو render
  const birds = useMemo(() => {
    const seen = new Set<string>();
    return _birdsRaw.filter(b => {
      const k = (b.name || '').trim().toLowerCase();
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  }, [_birdsRaw]);

  // ─── گروه‌بندی نژادها بر اساس birdId (رفع N+1) ───
  const breedsByBird = useMemo(() => {
    const map = new Map<string, typeof breeds>();
    for (const bd of breeds) {
      const arr = map.get(bd.birdId) || [];
      arr.push(bd);
      map.set(bd.birdId, arr);
    }
    return map;
  }, [breeds]);

  // ─── فیلتر/مرتب (از config مرکزی) ───
  const config = useMemo(() => getBrdBirdsConfig({ breeds }), [breeds]);
  const { filtered: list, filters, setFilter, clearFilter, sort, setSort, toggleSort,
          resetAll, hasActiveFilters, total, count } = useFilterSort<Bird>({
    items: birds,
    filters: config.filterDefs,
    sorts: config.sortDefs,
    persistKey: config.persistKey,
    initialSort: config.initialSort,
  });

  // ─── Multi-Select ───
  const ms = useMultiSelect({
    items: list,
    getId: (b: any) => b.id,
    onDelete: async (ids: string[]) => {
      const warn = getBirdDeleteWarning(ids);
      const ok = await showConfirmAsync(t('action_bulk_delete'), fmt.count(ids.length) + ' پرنده حذف شوند؟' + warn, { danger: true });
      if (!ok) return;
      const backups: any[] = [];
      for (const id of ids) {
        const item = birds.find(b => b.id === id);
        if (!item) continue;
        backups.push(item);
        deleteBird(id);
      }
      if (backups.length > 0) {
        const removedBreeds = breeds.filter(br => ids.includes(br.birdId));
        setUndoData({ item: backups, breeds: removedBreeds } as any);
        setTimeout(() => setUndoData((cur: any) => cur && Array.isArray(cur.item) && cur.item.length === backups.length ? null : cur), 6000);
      }
      toastMsg.deletedBulk(backups.length, t('bird'))
    },
  });

  useEffect(() => {
    if (ms.selectionMode) setExpandedId(null);
  }, [ms.selectionMode]);


  const openNew = () => { if (!draft.hasDraft) setForm(EMPTY_BIRD_FORM); setError(''); resetErrors(); setOpen(true);  };
  const openEdit = (b: Bird) => {
    setForm({ id: b.id, name: b.name, standardKey: (b as any).standardKey || '', birdKind: (b as any).birdKind });
    
    setError(''); setOpen(true);
  };
  useFab(active && birds.length > 0 ? { label: 'افزودن پرنده', onClick: openNew } : null);
  const save = () => {
    attemptSave();
    if (!form.name.trim()) return;

    // جلوگیری قاطع از نام تکراری پرنده
    if (!form.id) {
      const _trimmed = form.name.trim();
      const _dup = birds.find((x) => x.name.trim() === _trimmed);
      if (_dup) {
        setError(`نام «${_dup.name}» تکراریه — یا ویرایشش کن یا اسم دیگه بذار`);
        return;
      }
    }

    // 🆕 lookup species — همیشه بر اساس نام فعلی
    const trimmed = form.name.trim();
    const allSpecies = [...DEFAULT_SPECIES, ...customSpecies];

    // آیا نام فعلی با species قبلی match می‌کنه؟
    const currentKindSpecies = form.birdKind
      ? allSpecies.find((s) => s.kind === form.birdKind)
      : null;
    const nameMatchesCurrentKind = currentKindSpecies &&
      currentKindSpecies.nameFa.trim().toLowerCase() === trimmed.toLowerCase();

    let birdKind: string;
    if (nameMatchesCurrentKind) {
      // نام و birdKind هر دو درستن → قبول
      birdKind = form.birdKind!;
    } else {
      // نام عوض شده — از نو lookup کن
      const existing = allSpecies.find(
        (s: any) => s.nameFa.trim().toLowerCase() === trimmed.toLowerCase()
      );

      if (!existing) {
        setOpenManageSignal(Date.now());
        return;
      }
      birdKind = existing.kind;
    }

    // اعتبارسنجی با Zod
    const result = BirdSchema.safeParse({
      ...form,
      birdKind,
    });
    if (!result.success) {
      return;   // inline errors shown by useFormErrors
    }
    const payload = result.data as any;
    if (form.id) updateBird(form.id, payload); else addBird(payload);
    draft.clear();
    setForm(EMPTY_BIRD_FORM);
    setOpen(false);
  };

  const undoDelete = () => {
    const item = undoData;
    if (!item) return;
    try {
      const arr = Array.isArray(item.item) ? item.item : [item.item];
      const brArr = Array.isArray((item as any).breeds) ? (item as any).breeds : [];
      useBrd.setState((st) => ({
        birds: [...st.birds, ...arr.filter((b: any) => !st.birds.some(x => x.id === b.id))],
        breeds: [...st.breeds, ...brArr.filter((br: any) => !st.breeds.some(x => x.id === br.id))],
      }));
      toastMsg.restored(t('bird'))
    } catch (err) {
      toastMsg.error('بازگردانی ناموفق')
    }
    setUndoData(null);
  };

  return (
    <PageContainer>
      <MasterRedirectModal />
      {undoData && (
        <UndoBar
          label="حذف شد"
          onUndo={undoDelete}
          onDismiss={() => setUndoData(null)}
        />
      )}

      <HelpBanner
        id="brd-birds-intro"
        icon="bird"
        title="پرنده‌ها"
        description="پرنده‌های اصلی (مرغ، بوقلمون، اردک، بلدرچین، غاز و...) را اینجا تعریف کنید."
        tone="info"
      />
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
        <div style={{ fontSize: 'var(--fs-2xs)', color: 'var(--dim)', textAlign: 'center', paddingBottom: 2 }}>
          برای انتخاب چندتایی، روی یک کارت نگه دارید
        </div>
      )}

      {ms.selectionMode && list.length > 1 && (
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6 }}>
          <button type="button"
            aria-label={ms.selectedIds.size === list.length ? t('action_deselect_all') : t('action_select_all')}
            onClick={ms.selectedIds.size === list.length ? ms.clearSelection : ms.selectAll}
            style={{ padding: 'var(--pad-btn-sm)', background: 'var(--input-bg)', border: '1px solid var(--border)', borderRadius: 'var(--r-sm)', color: 'var(--muted)', fontFamily: 'inherit', fontSize: 'var(--fs-2xs)', fontWeight: 600, cursor: 'pointer' }}>
            {ms.selectedIds.size === list.length ? t('action_deselect_all') : t('action_select_all')}
          </button>
        </div>
      )}

      {list.length === 0 ? (
        <Empty
          icon={<OptionIcon icon="bird" size={UI_TOKENS.icon.heroEmpty} moduleId="brd" />}
          title="هنوز پرنده‌ای اضافه نکرده‌اید"
          desc="اولین پرنده‌ی خود را بسازید (مانند مرغ یا بوقلمون). بعد از آن می‌توانید نژادهایش را اضافه کنید."
          action={<Btn variant="primary" onClick={openNew}>+ افزودن پرنده</Btn>}
        />
      ) : <div className="pm-brd-birds-list">
        <>
          {list.map((b, i) => {
            const birdBreeds = breedsByBird.get(b.id) || [];
            const isOpen = !ms.selectionMode && expandedId === b.id;
            return (
              <BirdCard
                key={b.id}
                bird={b}
                index={i}
                birdBreeds={birdBreeds}
                isOpen={isOpen}
                onToggle={() => setExpandedId(isOpen ? null : b.id)}
                ms={ms}
                customStandards={customStandards}
                customOverrides={customOverrides}
                onEdit={openEdit}
                onDelete={(id, item) => {
                  const removedBreeds = breeds.filter(br => br.birdId === id);
                  setUndoData({ item, breeds: removedBreeds } as any);
                  setTimeout(() => setUndoData((cur: any) => cur && cur.item?.id === item.id ? null : cur), 6000);
                  deleteBird(id);
                }}
              />
            );
          })}
          
        </>
      )</div>}

      <MultiSelectBar ms={ms} deleteLabel={t('action_delete')} />

      {ms.selectionMode && <div style={{ height: 90 }} />}

      <BirdForm
        open={open}
        onClose={() => setOpen(false)}
        form={form}
        setForm={setForm}
        error={error}
        onErrorClear={() => setError('')}
        openManageSignal={openManageSignal}
        birds={birds}
        onSave={save}
        showError={showError}
        markTouched={markTouched}
      />
    </PageContainer>
  );
}
