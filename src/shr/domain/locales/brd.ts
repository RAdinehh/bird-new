import type { DictionaryEntry } from '../dictionary';

export const BRD_LOCALE = {
  breed: { label: 'نژاد', icon: 'breed', aliases: ['نژادها'] },
  duck: { label: 'اردک', icon: 'tag' },
  turkey: { label: 'بوقلمون', icon: 'tag' },
  goose: { label: 'غاز', icon: 'tag' },
  quail: { label: 'بلدرچین', icon: 'tag' },
  pigeon: { label: 'کبوتر', icon: 'tag' },
  breed_native: { label: 'بومی', icon: 'tag' },
  breed_ornamental: { label: 'تزئینی', icon: 'tag' },
  } as const satisfies Record<string, DictionaryEntry>;
