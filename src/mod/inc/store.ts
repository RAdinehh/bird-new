import { t } from '../../shr/domain/dictionary';
/**
 * store.ts — Zustand store ماژول inc (Device, EggEntry, Candling, Hatch)
 */
import { useSet } from '../set/store';
import { getIncubation } from '../set/standards';
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { zustandHybridStorage } from '../../cor/storage/hybridStorage';
import { v4 as uuid } from 'uuid';
import { useFlk } from '../flk/store';
import { useBrd } from '../brd/store';
import { parse as parseJ, addDays as addDaysJ, format as formatJ, differenceInDays as diffDaysJ, startOfDay } from 'date-fns-jalali';
import { toEn } from '../../shr/utils/fa';
import { showToast } from '../../cor/store/toast';

/* ============ انواع ============ */
export type DeviceMode = 'setter' | 'hatcher' | 'setter+hatcher';
export type DeviceStatus = 'active' | 'idle' | 'maintenance' | 'broken';
export type DealType = 'own' | 'purchase' | 'partnership' | 'rent' | 'consignment';
export type DealStatus = 'active' | 'withdrawn';
export type EntryStatus = 'incubating' | 'candled' | 'locked' | 'hatched' | 'done' | 'failed';

export interface MaintenanceLog {
  id: string;
  date: string;
  type: string;
  cost: number | null;
  description: string;
}

export interface DeviceCapacity {
  birdName: string;
  birdId?: string;
  standardKey?: string;
  capacity: number | null;
  setterTemp?: number;
  setterHumidity?: number;
  hatcherTemp?: number;
  hatcherHumidity?: number;
  totalDays?: number;
  lockdownDay?: number;
}

export interface DeviceReading {
  id: string;
  /** تاریخ شمسی */
  date: string;
  temp?: number | null;
  humidity?: number | null;
  est?: number | null;
  co2?: number | null;
  o2?: number | null;
}

export interface Device {
  id: string; name: string;
  code: string;                    // deprecated
  capacity: number | null;         // deprecated — برای سازگاری
  capacityByBird: DeviceCapacity[];
  mode: DeviceMode;
  status: DeviceStatus;
  temp: number | null;
  humidity: number | null;
  purchasedAt: string; price: number | null;
  warranty: number | null;
  racks: number | null;
  trays: number | null;
  fans: number | null;
  tempSensors: number | null;
  humiditySensors: number | null;
  motorPower: number | null;
  /** 🆕 دمای پوسته تخم (EST) فعلی — °C */
  estCurrent?: number | null;
  /** 🆕 CO₂ فعلی — ٪ */
  co2Current?: number | null;
  /** 🆕 O₂ فعلی — ٪ */
  o2Current?: number | null;
  /** 🆕 وضعیت چرخش فعلی — on/off/auto */
  turningCurrent?: 'on' | 'off' | 'auto';
  /** 🆕 سری زمانی قرائت‌ها (برای نمودار روند) */
  readings?: DeviceReading[];
  extraCost: number | null;
  maintenanceLogs: MaintenanceLog[];
  equipmentId: string;
  notes: string;
  createdAt: string; updatedAt: string;
}

export interface HatchGroup {
  id: string; name: string;
  targetHatchDate: string; // تاریخ هچ هدف
  notes: string;
  createdAt: string; updatedAt: string;
}

export interface EggEntry {
  id: string;
  deviceId: string;
  hatchGroupId: string;
  birdId: string; breedId: string;
  count: number | null;
  entryDate: string;   // تاریخ ورود به دستگاه
  expectedHatchDate: string; // محاسبه‌شده
  source: string;      // own | purchase | partnership
  dealType: DealType;
  dealStatus: DealStatus;
  dealWithdrawnAt: string;
  dealWithdrawnReason: string;
  dealData: Record<string, any>;
  trayNumbers: string;
  unitPrice: number | null;
  totalPrice: number | null;
  shippingCost: number | null;
  status: EntryStatus;
  generatedInvoiceId: string;
  /** @deprecated — inc دیگر production نمی‌سازد (A3). برای backward compat نگه‌داری می‌شود. */
  generatedProductionId?: string;
  notes: string;
  /** 🆕 وزن نمونه اولیه تخم (گرم) — برای محاسبه کاهش وزن */
  sampleWeightInitial?: number | null;
  /** 🆕 وزن نمونه فعلی تخم (گرم) */
  sampleWeightCurrent?: number | null;
  createdAt: string; updatedAt: string;
  sourceInvoiceId?: string;
  nonIncubableCount?: number | null;
  /** 🆕 تعداد تخم شکسته در فاکتور خرید */
  brokenEggCount?: number | null;
}

