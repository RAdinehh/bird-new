import type { DictionaryEntry } from '../dictionary';

export const REP_LOCALE = {
  action_export: { label: 'خروجی گزارش', icon: 'export_report' },
} as const satisfies Record<string, DictionaryEntry>;
