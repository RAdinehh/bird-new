import type { DictionaryEntry } from '../dictionary';

export const FED_LOCALE = {
  feed: { label: 'دان و خوراک', icon: 'feed', aliases: ['خوراک', 'جیره'] },
  calcium: { label: 'کلسیم', icon: 'calcium_powder', aliases: ['کربنات کلسیم', 'پودر صدف'] },
  water: { label: 'آب', icon: 'water', aliases: ['مصرف آب'] },
  meds: { label: 'دارو و درمان', icon: 'meds', aliases: ['دارو'] },
  vaccine: { label: 'واکسن', icon: 'vet_injection', aliases: ['واکسیناسیون'] },
  biosecurity: { label: 'امنیت زیستی', icon: 'biosecurity', aliases: ['ضدعفونی'] },
  feed_grain: { label: 'دان', icon: 'corn' },
  nutrient_protein: { label: 'پروتئین', icon: 'soybean_meal' },
  nutrient_energy: { label: 'انرژی', icon: 'power' },
  nutrient_phosphorus: { label: 'فسفر', icon: 'phosphorus_calcium' },
  nutrient_methionine: { label: 'متیونین', icon: 'amino_acid' },
  nutrient_lysine: { label: 'لیزین', icon: 'amino_acid' },
  growth_stage: { label: 'مرحله', icon: 'stats' },
  } as const satisfies Record<string, DictionaryEntry>;