export interface Candling {
  id: string;
  eggEntryId: string;
  stage: number;
  date: string;
  alive: number | null;
  infertile: number | null;
  dead: number | null;
  deadEarly?: number | null;
  deadMid?: number | null;
  deadLate?: number | null;
  broken: number | null;
  infertileReason: string;
  deadReason: string;
  notes: string;
  createdAt: string;
}

export interface HatchResult {
  id: string;
  eggEntryId: string;
  date: string;
  hatched: number | null;
  unhatched: number | null;
  deadInShell: number | null;
  pipped: number | null;
  other: number | null;
  gradeA: number | null;
  gradeB: number | null;
  maleCount: number | null;
  femaleCount: number | null;
  unknownCount: number | null;
  avgWeight: number | null;
  generatedFlockId: string;
  generatedInvoiceId: string;
  notes: string;
  createdAt: string;
}

/* ============ Store ============ */
interface State {
  devices: Device[];
  hatchGroups: HatchGroup[];
  eggEntries: EggEntry[];
  candlings: Candling[];
  hatches: HatchResult[];

  addDevice: (d: Omit<Device, 'id'|'createdAt'|'updatedAt'>) => void;
  updateDevice: (id: string, patch: Partial<Device>) => void;
  deleteDevice: (id: string) => void;

  addGroup: (g: Omit<HatchGroup, 'id'|'createdAt'|'updatedAt'>) => void;
  updateGroup: (id: string, patch: Partial<HatchGroup>) => void;
  deleteGroup: (id: string) => void;

  addEntry: (e: Omit<EggEntry, 'id'|'createdAt'|'updatedAt'>) => string;
  updateEntry: (id: string, patch: Partial<EggEntry>) => void;
  deleteEntry: (id: string) => void;

  addCandling: (c: Omit<Candling, 'id'|'createdAt'>) => void;
  updateCandling: (id: string, patch: Partial<Candling>) => void;
  deleteCandling: (id: string) => void;

  addHatch: (h: Omit<HatchResult, 'id'|'createdAt'>) => void;
  updateHatch: (id: string, patch: Partial<HatchResult>) => void;
  deleteHatch: (id: string) => void;

  /** 🆕 وضعیت لود داده‌ها از IndexedDB */
  isLoading: boolean;
}

const now = () => new Date().toISOString();

