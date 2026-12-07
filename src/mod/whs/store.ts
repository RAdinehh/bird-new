import { t } from '../../shr/domain/dictionary';
import { create } from 'zustand';
import { parse as parseJ, differenceInCalendarDays as diffCalDays, startOfDay } from 'date-fns-jalali';
import { persist, createJSONStorage } from 'zustand/middleware';
import { zustandHybridStorage } from '../../cor/storage/hybridStorage';
import { v4 as uuid } from 'uuid';
import { validate } from '../../shr/validation/helpers';
import { createItemSchema, createMovementSchema } from '../../shr/validation/rules/whs';
import { getBaseUnit } from '../../shr/units/uom';
import { bus } from '../../cor/events';
export type ItemCategory = 'feed' | 'medicine' | 'vaccine' | 'herbal' | 'equipment' | 'consumable' | 'egg' | 'manure' | 'broken';
export type ItemUnit = 'kg' | 'g' | 'L' | 'l' | 'ml' | 'pcs' | 'vial' | 'pack' | 'ton' | 'bag' | 'dose';
export type MovementType = 'in' | 'out' | 'adjust';
export type MovementReason = 'purchase' | 'consumption' | 'sale' | 'gift' | 'loss' | 'adjustment' | 'return' | 'production';
export interface Item {
    id: string;
    name: string;
    category: ItemCategory;
    /** زیردسته تخصصی (مطابق CATEGORY_SPEC) */
    subCategory?: string;
    icon?: string;
    feedType?: string;
    brand?: string;
    protein?: number | null;
    energy?: number | null;
    fat?: number | null;
    fiber?: number | null;
    calcium?: number | null;
    phosphorus?: number | null;
    methionine?: number | null;
    lysine?: number | null;
    unit: ItemUnit;
    /** 🆕 واحدهای فرعی اختصاصی (مثلاً کیسه ۱۰ کیلویی برای یک آیتم خاص) */
    subUnits?: {
        name: string;
        factor: number;
    }[];
    minStock: number;
    currentStock: number;
    lastPrice: number;
    /** میانگین موزون قیمت (fallback: lastPrice) */
    avgPrice?: number;
    supplierId: string;
    expireDate: string;
    withdrawalDays: number | null; // فقط برای دارو
    /** کد منبع برای شماره بچ خودکار (مثلاً ND برای نیوکاسل) */
    sourceCode?: string;
    storage: string; // fridge | freezer | room
    notes: string;
    // ─── فیلدهای تجهیزات (اختیاری) ───
    purchaseDate?: string; // تاریخ خرید
    purchasePrice?: number; // قیمت خرید کل
    hallId?: string; // سالن محل استقرار
    equipmentStatus?: string; // active | repair | scrapped
    warrantyUntil?: string; // گارانتی تا
    // ─── فیلدهای دارو/واکسن ───
    usageType?: string; // deprecated
    usageTypes?: string[]; // آرایه
    archived?: boolean; // آرشیو شده (از لیست پنهان، تاریخچه حفظ)
    productionDate?: string; // تاریخ تولید
    dosePerBird?: number; // دوز مصرفی هر پرنده
    dosePerLiter?: number | null; // دوز در هر لیتر آب (آشامیدنی)
    dosePerKgFeed?: number | null; // دوز در هر کیلوگرم دان (مخلوط با دان)
    /** موجودی اولیه هنگام ایجاد — پایه راستی‌آزمایی */
    initialStock?: number;
    /** قیمت موجودی اولیه (برای میانگین موزون) */
    initialPrice?: number;
    /** 🆕 Phase G-1: موجودی جاری به تفکیک موقعیت */
    stockByLocation?: Record<string, number>;
    /** 🆕 Phase G-1: موجودی اولیه به تفکیک موقعیت */
    initialStockByLocation?: Record<string, number>;
    createdAt: string;
    updatedAt: string;
}
export interface Movement {
    id: string;
    itemId: string;
    type: MovementType;
    quantity: number;
    unitPrice: number;
    reason: MovementReason;
    date: string;
    partyId: string;
    notes: string;
    createdAt: string;
    /** 🆕 رهگیری: کدوم گله */
    flockId?: string;
    /** 🆕 رهگیری: از کدوم ماژول اومده */
    sourceModule?: 'egg' | 'dlg' | 'tra' | 'inc' | 'fed' | 'manual' | 'deal';
    /** 🆕 رهگیری: ID رکورد مبدأ */
    sourceId?: string;
    /** 🆕 Phase G-1: موقعیت انبار (پیش‌فرض 'stock', برای امانی 'consignment:partyId') */
    locationId?: string;
    /** 🆕 تاریخ انقضا (برای دارو) */
    expiryDate?: string;
    /** 🆕 ردیابی جیره: کدوم جیره */
    formulaId?: string;
    /** 🆕 ردیابی جیره: کدوم نسخهٔ جیره */
    formulaVersion?: number;
    /** شناسه کاربر/عامل ثبت‌کننده (آمادگی چندکاربری) */
    createdBy?: string;
    /** شناسه گروه انتقال بین انبارها (آمادگی چندانباری) */
    transferGroupId?: string;
}
interface State {
    items: Item[];
    movements: Movement[];
    addItem: (i: Omit<Item, 'id' | 'createdAt' | 'updatedAt'>) => string;
    updateItem: (id: string, patch: Partial<Item>) => void;
    deleteItem: (id: string) => void;
    /** آرشیو کالا — از لیست پنهان، حرکات حفظ */
    archiveItem: (id: string) => void;
    /** بازگردانی از آرشیو */
    unarchiveItem: (id: string) => void;
    /** دریافت حرکات انبار مرتبط با یک کالا */
    getItemMovements: (id: string) => Movement[];
    addMovement: (m: Omit<Movement, 'id' | 'createdAt'>) => string;
    deleteMovement: (id: string) => void;
    /** انبارگردانی: تنظیم موجودی روی مقدار شمارش‌شده */
    adjustStockTo: (itemId: string, actualQty: number, opts?: {
        date?: string;
        locationId?: string;
        notes?: string;
        createdBy?: string;
    }) => string;
    archiveMovements: (movementIds: string[]) => Promise<number>;
    restoreMovements: (movementIds: string[]) => Promise<number>;
    /** 🆕 وضعیت لود داده‌ها از IndexedDB */
    isLoading: boolean;
}
/** تولید شماره دسته — B-YYYY-MM-DD-NNN */
const now = () => new Date().toISOString();
/** میانگین موزون قیمت یک قلم (با fallback) */
export function getAvgPrice(item: Item): number {
    return item.avgPrice ?? item.lastPrice ?? 0;
}
/**
 * recalcAvgPrice — بازمحاسبه میانگین موزون از تاریخچه
 * startAvg: میانگین شروع (fallback: lastPrice)
 */
