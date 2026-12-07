/**
 * categorySpec.ts — منبع حقیقت واحد (SSOT) برای دسته‌ها، زیردسته‌ها و Placeholder پویا در انبار (WHS)
 *
 * قوانین معماری:
 * 1. تمام فرم‌ها، فیلترها، اعتبارسنجی‌ها و ماژول‌های متصل باید قواعد دسته/زیردسته را از اینجا بخوانند.
 * 2. defaultUnit هر دسته باید حتماً عضوی از allowedUnits همان دسته باشد.
 * 3. تمام placeholderها باید کوتاه و استاندارد موبایل باشند (حداکثر ۲۸ کاراکتر).
 * 4. زیردسته‌های herbal مستقیماً از FORM_LABEL (استاندارد طب سنتی در constants/herbal.ts) خوانده می‌شوند.
 */
import { t } from '../../shr/domain/dictionary';
import { FORM_LABEL } from '../../shr/constants/herbal';
import { EGG_TYPE_LABEL } from '../../shr/utils/itemDetails';
import type { ItemCategory, ItemUnit } from './store';

export type IssuePolicy = 'FEFO' | 'FIFO' | 'AVERAGE';
export type StorageType = 'room' | 'fridge' | 'freezer';
export type WhsSourceModule = 'egg' | 'dlg' | 'tra' | 'inc' | 'fed' | 'hal' | 'manual';

export interface SubUnitPreset {
  name: string;
  factor: number;
}

export interface SubCategorySpec {
  id: string;
  label: string;
  placeholder: string;
  icon?: string;
  badge?: string;
  defaultUnit?: ItemUnit;
  storageDefault?: StorageType;
}

export interface CategorySpec {
  id: ItemCategory;
  icon: string;
  defaultUnit: ItemUnit;
  allowedUnits: readonly ItemUnit[];
  suggestedSubUnits: readonly SubUnitPreset[];
  subcategories: readonly SubCategorySpec[];
  namePlaceholder: string;
  storageDefault: StorageType;
  issuePolicy: IssuePolicy;
  needsExpiry: boolean;
  needsWithdrawal: boolean;
  needsBatch: boolean;
  needsStorage: boolean;
  needsEquipment: boolean;
  ioContract: {
    inbound: readonly WhsSourceModule[];
    outbound: readonly WhsSourceModule[];
  };
}

export const ALL_ITEM_UNITS: readonly ItemUnit[] = [
  'kg', 'g', 'ton', 'l', 'L', 'ml', 'pcs', 'pack', 'bag', 'vial', 'dose',
] as const;

