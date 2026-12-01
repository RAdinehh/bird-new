import type { DictionaryEntry } from '../dictionary';

export const FACILITY_DICTIONARY = {
  hall: { label: 'سالن', icon: 'hall', aliases: ['سالن‌ها', 'مرغداری'] },
  zone: { label: 'بخش / زون', icon: 'zone', aliases: ['بخش‌بندی سالن'] },
  inventory: { label: 'انبار', icon: 'inventory', aliases: ['موجودی انبار'] },
  equipment: { label: 'تجهیزات', icon: 'equipment', aliases: ['لوازم و ماشین‌آلات'] },
  equipment_item: { label: 'تجهیز', icon: 'equipment', aliases: ['دستگاه'] },
  feeder: { label: 'دانخوری', icon: 'feeder' },
  drinker: { label: 'آبخوری', icon: 'drinker' },
  litter: { label: 'بستر', icon: 'litter' },
} as const satisfies Record<string, DictionaryEntry>;
