import { t } from '../../shr/domain/dictionary';
import { OptionIcon } from '../../shr/components/OptionIcon';
import { useFormat } from '../../shr/units/useFormat';
import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  listFiles,
  deleteFile,
  setFileArchived,
  formatSize,
  type DocFile
} from './store';
import UploadModal from './UploadModal';
import PreviewModal from './PreviewModal';
import { Btn, Empty, PageContainer } from '../../shr/components/ui';
import { WindowedList } from '../../shr/components/ui/WindowedList';
import { useFab } from '../../shr/hooks/useFab';
import { showConfirmAsync } from '../../cor/store/dialog';
import { toastMsg } from '../../cor/store/toast';
import { ListCard, GridCard } from './helpers';
import { useFilterSort, FilterBar, getDocFilesConfig } from '../../shr/filter';
import HelpBanner from '../../shr/components/HelpBanner';
import { UI_TOKENS } from '../../shr/ui/uiTokens';
import { useMultiSelect } from '../../shr/multiSelect/useMultiSelect';
import MultiSelectBar from '../../shr/multiSelect/MultiSelectBar';

type ViewMode = 'grid' | 'list';
export type ScopeTab = 'active' | 'archived';

interface FilesPageProps {
  scopeTab?: ScopeTab;
  files?: DocFile[];
  loading?: boolean;
  onFilesMutated?: () => void;
}

interface TabSpec {
  guideId: string;
  guideIcon: string;
  guideTitle: string;
  guideDesc: string;
  guideTone: 'info' | 'warn';
  countLabel: string;
  emptyIcon: string;
  emptyTitle: string;
  emptyDesc: string;
  showFabWhenNonEmpty: boolean;
  showEmptyAddAction: boolean;
}

const TAB_SPECS: Record<ScopeTab, TabSpec> = {
  active: {
    guideId: 'doc-active-guide',
    guideIcon: 'folder',
    guideTitle: 'راهنمای اسناد و فایل‌های فعال',
    guideDesc: 'رسیدها، برگه‌های آزمایش، مجوزها و فایل‌های جاری مرتبط با گله‌ها، معاملات و انبار را دسته‌بندی، پیش‌نمایش و مدیریت کنید.',
    guideTone: 'info',
    countLabel: 'فایل‌های فعال',
    emptyIcon: 'export_report',
    emptyTitle: 'هنوز فایل فعالی اضافه نکرده‌اید',
    emptyDesc: 'می‌توانید تصویر، PDF، فاکتور، رسید، صدا یا سند متنی مرتبط با مزرعه را اضافه کنید.',
    showFabWhenNonEmpty: true,
    showEmptyAddAction: true,
  },
  archived: {
    guideId: 'doc-archived-guide',
    guideIcon: 'archive_box',
    guideTitle: 'راهنمای بایگانی اسناد',
    guideDesc: 'فایل‌های آرشیوشده برای حفظ تاریخچه نگهداری می‌شوند؛ می‌توانید هر زمان آن‌ها را به بخش فعال بازگردانید یا حذف کنید.',
    guideTone: 'warn',
    countLabel: 'فایل‌های آرشیو',
    emptyIcon: 'archive_box',
    emptyTitle: 'فایلی در آرشیو نیست',
    emptyDesc: 'با نگه‌داشتن روی هر فایل و زدن آرشیو، آن را به این بخش منتقل کنید.',
    showFabWhenNonEmpty: false,
    showEmptyAddAction: false,
  },
};

