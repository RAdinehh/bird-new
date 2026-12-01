import { t } from '../../shr/domain/dictionary';
/**
 * store.ts — Zustand store تخم
 */
import { create } from 'zustand';
import { bus } from '../../cor/events';
import { persist, createJSONStorage } from 'zustand/middleware';
import { zustandHybridStorage } from '../../cor/storage/hybridStorage';
import { v4 as uuid } from 'uuid';
import { useWhs } from '../whs/store';

export type EggType = 'eating' | 'fertile' | 'broken';

export interface EggProduction {
  id: string;
  flockId: string;
  date: string;
  eatingCount: number;
  fertileCount: number;
  totalCount: number;
  brokenCount: number;
  softCount: number;
  dirtyCount: number;
  avgWeight: number | null;
  notes: string;
  sourceType?: 'dlg' | 'manual' | 'inc' | 'unknown';
  sourceLogId?: string;
  eatingMovementId?: string;
  fertileMovementId?: string;
  consumptionMovementId?: string;
  createdAt: string;
}

export type EggDiscardType = 'broken' | 'soft' | 'dirty';
export type EggDiscardReason = 'rotten' | 'broken_handling' | 'expired' | 'contaminated' | 'other';

export interface EggDiscard {
  id: string;
  date: string;
  type: EggDiscardType;
  count: number;
  reason: EggDiscardReason;
  notes: string;
  createdAt: string;
}

export interface EggStock {
  eating: number;
  fertile: number;
  broken: number;
}

export interface EggSale {
  id: string;
  date: string;
  type: EggType;
  count: number;
  unit: 'piece' | 'shikan' | 'box' | 'carton';
  unitPrice: number;
  totalPrice: number;
  customerId: string;
  paymentType: 'cash' | 'card' | 'debt';
  notes: string;
  /** 🆕 شناسه فاکتور مبدأ (tra) */
  sourceInvoiceId?: string;
  createdAt: string;
}

interface State {
  productions: EggProduction[];
  sales: EggSale[];
  discards: EggDiscard[];
  packShikan: number;
  packBox: number;
  packCarton: number;
  addProduction: (p: Omit<EggProduction, 'id' | 'createdAt'>) => string;
  findByLogId: (logId: string) => EggProduction | undefined;
  updateProduction: (id: string, patch: Partial<EggProduction>) => void;
  deleteProduction: (id: string) => void;
  addSale: (s: Omit<EggSale, 'id' | 'createdAt'>) => void;
  deleteSale: (id: string) => void;
  addDiscard: (d: Omit<EggDiscard, 'id' | 'createdAt'>) => string;
  deleteDiscard: (id: string) => void;
  /** 🆕 وضعیت لود داده‌ها از IndexedDB */
  isLoading: boolean;
}


const now = () => new Date().toISOString();

export const useEgg = create<State>()(
  persist(
    (set, get) => ({
      isLoading: true,
      productions: [],
      sales: [],
      discards: [],
      packShikan: 0,
      packBox: 0,
      packCarton: 0,

      addProduction: (p) => {
        const id = uuid();
        const newProd: any = { ...p, eatingMovementId: '', fertileMovementId: '', consumptionMovementId: '', id, createdAt: now() };
        const prevProds = get().productions;
        const prevWhsItems = useWhs.getState().items;
        const prevWhsMovs = useWhs.getState().movements;
        set({ productions: [...prevProds, newProd] });
        try {
          bus.emitSync('egg:production:created', { prodId: id, production: newProd }, { source: 'egg' });
        } catch (e) {
          set({ productions: prevProds });
          useWhs.setState({ items: prevWhsItems, movements: prevWhsMovs });
          throw e;
        }
        return newProd.id;
      },
      findByLogId: (logId) => get().productions.find(x => x.sourceLogId === logId),
      updateProduction: (id, patch) => {
        const prev = get().productions.find(x => x.id === id);
        if (!prev) return;
        const merged: any = { ...prev, ...patch };
        const prevProds = get().productions;
        const prevWhsItems = useWhs.getState().items;
        const prevWhsMovs = useWhs.getState().movements;
        set({ productions: get().productions.map(x => x.id === id ? merged : x) });
        try {
          bus.emitSync('egg:production:updated', { prodId: id, production: merged, prevProduction: prev }, { source: 'egg' });
        } catch (e) {
          set({ productions: prevProds });
          useWhs.setState({ items: prevWhsItems, movements: prevWhsMovs });
          throw e;
        }
      },
      deleteProduction: (id) => {
        const prev = get().productions.find(x => x.id === id);
        if (!prev) return;
        const prevProds = get().productions;
        const prevWhsItems = useWhs.getState().items;
        const prevWhsMovs = useWhs.getState().movements;
        set({ productions: get().productions.filter(x => x.id !== id) });
        try {
          bus.emitSync('egg:production:deleted', { prodId: id, production: prev }, { source: 'egg' });
        } catch (e) {
          set({ productions: prevProds });
          useWhs.setState({ items: prevWhsItems, movements: prevWhsMovs });
          throw e;
        }
      },

      addSale: (s) => set({ sales: [...get().sales, { ...s, id: uuid(), createdAt: now() }] }),
      deleteSale: (id) => set({ sales: get().sales.filter(x => x.id !== id) }),
      addDiscard: (d) => {
        const id = uuid();
        set({ discards: [...get().discards, { ...d, id, createdAt: now() }] });
        return id;
      },
      deleteDiscard: (id) => set({ discards: get().discards.filter(x => x.id !== id) })
    }),
    {
      name: 'pm-egg',
      storage: createJSONStorage(() => zustandHybridStorage),
      partialize: (state) => {
        const { isLoading, ...rest } = state;
        return rest as any;
      },
      onRehydrateStorage: () => {
        return (state, error) => {
          if (error) {
            console.error('[egg] Hydration failed:', error);
          }
          useEgg.setState({ isLoading: false });
        };
      },
      version: 3,
      migrate: (persisted: any, version: number) => {
        if (version < 2 && persisted?.productions) {
          persisted.productions = persisted.productions.map((p: any) => ({
            ...p,
            sourceType: p.sourceType ?? (p.sourceLogId ? 'dlg' : 'unknown'),
          }));
        }
        if (version < 3 && persisted) {
          persisted.discards = persisted.discards ?? [];
        }
        return persisted;
      },
    }
  )
);

