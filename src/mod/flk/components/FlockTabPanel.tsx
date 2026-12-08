import { t } from '../../../shr/domain/dictionary';
import { OptionIcon } from '../../../shr/components/OptionIcon';
/**
 * FlockTabPanel — محتوای یک تب از گله‌ها (carousel)
 */
import { useFormat, getGlobalFormat } from '../../../shr/units/useFormat';

import { useState, useMemo, useEffect } from 'react';
import { useFlk, getAgeDays, type Flock } from '../store';
import { useFab } from '../../../shr/hooks/useFab';
import type { Bird, Breed } from '../../brd/store';
import type { Hall, Zone } from '../../hal/store';
import type { Invoice } from '../../tra/store';
import type { useBreedStandard } from '../../../shr/hooks/useBreedStandard';
import type { TabId } from '../types-flocks';
import type { FlocksKpi } from '../hooks/useFlocksKpi';
import { filterFlocksByTab } from '../_flkList';
import { getFlockRevenue, hasRefs } from '../api/flocksCalc';
import { useMultiSelect } from '../../../shr/multiSelect/useMultiSelect';
import MultiSelectBar from '../../../shr/multiSelect/MultiSelectBar';
import UndoBar from '../../../cor/ui/UndoBar';
import { Btn, Empty, PageContainer } from '../../../shr/components/ui';
import HelpBanner from '../../../shr/components/HelpBanner';
import { useFilterSort, FilterBar } from '../../../shr/filter';
import { getFlkFlocksConfig } from '../flkFilterConfig';
import { showConfirmAsync } from '../../../cor/store/dialog';
import { toastMsg } from '../../../cor/store/toast';
import { logAction } from '../../../cor/logger/auditLog';
import { toFa } from '../../../shr/utils/fa';
import FlocksKpiCards from './FlocksKpiCards';
import UpcomingFlocks from './UpcomingFlocks';
import FlockCard from './FlockCard';
import FlockGroupsModal from './FlockGroupsModal';
import MergeFlocksModal from './MergeFlocksModal';
import GuidedEmptyState from './GuidedEmptyState';
import { UI_TOKENS } from '../../../shr/ui/uiTokens';

type BreedStd = ReturnType<typeof useBreedStandard>;
type Fmt = ReturnType<typeof useFormat>;

interface Props {
  tab: TabId;
  active: boolean;
  flocks: Flock[];
  birds: Bird[];
  breeds: Breed[];
  halls: Hall[];
  zones: Zone[];
  invoices: Invoice[];
  breedStd: BreedStd;
  fmt: Fmt;
  vaccineEnabled: boolean;
  kpiData: FlocksKpi;
  onEdit: (f: Flock) => void;
  onAdd: () => void;
  triggerBadge: (id: TabId) => void;
}

