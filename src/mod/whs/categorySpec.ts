/**
 * categorySpec.ts — منبع حقیقت واحد (SSOT) برای دسته‌ها، زیردسته‌ها و Placeholder پویا در انبار (WHS)
 *
 * قوانین معماری:
 * 1. تمام فرم‌ها، فیلترها، اعتبارسنجی‌ها و ماژول‌های متصل باید قواعد دسته/زیردسته را از اینجا بخوانند.
 * 2. defaultUnit هر دسته باید حتماً عضوی از allowedUnits همان دسته باشد.
 * 3. تمام placeholderها باید کوتاه و استاندارد موبایل باشند (حداکثر ۲۸ کاراکتر) تا در کادر بریده نشوند.
 */
import { t } from '../../shr/domain/dictionary';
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
      { id: 'edible', label: t('table_egg'), placeholder: 'مثلاً تخم خوراکی تازه' },
      { id: 'fertile', label: t('fertile_egg'), placeholder: 'مثلاً تخم نطفه‌دار بوقلمون' },
      { id: 'grade2', label: 'درجه ۲ / دوزرده', placeholder: 'مثلاً تخم دوزرده سالن ۱' },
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
      { id: 'sellable', label: 'شکسته قابل فروش', placeholder: 'مثلاً تخم شکسته سالن ۱' },
      { id: 'cracked', label: 'ترک‌دار', placeholder: 'مثلاً تخم ترک‌دار روزانه' },
      { id: 'waste', label: 'ضایعات غیرقابل مصرف', placeholder: 'مثلاً تخم ضایعاتی' },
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
      { id: 'complete_feed', label: 'دان آماده', placeholder: 'مثلاً دان استارتر گوشتی' },
      { id: 'raw_material', label: 'ماده خام جیره', placeholder: 'مثلاً ذرت دامی یا سویا' },
      { id: 'supplement', label: 'مکمل و پرمیکس', placeholder: 'مثلاً پرمیکس ویتامینه' },
      { id: 'mineral_oil', label: 'مواد معدنی و روغن', placeholder: 'مثلاً پودر صدف یا روغن', defaultUnit: 'kg' },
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
      { id: 'antibiotic', label: 'آنتی‌بیوتیک', placeholder: 'مثلاً انروفلوکساسین ۱۰٪' },
      { id: 'vitamin', label: 'ویتامین و الکترولیت', placeholder: 'مثلاً مولتی‌ویتامین AD3E' },
      { id: 'anticoccidial', label: 'کوکسیدیواستات', placeholder: 'مثلاً تولترازوریل ۲.۵٪' },
      { id: 'disinfectant', label: 'ضدعفونی‌کننده', placeholder: 'مثلاً ویرکن اس یا فرمالین', storageDefault: 'room' },
      { id: 'therapeutic', label: 'مکمل درمانی', placeholder: 'مثلاً پروبیوتیک آشامیدنی' },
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
      { id: 'live', label: 'واکسن زنده', placeholder: 'مثلاً واکسن نیوکاسل B1', storageDefault: 'fridge' },
      { id: 'inactivated', label: 'واکسن کشته‌شده / روغنی', placeholder: 'مثلاً نیوکاسل روغنی دوگانه', storageDefault: 'fridge' },
      { id: 'diluent', label: 'حلال واکسن', placeholder: 'مثلاً حلال واکسن مارک', defaultUnit: 'ml', storageDefault: 'room' },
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
    allowedUnits: ['ml', 'l', 'L', 'g', 'kg', 'pack'],
    suggestedSubUnits: [
      { name: 'گالن ۴ لیتری', factor: 4000 },
      { name: 'بسته ۱ کیلویی', factor: 1000 },
    ],
    subcategories: [
      { id: 'distillate', label: 'عرق / هیدروسول', placeholder: 'مثلاً عرق آویشن شیرازی', defaultUnit: 'ml' },
      { id: 'essential_oil', label: 'اسانس / روغن گیاهی', placeholder: 'مثلاً اسانس نعناع فلفلی', defaultUnit: 'ml' },
      { id: 'extract', label: 'عصاره گیاهی', placeholder: 'مثلاً عصاره اکالیپتوس', defaultUnit: 'ml' },
      { id: 'powder', label: 'پودر / گیاه خشک', placeholder: 'مثلاً پودر سیر خوراکی', defaultUnit: 'g' },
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
      { id: 'hall_equip', label: 'تجهیزات سالن', placeholder: 'مثلاً دانخوری بشقابی' },
      { id: 'spare_part', label: 'قطعه یدکی', placeholder: 'مثلاً نیپل آبخوری استیل' },
      { id: 'sensor_tool', label: 'ابزار و سنسور', placeholder: 'مثلاً دماسنج دیجیتال سالن' },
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
      { id: 'packaging', label: 'بسته‌بندی', placeholder: 'مثلاً شانه تخم ۳۰ عددی', defaultUnit: 'pcs' },
      { id: 'litter', label: 'بستر سالن', placeholder: 'مثلاً پوشال چوب خشک', defaultUnit: 'bag' },
      { id: 'fuel', label: 'سوخت و انرژی', placeholder: 'مثلاً گازوئیل هیتر', defaultUnit: 'l' },
      { id: 'biosecurity', label: 'بهداشت و بیوسکیوریتی', placeholder: 'مثلاً دستکش یا آهک پاشی', defaultUnit: 'pack' },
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
      { id: 'fresh', label: 'کود تازه', placeholder: 'مثلاً کود تازه سالن ۱' },
      { id: 'dry', label: 'کود خشک / فرآوری‌شده', placeholder: 'مثلاً کود خشک کیسه‌ای' },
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
