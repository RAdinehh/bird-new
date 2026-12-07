/**
 * whsIoAdapter.ts — لایهٔ مشترک نگاشت و نرمال‌سازی ورودی/خروجی بین‌ماژولی به قرارداد انبار (WHS)
 *
 * مستقر در لایه shr (بدون وابستگی به mod) برای رعایت قانون لایه‌بندی cor <- shr <- mod.
 */

/** نرمال‌سازی روش‌های مصرف دارو/واکسن مطابق VET_METHOD_OPTIONS */
export function normalizeUsageTypes(raw?: readonly string[] | null): string[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((t) =>
    t === 'drinking_water' ? 'water' : t === 'injectable' ? 'injection' : t
  );
}

/** نگاشت وضعیت تجهیزات سالن (hal) به قرارداد رسمی انبار (whs) */
export function normalizeEquipmentStatus(halStatus?: string): 'active' | 'repair' | 'scrapped' {
  switch (halStatus) {
    case 'broken':
    case 'maintenance':
    case 'repairing':
    case 'repair':
      return 'repair';
    case 'retired':
    case 'scrapped':
      return 'scrapped';
    case 'active':
    default:
      return 'active';
  }
}

/** نگاشت واحد تجهیزات سالن به واحد استاندارد انبار */
export function normalizeEquipmentUnit(u?: string): 'pcs' | 'kg' | 'l' {
  if (u === 'kg') return 'kg';
  if (u === 'L' || u === 'l') return 'l';
  return 'pcs';
}

/** نگاشت نوع تخم در ماژول egg به دسته و زیردسته رسمی انبار */
export function mapEggTypeToWhs(eggType: 'eating' | 'fertile' | 'broken'): {
  category: 'egg' | 'broken';
  subCategory: string;
} {
  if (eggType === 'broken') return { category: 'broken', subCategory: 'sellable' };
  if (eggType === 'fertile') return { category: 'egg', subCategory: 'fertile' };
  return { category: 'egg', subCategory: 'edible' };
}

/** محاسبه یکسان قیمت خرید کل (تعداد × قیمت واحد) در تمام ماژول‌های ورودی */
export function calcTotalPurchasePrice(quantity?: number | string | null, unitPrice?: number | string | null): number {
  const q = Number(quantity);
  const p = Number(unitPrice);
  const safeQty = Number.isFinite(q) && q > 0 ? q : 1;
  const safePrice = Number.isFinite(p) && p > 0 ? p : 0;
  return safeQty * safePrice;
}
