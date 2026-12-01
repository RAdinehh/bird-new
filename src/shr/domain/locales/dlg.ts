import type { DictionaryEntry } from '../dictionary';

export const DLG_LOCALE = {
  action_daily_log: { label: 'ثبت روزانه', icon: 'daily_log' },
} as const satisfies Record<string, DictionaryEntry>;