export const CATEGORY_SPEC: Record<ItemCategory, CategorySpec> = {
  egg: {
    id: 'egg',
    icon: 'egg',
    defaultUnit: 'pcs',
    allowedUnits: ['pcs', 'pack', 'kg'],
    suggestedSubUnits: [
      { name: 'شانه', factor: 30 },
      { name: 'کارتن', factor: 360 },
    ],
    subcategories: [
      { id: 'edible', label: t('table_egg'), placeholder: 'مثلاً تخم خوراکی تازه', icon: 'egg' },
      { id: 'fertile', label: t('fertile_egg'), placeholder: 'مثلاً تخم نطفه‌دار بوقلمون', badge: 'FERT' },
      { id: 'double_yolk', label: 'دوزرده', placeholder: 'مثلاً تخم دوزرده سالن ۱', badge: '2X' },
      { id: 'size_grade', label: EGG_TYPE_LABEL.small, placeholder: 'مثلاً تخم ریزه روزانه', badge: 'S' },
    ],
    namePlaceholder: 'مثلاً تخم نطفه‌دار یا خوراکی',
    storageDefault: 'room',
    issuePolicy: 'FEFO',
    needsExpiry: true,
    needsWithdrawal: false,
    needsBatch: false,
    needsStorage: true,
    needsEquipment: false,
    ioContract: {
      inbound: ['egg', 'tra', 'manual'],
      outbound: ['inc', 'tra', 'manual'],
    },
  },
  broken: {
    id: 'broken',
    icon: 'broken_egg',
    defaultUnit: 'pcs',
    allowedUnits: ['pcs', 'kg'],
    suggestedSubUnits: [
      { name: 'شانه', factor: 30 },
    ],
    subcategories: [
      { id: 'sellable', label: EGG_TYPE_LABEL.broken, placeholder: 'مثلاً تخم شکسته سالن ۱', badge: 'BRK' },
      { id: 'cracked', label: 'ترک‌دار', placeholder: 'مثلاً تخم ترک‌دار روزانه', badge: 'ترک' },
      { id: 'dirty', label: EGG_TYPE_LABEL.dirty, placeholder: 'مثلاً تخم لکه‌دار سالن', badge: 'لک' },
      { id: 'waste', label: 'ضایعات', placeholder: 'مثلاً تخم ضایعاتی', badge: 'دورریز' },
    ],
    namePlaceholder: 'مثلاً تخم شکسته یا ترک‌دار',
    storageDefault: 'fridge',
    issuePolicy: 'FEFO',
    needsExpiry: true,
    needsWithdrawal: false,
    needsBatch: false,
    needsStorage: false,
    needsEquipment: false,
    ioContract: {
      inbound: ['egg', 'manual'],
      outbound: ['tra', 'manual'],
    },
  },
  feed: {
    id: 'feed',
    icon: 'feed',
    defaultUnit: 'kg',
    allowedUnits: ['kg', 'ton', 'g', 'bag', 'l', 'L'],
    suggestedSubUnits: [
      { name: 'کیسه ۵۰ کیلویی', factor: 50 },
      { name: 'کیسه ۲۵ کیلویی', factor: 25 },
      { name: t('unit_ton'), factor: 1000 },
    ],
    subcategories: [
      { id: 'complete_feed', label: 'دان آماده', placeholder: 'مثلاً دان استارتر گوشتی', icon: 'feed' },
      { id: 'raw_material', label: 'ماده خام', placeholder: 'مثلاً ذرت دامی یا سویا', icon: 'corn' },
      { id: 'concentrate', label: 'کنسانتره', placeholder: 'مثلاً کنسانتره ۵٪ گوشتی', badge: 'CONC' },
      { id: 'supplement', label: 'مکمل و افزودنی', placeholder: 'مثلاً پرمیکس ویتامینه', badge: 'ADD' },
      { id: 'mineral_oil', label: 'معدنی و روغن', placeholder: 'مثلاً پودر صدف یا روغن', badge: 'MIN', defaultUnit: 'kg' },
    ],
    namePlaceholder: 'مثلاً دان استارتر یا ذرت',
    storageDefault: 'room',
    issuePolicy: 'FEFO',
    needsExpiry: true,
    needsWithdrawal: false,
    needsBatch: true,
    needsStorage: false,
    needsEquipment: false,
    ioContract: {
      inbound: ['tra', 'fed', 'manual'],
      outbound: ['dlg', 'fed', 'tra', 'manual'],
    },
  },
  medicine: {
    id: 'medicine',
    icon: 'meds',
    defaultUnit: 'ml',
    allowedUnits: ['ml', 'l', 'L', 'g', 'kg', 'pcs', 'pack', 'vial', 'dose'],
    suggestedSubUnits: [
      { name: 'بطری ۱ لیتری', factor: 1000 },
      { name: 'بسته ۱۰ عددی', factor: 10 },
    ],
    subcategories: [
      { id: 'antibiotic', label: 'آنتی‌بیوتیک', placeholder: 'مثلاً انروفلوکساسین ۱۰٪', icon: 'meds' },
      { id: 'vitamin', label: 'ویتامین', placeholder: 'مثلاً مولتی‌ویتامین AD3E', badge: 'VIT' },
      { id: 'anticoccidial', label: 'کوکسیدیواستات', placeholder: 'مثلاً تولترازوریل ۲.۵٪', badge: 'COX' },
      { id: 'antiparasitic', label: 'ضدانگل', placeholder: 'مثلاً لوامیزول یا پایپرازین', badge: 'انگل' },
      { id: 'disinfectant', label: 'ضدعفونی', placeholder: 'مثلاً ویرکن اس یا فرمالین', icon: 'biohazard_disinfect', storageDefault: 'room' },
      { id: 'therapeutic', label: 'مکمل درمانی', placeholder: 'مثلاً پروبیوتیک آشامیدنی', badge: 'THER' },
    ],
    namePlaceholder: 'مثلاً انروفلوکساسین ۱۰٪',
    storageDefault: 'fridge',
    issuePolicy: 'FEFO',
    needsExpiry: true,
    needsWithdrawal: true,
    needsBatch: true,
    needsStorage: true,
    needsEquipment: false,
    ioContract: {
      inbound: ['tra', 'manual'],
      outbound: ['dlg', 'manual'],
    },
  },
  vaccine: {
    id: 'vaccine',
    icon: 'vet_injection',
    defaultUnit: 'dose',
    allowedUnits: ['dose', 'vial', 'ml', 'pcs'],
    suggestedSubUnits: [
      { name: 'ویال ۱۰۰۰ دوزی', factor: 1000 },
      { name: 'ویال ۵۰۰ دوزی', factor: 500 },
    ],
    subcategories: [
      { id: 'live', label: 'زنده', placeholder: 'مثلاً واکسن نیوکاسل B1', icon: 'syringe_vaccine', storageDefault: 'fridge' },
      { id: 'inactivated', label: 'روغنی', placeholder: 'مثلاً نیوکاسل روغنی دوگانه', badge: 'OIL', storageDefault: 'fridge' },
      { id: 'diluent', label: 'حلال', placeholder: 'مثلاً حلال واکسن مارک', badge: 'DIL', defaultUnit: 'ml', storageDefault: 'room' },
    ],
    namePlaceholder: 'مثلاً واکسن نیوکاسل B1',
    storageDefault: 'fridge',
    issuePolicy: 'FEFO',
    needsExpiry: true,
    needsWithdrawal: true,
    needsBatch: true,
    needsStorage: true,
    needsEquipment: false,
    ioContract: {
      inbound: ['tra', 'manual'],
      outbound: ['dlg', 'manual'],
    },
  },
  herbal: {
    id: 'herbal',
    icon: 'herbal',
    defaultUnit: 'ml',
    allowedUnits: ['ml', 'l', 'L', 'g', 'kg', 'pcs', 'pack'],
    suggestedSubUnits: [
      { name: 'گالن ۴ لیتری', factor: 4000 },
      { name: 'بسته ۱ کیلویی', factor: 1000 },
    ],
    subcategories: [
      { id: 'giyah_salem', label: FORM_LABEL.giyah_salem, placeholder: 'مثلاً آویشن یا پونه خشک', icon: 'herbal', defaultUnit: 'g' },
      { id: 'aragh', label: FORM_LABEL.aragh, placeholder: 'مثلاً عرق آویشن یا نعناع', badge: 'عرق', defaultUnit: 'ml' },
      { id: 'safuf', label: FORM_LABEL.safuf, placeholder: 'مثلاً پودر سیر یا زردچوبه', badge: 'سفوف', defaultUnit: 'g' },
      { id: 'bazr', label: FORM_LABEL.bazr, placeholder: 'مثلاً سیاه‌دانه یا رازیانه', badge: 'بذر', defaultUnit: 'g' },
      { id: 'roghan', label: FORM_LABEL.roghan, placeholder: 'مثلاً روغن دارچین یا سیر', badge: 'روغن', defaultUnit: 'ml' },
      { id: 'hab', label: FORM_LABEL.hab, placeholder: 'مثلاً حب گیاهی تقویتی', badge: 'حب', defaultUnit: 'pcs' },
      { id: 'sharbat', label: FORM_LABEL.sharbat, placeholder: 'مثلاً شربت عسل و آویشن', badge: 'شربت', defaultUnit: 'ml' },
      { id: 'other', label: FORM_LABEL.other, placeholder: 'مثلاً ترکیب گیاهی خاص', icon: 'consumable', defaultUnit: 'g' },
    ],
    namePlaceholder: 'مثلاً عرق آویشن یا پودر سیر',
    storageDefault: 'room',
    issuePolicy: 'FEFO',
    needsExpiry: true,
    needsWithdrawal: false,
    needsBatch: false,
    needsStorage: false,
    needsEquipment: false,
    ioContract: {
      inbound: ['tra', 'manual'],
      outbound: ['dlg', 'manual'],
    },
  },
  equipment: {
    id: 'equipment',
    icon: 'equipment',
    defaultUnit: 'pcs',
    allowedUnits: ['pcs', 'pack'],
    suggestedSubUnits: [
      { name: 'کارتن ۱۰ عددی', factor: 10 },
    ],
    subcategories: [
      { id: 'hall_equip', label: 'تجهیزات سالن', placeholder: 'مثلاً دانخوری بشقابی', icon: 'equipment' },
      { id: 'hvac', label: 'تهویه و گرمایش', placeholder: 'مثلاً فن ۱۴۰ یا هیتر گازی', badge: 'HVAC' },
      { id: 'incubation', label: 'جوجه‌کشی', placeholder: 'مثلاً شانه ستر یا هچر', badge: 'INC' },
      { id: 'spare_part', label: 'قطعه یدکی', placeholder: 'مثلاً نیپل آبخوری استیل', badge: 'یدکی' },
      { id: 'sensor_tool', label: 'ابزار دستی', placeholder: 'مثلاً دماسنج دیجیتال سالن', icon: 'wheelbarrow_farm' },
    ],
    namePlaceholder: 'مثلاً دانخوری یا آبخوری',
    storageDefault: 'room',
    issuePolicy: 'AVERAGE',
    needsExpiry: false,
    needsWithdrawal: false,
    needsBatch: false,
    needsStorage: false,
    needsEquipment: true,
    ioContract: {
      inbound: ['tra', 'hal', 'manual'],
      outbound: ['hal', 'tra', 'manual'],
    },
  },
  consumable: {
    id: 'consumable',
    icon: 'consumable',
    defaultUnit: 'pcs',
    allowedUnits: ['pcs', 'pack', 'bag', 'kg', 'l', 'L'],
    suggestedSubUnits: [
      { name: 'بسته ۱۰۰ عددی', factor: 100 },
    ],
    subcategories: [
      { id: 'packaging', label: 'بسته‌بندی', placeholder: 'مثلاً شانه تخم ۳۰ عددی', icon: 'consumable', defaultUnit: 'pcs' },
      { id: 'litter', label: t('litter'), placeholder: 'مثلاً پوشال چوب خشک', badge: t('litter'), defaultUnit: 'bag' },
      { id: 'fuel', label: 'سوخت', placeholder: 'مثلاً گازوئیل هیتر', badge: 'FUEL', defaultUnit: 'l' },
      { id: 'biosecurity', label: 'بهداشتی', placeholder: 'مثلاً دستکش یا آهک پاشی', badge: 'BIO', defaultUnit: 'pack' },
      { id: 'detergent', label: 'شستشو', placeholder: 'مثلاً مایع شست‌وشوی سالن', badge: 'شستشو', defaultUnit: 'l' },
    ],
    namePlaceholder: 'مثلاً شانه خالی یا پوشال',
    storageDefault: 'room',
    issuePolicy: 'FIFO',
    needsExpiry: false,
    needsWithdrawal: false,
    needsBatch: false,
    needsStorage: false,
    needsEquipment: false,
    ioContract: {
      inbound: ['tra', 'manual'],
      outbound: ['hal', 'dlg', 'manual'],
    },
  },
  manure: {
    id: 'manure',
    icon: 'manure',
    defaultUnit: 'kg',
    allowedUnits: ['kg', 'ton', 'bag'],
    suggestedSubUnits: [
      { name: 'کیسه ۳۰ کیلویی', factor: 30 },
      { name: t('unit_ton'), factor: 1000 },
    ],
    subcategories: [
      { id: 'fresh', label: 'کود تازه', placeholder: 'مثلاً کود تازه سالن ۱', icon: 'manure' },
      { id: 'dry', label: 'کود خشک', placeholder: 'مثلاً کود خشک کیسه‌ای', badge: 'خشک' },
      { id: 'compost', label: 'کمپوست', placeholder: 'مثلاً کمپوست پلت‌شده', badge: 'COMP' },
    ],
    namePlaceholder: 'مثلاً کود خشک مرغی',
    storageDefault: 'room',
    issuePolicy: 'FIFO',
    needsExpiry: false,
    needsWithdrawal: false,
    needsBatch: false,
    needsStorage: false,
    needsEquipment: false,
    ioContract: {
      inbound: ['manual'],
      outbound: ['tra', 'manual'],
    },
  },
};

export function getCategorySpec(cat: ItemCategory): CategorySpec {
  return CATEGORY_SPEC[cat] || CATEGORY_SPEC.consumable;
}

/** بازگرداندن Placeholder کوتاه و پویا متناسب با دسته و زیردسته */
export function getDynamicPlaceholder(cat: ItemCategory, subCategory?: string): string {
  const spec = getCategorySpec(cat);
  if (subCategory) {
    const sub = spec.subcategories.find((s) => s.id === subCategory);
    if (sub?.placeholder) return sub.placeholder;
  }
  return spec.namePlaceholder;
}

/** بازگرداندن برچسب فارسی زیردسته */
export function getSubCategoryLabel(cat: ItemCategory, subCategory?: string): string {
  if (!subCategory) return '';
  const spec = getCategorySpec(cat);
  return spec.subcategories.find((s) => s.id === subCategory)?.label || '';
}
