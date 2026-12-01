import type { DictionaryEntry } from '../dictionary';

export const CAL_LOCALE = {
  calendar_view: { label: 'تقویم', icon: 'date', aliases: ['رویدادها'] },
} as const satisfies Record<string, DictionaryEntry>;
