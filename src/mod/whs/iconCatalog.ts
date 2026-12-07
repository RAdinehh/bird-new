import { t } from '../../shr/domain/dictionary';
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

export interface ItemIconOption {
  value: string;
  label: string;
  icon: string;
  group: string;
  categories?: readonly string[];
}

/** فهرست مشترک آیکون‌های اقلام انبار با اولویت‌بندی خودکار بر اساس دسته انتخاب‌شده */
export function getItemIconOptions(category?: string): ItemIconOption[] {
  const all: ItemIconOption[] = [
    { value: 'corn', label: 'ذرت', icon: 'corn', group: t('feed'), categories: ['feed'] },
    { value: 'wheat', label: 'گندم', icon: 'wheat', group: t('feed'), categories: ['feed'] },
    { value: 'barley', label: 'جو', icon: 'barley', group: t('feed'), categories: ['feed'] },
    { value: 'bran', label: 'سبوس گندم', icon: 'bran', group: t('feed'), categories: ['feed'] },
    { value: 'soybean_meal', label: 'کنجاله سویا', icon: 'soybean_meal', group: t('feed'), categories: ['feed'] },
    { value: 'canola_meal', label: 'کنجاله کلزا / کانولا', icon: 'canola_meal', group: t('feed'), categories: ['feed'] },
    { value: 'sunflower_meal', label: 'کنجاله آفتابگردان', icon: 'sunflower_meal', group: t('feed'), categories: ['feed'] },
    { value: 'sesame_meal', label: 'کنجاله کنجد', icon: 'sesame_meal', group: t('feed'), categories: ['feed'] },
    { value: 'fish_meal', label: 'پودر ماهی', icon: 'fish_meal', group: t('feed'), categories: ['feed'] },
    { value: 'alfalfa', label: 'یونجه خشک', icon: 'alfalfa', group: t('feed'), categories: ['feed'] },
    { value: 'oil', label: 'روغن', icon: 'oil', group: t('feed'), categories: ['feed'] },
    { value: 'feed', label: 'خوراک آماده / کنسانتره', icon: 'feed', group: t('feed'), categories: ['feed'] },
    { value: 'corn_cob_gold', label: 'ذرت دانه‌ای / بلال', icon: 'corn_cob_gold', group: t('feed'), categories: ['feed'] },
    { value: 'grain_sheaf_gold', label: 'غلات / خوشه گندم', icon: 'grain_sheaf_gold', group: t('feed'), categories: ['feed'] },
    { value: 'sack_grain_scoop', label: 'کیسه دان باز', icon: 'sack_grain_scoop', group: t('feed'), categories: ['feed'] },
    { value: 'sack_sealed_tag', label: 'کیسه پلمپ‌شده', icon: 'sack_sealed_tag', group: t('feed'), categories: ['feed', 'consumable'] },
    { value: 'pallet_sacks', label: 'پالت کیسه انبار', icon: 'pallet_sacks', group: t('feed'), categories: ['feed', 'consumable'] },
    { value: 'premix', label: 'پرمیکس / ویتامین', icon: 'premix', group: 'مکمل و مواد معدنی', categories: ['feed', 'medicine'] },
    { value: 'amino_acid', label: 'اسید آمینه (لیزین / متیونین)', icon: 'amino_acid', group: 'مکمل و مواد معدنی', categories: ['feed'] },
    { value: 'calcium_powder', label: 'کلسیم / دی‌کلسیم فسفات', icon: 'calcium_powder', group: 'مکمل و مواد معدنی', categories: ['feed'] },
    { value: 'oyster_shell', label: 'پودر صدف', icon: 'oyster_shell', group: 'مکمل و مواد معدنی', categories: ['feed'] },
    { value: 'calcium_bicarbonate', label: 'جوش شیرین / بی‌کربنات', icon: 'calcium_bicarbonate', group: 'مکمل و مواد معدنی', categories: ['feed'] },
    { value: 'rock_salt', label: 'سنگ نمک', icon: 'rock_salt', group: 'مکمل و مواد معدنی', categories: ['feed'] },
    { value: 'salt', label: 'نمک طعام', icon: 'salt', group: 'مکمل و مواد معدنی', categories: ['feed'] },
    { value: 'meds', label: 'دارو', icon: 'meds', group: 'بهداشت و درمان', categories: ['medicine'] },
    { value: 'vet_injection', label: 'واکسن / تزریقی', icon: 'syringe_vaccine', group: 'بهداشت و درمان', categories: ['vaccine', 'medicine'] },
    { value: 'syringe_blue', label: 'سرنگ تزریق', icon: 'syringe_blue', group: 'بهداشت و درمان', categories: ['vaccine', 'medicine'] },
    { value: 'syringe_dose', label: 'دوز تزریقی', icon: 'syringe_dose', group: 'بهداشت و درمان', categories: ['vaccine'] },
    { value: 'syringe_vial_combo', label: 'واکسن و ویال', icon: 'syringe_vial_combo', group: 'بهداشت و درمان', categories: ['vaccine'] },
    { value: 'vial_ampoule', label: 'ویال / آمپول', icon: 'vial_ampoule', group: 'بهداشت و درمان', categories: ['vaccine', 'medicine'] },
    { value: 'pill_blister', label: 'قرص / بلیستر', icon: 'pill_blister', group: 'بهداشت و درمان', categories: ['medicine'] },
    { value: 'medicine_bottle_green', label: 'شیشه دارو', icon: 'medicine_bottle_green', group: 'بهداشت و درمان', categories: ['medicine', 'herbal'] },
    { value: 'syrup_dropper', label: 'قطره / شربت خوراکی', icon: 'syrup_dropper', group: 'بهداشت و درمان', categories: ['medicine', 'herbal'] },
    { value: 'first_aid_kit', label: 'جعبه کمک‌های اولیه', icon: 'first_aid_kit', group: 'بهداشت و درمان', categories: ['medicine', 'consumable'] },
    { value: 'biohazard_disinfect', label: 'ضدعفونی‌کننده / امنیت زیستی', icon: 'biohazard_disinfect', group: 'بهداشت و درمان', categories: ['medicine', 'consumable'] },
    { value: 'lab_test_tubes', label: 'کیت آزمایشگاهی', icon: 'lab_test_tubes', group: 'بهداشت و درمان', categories: ['medicine', 'equipment'] },
    { value: 'herbal', label: 'گیاه دارویی', icon: 'herbal', group: 'بهداشت و درمان', categories: ['herbal'] },
    { value: 'equipment', label: t('equipment'), icon: 'equipment', group: t('label_other'), categories: ['equipment'] },
    { value: 'consumable', label: 'مصرفی / عمومی', icon: 'consumable', group: t('label_other'), categories: ['consumable'] },
    { value: 'egg', label: 'تخم مرغ / نطفه‌دار', icon: 'egg', group: t('label_other'), categories: ['egg', 'broken'] },
    { value: 'manure', label: t('manure'), icon: 'manure', group: t('label_other'), categories: ['manure'] },
    { value: 'wheelbarrow_farm', label: 'فرغون / حمل مزرعه', icon: 'wheelbarrow_farm', group: t('label_other'), categories: ['equipment', 'manure'] },
    { value: 'delivery_truck_green', label: 'حمل و تحویل بار', icon: 'delivery_truck_green', group: t('label_other'), categories: ['consumable'] },
  ];

  if (!category) return all;
  const preferred = all.filter((o) => o.categories?.includes(category));
  const rest = all.filter((o) => !o.categories?.includes(category));
  return [...preferred, ...rest];
}
