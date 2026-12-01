import type { AppIconKey } from '../icons/AppIcons';
import { normalizePersianText } from './normalizeFa';
import { COMMON_DICTIONARY } from './modules/common';
import { FLOCK_DICTIONARY } from './modules/flock';
import { EGG_DICTIONARY } from './modules/egg';
import { TRADE_DICTIONARY } from './modules/trade';
import { FACILITY_DICTIONARY } from './modules/facility';
import { HEALTH_DICTIONARY } from './modules/health';

export interface DictionaryEntry {
  readonly label: string;
  readonly icon: AppIconKey;
  readonly aliases?: readonly string[];
}

export const DICTIONARY = {
  ...COMMON_DICTIONARY,
  ...FLOCK_DICTIONARY,
  ...EGG_DICTIONARY,
  ...TRADE_DICTIONARY,
  ...FACILITY_DICTIONARY,
  ...HEALTH_DICTIONARY,
} as const satisfies Record<string, DictionaryEntry>;

export type DictionaryKey = keyof typeof DICTIONARY;

export function t(key: DictionaryKey): string {
  return DICTIONARY[key].label;
}

export function tIcon(key: DictionaryKey): AppIconKey {
  return DICTIONARY[key].icon;
}

const TERM_TO_ENTRY = new Map<string, DictionaryEntry>();
for (const entry of Object.values(DICTIONARY) as readonly DictionaryEntry[]) {
  TERM_TO_ENTRY.set(normalizePersianText(entry.label), entry);
  if (entry.aliases) {
    for (const al of entry.aliases) {
      TERM_TO_ENTRY.set(normalizePersianText(al), entry);
    }
  }
}

export function lookupByTerm(rawTerm?: string | null): DictionaryEntry | undefined {
  if (!rawTerm) return undefined;
  return TERM_TO_ENTRY.get(normalizePersianText(rawTerm));
}