export const useInc = create<State>()(
  persist(
    (set, get) => ({
      isLoading: true,
      devices: [], hatchGroups: [], eggEntries: [], candlings: [], hatches: [],

      addDevice: (d) => set({ devices: [...get().devices, {...d, id: uuid(), createdAt: now(), updatedAt: now()}] }),
      updateDevice: (id, patch) => set({ devices: get().devices.map(x => x.id === id ? {...x, ...patch, updatedAt: now()} : x) }),
      deleteDevice: (id) => set({
        devices: get().devices.filter(x => x.id !== id),
        eggEntries: get().eggEntries.filter(x => x.deviceId !== id)
      }),

      addGroup: (g) => set({ hatchGroups: [...get().hatchGroups, {...g, id: uuid(), createdAt: now(), updatedAt: now()}] }),
      updateGroup: (id, patch) => set({ hatchGroups: get().hatchGroups.map(x => x.id === id ? {...x, ...patch, updatedAt: now()} : x) }),
      deleteGroup: (id) => set({ hatchGroups: get().hatchGroups.filter(x => x.id !== id) }),

      addEntry: (e) => {
        const id = uuid();
        set({ eggEntries: [...get().eggEntries, {...e, id, createdAt: now(), updatedAt: now()}] });
        return id;
      },
      updateEntry: (id, patch) => set({ eggEntries: get().eggEntries.map(x => x.id === id ? {...x, ...patch, updatedAt: now()} : x) }),
      deleteEntry: (id) => set({
        eggEntries: get().eggEntries.filter(x => x.id !== id),
        candlings: get().candlings.filter(x => x.eggEntryId !== id),
        hatches: get().hatches.filter(x => x.eggEntryId !== id)
      }),

      addCandling: (c) => set({ candlings: [...get().candlings, {...c, id: uuid(), createdAt: now()}] }),
      updateCandling: (id, patch) => set({ candlings: get().candlings.map(x => x.id === id ? {...x, ...patch} : x) }),
      deleteCandling: (id) => set({ candlings: get().candlings.filter(x => x.id !== id) }),

      addHatch: (h) => {
        const __prevHatches = get().hatches;
        const __prevFlks = useFlk.getState().flocks;
        const __prevGroups = useFlk.getState().groups;
        const __prevGroupMembers = useFlk.getState().groupMembers;
        const __prevConsumptionEvents = useFlk.getState().consumptionEvents;
        try {
        const id = uuid();
        const newHatch: any = { ...h, id, createdAt: now() };

        // 🆕 فیکس ۶: ایجاد گله خودکار از هچ
        if (newHatch.hatched && newHatch.hatched > 0 && !newHatch.generatedFlockId) {
          try {
            const entry = get().eggEntries.find((e: any) => e.id === newHatch.eggEntryId);
            if (entry) {
              const flkStore = useFlk.getState();
              const brdStore = useBrd.getState();
              const breed = brdStore.breeds.find((b: any) => b.id === entry.breedId);
              const bird = brdStore.birds.find((b: any) => b.id === entry.birdId);

              const hasGender = ((newHatch.maleCount || 0) + (newHatch.femaleCount || 0) + (newHatch.unknownCount || 0)) > 0;
              const inferredType: 'layer' | 'broiler' | 'breeder' = 'broiler';

              const flockId = flkStore.add({
                name: `گله از هچ ${newHatch.date}${breed?.name ? ' — ' + breed.name : (bird?.name ? ' — ' + bird.name : '')}`,
                type: inferredType,
                birdId: entry.birdId || '',
                breedId: entry.breedId || '',
                hallId: '',
                zoneId: '',
                initialCount: newHatch.hatched,
                currentCount: newHatch.hatched,
                maleCount: hasGender ? (newHatch.maleCount ?? null) : null,
                femaleCount: hasGender ? (newHatch.femaleCount ?? null) : null,
                unknownCount: hasGender ? (newHatch.unknownCount ?? null) : newHatch.hatched,
                layingStartDay: 0,
                endOfCycleDay: null,
                vaccineScheduleId: '',
                hatchDate: newHatch.date,
                purchaseDate: newHatch.date,
                startDate: newHatch.date,
                source: 'hatch',
                dealType: 'own',
                purchasePrice: 0,
                deliveryCost: 0,
                otherCosts: 0,
                status: 'active',
                notes: `از هچ ${newHatch.date}`,
                chickWeight: newHatch.avgWeight ?? null,
              } as any);

              newHatch.generatedFlockId = flockId;
            }
          } catch (e) { console.error('[addHatch] auto flock failed:', e); throw e; }
        }

        set({ hatches: [...get().hatches, newHatch] });
              } catch (__err) {
          set({ hatches: __prevHatches });
          useFlk.setState({
            flocks: __prevFlks, groups: __prevGroups,
            groupMembers: __prevGroupMembers, consumptionEvents: __prevConsumptionEvents,
          });
          showToast('خطا در ثبت هچ — همه تغییرات لغو شد', 'error');
          throw __err;
        }
      },
      updateHatch: (id, patch) => set({ hatches: get().hatches.map(x => x.id === id ? {...x, ...patch} : x) }),
      deleteHatch: (id) => {
        const __prevHatchesD = get().hatches;
        const __prevFlksD = useFlk.getState().flocks;
        const __prevGroupsD = useFlk.getState().groups;
        const __prevGroupMembersD = useFlk.getState().groupMembers;
        const __prevConsumptionEventsD = useFlk.getState().consumptionEvents;
        try {
        const h = get().hatches.find(x => x.id === id);
        // 🆕 فیکس ۶: حذف گله متصل به هچ
        if (h && (h as any).generatedFlockId) {
          try {
            useFlk.getState().remove((h as any).generatedFlockId);
          } catch (e) { console.error('[deleteHatch] flock cleanup failed:', e); throw e; }
        }
        if (h?.generatedFlockId) {
          showToast('این هچ قبلاً گله ساخته — ابتدا گله را حذف کنید', 'error');
          return;
        }
        set({ hatches: get().hatches.filter(x => x.id !== id) });
              } catch (__err) {
          set({ hatches: __prevHatchesD });
          useFlk.setState({
            flocks: __prevFlksD, groups: __prevGroupsD,
            groupMembers: __prevGroupMembersD, consumptionEvents: __prevConsumptionEventsD,
          });
          showToast('خطا در حذف هچ — همه تغییرات لغو شد', 'error');
          throw __err;
        }
      }
    }),
    {
      name: 'pm-inc',
      storage: createJSONStorage(() => zustandHybridStorage),
      partialize: (state) => {
        const { isLoading, ...rest } = state;
        return rest as any;
      },
      onRehydrateStorage: () => {
        return (state, error) => {
          if (error) {
            console.error('[inc] Hydration failed:', error);
          }
          useInc.setState({ isLoading: false });
        };
      }
    }
  )
);

