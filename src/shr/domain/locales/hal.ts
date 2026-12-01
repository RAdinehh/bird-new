import type { DictionaryEntry } from '../dictionary';

export const HAL_LOCALE = {
  hall: { label: 'سالن', icon: 'hall', aliases: ['سالن‌ها', 'مرغداری'] },
  zone: { label: 'بخش / زون', icon: 'zone', aliases: ['بخش‌بندی سالن'] },
  climate: { label: 'اقلیم و دما', icon: 'climate', aliases: ['دما', 'تهویه'] },
  litter: { label: 'بستر', icon: 'litter' },
} as const satisfies Record<string, DictionaryEntry>;
