/**
 * categorySpec.ts — منبع حقیقت واحد (SSOT) برای دسته‌بندی اقلام انبار (WHS)
 *
 * قوانین معماری:
 * 1. تمام فرم‌ها، فیلترها، اعتبارسنجی‌ها و ماژول‌های متصل باید قواعد دسته را از اینجا بخوانند.
 * 2. defaultUnit هر دسته باید حتماً عضوی از allowedUnits همان دسته باشد.
 * 3. قرارداد ورودی/خروجی (ioContract) مشخص می‌کند هر دسته از کدام ماژول ورودی و به کدام ماژول خروجی دارد.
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

export interface CategorySpec {
  id: ItemCategory;
  icon: string;
  defaultUnit: ItemUnit;
  allowedUnits: readonly ItemUnit[];
  suggestedSubUnits: readonly SubUnitPreset[];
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
    namePlaceholder: 'مثلاً تخم نطفه‌دار بوقلمون یا تخم خوراکی',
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
    namePlaceholder: 'مثلاً دان استارتر، ذرت یا کنجاله سویا',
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
    namePlaceholder: 'مثلاً انروفلوکساسین ۱۰٪ یا مولتی‌ویتامین',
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
    namePlaceholder: 'مثلاً واکسن نیوکاسل B1 یا گامبورو',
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
    namePlaceholder: 'مثلاً دانخوری بشقابی یا آبخوری نیپل',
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
    namePlaceholder: 'مثلاً شانه خالی، پوشال بستر یا دستکش',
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