export default function FlockTabPanel({
  tab, active,
  flocks, birds, breeds, halls, zones, invoices,
  breedStd, fmt, vaccineEnabled, kpiData,
  onEdit, onAdd, triggerBadge,
}: Props) {
  const { add, remove, archive, restore, toggleHidden, togglePaused, groups, getGroupsForFlock } = useFlk();
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [undoData, setUndoData] = useState<{ flock: Flock | Flock[] } | null>(null);

  // ─── مرحله ۱: tab filter ───
  const tabFiltered = useMemo(
    () => filterFlocksByTab(flocks, tab, '', birds, breeds),
    [flocks, tab, birds, breeds],
  );

  // ─── مرحله ۲: FilterBar ───
  const config = useMemo(
    () => getFlkFlocksConfig({
      birds: birds.map(b => ({ id: b.id, name: b.name })),
      breeds: breeds.map(b => ({ id: b.id, name: b.name, birdId: b.birdId })),
      halls: halls.map(h => ({ id: h.id, name: h.name })),
      zones: zones.map(z => ({ id: z.id, name: z.name, hallId: z.hallId })),
      groups: groups.map(g => ({ id: g.id, name: g.name, type: g.type })),
      getGroupsForFlock: (id) => getGroupsForFlock(id),
    }),
    [birds, breeds, halls, zones, groups],
  );

  const { filtered: list, filters, setFilter, clearFilter, sort, setSort, toggleSort,
          resetAll, hasActiveFilters, total, count } = useFilterSort<Flock>({
    items: tabFiltered,
    filters: config.filterDefs,
    sorts: config.sortDefs,
    // 🆕 per-tab persist key
    persistKey: `flk-flocks-${tab}`,
    initialSort: config.initialSort,
  });

  // FAB: ۰ گله → مخفی · ۱-۴ → ثابت · ۵+ → wake
  useFab(
    active && flocks.length > 0
      ? {
          label: 'افزودن گله',
          onClick: onAdd,
          wakeMode: flocks.length >= 5,
        }
      : null
  );

  const [mergeIds, setMergeIds] = useState<string[]>([]);
  const [groupFlockId, setGroupFlockId] = useState<string | null>(null);
  const [mergeModalOpen, setMergeModalOpen] = useState(false);
  const mergeFlocks = useFlk(s => s.mergeFlocks);

  const ms = useMultiSelect({
    longPressMs: 700,
    items: list,
    getId: (f: Flock) => f.id,
    onDelete: async (ids) => {
      // 🆕 استاندارد ERP: بررسی وجود هرگونه ارجاع (فاکتور، هچ، یا رویداد)
      const withRefs = ids.filter(id => {
        const f = flocks.find(x => x.id === id);
        return hasRefs(id) || !!(f?.sourceInvoiceId || f?.hatchId);
      });

      if (ids.length === 1) {
        // حالت تک‌گله
        const flock = flocks.find(x => x.id === ids[0]);
        if (withRefs.length > 0) {
          await showConfirmAsync(
            'حذف کامل مجاز نیست',
            `گله «${flock?.name || ''}» دارای سابقه (فاکتور، هچ یا ثبت روزانه) است.\n\nطبق استانداردهای سیستم، حذف کامل گله‌های دارای سابقه ممنوع است تا داده‌های مالی و آماری خراب نشوند.\n\nلطفاً از دکمه «آرشیو» برای انتقال آن به بایگانی استفاده کنید.`,
            { confirmText: 'متوجه شدم', danger: true }
          );
          return;
        }
        const msg = `آیا از حذف کامل گله «${flock?.name || ''}» (بدون هیچ سابقه‌ای) مطمئنید؟ این عمل غیرقابل بازگشت است.`;
        const ok = await showConfirmAsync('حذف کامل گله', msg, { danger: true, confirmText: 'بله، حذف کن', cancelText: 'انصراف' });
        if (!ok) return;
      } else {
        // حالت چندگله
        if (withRefs.length > 0) {
          await showConfirmAsync(
            'حذف کامل مجاز نیست',
            `از ${getGlobalFormat().count(ids.length)} گله انتخاب شده، ${getGlobalFormat().count(withRefs.length)} گله دارای سابقه (فاکتور، هچ یا ثبت روزانه) هستند.\n\nطبق استانداردهای سیستم، حذف کامل گله‌های دارای سابقه ممنوع است تا داده‌های مالی و آماری خراب نشوند.\n\nلطفاً از دکمه «آرشیو» برای انتقال آن‌ها به بایگانی استفاده کنید.`,
            { confirmText: 'متوجه شدم', danger: true }
          );
          return;
        }
        const msg = `آیا از حذف کامل ${getGlobalFormat().count(ids.length)} گله خالی (بدون هیچ سابقه‌ای) مطمئنید؟ این عمل غیرقابل بازگشت است.`;
        const ok = await showConfirmAsync('حذف کامل گله‌های خالی', msg, { danger: true, confirmText: 'بله، حذف کن', cancelText: 'انصراف' });
        if (!ok) return;
      }

      const backups: Flock[] = [];
      for (const id of ids) {
        const fl = flocks.find(x => x.id === id);
        if (!fl) continue;
        backups.push(fl);
        try { remove(id); } catch { /* silent */ }
      }
      if (backups.length > 0) {
        setUndoData({ flock: backups });
        setTimeout(() => setUndoData((cur) => cur && Array.isArray(cur.flock) && cur.flock.length === backups.length ? null : cur), 8000);
      }
      toastMsg.deletedBulk(backups.length, t('flock'));
      logAction('delete', 'flk', 'حذف گروهی: ' + backups.length);
    },
    onArchive: async (ids) => {
      if (tab === 'archived') {
        // بازگردانی از آرشیو
        const ok = await showConfirmAsync('بازگردانی گروهی', getGlobalFormat().count(ids.length) + ' گله بازگردانی شوند؟');
        if (!ok) return;
        for (const id of ids) {
          try { restore(id); } catch { /* silent */ }
        }
        toastMsg.restoredBulk(ids.length, t('flock'));
        logAction('update', 'flk', 'بازگردانی گروهی ' + ids.length);
        return;
      }
      // آرشیو معمولی
      const ok = await showConfirmAsync('آرشیو گروهی', getGlobalFormat().count(ids.length) + ' گله آرشیو شوند؟');
      if (!ok) return;
      for (const id of ids) {
        try { archive(id); } catch { /* silent */ }
      }
      toastMsg.archivedBulk(ids.length, t('flock'));
      logAction('update', 'flk', 'آرشیو گروهی ' + ids.length);
      triggerBadge('archived');
    },
    ...(tab !== 'archived' ? { onCustomAction: {
      label: 'ادغام',
      icon: undefined,
      action: (ids) => {
        const active = ids.filter(id => {
          const f = flocks.find(x => x.id === id);
          return f?.status === 'active' && !f?.paused && !f?.hidden;
        });
        if (active.length < 2) {
          toastMsg.error('حداقل ۲ گله فعال برای ادغام لازم است');
          return;
        }
        setMergeIds(active);
        setMergeModalOpen(true);
      },
    } } : {}),
    onCustomActions: tab !== 'archived' ? [
      {
        key: 'vaccine',
        label: t('vaccine'),
        icon: undefined,
        action: async (ids) => {
          const { showPromptAsync } = await import('../../../cor/store/dialog');
          const note = await showPromptAsync(
            'واکسن گروهی',
            'نام واکسن برای ' + getGlobalFormat().count(ids.length) + ' گله:',
            { label: t('vaccine'), placeholder: t('label_name'), required: true, confirmText: 'ثبت' }
          );
          if (!note?.trim()) return;
          const { useFlk } = await import('../store');
          const addEvent = useFlk.getState().addEvent;
          const today = new Date().toISOString().slice(0, 10);
          for (const id of ids) {
            addEvent(id, {
              date: today,
              type: 'add',
              count: 0,
              sex: 'mixed',
              reason: 'واکسن گروهی: ' + note.trim(),
              notes: 'Bulk vaccine',
            });
          }
          toastMsg.success('واکسن «' + note.trim() + '» برای ' + getGlobalFormat().count(ids.length) + ' گله ثبت شد');
          logAction('add', 'flk', 'واکسن گروهی: ' + note.trim() + ' (' + ids.length + ' گله)');
        },
      },
      {
        key: 'feed',
        label: t('feed_grain'),
        icon: undefined,
        action: async (ids) => {
          const { showPromptAsync } = await import('../../../cor/store/dialog');
          const note = await showPromptAsync(
            'دان گروهی',
            'توضیح دان برای ' + getGlobalFormat().count(ids.length) + ' گله:',
            { label: t('feed_grain'), placeholder: t('label_name'), required: true, confirmText: 'ثبت' }
          );
          if (!note?.trim()) return;
          const { useFlk } = await import('../store');
          const addEvent = useFlk.getState().addEvent;
          const today = new Date().toISOString().slice(0, 10);
          for (const id of ids) {
            addEvent(id, {
              date: today,
              type: 'add',
              count: 0,
              sex: 'mixed',
              reason: 'دان گروهی: ' + note.trim(),
              notes: 'Bulk feed',
            });
          }
          toastMsg.success('دان «' + note.trim() + '» برای ' + getGlobalFormat().count(ids.length) + ' گله ثبت شد');
          logAction('add', 'flk', 'دان گروهی: ' + note.trim() + ' (' + ids.length + ' گله)');
        },
      },
      {
        key: 'pdf',
        label: 'PDF',
        icon: undefined,
        action: (ids) => {
          const selectedFlocks = ids.map(id => flocks.find(f => f.id === id)).filter(Boolean) as Flock[];
          const lines = ['# گزارش گروهی گله‌ها', '', 'تعداد: ' + getGlobalFormat().count(ids.length), ''];
          for (const f of selectedFlocks) {
            lines.push('## ' + f.name);
            lines.push('- تعداد: ' + getGlobalFormat().count(f.currentCount || 0) + ' / ' + getGlobalFormat().count(f.initialCount || 0));
            lines.push('- وضعیت: ' + (f.status === 'active' ? t('status_active') : f.status));
            lines.push('');
          }
          const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = 'flocks-report-' + Date.now() + '.md';
          a.click();
          URL.revokeObjectURL(url);
          toastMsg.success('گزارش دانلود شد');
          logAction('export', 'flk', 'گزارش گروهی: ' + ids.length + t('flock'));
        },
      },
    ] : [],
  });

  const handleMergeGroup = (targetId: string, sourceIds: string[]) => {
    const target = flocks.find(f => f.id === targetId);
    if (!target) return;
    const targetAgeDays = getAgeDays(target);
    for (const sourceId of sourceIds) {
      const source = flocks.find(f => f.id === sourceId);
      if (!source) continue;
      mergeFlocks(targetId, sourceId, {
        targetAgeDays,
        sourceAgeDays: getAgeDays(source),
        hatchDate: source.hatchDate || target.hatchDate,
      });
    }
    logAction('update', 'flk', `ادغام ${sourceIds.length + 1} گله در «${target.name}»`);
  };

  const handleMergeClose = () => {
    setMergeModalOpen(false);
    setMergeIds([]);
    ms.exitSelection();
  };

  useEffect(() => {
    if (ms.selectionMode) setExpandedId(null);
  }, [ms.selectionMode]);

  const undoDeleteFlock = () => {
    if (undoData == null) return;
    const arr = Array.isArray(undoData.flock) ? undoData.flock : [undoData.flock];
    try {
      arr.forEach(f => add(f));
      toastMsg.restoredBulk(arr.length, t('flock'));
    } catch {
      toastMsg.error('بازگردانی ناموفق');
    }
    setUndoData(null);
  };

  const showKpi = tab === 'all' || tab === 'layer' || tab === 'breeder';

  if (!active) return null;

  return (
    <PageContainer>
      {undoData && (
        <UndoBar label="گله حذف شد" onUndo={undoDeleteFlock} onDismiss={() => setUndoData(null)} />
      )}
      <HelpBanner
        id="flk-intro"
        icon="flock"
        title="مدیریت گله‌ها"
        description="اینجا گله‌های فعال، تخم‌گذار و گوشتی را تعریف و مدیریت می‌کنید. با تعریف گله، امکان ثبت روزانه فعال می‌شود."
        tone="info"
      />
      {showKpi && (
        <>
          <FlocksKpiCards
            totalFlocks={kpiData.totalFlocks}
            totalBirds={kpiData.totalBirds}
            totalValue={kpiData.totalValue}
          />
          <UpcomingFlocks flocks={flocks} breedStd={breedStd} fmt={fmt} tab={tab} />
        </>
      )}

      {/* 🆕 FilterBar */}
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
          <button
            type="button"
            onClick={ms.selectedIds.size === list.length ? ms.clearSelection : ms.selectAll}
            style={{
              padding: '4px 10px',
              background: 'var(--input-bg)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--r-sm)',
              color: 'var(--muted)',
              fontFamily: 'inherit',
              fontSize: '10px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            {ms.selectedIds.size === list.length ? t('action_deselect_all') : t('action_select_all')}
          </button>
        </div>
      )}

      {list.length === 0 && flocks.length === 0 && tab === 'all' && !hasActiveFilters ? (
        <GuidedEmptyState onManualAdd={onAdd} />
      ) : list.length === 0 ? (
        <Empty
          icon={<OptionIcon icon="flock" size={UI_TOKENS.icon.heroEmpty} moduleId="flk" />}
          title={
            hasActiveFilters ? 'نتیجه‌ای یافت نشد' :
            tab === 'archived' ? 'آرشیو خالی است' :
            tab === 'hidden' ? 'گله‌ای پنهان نیست' :
            tab === 'layer' ? 'گله تخم‌گذار ندارید' :
            tab === 'breeder' ? 'گله مادر ندارید' :
            tab === 'broiler' ? 'گله گوشتی ندارید' :
            'هنوز گله‌ای نساخته‌اید'
          }
          desc={
            hasActiveFilters ? 'فیلترها را تغییر دهید یا پاک کنید.' :
            tab === 'archived' ? 'گله‌های آرشیو‌شده اینجا نمایش داده می‌شوند.' :
            tab === 'hidden' ? 'گله‌های پنهان اینجا نمایش داده می‌شوند.' :
            tab !== 'all' ? 'اولین گله‌ی این نوع را بسازید یا فیلتر را پاک کنید.' :
            'اولین گله‌ی خود را بسازید — گله‌ها به پرنده، نژاد و سالن متصل می‌شوند.'
          }
          action={hasActiveFilters ? <Btn variant="ghost" onClick={resetAll}>پاک کردن فیلترها</Btn> : tab !== 'archived' ? <Btn variant="primary" onClick={onAdd}>+ افزودن گله</Btn> : undefined}
        />
      ) : (
        <>
          {list.map((f, i) => {
            const bird = birds.find(b => b.id === f.birdId);
            const breed = breeds.find(b => b.id === f.breedId);
            const hall = halls.find(h => h.id === f.hallId);
            const zone = zones.find(z => z.id === f.zoneId);
            const revenue = getFlockRevenue(f.id, invoices);
            const isOpen = !ms.selectionMode && expandedId === f.id;
            return (
              <FlockCard
                key={f.id}
                flock={f}
                index={i}
                bird={bird}
                breed={breed}
                hall={hall}
                zone={zone}
                invoiceRevenue={revenue}
                vaccineEnabled={vaccineEnabled}
                isOpen={isOpen}
                ms={ms}
                fmt={fmt}
                onToggle={() => setExpandedId(isOpen ? null : f.id)}
                onEdit={() => onEdit(f)}
                onOpenGroups={() => setGroupFlockId(f.id)}
                onArchive={(reason) => {
                  archive(f.id, reason);
                  toastMsg.archived(f.name);
                  logAction('update', 'flk', 'آرشیو گله: ' + f.name);
                  triggerBadge('archived');
                }}
                onRestore={() => restore(f.id)}
                onDelete={async () => {
                  const item = flocks.find(fl => fl.id === f.id);
                  const refs = hasRefs(f.id);
                  const msg = refs
                    ? '«' + f.name + '» توی بخش‌های دیگه (dlg/egg/tra) ارجاع داره.\n\n' +
                      'حذف این گله باعث می‌شه داده‌های ارجاعی یتیم بشن.\n\n' +
                      'پیشنهاد: آرشیو کن (به‌جای حذف).'
                    : 'این گله حذف شود؟';
                  const ok = await showConfirmAsync(
                    refs ? 'هشدار ارجاع' : t('action_confirm_delete'),
                    msg,
                    { danger: true },
                  );
                  if (!ok) return;
                  if (item) {
                    setUndoData({ flock: item });
                    setTimeout(() => setUndoData((cur) => cur && !Array.isArray(cur.flock) && cur.flock.id === item.id ? null : cur), 6000);
                  }
                  remove(f.id);
                  logAction('delete', 'flk', 'حذف از گله‌ها');
                  toastMsg.deleted(f.name);
                }}
                onToggleHidden={() => {
                  const willHide = !f.hidden;
                  toggleHidden(f.id);
                  if (willHide) { toastMsg.hidden(f.name); triggerBadge('hidden'); }
                  else { toastMsg.visible(f.name); }
                }}
                onTogglePaused={() => {
                  const wasPaused = f.paused;
                  togglePaused(f.id);
                  if (!wasPaused) triggerBadge('paused');
                  f.paused ? toastMsg.activated(f.name) : toastMsg.paused(f.name);
                  logAction('update', 'flk', (f.paused ? 'فعال‌سازی' : 'غیرفعال‌سازی') + ' گله: ' + f.name);
                }}
              />
            );
          })}
        </>
      )}

      <MultiSelectBar ms={ms} deleteLabel={t('action_delete')} archiveLabel={tab === 'archived' ? t('action_restore') : t('action_archive')} />
      <MergeFlocksModal
        open={mergeModalOpen}
        onClose={handleMergeClose}
        flockIds={mergeIds}
        onMergeGroup={handleMergeGroup}
      />
      {groupFlockId && (() => {
        const target = flocks.find(f => f.id === groupFlockId);
        return target ? (
          <FlockGroupsModal
            open={true}
            onClose={() => setGroupFlockId(null)}
            flock={target}
          />
        ) : null;
      })()}
    </PageContainer>
  );
}
