import type { DictionaryEntry } from '../dictionary';

export const SET_LOCALE = {
  settings: { label: 'تنظیمات', icon: 'gear_config' },
} as const satisfies Record<string, DictionaryEntry>;