/** مرتب‌سازی زمانی استاندارد حرکات: اول تاریخ سند، سپس زمان ثبت */
export function sortMovementsChrono(movements: Movement[]): Movement[] {
    return [...movements].sort((a, b) => (a.date || '').localeCompare(b.date || '') ||
        (a.createdAt || '').localeCompare(b.createdAt || ''));
}
export function recalcAvgPrice(item: Item, movements: Movement[]): {
    avg: number;
    stock: number;
} {
    let stock = item.initialStock ?? 0;
    let avg = (item.initialPrice && item.initialPrice > 0) ? item.initialPrice : (item.lastPrice || 0);
    const sorted = sortMovementsChrono(movements.filter(m => m.itemId === item.id));
    for (const m of sorted) {
        if (m.type === 'in') {
            if (m.unitPrice > 0) {
                if (stock > 0 && stock + m.quantity > 0) {
                    avg = (stock * avg + m.quantity * m.unitPrice) / (stock + m.quantity);
                }
                else {
                    avg = m.unitPrice;
                }
            }
            stock += m.quantity;
        }
        else if (m.type === 'out') {
            stock -= m.quantity;
        }
        else {
            stock = m.quantity;
        }
    }
    return { avg: Math.round(avg * 100) / 100, stock };
}
/** اعتبارسنجی Item — پرتاب خطا در صورت نامعتبر */
function assertItem(data: any): void {
    const r = validate(createItemSchema({}), data);
    if (!r.ok) {
        const msgs = Object.values(r.errors).join(' • ');
        throw new Error('اعتبارسنجی کالا: ' + msgs);
    }
}
/** اعتبارسنجی Movement */
function assertMovement(data: any): void {
    const r = validate(createMovementSchema({}), data);
    if (!r.ok) {
        const msgs = Object.values(r.errors).join(' • ');
        throw new Error('اعتبارسنجی گردش: ' + msgs);
    }
}
/**
 * recalcStock — محاسبه موجودی از تاریخچه تراکنش‌ها
 * expected = initialStock + Σ(in) − Σ(out) + Σ(adjust net)
 */
