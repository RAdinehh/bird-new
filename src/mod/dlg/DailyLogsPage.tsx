import { t } from '../../shr/domain/dictionary';
import { useShallow } from 'zustand/react/shallow';
/**
 * DailyLogsPage — ثبت روزانه (carousel tabs مثل hal)
 */
import { useState, useMemo, useEffect, useCallback } from 'react';
import { useDlg, type DailyLog } from './store';
import { useFlk } from '../flk/store';
import { useSet } from '../set/store';
import { useWhs } from '../whs/store';
import { useBrd } from '../brd/store';
import { useFed } from '../fed/store';
import { useHal } from '../hal/store';
import { useEgg } from '../egg/store';
import { useFormat } from '../../shr/units';
import { useCarousel } from '../../shr/hooks/useCarousel';
import { useFocusParam } from '../../shr/hooks/useFocusParam';
import { createDlgSchema } from '../../shr/validation/rules/dlg';
import { runSchemaValidation } from '../../shr/validation/helpers';
import { getDlgLogsConfig } from '../../shr/filter';
import { toastMsg } from '../../cor/store/toast';
import { format as formatJ } from 'date-fns-jalali';
import FormModal from './components/FormModal';
import { Tabs } from '../../shr/components/ui';
import DlgTabPanel from './components/DlgTabPanel';
import AggregateTabPanel from './components/AggregateTabPanel';
import { useDlgForm } from './hooks/useDlgForm';
import { useDlgSave } from './hooks/useDlgSave';
import HelpBanner from '../../shr/components/HelpBanner';

type TabId = 'today' | 'history' | 'archive' | 'aggregate';

