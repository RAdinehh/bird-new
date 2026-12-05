import { CATEGORY_ICON, type ItemCategory } from "./store";

/**
 * کاتالوگ اختصاصی آیکون‌های دامنه‌ایِ انبار (مستقل از آیکون‌های سیستمی).
 * سایر ماژول‌ها برای نمایش دسته، واحد، گردش یا هشدار انبار باید از این کلیدها استفاده کنند.
 */
export const WHS_DOMAIN_ICONS = {
  categories: {
    ...CATEGORY_ICON,
    consumable: "consumable",
  } satisfies Record<ItemCategory, string>,

  units: {
    kg: "kg",
    g: "unit_g",
    ton: "unit_ton",
    l: "liquid",
    L: "liquid",
    ml: "unit_ml",
    pcs: "pcs",
  } satisfies Record<string, string>,

  movements: {
    in: "stock_in",
    out: "stock_out",
    purchase: "purchase",
    consumption: "feed",
    sale: "cash",
    gift: "gift",
    loss: "alert_important",
    adjustment: "action_edit",
    return: "undo_reset",
  } satisfies Record<string, string>,

  alerts: {
    low: "stock_low",
    empty: "stock_empty",
    expiringSoon: "expiring_soon",
    expired: "expired",
  } satisfies Record<string, string>,
} as const;
