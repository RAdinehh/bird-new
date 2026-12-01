import type { DictionaryEntry } from '../dictionary';

export const DSH_LOCALE = {
  dashboard_overview: { label: 'داشبورد', icon: 'stats', aliases: ['نمای کلی'] },
  } as const satisfies Record<string, DictionaryEntry>;
