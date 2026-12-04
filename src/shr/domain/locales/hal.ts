import type { DictionaryEntry } from '../dictionary';

export const HAL_LOCALE = {
  hall: { label: 'سالن', icon: 'hall', aliases: ['سالن‌ها', 'مرغداری'] },
  zone: { label: 'بخش / زون', icon: 'zone', aliases: ['بخش‌بندی سالن'] },
  climate: { label: 'اقلیم و دما', icon: 'climate', aliases: ['دما', 'تهویه'] },
  litter: { label: 'بستر', icon: 'litter' },
  hall_capacity: { label: 'ظرفیت', icon: 'flocks_group' },
  hall_section: { label: 'بخش', icon: 'hall_zones' },
  unit_head: { label: 'راس', icon: 'bird' },
  } as const satisfies Record<string, DictionaryEntry>;
