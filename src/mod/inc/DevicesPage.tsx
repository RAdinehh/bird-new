import { t } from '../../shr/domain/dictionary';
import { OptionIcon } from '../../shr/components/OptionIcon';
/**
 * DevicesPage — دستگاه‌های انکوباسیون (ظرفیت، تعمیرات، گارانتی)
 */
import { useFormat } from '../../shr/units/useFormat';

import { useFab } from '../../shr/hooks/useFab';
import { useFocusParam } from '../../shr/hooks/useFocusParam';
import { useState, useMemo, useEffect } from 'react';
import { useInc, type Device, type DeviceStatus } from './store';
import { useSet } from '../set/store';
import { useBrd } from '../brd/store';
import { Btn, Empty, PageContainer, Select, Tag } from '../../shr/components/ui';
import ExpandableCard, { StatBox, Dot } from '../../shr/components/ExpandableCard';
import HelpBanner from '../../shr/components/HelpBanner';
import { useMultiSelect } from '../../shr/multiSelect/useMultiSelect';
import { useFilterSort, FilterBar, getIncDevicesConfig } from '../../shr/filter';
import MultiSelectBar from '../../shr/multiSelect/MultiSelectBar';
import { toFa, toEn } from '../../shr/utils/fa';
import { toastMsg } from '../../cor/store/toast';
import { showConfirmAsync } from '../../cor/store/dialog';
import { Row } from './helpers';
import MaintenanceModal from './components/MaintenanceModal';
import DeviceFormModal from './components/DeviceFormModal';
import DeviceCard from './components/DeviceCard';
import { STATUS_FA, MODE_FA, emptyForm as empty, type F } from './types-devices';
import { warrantyInfo } from './api/warranty';
import { LineChart } from '../../shr/components/Charts';
import { UI_TOKENS } from '../../shr/ui/uiTokens';
import { todayJalali } from './helpers';