export default function DailyLogsPage() {
  const { logs, add } = useDlg(useShallow((st) => ({ logs: st.logs, add: st.add })));
  const vaccineEnabled = useSet(s => s.features?.vaccine !== false);
  const medicineEnabled = useSet(s => s.features?.medicine !== false);
  const fmt = useFormat();
  const flocks = useFlk((st) => st.flocks);
  const { birds, breeds } = useBrd(useShallow((st) => ({ birds: st.birds, breeds: st.breeds })));
  const whsItems = useWhs((st) => st.items);
  const { formulas: _formulas, ingredients: _ingredients } = useFed(useShallow((st) => ({ formulas: st.formulas, ingredients: st.ingredients })));
  const halls = useHal((st) => st.halls);
  const { addProduction: _addProduction, updateProduction: _updateProduction, deleteProduction: _deleteProduction, findByLogId: _findByLogId } = useEgg(useShallow((st) => ({ addProduction: st.addProduction, updateProduction: st.updateProduction, deleteProduction: st.deleteProduction, findByLogId: st.findByLogId })));

  const [tab, setTab] = useState<TabId>('today');
  useFocusParam();

  const activeFlocks = useMemo(
    () => flocks.filter(f => f.status === 'active' && !f.paused),
    [flocks],
  );
  const today = new Date();
  const todayStr = formatJ(today, 'yyyy/MM/dd');

  // ⭐ hook فرم
  const {
    form, setForm, open, setOpen, saving, setSaving, err, setErr,
    num, int,
    openNew, openEdit, onFlockChange,
    selectedFlock, isLayerType, isFlockMature, isLayerFlock, flockAliveCount,
  } = useDlgForm({ activeFlocks, halls, todayStr });

  // ⭐ hook ذخیره‌سازی
  const { save, deleteLog, restoreLogFull, applyCorrectionAtomic, revokeCorrectionAtomic } = useDlgSave({
    form, setForm, saving, setSaving, setErr, setOpen,
    selectedFlock, flockAliveCount, isLayerFlock, num, int,
  });

  const handleDeleteLog = async (
    l: DailyLog,
    opts?: { skipConfirm?: boolean },
  ): Promise<{ log: DailyLog; snapshot?: any } | null> => {
    const { ok, undoData: log, snapshot } = await deleteLog(l, opts);
    if (!ok || !log) return null;
    toastMsg.deleted('ثبت');
    return { log: log as DailyLog, snapshot };
  };

  // ─── فیلترها ───
  const todaysLogs = useMemo(
    () => logs.filter(l => l.date === todayStr && (l.status || 'active') === 'active'),
    [logs, todayStr],
  );
  const historicalLogs = useMemo(
    () => logs.filter(l => l.date !== todayStr && (l.status || 'active') === 'active').sort((a, b) => {
      const byDate = b.date.localeCompare(a.date);
      if (byDate !== 0) return byDate;
      const byTime = (b.entryTime || '').localeCompare(a.entryTime || '');
      if (byTime !== 0) return byTime;
      return b.id.localeCompare(a.id);
    }),
    [logs, todayStr],
  );
  const archivedLogs = useMemo(
    () => logs.filter(l => l.status === 'archived').sort((a, b) => b.date.localeCompare(a.date)),
    [logs],
  );

  // ─── config مشترک ───
  const config = useMemo(
    () => getDlgLogsConfig({ flocks: activeFlocks.map(f => ({ id: f.id, name: f.name })) }),
    [activeFlocks],
  );

  // ─── اعتبارسنجی ───
  const validationContext = {
    flockCount: selectedFlock?.initialCount || 0,
    flockCurrentCount: selectedFlock?.currentCount || flockAliveCount,
    flockType: selectedFlock?.type,
    flockFemaleCount: selectedFlock?.femaleCount ?? undefined,
    flockMaleCount: selectedFlock?.maleCount ?? undefined,
  };
  const [touchedFields, setTouchedFields] = useState<Record<string, boolean>>({});
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (open) {
      setTouchedFields({});
      setSubmitted(false);
    }
  }, [open]);

  const vErrors = useMemo<Record<string, string>>(
    () =>
      runSchemaValidation(createDlgSchema(validationContext), {
        flockId: form.flockId || '',
        date: form.date || '',
        entryTime: form.entryTime || '',
        temperature: num(form.temperature),
        temperatureMin: num(form.temperatureMin),
        temperatureMax: num(form.temperatureMax),
        humidity: num(form.humidity),
        humidityMin: num(form.humidityMin),
        humidityMax: num(form.humidityMax),
        feedDelivered: num(form.feedDelivered),
        feedRemaining: num(form.feedRemaining),
        feedSourceId: form.feedSourceId || '',
        feedSources: form.feedSources || [],
        feedMethod: form.feedMethod || '',
        waterMethod: form.waterMethod || '',
        feedMethodSource: form.feedMethodSource,
        waterMethodSource: form.waterMethodSource,
        feedMethodFromHall: form.feedMethodFromHall,
        waterMethodFromHall: form.waterMethodFromHall,
        waterAmount: num(form.waterAmount),
        waterFillCount: int(form.waterFillCount),
        waterFillVolume: num(form.waterFillVolume),
        eatingEggs: int(form.eatingEggs) ?? 0,
        fertileEggs: int(form.fertileEggs) ?? 0,
        brokenEggs: int(form.brokenEggs) ?? 0,
        otherEggs: int(form.otherEggs) ?? 0,
        deathsCount: form.deaths.reduce((a, x) => a + (x.count || 0), 0),
        deaths: form.deaths,
        vaccines: form.vaccines,
        medications: form.medications,
        weightSamples: form.weightSamples.map(w => ({ id: w.id, weight: num(w.weight) || 0 })),
        notes: form.notes || '',
      }),
    [
      validationContext.flockCount,
      validationContext.flockCurrentCount,
      validationContext.flockType,
      validationContext.flockFemaleCount,
      validationContext.flockMaleCount,
      form,
    ],
  );

  const markTouched = useCallback((field: string) => {
    setTouchedFields((prev) => (prev[field] ? prev : { ...prev, [field]: true }));
  }, []);

  const showError = useCallback(
    (field: string) => (submitted || touchedFields[field] ? vErrors[field] : undefined),
    [submitted, touchedFields, vErrors],
  );

  // ─── carousel ───
  const tabIds: TabId[] = [
    'today',
    'history',
    ...(archivedLogs.length > 0 ? ['archive' as TabId] : []),
    'aggregate',
  ];
  const { containerRef, trackRef, setInstant } = useCarousel(
    tabIds,
    tab,
    (id) => setTab(id as TabId),
  );

  const handleSave = async () => {
    setSubmitted(true);
    if (Object.keys(vErrors).length > 0) {
      return;
    }
    await save();
  };

  const totalActiveLogs = logs.filter(l => (l.status || 'active') === 'active').length;
  const tabs: { id: TabId; label: string }[] = [
    { id: 'today', label: t('label_today') },
    { id: 'history', label: 'تاریخچه' },
    ...(archivedLogs.length > 0 ? [{ id: 'archive' as TabId, label: t('action_archive') }] : []),
    { id: 'aggregate', label: 'جمع‌بندی' },
  ];

  // اگه در تب آرشیو بودیم و خالی شد، برگرد به «امروز»
  useEffect(() => {
    if (tab === 'archive' && archivedLogs.length === 0) setTab('today');
  }, [tab, archivedLogs.length]);

  return (
    <div>
      <Tabs
        tabs={tabs}
        activeTab={tab}
        onTabChange={(id: TabId) => { setInstant(); setTab(id); }}
      />

      {/* Carousel */}
      <div
        ref={containerRef}
        style={{
          overflow: 'hidden', overflowX: 'hidden', width: '100%',
          isolation: 'isolate', touchAction: 'pan-y',
        }}
      >
        <div
          ref={trackRef}
          style={{
            display: 'flex', direction: 'ltr',
            touchAction: 'pan-y', width: '100%', minWidth: 0,
          }}
        >
          <div style={{ flex: '0 0 100%', width: '100%', minWidth: 0, maxWidth: '100%', direction: 'rtl', overflow: 'hidden', boxSizing: 'border-box', isolation: 'isolate' }}>
            <DlgTabPanel
              tab="today"
              active={tab === 'today'}
              logs={todaysLogs}
              flocks={flocks}
              birds={birds}
              config={config}
              activeFlocks={activeFlocks}
              onApplyCorrection={applyCorrectionAtomic}
              onRevokeCorrection={revokeCorrectionAtomic}
              vaccineEnabled={vaccineEnabled}
              medicineEnabled={medicineEnabled}
              onEdit={openEdit}
              onAdd={openNew}
              onDeleteLog={handleDeleteLog}
              onRestoreLogFull={restoreLogFull}
            />
          </div>
          <div style={{ flex: '0 0 100%', width: '100%', minWidth: 0, maxWidth: '100%', direction: 'rtl', overflow: 'hidden', boxSizing: 'border-box', isolation: 'isolate' }}>
            <DlgTabPanel
              tab="history"
              active={tab === 'history'}
              logs={historicalLogs}
              flocks={flocks}
              birds={birds}
              config={config}
              activeFlocks={activeFlocks}
              onApplyCorrection={applyCorrectionAtomic}
              onRevokeCorrection={revokeCorrectionAtomic}
              vaccineEnabled={vaccineEnabled}
              medicineEnabled={medicineEnabled}
              onEdit={openEdit}
              onAdd={openNew}
              onDeleteLog={handleDeleteLog}
              onRestoreLogFull={restoreLogFull}
            />
          </div>
          {archivedLogs.length > 0 && (
            <div style={{ flex: '0 0 100%', width: '100%', minWidth: 0, maxWidth: '100%', direction: 'rtl', overflow: 'hidden', boxSizing: 'border-box', isolation: 'isolate' }}>
              <DlgTabPanel
                tab="archive"
                active={tab === 'archive'}
                logs={archivedLogs}
                flocks={flocks}
                birds={birds}
                config={config}
                activeFlocks={activeFlocks}
                onApplyCorrection={applyCorrectionAtomic}
                onRevokeCorrection={revokeCorrectionAtomic}
                vaccineEnabled={vaccineEnabled}
                medicineEnabled={medicineEnabled}
                onEdit={openEdit}
                onAdd={openNew}
                onDeleteLog={handleDeleteLog}
                onRestoreLogFull={restoreLogFull}
              />
            </div>
          )}
          <div style={{ flex: '0 0 100%', width: '100%', minWidth: 0, maxWidth: '100%', direction: 'rtl', overflow: 'hidden', boxSizing: 'border-box', isolation: 'isolate' }}>
            <AggregateTabPanel
              active={tab === 'aggregate'}
              logs={logs}
              flocks={activeFlocks}
            />
          </div>
        </div>
      </div>

      <FormModal
        open={open}
        onClose={() => setOpen(false)}
        form={form}
        setForm={setForm}
        save={handleSave}
        saving={saving}
        err={err}
        vErrors={vErrors}
        showError={showError}
        markTouched={markTouched}
        isSubmitted={submitted}
        selectedFlock={selectedFlock}
        flockAliveCount={flockAliveCount}
        isLayerFlock={isLayerFlock}
        isLayerType={isLayerType}
        isFlockMature={isFlockMature}
        vaccineEnabled={vaccineEnabled}
        medicineEnabled={medicineEnabled}
        onFlockChange={onFlockChange}
      />
    </div>
  );
}