/* ============ برچسب‌ها ============ */
export const DEVICE_MODE_LABEL: Record<DeviceMode, string> = {
  'setter': 'Setter',
  'hatcher': 'Hatcher',
  'setter+hatcher': 'Setter + Hatcher'
};

export const DEVICE_STATUS_LABEL: Record<DeviceStatus, string> = {
  active: t('status_active'), idle: 'خاموش', maintenance: 'تعمیر', broken: 'خراب'
};

export const DEAL_LABEL: Record<DealType, string> = {
  own: 'گله خودم',
  purchase: 'خریداری',
  partnership: 'شراکتی',
  rent: t('deal_rental'),
  consignment: t('deal_consignment')
};

export const ENTRY_STATUS_LABEL: Record<EntryStatus, string> = {
  incubating: 'در دستگاه',
  candled: 'کندلینگ‌شده',
  locked: 'Lock-down',
  hatched: 'هچ‌شده',
  done: 'تمام‌شده',
  failed: 'ناموفق'};

/* ============ محاسبات ============ */
export function jalaliToDate(s: string): Date | null {
  if (!s) return null;
  try {
    const d = parseJ(toEn(s), 'yyyy/MM/dd', new Date());
    return isNaN(d.getTime()) ? null : d;
  } catch { return null; }
}

export function daysAgo(s: string): number {
  const d = jalaliToDate(s);
  if (!d) return 0;
  const days = diffDaysJ(startOfDay(new Date()), startOfDay(d));
  return Math.max(1, days + 1);  // روز اول انکوباسیون = ۱
}

export function addDaysJalali(s: string, days: number): string {
  const d = jalaliToDate(s);
  if (!d) return '';
  return formatJ(addDaysJ(d, days), 'yyyy/MM/dd');
}

/** روزهای باقی‌مانده تا هچ */
export function daysToHatch(hatchDate: string): number {
  const d = jalaliToDate(hatchDate);
  if (!d) return 0;
  return diffDaysJ(startOfDay(d), startOfDay(new Date()));
}

/** Lock-down شده؟ (روز ۱۸ به بعد) */
export function isLockdown(entry: EggEntry): boolean {
  const age = daysAgo(entry.entryDate);
  return age >= 18;
}

/** پنجره هچ باز است؟ (۲ روز قبل از هچ) */
export function isHatchWindow(entry: EggEntry): boolean {
  const days = daysToHatch(entry.expectedHatchDate);
  return days <= 2 && days >= -1;
}