export function recalcStock(item: Item, movements: Movement[]): {
    expected: number;
    actual: number;
    drift: number;
    totalIn: number;
    totalOut: number;
    totalAdjust: number;
} {
    const itemMovements = movements.filter(m => m.itemId === item.id);
    let totalIn = 0, totalOut = 0, totalAdjust = 0;
    // برای محاسبه دقیق adjust و تفکیک موقعیت، ترتیب زمانی مهمه
    const sorted = sortMovementsChrono(itemMovements);
    const byLoc: Record<string, number> = {
        ...(item.initialStockByLocation ?? { stock: item.initialStock ?? 0 })
    };
    let running = Object.values(byLoc).reduce((a, b) => a + b, 0);
    for (const m of sorted) {
        const loc = m.locationId || 'stock';
        const curLoc = byLoc[loc] ?? 0;
        if (m.type === 'in') {
            byLoc[loc] = curLoc + m.quantity;
            running += m.quantity;
            totalIn += m.quantity;
        }
        else if (m.type === 'out') {
            byLoc[loc] = curLoc - m.quantity;
            running -= m.quantity;
            totalOut += m.quantity;
        }
        else { // adjust: تنظیم موجودی همان موقعیت روی مقدار جدید
            const delta = m.quantity - curLoc;
            byLoc[loc] = m.quantity;
            totalAdjust += delta;
            running += delta;
        }
    }
    const expected = Math.round(running * 1000) / 1000;
    const actual = Math.round((item.currentStock || 0) * 1000) / 1000;
    const drift = Math.round((actual - expected) * 1000) / 1000;
    return { expected, actual, drift, totalIn, totalOut, totalAdjust };
}
/**
 * 🆕 Phase G-1: recalcStockByLocation — بازمحاسبه موجودی به تفکیک موقعیت از تاریخچه
 */
export function recalcStockByLocation(item: Item, movements: Movement[]): {
    byLoc: Record<string, number>;
    total: number;
} {
    const sorted = sortMovementsChrono(movements.filter(m => m.itemId === item.id));
    const byLoc: Record<string, number> = {
        ...(item.initialStockByLocation ?? { stock: item.initialStock ?? 0 })
    };
    for (const m of sorted) {
        const loc = m.locationId || 'stock';
        const cur = byLoc[loc] ?? 0;
        if (m.type === 'in')
            byLoc[loc] = cur + m.quantity;
        else if (m.type === 'out')
            byLoc[loc] = cur - m.quantity;
        else
            byLoc[loc] = m.quantity;
    }
    const total = Object.values(byLoc).reduce((a, b) => a + b, 0);
    return { byLoc, total };
}
/**
 * 🆕 Phase G-1: getStockAt — موجودی یک قلم در یک موقعیت
 */
export function getStockAt(item: Item, locationId: string = 'stock'): number {
    if (item.stockByLocation)
        return item.stockByLocation[locationId] ?? 0;
    return locationId === 'stock' ? (item.currentStock ?? 0) : 0;
}
/**
 * checkIntegrity — چک همه اقلام برای مغایرت
 */
