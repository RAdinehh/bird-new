import type { DictionaryEntry } from '../dictionary';

export const HEALTH_DICTIONARY = {
  feed: { label: 'دان و خوراک', icon: 'feed', aliases: ['خوراک', 'جیره'] },
  calcium: { label: 'کلسیم', icon: 'calcium_powder', aliases: ['کربنات کلسیم', 'پودر صدف'] },
  water: { label: 'آب', icon: 'water', aliases: ['مصرف آب'] },
  meds: { label: 'دارو و درمان', icon: 'meds', aliases: ['دارو'] },
  vaccine: { label: 'واکسن', icon: 'vet_injection', aliases: ['واکسیناسیون'] },
  biosecurity: { label: 'امنیت زیستی', icon: 'biosecurity', aliases: ['ضدعفونی'] },
  mortality: { label: 'تلفات', icon: 'mortality', aliases: ['مرگ‌ومیر'] },
  climate: { label: 'اقلیم و دما', icon: 'climate', aliases: ['دما', 'تهویه'] },
} as const satisfies Record<string, DictionaryEntry>;