/** طول دوره بر اساس پرنده (پیش‌فرض ۲۱ روز برای مرغ) */

export function incubationDays(birdName: string): number {
  try {
    const custom = (useSet.getState() as any).customStandards || {};
    const inc = getIncubation(birdName, { customStandards: custom });
    if (inc) return inc.totalDays;
  } catch { /* silent */ }
  return _fallbackDays(birdName);
}

function _fallbackDays(birdName: string): number {
  const n = (birdName || '').toLowerCase();
  if (n.includes(t('turkey'))) return 28;
  if (n.includes(t('duck'))) return 28;
  if (n.includes(t('goose'))) return 30;
  if (n.includes(t('quail'))) return 18;
  if (n.includes('قرقاول')) return 24;
  if (n.includes(t('pigeon'))) return 17;
  return 21;
}

/** نسخه pure — از آرایه profiles داده‌شده استفاده می‌کنه (برای useMemo) */
export function daysFromProfiles(birdName: string, _profiles?: any[]): number {
  return incubationDays(birdName);
}

/** محاسبه‌ی نرخ هچ */
export function hatchRate(hatched: number, total: number): number {
  if (!total) return 0;
  return (hatched / total) * 100;
}

/** محاسبه‌ی هزینه‌ی هر جوجه */
export function costPerChick(totalCost: number, hatched: number): number {
  if (!hatched) return 0;
  return totalCost / hatched;
}


/** پر کردن اتوماتیک از پروفایل انکوباسیون بر اساس نام پرنده */
export function fillCapacityFromProfile(birdName: string): Partial<DeviceCapacity> | null {
  try {
    const custom = (useSet.getState() as any).customStandards || {};
    const inc = getIncubation(birdName, { customStandards: custom });
    if (!inc) return null;
    return {
      setterTemp: inc.setterTemp,
      setterHumidity: inc.setterHumidity,
      hatcherTemp: inc.hatcherTemp,
      hatcherHumidity: inc.hatcherHumidity,
      totalDays: inc.totalDays,
      lockdownDay: inc.lockdownDay,
    };
  } catch { return null; }
}

export async function archiveIncBatches(entryIds: string[]): Promise<number> {
  if (!entryIds.length) return 0;
  const idSet = new Set(entryIds);
  const st = useInc.getState();
  const toArc = (st.eggEntries || []).filter(e => idSet.has(e.id));
  if (!toArc.length) return 0;

  const { ARCHIVE_STORES, putArchiveRecord } = await import('../../cor/storage/historyArchive');

  for (const entry of toArc) {
    await putArchiveRecord({
      id: entry.id,
      flockId: entry.deviceId || entry.hatchGroupId || entry.id,
      date: entry.expectedHatchDate || entry.entryDate || entry.createdAt,
      archivedAt: Date.now(),
      reason: 'manual' as const,
      log: entry as any,
    });
  }

  useInc.setState({
    eggEntries: (st.eggEntries || []).filter(e => !idSet.has(e.id)),
  });
  return toArc.length;
}

export async function restoreIncBatches(entryIds: string[]): Promise<number> {
  if (!entryIds.length) return 0;
  const { ARCHIVE_STORES, getArchived, purgeArchiveIds } = await import('../../cor/storage/historyArchive');
  const restored: EggEntry[] = [];
  const restoredIds: string[] = [];

  for (const id of entryIds) {
    const rec = await getArchived(id, ARCHIVE_STORES.inc) as { log?: EggEntry } | null;
    if (rec?.log) {
      restored.push(rec.log);
      restoredIds.push(id);
    }
  }
  if (!restored.length) return 0;

  const st = useInc.getState();
  const existing = new Set((st.eggEntries || []).map(e => e.id));
  useInc.setState({
    eggEntries: [...(st.eggEntries || []), ...restored.filter(e => !existing.has(e.id))],
  });
  await purgeArchiveIds(restoredIds, ARCHIVE_STORES.inc);
  return restored.length;
}
