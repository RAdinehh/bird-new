import type { DictionaryEntry } from '../dictionary';

export const BRD_LOCALE = {
  breed: { label: 'نژاد', icon: 'breed', aliases: ['نژادها'] },
  duck: { label: 'اردک', icon: 'duck' },
  turkey: { label: 'بوقلمون', icon: 'turkey' },
  goose: { label: 'غاز', icon: 'goose' },
  quail: { label: 'بلدرچین', icon: 'quail' },
  pigeon: { label: 'کبوتر', icon: 'pigeon' },
  breed_native: { label: 'بومی', icon: 'bird_native' },
  breed_ornamental: { label: 'تزئینی', icon: 'ui_sparkles' },
  swan_goose: { label: 'قوغاز', icon: 'swan_goose' },
} as const satisfies Record<string, DictionaryEntry>;