export const EGG_TYPE_LABEL: Record<EggType, string> = {
  eating: 'خوراکی',
  fertile: 'نطفه‌دار',
  broken: 'شکسته'
};

export const UNIT_LABEL: Record<string, string> = {
  piece: t('unit_pcs'),
  shikan: 'شانه (۳۰ عدد)',
  box: 'جعبه (۱۰ عدد)',
  carton: 'کارتن (۳۶۰ عدد)'
};

export const PAYMENT_LABEL: Record<string, string> = {
  cash: t('pay_cash'),
  card: 'کارت',
  debt: 'نسیه'
};

/** محاسبه‌ی تعداد سالم */
export function healthyCount(p: EggProduction): number {
  return Math.max(0, (p.totalCount || 0) - (p.brokenCount || 0) - (p.softCount || 0) - (p.dirtyCount || 0));
}

/** نرخ تخم‌گذاری Hen-Day — درصد */
export function henDayRate(p: EggProduction, flockCount: number): number {
  if (flockCount <= 0) return 0;
  return Math.round((healthyCount(p) / flockCount) * 10000) / 100;
}

/** درصد شکسته */
export function brokenRate(p: EggProduction): number {
  // totalCount شامل همه‌ی تخم‌ها (سالم + شکسته + نرم + کثیف) است
  const total = p.totalCount || 0;
  if (total === 0) return 0;
  return ((p.brokenCount || 0) / total) * 100;
}

/** محاسبه‌ی موجودی انبار */
export function calcStock(productions: EggProduction[], sales: EggSale[], discards: EggDiscard[] = []): EggStock {
  let eating = 0, fertile = 0, broken = 0;

  // اضافه‌ی تخم‌گذاری
  productions.forEach(p => {
    eating += healthyCount(p);
    broken += (p.brokenCount || 0) + (p.softCount || 0);
  });

  // کم کردن فروش
  sales.forEach(s => {
    const pieces = toPieces(s.count, s.unit);
    if (s.type === 'eating') eating -= pieces;
    else if (s.type === 'fertile') fertile -= pieces;
    else if (s.type === 'broken') broken -= pieces;
  });

  // کم کردن دور ریخت
  discards.forEach(d => {
    if (d.type === 'broken' || d.type === 'soft' || d.type === 'dirty') broken -= d.count;
  });

  return {
    eating: Math.max(0, eating),
    fertile: Math.max(0, fertile),
    broken: Math.max(0, broken)
  };
}

/** تبدیل واحد به تعداد عدد */
export function toPieces(count: number, unit: string): number {
  if (unit === 'piece') return count;
  if (unit === 'shikan') return count * 30;
  if (unit === 'box') return count * 10;
  if (unit === 'carton') return count * 360;
  return count;
}

/** محاسبه‌ی قیمت کل */
export function saleTotal(count: number, unitPrice: number): number {
  return (count || 0) * (unitPrice || 0);
}

/** قیمت تخم بر اساس واحد */
export function pricePerPiece(count: number, unitPrice: number, unit: string): number {
  const pieces = toPieces(count, unit);
  if (pieces === 0) return 0;
  const total = count * unitPrice;
  return total / pieces;
}
