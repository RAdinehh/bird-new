import type { DictionaryEntry } from '../dictionary';

export const ALT_LOCALE = {
  reminder: { label: 'یادآور', icon: 'reminder', aliases: ['هشدار'] },
  } as const satisfies Record<string, DictionaryEntry>;
