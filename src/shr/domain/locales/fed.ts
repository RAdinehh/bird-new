import type { DictionaryEntry } from '../dictionary';

export const FED_LOCALE = {
  feed: { label: 'دان و خوراک', icon: 'feed', aliases: ['خوراک', 'جیره'] },
  calcium: { label: 'کلسیم', icon: 'calcium_powder', aliases: ['کربنات کلسیم', 'پودر صدف'] },
  water: { label: 'آب', icon: 'water', aliases: ['مصرف آب'] },
  meds: { label: 'دارو و درمان', icon: 'meds', aliases: ['دارو'] },
  vaccine: { label: 'واکسن', icon: 'vet_injection', aliases: ['واکسیناسیون'] },
  biosecurity: { label: 'امنیت زیستی', icon: 'biosecurity', aliases: ['ضدعفونی'] },
} as const satisfies Record<string, DictionaryEntry>;