export function checkIntegrity(items: Item[], movements: Movement[]): Array<{
    item: Item;
    expected: number;
    actual: number;
    drift: number;
}> {
    const drift: Array<{
        item: Item;
        expected: number;
        actual: number;
        drift: number;
    }> = [];
    for (const it of items) {
        const r = recalcStock(it, movements);
        if (Math.abs(r.drift) >= 0.001) {
            drift.push({ item: it, expected: r.expected, actual: r.actual, drift: r.drift });
        }
    }
    return drift;
}
export const useWhs = create<State>()(persist((set, get) => ({
    isLoading: true,
    items: [],
    movements: [],
    addItem: (i) => {
        assertItem(i);
        const id = uuid();
        set({ items: [...get().items, {
                    ...i,
                    id,
                    initialStock: i.currentStock ?? 0,
                    initialPrice: i.initialPrice ?? i.lastPrice ?? 0,
                    avgPrice: i.avgPrice ?? i.lastPrice ?? 0,
                    stockByLocation: i.stockByLocation ?? { stock: i.currentStock ?? 0 },
                    initialStockByLocation: i.initialStockByLocation ?? { stock: i.currentStock ?? 0 },
                    createdAt: now(),
                    updatedAt: now()
                }] });
        return id;
    },
    updateItem: (id, patch) => {
        const current = get().items.find(x => x.id === id);
        if (current)
            assertItem({ ...current, ...patch });
        set({ items: get().items.map(x => x.id === id ? { ...x, ...patch, updatedAt: now() } : x) });
    },
    deleteItem: (id) => set({
        items: get().items.filter(x => x.id !== id)
        // حرکات انبار حفظ می‌شوند — تاریخچه نباید پاک شود
    }),
    archiveItem: (id) => set({
        items: get().items.map(x => x.id === id ? { ...x, archived: true } : x)
    }),
    unarchiveItem: (id) => set({
        items: get().items.map(x => x.id === id ? { ...x, archived: false } : x)
    }),
    getItemMovements: (id) => get().movements.filter(m => m.itemId === id),
    addMovement: (m) => {
        assertMovement(m);
        const item = get().items.find(x => x.id === m.itemId);
        if (item === undefined)
            return '';
        // 🆕 Phase G-1: per-location update
        const loc = m.locationId || 'stock';
        const byLoc = item.stockByLocation ?? { stock: item.currentStock ?? 0 };
        const locStock = byLoc[loc] ?? 0;
        let newLocStock = locStock;
        if (m.type === 'in')
            newLocStock += m.quantity;
        else if (m.type === 'out')
            newLocStock -= m.quantity;
        else
            newLocStock = m.quantity;
        const newByLoc = { ...byLoc, [loc]: newLocStock };
        const newStock = Object.values(newByLoc).reduce((a, b) => a + b, 0);
        // میانگین موزون: فقط برای in با قیمت > 0
        let newAvg = getAvgPrice(item);
        if (m.type === 'in' && m.unitPrice > 0) {
            const stockBefore = item.currentStock;
            const stockAfter = stockBefore + m.quantity;
            if (stockBefore > 0 && stockAfter > 0) {
                newAvg = (stockBefore * newAvg + m.quantity * m.unitPrice) / stockAfter;
            }
            else {
                newAvg = m.unitPrice;
            }
            newAvg = Math.round(newAvg * 100) / 100;
        }
        const newId = uuid();
        const newMove: Movement = { ...m, locationId: loc, id: newId, createdAt: now() };
        const nextMovements = [...get().movements, newMove];
        const isBackdated = get().movements.some(x => x.itemId === m.itemId && (x.date || '') > (m.date || ''));
        let finalByLoc = newByLoc;
        let finalStock = newStock;
        let finalAvg = newAvg;
        if (isBackdated) {
            const recalc = recalcStockByLocation(item, nextMovements);
            finalByLoc = recalc.byLoc;
            finalStock = recalc.total;
            finalAvg = recalcAvgPrice({ ...item, currentStock: finalStock }, nextMovements).avg;
        }
        set({
            movements: nextMovements,
            items: get().items.map(x => x.id === m.itemId ? {
                ...x,
                stockByLocation: finalByLoc,
                currentStock: finalStock,
                lastPrice: m.unitPrice > 0 ? m.unitPrice : x.lastPrice,
                avgPrice: finalAvg,
                updatedAt: now()
            } : x)
        });
        if (m.type === 'in' && m.unitPrice > 0 && m.unitPrice !== item.lastPrice) {
            bus.emit('whs:price:changed', {
                itemId: m.itemId,
                prevPrice: item.lastPrice || 0,
                nextPrice: m.unitPrice,
                avgPrice: finalAvg,
                source: 'whs',
            }, { source: 'whs' });
        }
        if (stockWarning({ ...item, currentStock: finalStock }) === 'critical') {
            bus.emit('whs:stock:critical', {
                itemId: m.itemId,
                currentStock: finalStock,
                minStock: item.minStock,
                source: 'whs',
            }, { source: 'whs' });
        }
        return newId;
    },
    adjustStockTo: (itemId, actualQty, opts) => {
        const today = opts?.date || (() => {
            const parts = new Intl.DateTimeFormat('en-US-u-ca-persian', {
                year: 'numeric',
                month: '2-digit',
                day: '2-digit',
            }).formatToParts(new Date());
            const y = parts.find((p) => p.type === 'year')?.value || '1405';
            const m = parts.find((p) => p.type === 'month')?.value || '01';
            const d = parts.find((p) => p.type === 'day')?.value || '01';
            return `${y}/${m}/${d}`;
        })();
        return get().addMovement({
            itemId,
            type: 'adjust',
            quantity: actualQty,
            unitPrice: 0,
            reason: 'adjustment',
            date: today,
            partyId: '',
            notes: opts?.notes || 'انبارگردانی و اصلاح موجودی',
            locationId: opts?.locationId || 'stock',
            sourceModule: 'manual',
            createdBy: opts?.createdBy,
        });
    },
    deleteMovement: (id) => {
        const mv = get().movements.find(x => x.id === id);
        if (mv === undefined)
            return;
        const item = get().items.find(x => x.id === mv.itemId);
        if (item === undefined)
            return;
        // محاسبه مجدد از تاریخچه بعد از حذف — درست برای همه انواع (in/out/adjust)
        const remaining = get().movements.filter(x => x.id !== id);
        const recalc = recalcStockByLocation(item, remaining);
        const newStock = recalc.total; // soft: اجازه منفی
        const recalcAvg = recalcAvgPrice({ ...item, currentStock: newStock }, remaining);
        set({
            movements: remaining,
            items: get().items.map(x => x.id === mv.itemId ? {
                ...x,
                stockByLocation: recalc.byLoc,
                currentStock: newStock,
                avgPrice: recalcAvg.avg,
                updatedAt: now()
            } : x)
        });
    },
    archiveMovements: async (movementIds) => {
        if (!movementIds.length)
            return 0;
        const idSet = new Set(movementIds);
        const state = get();
        const toArc = state.movements.filter(m => idSet.has(m.id));
        if (!toArc.length)
            return 0;
        const { ARCHIVE_STORES, putArchiveRecord } = await import('../../cor/storage/historyArchive');
        const { applyMovementCheckpoint } = await import('./archivePolicy');
        for (const mv of toArc) {
            await putArchiveRecord({
                id: mv.id,
                flockId: mv.flockId || mv.itemId,
                date: mv.date || mv.createdAt,
                archivedAt: Date.now(),
                reason: 'age' as const,
                log: mv as any
            });
        }
        const remaining = state.movements.filter(m => !idSet.has(m.id));
        const nextItems = state.items.map(it => {
            const itemArc = toArc.filter(m => m.itemId === it.id);
            if (!itemArc.length)
                return it;
            const checkpointed = applyMovementCheckpoint(it, itemArc);
            const recalc = recalcStockByLocation(checkpointed, remaining);
            const recalcAvg = recalcAvgPrice({ ...checkpointed, currentStock: recalc.total }, remaining);
            return {
                ...checkpointed,
                stockByLocation: recalc.byLoc,
                currentStock: recalc.total,
                avgPrice: recalcAvg.avg,
                updatedAt: now()
            };
        });
        set({ movements: remaining, items: nextItems });
        return toArc.length;
    },
    restoreMovements: async (movementIds) => {
        if (!movementIds.length)
            return 0;
        const { ARCHIVE_STORES, getArchived, purgeArchiveIds } = await import('../../cor/storage/historyArchive');
        const restoredMoves: Movement[] = [];
        const restoredIds: string[] = [];
        for (const id of movementIds) {
            const rec = await getArchived(id, ARCHIVE_STORES.whs) as {
                log?: Movement;
            } | null;
            if (rec?.log) {
                restoredMoves.push(rec.log);
                restoredIds.push(id);
            }
        }
        if (!restoredMoves.length)
            return 0;
        const state = get();
        const existingIds = new Set(state.movements.map(m => m.id));
        const mergedMoves = [
            ...state.movements,
            ...restoredMoves.filter(m => !existingIds.has(m.id)),
        ];
        const nextItems = state.items.map(it => {
            const itemMoves = restoredMoves.filter(m => m.itemId === it.id);
            if (!itemMoves.length)
                return it;
            const recalc = recalcStockByLocation(it, mergedMoves);
            const recalcAvg = recalcAvgPrice({ ...it, currentStock: recalc.total }, mergedMoves);
            return {
                ...it,
                stockByLocation: recalc.byLoc,
                currentStock: recalc.total,
                avgPrice: recalcAvg.avg,
                updatedAt: now()
            };
        });
        set({ movements: mergedMoves, items: nextItems });
        await purgeArchiveIds(restoredIds, ARCHIVE_STORES.whs);
        return restoredMoves.length;
    }
}), {
    name: 'pm-whs',
    storage: createJSONStorage(() => zustandHybridStorage),
    partialize: (state) => {
        const { isLoading, ...rest } = state;
        return rest as any;
    },
    onRehydrateStorage: () => {
        return (state, error) => {
            if (error) {
                console.error('[whs] Hydration failed:', error);
            }
            useWhs.setState({ isLoading: false });
        };
    },
    version: 1,
    migrate: (persisted: unknown, version: number) => {
        if (version >= 1)
            return persisted;
        if (!persisted || typeof persisted !== 'object')
            return persisted;
        const p = persisted as {
            items?: unknown;
            movements?: unknown;
        };
        if (Array.isArray(p.items)) {
            p.items = p.items.map((raw) => {
                const it = raw as Item;
                return {
                    ...it,
                    stockByLocation: it.stockByLocation ?? { stock: it.currentStock ?? 0 },
                    initialStockByLocation: it.initialStockByLocation ?? { stock: it.initialStock ?? it.currentStock ?? 0 }
                };
            });
        }
        if (Array.isArray(p.movements)) {
            p.movements = p.movements.map((raw) => {
                const mv = raw as Movement;
                return { ...mv, locationId: mv.locationId ?? 'stock' };
            });
        }
        return persisted;
    }
}));
export const CATEGORY_LABEL: Record<ItemCategory, string> = {
    egg: 'تخم مرغ',
    feed: t('feed'),
    medicine: 'دارو',
    vaccine: t('vaccine'),
    herbal: 'گیاه دارویی',
    equipment: t('equipment'),
    consumable: 'مصرفی',
    manure: t('manure'),
    broken: t('broken_egg')
};
export const CATEGORY_ICON: Record<ItemCategory, string> = {
    egg: 'egg',
    feed: 'feed',
    medicine: 'meds',
    vaccine: 'vet_injection',
    herbal: 'herbal',
    equipment: 'equipment',
    consumable: 'consumable',
    manure: 'manure',
    broken: 'broken_egg',
};
/** پیش‌فرض‌های هر دسته — قابل ویرایش در فرم */
export const CATEGORY_DEFAULTS: Record<ItemCategory, {
    unit: ItemUnit;
    storage: string;
    needsExpiry: boolean;
    needsWithdrawal: boolean;
    needsBatch: boolean;
    needsStorage: boolean;
    needsEquipment: boolean;
    title: string;
}> = {
    egg: { unit: getBaseUnit('egg'), storage: 'room', needsExpiry: true, needsWithdrawal: false, needsBatch: false, needsStorage: false, needsEquipment: false, title: 'اطلاعات تخم' },
    feed: { unit: getBaseUnit('feed'), storage: 'room', needsExpiry: true, needsWithdrawal: false, needsBatch: true, needsStorage: false, needsEquipment: false, title: '' },
    medicine: { unit: getBaseUnit('medicine'), storage: 'fridge', needsExpiry: true, needsWithdrawal: true, needsBatch: true, needsStorage: true, needsEquipment: false, title: 'اطلاعات دارویی' },
    vaccine: { unit: getBaseUnit('vaccine'), storage: 'fridge', needsExpiry: true, needsWithdrawal: true, needsBatch: true, needsStorage: true, needsEquipment: false, title: 'اطلاعات واکسن' },
    herbal: { unit: getBaseUnit('herbal'), storage: 'room', needsExpiry: true, needsWithdrawal: false, needsBatch: false, needsStorage: false, needsEquipment: false, title: 'اطلاعات گیاهی' },
    equipment: { unit: getBaseUnit('equipment'), storage: 'room', needsExpiry: false, needsWithdrawal: false, needsBatch: false, needsStorage: false, needsEquipment: true, title: '' },
    consumable: { unit: getBaseUnit('consumable'), storage: 'room', needsExpiry: false, needsWithdrawal: false, needsBatch: false, needsStorage: false, needsEquipment: false, title: '' },
    manure: { unit: getBaseUnit('manure'), storage: 'room', needsExpiry: false, needsWithdrawal: false, needsBatch: false, needsStorage: false, needsEquipment: false, title: 'اطلاعات کود' },
    broken: { unit: getBaseUnit('broken'), storage: 'room', needsExpiry: false, needsWithdrawal: false, needsBatch: false, needsStorage: false, needsEquipment: false, title: t('broken_egg') }
};
export const UNIT_LABEL: Record<ItemUnit, string> = {
    kg: t('unit_kg'), g: t('unit_gram'), l: t('unit_liter'), L: t('unit_liter'), ml: t('unit_ml'),
    pcs: t('unit_pcs'), vial: 'ویال', pack: 'بسته', ton: t('unit_ton'), bag: 'کیسه', dose: t('unit_dose')
};
export const MOVEMENT_REASON: Record<MovementReason, string> = {
    purchase: 'خرید نقدی',
    consumption: 'مصرف',
    sale: t('sale'),
    gift: 'هدیه',
    loss: 'ضایعات',
    adjustment: 'اصلاح',
    production: 'تولید',
    return: '↩ برگشت'
};
export const STORAGE_LABEL: Record<string, string> = {
    fridge: 'یخچال (۲-۸°)',
    freezer: 'فریزر',
    room: 'دمای اتاق'
};
/** هشدار موجودی */
export function stockWarning(item: Item): 'ok' | 'low' | 'critical' {
    if (item.currentStock <= 0)
        return 'critical';
    if (item.currentStock <= item.minStock)
        return 'low';
    return 'ok';
}
/** روزهای مانده تا انقضا */
export function daysToExpiry(expireDate: string): number | null {
    if (expireDate === '' || expireDate == null)
        return null;
    try {
        const en = String(expireDate).replace(/[۰-۹]/g, d => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)));
        const d = parseJ(en, 'yyyy/MM/dd', new Date());
        if (isNaN(d.getTime()))
            return null;
        return diffCalDays(startOfDay(d), startOfDay(new Date()));
    }
    catch {
        return null;
    }
}
/** هشدار انقضا */
export function expiryWarning(item: Item): 'ok' | 'soon' | 'expired' {
    const days = daysToExpiry(item.expireDate);
    if (days === null)
        return 'ok';
    if (days < 0)
        return 'expired';
    if (days <= 30)
        return 'soon';
    return 'ok';
}
/** ارزش کل انبار */
export function totalInventoryValue(items: Item[]): number {
    return items.reduce((a, x) => a + (x.currentStock * getAvgPrice(x)), 0);
}
// --- Phase 0 & Phase 1 Store Wiring Helpers ---
import { resolveExecutionContext, } from '../../cor/context/contextResolver';
import type { EntityId, IsoDateTime, JalaliOrIsoDate, PartialExecutionContext, } from '../../cor/context/types';
import { buildIdempotencyKey } from '../../cor/sync/idempotency';
import { assertPhase0RecordContract } from './phase0Guards';
import { migrateWhsItem, migrateWhsMovement, } from './phase0Migration';
import { calcWarehouseStockByLocation, calcWarehouseWeightedAvgPrice, createAtomicTransferPair, type ScopedMovementLike, } from './phase1Engine';
export function preparePhase0MovementInput(raw: Omit<Movement, 'id' | 'createdAt'> & {
    id?: EntityId;
    createdAt?: IsoDateTime;
    tenantId?: EntityId;
    warehouseId?: EntityId;
    actorId?: EntityId;
    deviceId?: string;
    idempotencyKey?: string;
}, ctxInput?: PartialExecutionContext, nowIso: IsoDateTime = new Date().toISOString()) {
    const ctx = resolveExecutionContext({
        ...ctxInput,
        tenantId: raw.tenantId ?? ctxInput?.tenantId,
        warehouseId: raw.warehouseId ?? ctxInput?.warehouseId,
        actorId: raw.actorId ?? ctxInput?.actorId ?? raw.createdBy,
        deviceId: raw.deviceId ?? ctxInput?.deviceId,
    });
    const entityId = raw.id || `mov-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const idempotencyKey = raw.idempotencyKey?.trim() ||
        buildIdempotencyKey('whs.movement', entityId);
    const guarded = assertPhase0RecordContract({
        entityType: 'movement',
        entityId,
        context: ctx,
        idempotencyKey,
        version: 1,
    }, 'whs.store.prepareMovement');
    return migrateWhsMovement({
        ...raw,
        id: entityId,
        createdAt: raw.createdAt || nowIso,
        createdBy: guarded.actorId,
        deviceId: guarded.deviceId,
        tenantId: guarded.tenantId,
        warehouseId: guarded.warehouseId,
        idempotencyKey: guarded.idempotencyKey,
    }, { context: guarded, nowIso });
}
export function recalculateWarehouseItemState(item: Item, movements: readonly Movement[], tenantId: EntityId, warehouseId: EntityId): {
    byLoc: Record<string, number>;
    total: number;
    avgPrice: number;
} {
    const scope = { tenantId, warehouseId, itemId: item.id };
    const locCalc = calcWarehouseStockByLocation(item, movements as unknown as ScopedMovementLike[], scope);
    const avgCalc = calcWarehouseWeightedAvgPrice(item, movements as unknown as ScopedMovementLike[], scope);
    return {
        byLoc: locCalc.byLoc,
        total: locCalc.total,
        avgPrice: avgCalc.avg,
    };
}
export function createStoreAtomicTransfer(params: {
    transferGroupId: EntityId;
    sourceMovementId: EntityId;
    targetMovementId: EntityId;
    itemId: EntityId;
    sourceWarehouseId: EntityId;
    targetWarehouseId: EntityId;
    sourceLocationId?: string;
    targetLocationId?: string;
    quantity: number;
    unitPrice: number;
    occurredAt: JalaliOrIsoDate;
    recordedAt?: IsoDateTime;
    context: Omit<PartialExecutionContext, 'warehouseId'>;
}) {
    return createAtomicTransferPair({
        ...params,
        recordedAt: params.recordedAt ?? new Date().toISOString(),
    });
}
export { migrateWhsItem, migrateWhsMovement };
// --- Phase 2 Outbox Wiring Helpers ---
import { enqueueWhsMovementToOutbox, enqueueWhsTransferToOutbox, markOutboxSynced, markOutboxConflict, type WhsOutboxMutation, } from './phase2Outbox';
export function enqueueStoreMovementToOutbox(queue: readonly WhsOutboxMutation[], movement: Movement, ctxInput: PartialExecutionContext, mutationId?: EntityId) {
    const mAny = movement as unknown as {
        idempotencyKey?: string;
        occurredAt?: JalaliOrIsoDate;
        createdAt?: IsoDateTime;
        locationId?: string;
        unitPrice?: number;
        transferGroupId?: EntityId;
        counterpartyWarehouseId?: EntityId;
    };
    const key = mAny.idempotencyKey?.trim() ||
        buildIdempotencyKey('whs.movement', movement.id);
    return enqueueWhsMovementToOutbox(queue, {
        mutationId: mutationId || `mut-${movement.id}`,
        movementId: movement.id,
        idempotencyKey: key,
        context: ctxInput,
        occurredAt: mAny.occurredAt || movement.date,
        createdAt: mAny.createdAt || new Date().toISOString(),
        payload: {
            movementId: movement.id,
            itemId: movement.itemId,
            locationId: mAny.locationId || 'stock',
            type: movement.type,
            quantity: movement.quantity,
            unitPrice: mAny.unitPrice ?? 0,
            date: movement.date,
            ...(mAny.transferGroupId ? { transferGroupId: mAny.transferGroupId } : {}),
            ...(mAny.counterpartyWarehouseId
                ? { counterpartyWarehouseId: mAny.counterpartyWarehouseId }
                : {}),
        },
    });
}
export { enqueueWhsTransferToOutbox, markOutboxSynced, markOutboxConflict, type WhsOutboxMutation, };
// --- Phase 3 Sync Wiring Helpers ---
import { mergeWhsDeltaBatch, settleWhsOutboxMutation, } from './phase3Sync';
export { mergeWhsDeltaBatch, settleWhsOutboxMutation };
// --- Phase 4 Access & Isolation Wiring Helpers ---
import { assertWhsActionPermission, filterWhsItemsForTenant, getScopedWhsCacheKey, } from './phase4Access';
export { assertWhsActionPermission, filterWhsItemsForTenant, getScopedWhsCacheKey, };
// --- Phase 5 UI Bridge Wiring Helpers ---
import { buildWhsSyncStatusSummary, canPerformWhsUiAction, resolveActiveWarehouseForUi, type WhsSyncStatusSummary, type WhsWarehouseOption, } from './phase5UiBridge';
export { buildWhsSyncStatusSummary, canPerformWhsUiAction, resolveActiveWarehouseForUi, type WhsSyncStatusSummary, type WhsWarehouseOption, };
// --- Phase 5 Live Reader Registration ---
import { registerWhsLiveStateReader } from './phase5UiBridge';
registerWhsLiveStateReader(() => {
    const s = useWhs.getState();
    return {
        items: s.items,
        movements: s.movements,
    };
});
export { CATEGORY_SPEC, ALL_ITEM_UNITS, getCategorySpec, getDynamicPlaceholder, getSubCategoryLabel, type CategorySpec, type SubCategorySpec, type SubUnitPreset, type IssuePolicy } from './categorySpec';
