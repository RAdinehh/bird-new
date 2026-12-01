import type { DictionaryEntry } from '../dictionary';

export const WHS_LOCALE = {
  inventory: { label: 'انبار', icon: 'inventory', aliases: ['موجودی انبار'] },
  equipment: { label: 'تجهیزات', icon: 'equipment', aliases: ['لوازم و ماشین‌آلات'] },
  equipment_item: { label: 'تجهیز', icon: 'equipment', aliases: ['دستگاه'] },
  feeder: { label: 'دانخوری', icon: 'feeder' },
  drinker: { label: 'آبخوری', icon: 'drinker' },
  } as const satisfies Record<string, DictionaryEntry>;
