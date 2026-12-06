import type { Item, Movement } from './store';
import {
  daysToExpiry,
  expiryWarning,
  stockWarning,
  totalInventoryValue,
  checkIntegrity,
} from './store';

export interface DaysOfSupplyResult {
  avgDailyUse: number;
  daysLeft: number | null;
  status: 'ok' | 'soon' | 'critical' | 'unknown';
}

export interface ReorderSuggestionResult {
  suggestedQty: number;
  basis: 'consumption' | 'minStock' | 'none';
}

export interface EffectiveExpiryResult {
  nearestDate: string | null;
  daysLeft: number | null;
  source: 'batch' | 'item' | 'none';
}

export interface DeadStockRiskResult {
  isDeadStock: boolean;
  daysSinceLastUse: number | null;
}

export interface WarehouseKpiSummary {
  activeCount: number;
  totalValue: number;
  criticalStockCount: number;
  lowStockCount: number;
  expiringSoonCount: number;
  expiredCount: number;
  integrityDriftCount: number;
}

/** محاسبه روزهای دوام موجودی بر اساس میانگین مصرف روزانه در پنجره زمانی */
export function calcDaysOfSupply(
  item: Item,
  movements: Movement[],
  windowDays: number = 14
): DaysOfSupplyResult {
  const safeWindow = Math.max(1, windowDays);
  const cutoffMs = Date.now() - safeWindow * 86_400_000;

  const totalConsumed = movements
    .filter((m) => {
      if (m.itemId !== item.id) return false;
      if (m.type !== 'out' || m.reason !== 'consumption') return false;
      const ts = new Date(m.createdAt || '').getTime();
      return Number.isNaN(ts) ? true : ts >= cutoffMs;
    })
    .reduce((sum, m) => sum + (m.quantity || 0), 0);

  if (totalConsumed <= 0) {
    return { avgDailyUse: 0, daysLeft: null, status: 'unknown' };
  }

  const avgDailyUse = Math.round((totalConsumed / safeWindow) * 1000) / 1000;
  const stock = Math.max(0, item.currentStock || 0);
  const daysLeft = Math.round((stock / avgDailyUse) * 10) / 10;

  const status: DaysOfSupplyResult['status'] =
    daysLeft <= 3 ? 'critical' : daysLeft <= 7 ? 'soon' : 'ok';

  return { avgDailyUse, daysLeft, status };
}

/** پیشنهاد مقدار سفارش هوشمند بر اساس نرخ مصرف + زمان تأمین + حاشیه ایمنی */
export function calcReorderSuggestion(
  item: Item,
  movements: Movement[],
  leadDays: number = 5,
  safetyDays: number = 2
): ReorderSuggestionResult {
  const dos = calcDaysOfSupply(item, movements);
  const current = Math.max(0, item.currentStock || 0);

  if (dos.avgDailyUse > 0) {
    const target = dos.avgDailyUse * (leadDays + safetyDays);
    const diff = Math.max(0, Math.ceil(target - current));
    return { suggestedQty: diff, basis: 'consumption' };
  }

  if (item.minStock > 0 && current < item.minStock) {
    const target = item.minStock * 1.5;
    return { suggestedQty: Math.ceil(target - current), basis: 'minStock' };
  }

  return { suggestedQty: 0, basis: 'none' };
}

/** نزدیک‌ترین تاریخ انقضا با اولویت بچ‌های فعال (FEFO) */
export function getEffectiveExpiry(
  item: Item,
  movements: Movement[]
): EffectiveExpiryResult {
  let bestDate: string | null = null;
  let bestDays: number | null = null;
  let source: EffectiveExpiryResult['source'] = 'none';

  for (const m of movements) {
    if (m.itemId !== item.id || m.type !== 'in' || !m.expiryDate) continue;
    const d = daysToExpiry(m.expiryDate);
    if (d === null) continue;
    if (bestDays === null || d < bestDays) {
      bestDays = d;
      bestDate = m.expiryDate;
      source = 'batch';
    }
  }

  if (item.expireDate) {
    const d = daysToExpiry(item.expireDate);
    if (d !== null && (bestDays === null || d < bestDays)) {
      bestDays = d;
      bestDate = item.expireDate;
      source = 'item';
    }
  }

  return { nearestDate: bestDate, daysLeft: bestDays, source };
}

/** تشخیص کالای راکد (موجودی مثبت بدون مصرف در بازه مشخص) */
export function calcDeadStockRisk(
  item: Item,
  movements: Movement[],
  inactiveDays: number = 30
): DeadStockRiskResult {
  if ((item.currentStock || 0) <= 0) {
    return { isDeadStock: false, daysSinceLastUse: null };
  }

  const outMoves = movements
    .filter((m) => m.itemId === item.id && m.type === 'out')
    .map((m) => new Date(m.createdAt || '').getTime())
    .filter((ts) => !Number.isNaN(ts));

  if (!outMoves.length) {
    const createdTs = new Date(item.createdAt || '').getTime();
    if (Number.isNaN(createdTs)) return { isDeadStock: false, daysSinceLastUse: null };
    const age = Math.floor((Date.now() - createdTs) / 86_400_000);
    return { isDeadStock: age >= inactiveDays, daysSinceLastUse: age };
  }

  const latest = Math.max(...outMoves);
  const diffDays = Math.floor((Date.now() - latest) / 86_400_000);
  return { isDeadStock: diffDays >= inactiveDays, daysSinceLastUse: diffDays };
}

/** خلاصه KPI مدیریتی انبار (برای ItemsPage و داشبورد) */
export function getWarehouseKpi(
  items: Item[],
  movements: Movement[]
): WarehouseKpiSummary {
  const active = items.filter((i) => !i.archived);
  let criticalStockCount = 0;
  let lowStockCount = 0;
  let expiringSoonCount = 0;
  let expiredCount = 0;

  for (const it of active) {
    const sw = stockWarning(it);
    if (sw === 'critical') criticalStockCount++;
    else if (sw === 'low') lowStockCount++;

    const ew = expiryWarning(it);
    if (ew === 'expired') expiredCount++;
    else if (ew === 'soon') expiringSoonCount++;
  }

  const integrityDriftCount = checkIntegrity(active, movements).length;

  return {
    activeCount: active.length,
    totalValue: totalInventoryValue(active),
    criticalStockCount,
    lowStockCount,
    expiringSoonCount,
    expiredCount,
    integrityDriftCount,
  };
}
