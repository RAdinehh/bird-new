import type { Item, Movement } from './store';
import { daysToExpiry, expiryWarning, stockWarning, totalInventoryValue, checkIntegrity, } from './store';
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
export function calcDaysOfSupply(item: Item, movements: Movement[], windowDays: number = 14): DaysOfSupplyResult {
    const safeWindow = Math.max(1, windowDays);
    const cutoffMs = Date.now() - safeWindow * 86400000;
    const totalConsumed = movements
        .filter((m) => {
        if (m.itemId !== item.id)
            return false;
        if (m.type !== 'out' || m.reason !== 'consumption')
            return false;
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
    const status: DaysOfSupplyResult['status'] = daysLeft <= 3 ? 'critical' : daysLeft <= 7 ? 'soon' : 'ok';
    return { avgDailyUse, daysLeft, status };
}
/** پیشنهاد مقدار سفارش هوشمند بر اساس نرخ مصرف + زمان تأمین + حاشیه ایمنی */
export function calcReorderSuggestion(item: Item, movements: Movement[], leadDays: number = 5, safetyDays: number = 2): ReorderSuggestionResult {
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
export function getEffectiveExpiry(item: Item, movements: Movement[]): EffectiveExpiryResult {
    let bestDate: string | null = null;
    let bestDays: number | null = null;
    let source: EffectiveExpiryResult['source'] = 'none';
    for (const m of movements) {
        if (m.itemId !== item.id || m.type !== 'in' || !m.expiryDate)
            continue;
        const d = daysToExpiry(m.expiryDate);
        if (d === null)
            continue;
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
export function calcDeadStockRisk(item: Item, movements: Movement[], inactiveDays: number = 30): DeadStockRiskResult {
    if ((item.currentStock || 0) <= 0) {
        return { isDeadStock: false, daysSinceLastUse: null };
    }
    const outMoves = movements
        .filter((m) => m.itemId === item.id && m.type === 'out')
        .map((m) => new Date(m.createdAt || '').getTime())
        .filter((ts) => !Number.isNaN(ts));
    if (!outMoves.length) {
        const createdTs = new Date(item.createdAt || '').getTime();
        if (Number.isNaN(createdTs))
            return { isDeadStock: false, daysSinceLastUse: null };
        const age = Math.floor((Date.now() - createdTs) / 86400000);
        return { isDeadStock: age >= inactiveDays, daysSinceLastUse: age };
    }
    const latest = Math.max(...outMoves);
    const diffDays = Math.floor((Date.now() - latest) / 86400000);
    return { isDeadStock: diffDays >= inactiveDays, daysSinceLastUse: diffDays };
}
/** خلاصه KPI مدیریتی انبار (برای ItemsPage و داشبورد) */
export function getWarehouseKpi(items: Item[], movements: Movement[]): WarehouseKpiSummary {
    const active = items.filter((i) => !i.archived);
    let criticalStockCount = 0;
    let lowStockCount = 0;
    let expiringSoonCount = 0;
    let expiredCount = 0;
    for (const it of active) {
        const sw = stockWarning(it);
        if (sw === 'critical')
            criticalStockCount++;
        else if (sw === 'low')
            lowStockCount++;
        const ew = expiryWarning(it);
        if (ew === 'expired')
            expiredCount++;
        else if (ew === 'soon')
            expiringSoonCount++;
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
export type StocktakePriorityReason = 'expired_or_soon' | 'low_supply' | 'high_value' | 'stale_count';
export interface StocktakePriorityResult {
    score: number;
    level: 'high' | 'medium' | 'low';
    reasons: StocktakePriorityReason[];
    daysSinceLastAudit: number | null;
}
export type StocktakeVarianceReason = 'exact' | 'shrinkage' | 'flock_consumption' | 'expiry_loss' | 'unrecorded_out' | 'unrecorded_in';
export interface StocktakeVarianceResult {
    diffQty: number;
    diffPercent: number | null;
    diffValue: number;
    severity: 'none' | 'minor' | 'major';
    suggestedReason: StocktakeVarianceReason;
    isAnomalous: boolean;
    requiresReview: boolean;
}
export function calcStocktakePriority(item: Item, movements: Movement[], nowMs = Date.now()): StocktakePriorityResult {
    let score = 0;
    const reasons: StocktakePriorityReason[] = [];
    const eff = getEffectiveExpiry(item, movements);
    if (eff.daysLeft !== null && eff.daysLeft <= 30) {
        score += eff.daysLeft <= 0 ? 50 : 40;
        reasons.push('expired_or_soon');
    }
    const dos = calcDaysOfSupply(item, movements, 14);
    if (dos.status === 'critical') {
        score += 30;
        reasons.push('low_supply');
    }
    else if (dos.status === 'soon') {
        score += 20;
        reasons.push('low_supply');
    }
    const unitPrice = item.avgPrice || item.lastPrice || 0;
    const stockValue = (item.currentStock || 0) * unitPrice;
    if (stockValue >= 10000000) {
        score += 20;
        reasons.push('high_value');
    }
    const itemAudits = movements
        .filter((m) => m.itemId === item.id && m.type === 'adjust')
        .map((m) => new Date(m.createdAt || '').getTime())
        .filter((ts) => !Number.isNaN(ts));
    const lastAuditMs = itemAudits.length > 0 ? Math.max(...itemAudits) : null;
    const daysSinceLastAudit = lastAuditMs !== null ? Math.max(0, Math.floor((nowMs - lastAuditMs) / 86400000)) : null;
    if (daysSinceLastAudit === null || daysSinceLastAudit >= 14) {
        score += 15;
        reasons.push('stale_count');
    }
    const finalScore = Math.min(100, score);
    const level: 'high' | 'medium' | 'low' = finalScore >= 50 ? 'high' : finalScore >= 25 ? 'medium' : 'low';
    return { score: finalScore, level, reasons, daysSinceLastAudit };
}
export function sortItemsForStocktake(items: Item[], movements: Movement[], nowMs = Date.now()): Array<{
    item: Item;
    priority: StocktakePriorityResult;
}> {
    return items
        .filter((i) => !i.archived)
        .map((item) => ({ item, priority: calcStocktakePriority(item, movements, nowMs) }))
        .sort((a, b) => b.priority.score - a.priority.score);
}
export function analyzeStocktakeVariance(item: Item, countedQty: number, movements: Movement[]): StocktakeVarianceResult {
    const current = item.currentStock || 0;
    const diffQty = Math.round((countedQty - current) * 1000) / 1000;
    const diffPercent = current > 0
        ? Math.round((Math.abs(diffQty) / current) * 1000) / 10
        : diffQty !== 0
            ? 100
            : 0;
    const unitPrice = item.avgPrice || item.lastPrice || 0;
    const diffValue = Math.round(diffQty * unitPrice);
    const severity: 'none' | 'minor' | 'major' = diffQty === 0
        ? 'none'
        : current === 0
            ? Math.abs(diffQty) >= 10 || Math.abs(diffValue) >= 1000000
                ? 'major'
                : 'minor'
            : diffPercent !== null && diffPercent <= 10
                ? 'minor'
                : 'major';
    const isAnomalous = current > 0 &&
        (countedQty > current * 3 || (countedQty > 0 && countedQty < current * 0.1));
    let suggestedReason: StocktakeVarianceReason = 'exact';
    if (diffQty > 0) {
        suggestedReason = 'unrecorded_in';
    }
    else if (diffQty < 0) {
        if (severity === 'minor') {
            suggestedReason = 'shrinkage';
        }
        else {
            const eff = getEffectiveExpiry(item, movements);
            const hasRecentFlockOut = movements.some((m) => m.itemId === item.id &&
                m.type === 'out' &&
                (Boolean((m as {
                    flockId?: string;
                }).flockId) || m.sourceModule === 'dlg'));
            if (eff.daysLeft !== null && eff.daysLeft <= 14) {
                suggestedReason = 'expiry_loss';
            }
            else if (hasRecentFlockOut) {
                suggestedReason = 'flock_consumption';
            }
            else {
                suggestedReason = 'unrecorded_out';
            }
        }
    }
    const requiresReview = severity === 'major' || isAnomalous || Math.abs(diffValue) >= 5000000;
    return {
        diffQty,
        diffPercent,
        diffValue,
        severity,
        suggestedReason,
        isAnomalous,
        requiresReview,
    };
}

export interface ReorderPointResult {
  rop: number;
  safetyStock: number;
  shouldReorder: boolean;
}

/** نقطه سفارش استاندارد (ASCM): ROP = (مصرف روزانه × زمان تأمین) + ذخیره احتیاطی */
export function calcReorderPoint(
  item: Item,
  movements: Movement[],
  leadDays: number = 5,
  safetyDays: number = 2
): ReorderPointResult {
  const dos = calcDaysOfSupply(item, movements);
  const current = Math.max(0, item.currentStock || 0);
  if (dos.avgDailyUse > 0) {
    const safetyStock = Math.ceil(dos.avgDailyUse * safetyDays);
    const rop = Math.ceil(dos.avgDailyUse * leadDays) + safetyStock;
    return { rop, safetyStock, shouldReorder: current <= rop };
  }
  const fallbackRop = Math.max(0, item.minStock || 0);
  return { rop: fallbackRop, safetyStock: 0, shouldReorder: fallbackRop > 0 && current <= fallbackRop };
}

export type AbcClass = 'A' | 'B' | 'C';

/** طبقه‌بندی ABC بر اساس ارزش موجودی اقلام فعال (A ≤ 80%، B ≤ 95%، C > 95%) */
export function calcAbcClassification(items: Item[]): Record<string, AbcClass> {
  const active = items
    .filter((i) => !i.archived)
    .map((i) => ({
      id: i.id,
      value: Math.max(0, i.currentStock || 0) * Math.max(0, i.avgPrice ?? i.lastPrice ?? 0),
    }))
    .sort((a, b) => b.value - a.value);

  const total = active.reduce((s, x) => s + x.value, 0);
  const result: Record<string, AbcClass> = {};
  if (total <= 0) {
    for (const x of active) result[x.id] = 'C';
    return result;
  }

  let cumulative = 0;
  for (const x of active) {
    const shareBefore = cumulative / total;
    cumulative += x.value;
    if (shareBefore < 0.8) result[x.id] = 'A';
    else if (shareBefore < 0.95) result[x.id] = 'B';
    else result[x.id] = 'C';
  }
  return result;
}
