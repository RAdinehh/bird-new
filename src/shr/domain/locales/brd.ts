import type { DictionaryEntry } from '../dictionary';

export const BRD_LOCALE = {
  breed: { label: 'نژاد', icon: 'breed', aliases: ['نژادها'] },
} as const satisfies Record<string, DictionaryEntry>;