export default function DevicesPage({ active = true }: { active?: boolean } = {}) {
  const fmt = useFormat();
  const { devices, eggEntries, addDevice, updateDevice, deleteDevice } = useInc();
  const settings = useSet();
  const { birds } = useBrd();

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<F>(empty);
  const [undoDevice, setUndoDevice] = useState<{ device: any | any[] } | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  useFocusParam();
  const [maintDeviceId, setMaintDeviceId] = useState<string | null>(null);
  const [maintForm, setMaintForm] = useState({ date: '', type: '', cost: '', description: '' });

  // ═══ Performance: pre-compute device stats ═══
  const deviceStats = useMemo(() => {
    const map: Record<string, { totalEggs: number; activeCount: number }> = {};
    eggEntries.forEach(e => {
      if (!map[e.deviceId]) map[e.deviceId] = { totalEggs: 0, activeCount: 0 };
      map[e.deviceId].totalEggs += (e.count || 0);
      if (e.status === 'incubating' || e.status === 'candled' || e.status === 'locked') {
        map[e.deviceId].activeCount += 1;
      }
    });
    return map;
  }, [eggEntries]);

  const num = (s: string) => s ? parseFloat(toEn(s).replace('٫', '.')) || null : null;

  const [chartMetric, setChartMetric] = useState<'temp' | 'humidity' | 'est' | 'co2' | 'o2'>('temp');
  const int = (s: string) => s ? parseInt(toEn(s)) || null : null;

  const openNew = () => { setForm(empty); setOpen(true); };

  const openEdit = (d: Device) => {
    setForm({
      id: d.id, name: d.name,
      capacityByBird: d.capacityByBird || [],
      mode: d.mode, status: d.status,
      temp: d.temp ? fmt.code(d.temp) : '',
      humidity: d.humidity ? fmt.code(d.humidity) : '',
      purchasedAt: d.purchasedAt,
      price: d.price ? fmt.code(d.price) : '',
      warranty: d.warranty ? fmt.code(d.warranty) : '',
      racks: d.racks ? String(d.racks) : '',
      trays: d.trays ? String(d.trays) : '',
      fans: d.fans ? String(d.fans) : '',
      tempSensors: d.tempSensors ? String(d.tempSensors) : '',
      humiditySensors: d.humiditySensors ? String(d.humiditySensors) : '',
      motorPower: d.motorPower ? String(d.motorPower) : '',
      extraCost: d.extraCost ? fmt.code(d.extraCost) : '',
      notes: d.notes,
      estCurrent: d.estCurrent ? fmt.code(d.estCurrent) : '',
      co2Current: d.co2Current ? fmt.code(d.co2Current) : '',
      o2Current: d.o2Current ? fmt.code(d.o2Current) : '',
      turningCurrent: d.turningCurrent || 'auto',
    });
    setOpen(true);
  };
  const recordReading = (d: Device) => {
    const reading = {
      id: 'r-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
      date: todayJalali(),
      temp: d.temp,
      humidity: d.humidity,
      est: d.estCurrent ?? null,
      co2: d.co2Current ?? null,
      o2: d.o2Current ?? null,
    };
    const currentReadings = d.readings || [];
    const next = [...currentReadings, reading].slice(-200);
    updateDevice(d.id, { readings: next } as any);
    toastMsg.saved('قرائت');
  };

  useFab(active && devices.length > 0 ? { label: 'افزودن دستگاه', onClick: openNew } : null);






    const save = (formData: F): string | void => {
    const data = {
      name: formData.name.trim(),
      code: '',
      capacity: null,
      capacityByBird: formData.capacityByBird,
      mode: formData.mode,
      status: formData.status,
      temp: num(formData.temp),
      humidity: num(formData.humidity),
      purchasedAt: formData.purchasedAt.trim(),
      price: num(formData.price),
      warranty: int(formData.warranty),
      racks: int(formData.racks),
      trays: int(formData.trays),
      fans: int(formData.fans),
      tempSensors: int(formData.tempSensors),
      humiditySensors: int(formData.humiditySensors),
      motorPower: num(formData.motorPower),
      extraCost: num(formData.extraCost),
      estCurrent: num(formData.estCurrent),
      co2Current: num(formData.co2Current),
      o2Current: num(formData.o2Current),
      turningCurrent: (formData.turningCurrent as 'on' | 'off' | 'auto') || 'auto',
      maintenanceLogs: [],
      equipmentId: '',
      notes: formData.notes.trim(),
    };
    if (formData.id) {
      updateDevice(formData.id, data);
      toastMsg.saved(formData.name || 'دستگاه');
    } else {
      addDevice(data);
      toastMsg.added(data.name, 'دستگاه');
    }
    setForm(empty);
    setOpen(false);
  };

  const undoDeleteDevice = () => {
    if (!undoDevice) return;
    try {
      const arr: any[] = Array.isArray(undoDevice.device) ? undoDevice.device : [undoDevice.device];
      for (const d of arr) addDevice(d);
      toastMsg.restoredBulk(arr.length, 'دستگاه')
    } catch {
      toastMsg.error('بازگردانی ناموفق بود')
    }
    setUndoDevice(null);
  };

    const addMaintenance = (deviceId: string, data: { date: string; type: string; cost: string; description: string }): void => {
    const dev = devices.find(d => d.id === deviceId);
    if (!dev) return;
    const log = {
      id: Date.now().toString(),
      date: data.date,
      type: data.type.trim(),
      cost: parseFloat(toEn(data.cost).replace('٫', '.')) || null,
      description: data.description.trim(),
    };
    const logs = [...((dev as any).maintenanceLogs || []), log];
    updateDevice(deviceId, { maintenanceLogs: logs } as any);
    setMaintForm({ date: '', type: '', cost: '', description: '' });
    setMaintDeviceId(null);
    toastMsg.success('تعمیر ثبت شد');
  };

  const removeMaintenance = async (deviceId: string, logId: string) => {
    const dev = devices.find(d => d.id === deviceId);
    if (!dev) return;
    if (!await showConfirmAsync(t('action_confirm'), 'حذف این رکورد تعمیر؟', { danger: true })) return;
    const logs = ((dev as any).maintenanceLogs || []).filter((l: any) => l.id !== logId);
    updateDevice(deviceId, { maintenanceLogs: logs } as any);
  };
  const warrantyForm = warrantyInfo(form.purchasedAt, parseInt(toEn(form.warranty)) || null);

  // ─── Multi-Select ───
  // فیلتر/مرتب
  const config = useMemo(() => getIncDevicesConfig(), []);
  const { filtered: list, filters, setFilter, clearFilter, sort, setSort, toggleSort,
          resetAll, hasActiveFilters, total, count } = useFilterSort<Device>({
    items: devices,
    filters: config.filterDefs,
    sorts: config.sortDefs,
    persistKey: config.persistKey,
    initialSort: config.initialSort,
  });

  const ms = useMultiSelect({
    items: list,
    getId: (d: any) => d.id,
    onDelete: async (ids: string[]) => {
      const ok = await showConfirmAsync(t('action_bulk_delete'), fmt.count(ids.length) + ' دستگاه حذف شوند؟', { danger: true });
      if (!ok) return;
      const backups: any[] = [];
      for (const id of ids) {
        const it = devices.find(d => d.id === id);
        if (!it) continue;
        backups.push(it);
        try { deleteDevice(id); } catch {}
      }
      if (backups.length > 0) {
        setUndoDevice({ device: backups });
        setTimeout(() => setUndoDevice((cur: any) => cur && Array.isArray(cur.device) && cur.device.length === backups.length ? null : cur), 8000);
      }
      toastMsg.deletedBulk(backups.length, 'دستگاه')
    },
  });

  useEffect(() => {
    if (ms.selectionMode) setExpandedId(null);
  }, [ms.selectionMode]);

  return (
    <PageContainer>
      {undoDevice && (
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '10px 14px', marginBottom: 8,
          background: 'var(--warn-soft, var(--input-bg))',
          border: '1px solid var(--warn)',
          borderRadius: 'var(--r-md)',
          fontSize: 'var(--fs-sm)',
        }}>
          <span>دستگاه «{undoDevice.device.name}» حذف شد</span>
          <button type="button" onClick={undoDeleteDevice} style={{
            background: 'none', border: 'none',
            color: 'var(--warn)', fontWeight: 700, cursor: 'pointer',
            fontFamily: 'inherit', fontSize: 'var(--fs-sm)', padding: '4px 10px',
          }}>{t('action_restore')}</button>
        </div>
      )}
      <HelpBanner
        id="inc-devices-intro"
        icon="incubator"
        title="راهنمای دستگاه‌های جوجه‌کشی"
        description="دستگاه‌های ستر (انکوباسیون) و هچر را با ظرفیت، مشخصات و وضعیت کاری ثبت کنید تا برنامه‌ریزی چیدمان تخم و هچ دقیق انجام شود."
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

      {devices.length > 0 && (
        <div style={{ fontSize: 'var(--fs-base)', color: 'var(--text)', fontWeight: 700, padding: '0 4px' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><OptionIcon icon="equipment" size={UI_TOKENS.icon.sectionHeader} moduleId="inc" /> {fmt.count(devices.length)} دستگاه</span>
        </div>
      )}
      {list.length === 0 ? (
        <Empty icon={<OptionIcon icon="incubator" size={UI_TOKENS.icon.heroEmpty} moduleId="inc" />}
          title="هنوز دستگاهی نساخته‌اید" desc="اولین دستگاه جوجه‌کشی خود را اضافه کنید."
          action={<Btn variant="primary" onClick={openNew}>+ افزودن دستگاه</Btn>} />
      ) : (
        <>
          {list.map((d, i) => (
                <DeviceCard
                  key={d.id}
                  d={d}
                  index={i}
                  stats={deviceStats[d.id] || { totalEggs: 0, activeCount: 0 }}
                  isOpen={!ms.selectionMode && expandedId === d.id}
                  onToggle={() => setExpandedId(!ms.selectionMode && expandedId === d.id ? null : d.id)}
                  ms={ms}
                  chartMetric={chartMetric}
                  setChartMetric={setChartMetric}
                  onEdit={() => openEdit(d)}
                  onDelete={() => {
                    if (!d.id) return;
                    const dev = devices.find(x => x.id === d.id);
                    if (dev) {
                      setUndoDevice({ device: dev });
                      setTimeout(() => setUndoDevice(cur => cur && cur.device.id === dev.id ? null : cur), 6000);
                    }
                    deleteDevice(d.id);
                    toastMsg.deleted('دستگاه');
                  }}
                  onRecordReading={() => recordReading(d)}
                  onRemoveMaintenance={(logId) => removeMaintenance(d.id, logId)}
                  onAddMaintenance={() => {
                    setMaintDeviceId(d.id);
                    setMaintForm({ date: '', type: '', cost: '', description: '' });
                  }}
                />
              ))}
          
        </>
      )}

      <MultiSelectBar ms={ms} deleteLabel={t('action_delete')} />

      {ms.selectionMode && <div style={{ height: 90 }} />}

      <DeviceFormModal
        open={open}
        onClose={() => setOpen(false)}
        initialData={form}
        devices={devices}
        birds={birds}
        onSave={save}
      />

      <MaintenanceModal
        open={!!maintDeviceId}
        initialData={maintForm}
        onSave={(d) => maintDeviceId && addMaintenance(maintDeviceId, d)}
        onClose={() => setMaintDeviceId(null)}
      />
    </PageContainer>
  );
}