export default function FilesPage({ scopeTab = 'active', files: externalFiles, loading: externalLoading, onFilesMutated }: FilesPageProps) {
  const fmt = useFormat();
  const spec = TAB_SPECS[scopeTab];
  const [internalFiles, setInternalFiles] = useState<DocFile[]>([]);
  const [internalLoading, setInternalLoading] = useState(true);
  const isControlled = externalFiles !== undefined;
  const files = isControlled ? externalFiles : internalFiles;
  const loading = isControlled ? Boolean(externalLoading) : internalLoading;
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [uploadOpen, setUploadOpen] = useState(false);
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [refresh, setRefresh] = useState(0);

  const triggerRefresh = useCallback(() => {
    setRefresh((r) => r + 1);
    onFilesMutated?.();
  }, [onFilesMutated]);

  useEffect(() => {
    if (isControlled) return;
    let mounted = true;
    (async () => {
      setInternalLoading(true);
      try {
        const all = await listFiles();
        if (mounted) {
          setInternalFiles(all);
        }
      } catch {
        /* ignore */
      }
      if (mounted) setInternalLoading(false);
    })();
    return () => { mounted = false; };
  }, [refresh, isControlled]);

  const scopedFiles = useMemo(
    () => files.filter((f) => (scopeTab === 'archived' ? Boolean(f.archived) : !f.archived)),
    [files, scopeTab]
  );

  const totalBytes = useMemo(
    () => scopedFiles.reduce((acc, f) => acc + (f.size || 0), 0),
    [scopedFiles]
  );

  const config = useMemo(() => getDocFilesConfig(scopeTab), [scopeTab]);
  const {
    filtered, filters, setFilter, clearFilter, sort, setSort, toggleSort,
    resetAll, hasActiveFilters, total: totalFiltered, count
  } = useFilterSort<DocFile>({
    items: scopedFiles,
    filters: config.filterDefs,
    sorts: config.sortDefs,
    persistKey: config.persistKey,
    initialSort: config.initialSort,
  });

  const handleBulkArchive = useCallback(async (ids: string[]) => {
    if (ids.length === 0) return;
    const targetArchived = scopeTab !== 'archived';
    await Promise.all(ids.map((id) => setFileArchived(id, targetArchived)));
    triggerRefresh();
    toastMsg.success(
      targetArchived
        ? fmt.count(ids.length) + ' فایل به تب «' + t('action_archive') + '» منتقل شد'
        : fmt.count(ids.length) + ' فایل به تب «' + t('status_active') + '» بازگردانده شد'
    );
  }, [scopeTab, triggerRefresh, fmt]);

  const handleBulkDelete = useCallback(async (ids: string[]) => {
    if (ids.length === 0) return;
    const ok = await showConfirmAsync(
      'حذف گروهی فایل‌ها',
      'حذف ' + fmt.count(ids.length) + ' فایل انتخاب‌شده؟\n\nاین عمل قابل بازگشت نیست.',
      { danger: true, confirmText: 'حذف کن' }
    );
    if (!ok) return;
    await Promise.all(ids.map((id) => deleteFile(id)));
    if (previewId && ids.includes(previewId)) setPreviewId(null);
    triggerRefresh();
    toastMsg.deleted('فایل');
  }, [fmt, previewId, triggerRefresh]);

  const ms = useMultiSelect<DocFile>({
    items: filtered,
    getId: (f) => f.id,
    onArchive: handleBulkArchive,
    onDelete: handleBulkDelete,
  });

  useEffect(() => {
    setPreviewId(null);
    ms.exitSelection();
  }, [scopeTab]);

  useFab(
    !ms.selectionMode && spec.showFabWhenNonEmpty && scopedFiles.length > 0
      ? { label: 'افزودن فایل', onClick: () => setUploadOpen(true) }
      : null
  );

  const activeCategoryCount = useMemo(() => {
    const set = new Set<string>();
    scopedFiles.forEach((f) => {
      if (f.category) set.add(f.category);
    });
    return set.size;
  }, [scopedFiles]);

  const previewFile = previewId ? scopedFiles.find((f) => f.id === previewId) || null : null;


  const consumeLongPressSuppress = useCallback(() => {
    if (ms.didLongPressFire()) {
      ms.resetLongPressFire();
      return true;
    }
    return false;
  }, [ms]);

  return (
    <PageContainer>
      <HelpBanner
        id={spec.guideId}
        icon={spec.guideIcon}
        title={spec.guideTitle}
        description={spec.guideDesc}
        tone={spec.guideTone}
      />

      {/* نوار خلاصه اختصاصی تب و تغییر نما */}
      <section
        aria-label={spec.countLabel}
        dir="rtl"
        style={{
          background: 'var(--card)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--r-lg)',
          padding: 'var(--pad-comfy)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'nowrap',
          gap: 10,
          minWidth: 0
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 14,
            fontSize: 'var(--fs-xs)',
            color: 'var(--muted)',
            minWidth: 0
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, whiteSpace: 'nowrap' }}>
            <OptionIcon icon={spec.emptyIcon} size={UI_TOKENS.icon.inlineHint} moduleId="doc" />
            <span>{spec.countLabel}:</span>
            <strong style={{ color: 'var(--text)', fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
              {fmt.count(scopedFiles.length)}
            </strong>
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, whiteSpace: 'nowrap' }}>
            <OptionIcon icon="storage_disk" size={UI_TOKENS.icon.inlineHint} moduleId="doc" />
            <span>حجم:</span>
            <strong
              dir="ltr"
              style={{
                color: 'var(--text)',
                fontWeight: 700,
                fontVariantNumeric: 'tabular-nums',
                unicodeBidi: 'isolate'
              }}
            >
              {formatSize(totalBytes)}
            </strong>
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, whiteSpace: 'nowrap' }}>
            <OptionIcon icon="folder_open" size={UI_TOKENS.icon.inlineHint} moduleId="doc" />
            <span>دسته‌ها:</span>
            <strong style={{ color: 'var(--text)', fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
              {fmt.count(activeCategoryCount)}
            </strong>
          </span>
        </div>

        <button
          type="button"
          onClick={() => setViewMode(viewMode === 'grid' ? 'list' : 'grid')}
          aria-pressed={viewMode === 'list'}
          aria-label={viewMode === 'grid' ? 'تغییر به نمای سطری (لیستی)' : 'تغییر به نمای ستونی (شبکه‌ای)'}
          title={viewMode === 'grid' ? 'نمای سطری' : 'نمای ستونی'}
          style={{
            width: 36,
            height: 36,
            borderRadius: 10,
            background: 'var(--btn-bg)',
            border: '1px solid var(--border)',
            color: 'var(--muted)',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0
          }}
        >
          {viewMode === 'grid' ? (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />
            </svg>
          ) : (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <rect x="3" y="3" width="7" height="7" />
              <rect x="14" y="3" width="7" height="7" />
              <rect x="3" y="14" width="7" height="7" />
              <rect x="14" y="14" width="7" height="7" />
            </svg>
          )}
        </button>
      </section>

      {/* FilterBar مخصوص همین تب */}
      <FilterBar
        key={scopeTab}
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
        total={totalFiltered}
        count={count}
      />

      {!ms.selectionMode && filtered.length > 1 && (
        <div style={{ fontSize: '10px', color: 'var(--dim)', textAlign: 'center', paddingBottom: 2 }}>
          برای انتخاب چندتایی، روی یک کارت نگه دارید
        </div>
      )}

      {ms.selectionMode && filtered.length > 1 && (
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6 }}>
          <button
            type="button"
            onClick={ms.selectedIds.size === filtered.length ? ms.clearSelection : ms.selectAll}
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
            {ms.selectedIds.size === filtered.length ? t('action_deselect_all') : t('action_select_all')}
          </button>
        </div>
      )}

      {/* محتوا */}
      {loading ? (
        <div style={{ padding: 40, textAlign: 'center', color: 'var(--muted)' }}>
          در حال بارگذاری...
        </div>
      ) : scopedFiles.length === 0 ? (
        <Empty
          icon={<OptionIcon icon={spec.emptyIcon} size={UI_TOKENS.icon.heroEmpty} moduleId="doc" />}
          title={spec.emptyTitle}
          desc={spec.emptyDesc}
          action={
            spec.showEmptyAddAction
              ? <Btn variant="primary" onClick={() => setUploadOpen(true)}>+ افزودن فایل</Btn>
              : undefined
          }
        />
      ) : filtered.length === 0 ? (
        <Empty
          icon={<OptionIcon icon={spec.emptyIcon} size={UI_TOKENS.icon.heroEmpty} moduleId="doc" />}
          title="نتیجه‌ای یافت نشد"
          desc="عبارت دیگری امتحان کنید یا فیلتر را بردارید."
        />
      ) : viewMode === 'grid' ? (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(min(172px, 100%), 1fr))',
          minWidth: 0,
          gap: 8
        }}>
          {filtered.map((f) => (
            <GridCard
              key={f.id}
              file={f}
              selectionMode={ms.selectionMode}
              selected={ms.isSelected(f.id)}
              onToggleSelect={() => ms.toggleSelect(f.id)}
              onLongPressStart={() => ms.startLongPress(f.id)}
              onLongPressCancel={ms.cancelLongPress}
              shouldSuppressClick={consumeLongPressSuppress}
              onPreview={() => setPreviewId(f.id)}
            />
          ))}
        </div>
      ) : (
        <WindowedList
          items={filtered}
          getKey={(f) => f.id}
          initialBatch={30}
          batchSize={30}
          estimatedItemHeight={78}
          style={{ display: 'flex', flexDirection: 'column', gap: 8 }}
          renderItem={(f) => (
            <ListCard
              file={f}
              selectionMode={ms.selectionMode}
              selected={ms.isSelected(f.id)}
              onToggleSelect={() => ms.toggleSelect(f.id)}
              onLongPressStart={() => ms.startLongPress(f.id)}
              onLongPressCancel={ms.cancelLongPress}
              shouldSuppressClick={consumeLongPressSuppress}
              onPreview={() => setPreviewId(f.id)}
            />
          )}
        />
      )}

      {ms.selectionMode && <div style={{ height: 90 }} />}

      <MultiSelectBar
        ms={ms}
        archiveLabel={scopeTab === 'archived' ? t('action_restore') : t('action_archive')}
        deleteLabel={t('action_delete')}
      />

      <UploadModal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        onUploaded={triggerRefresh}
      />

      <PreviewModal
        file={previewFile}
        onClose={() => setPreviewId(null)}
        onUpdated={triggerRefresh}
      />
    </PageContainer>
  );
}
