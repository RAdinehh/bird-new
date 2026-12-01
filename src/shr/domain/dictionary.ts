import type { AppIconKey } from '../icons/AppIcons';
import { normalizePersianText } from './normalizeFa';
import { SHR_LOCALE } from './locales/shr';
import { TRA_LOCALE } from './locales/tra';
import { FLK_LOCALE } from './locales/flk';
import { EGG_LOCALE } from './locales/egg';
import { INC_LOCALE } from './locales/inc';
import { HAL_LOCALE } from './locales/hal';
import { WHS_LOCALE } from './locales/whs';
import { FED_LOCALE } from './locales/fed';
import { DLG_LOCALE } from './locales/dlg';
import { BRD_LOCALE } from './locales/brd';
import { CTC_LOCALE } from './locales/ctc';
import { ALT_LOCALE } from './locales/alt';
import { CAL_LOCALE } from './locales/cal';
import { REP_LOCALE } from './locales/rep';
import { DSH_LOCALE } from './locales/dsh';
import { ARC_LOCALE } from './locales/arc';
import { DOC_LOCALE } from './locales/doc';
import { SET_LOCALE } from './locales/set';

export interface DictionaryEntry {
  readonly label: string;
  readonly icon: AppIconKey;
  readonly aliases?: readonly string[];
}

export const DICTIONARY = {
  ...SHR_LOCALE,
  ...TRA_LOCALE,
  ...FLK_LOCALE,
  ...EGG_LOCALE,
  ...INC_LOCALE,
  ...HAL_LOCALE,
  ...WHS_LOCALE,
  ...FED_LOCALE,
  ...DLG_LOCALE,
  ...BRD_LOCALE,
  ...CTC_LOCALE,
  ...ALT_LOCALE,
  ...CAL_LOCALE,
  ...REP_LOCALE,
  ...DSH_LOCALE,
  ...ARC_LOCALE,
  ...DOC_LOCALE,
  ...SET_LOCALE,
} as const satisfies Record<string, DictionaryEntry>;

export type DictionaryKey = keyof typeof DICTIONARY;

export function t(key: DictionaryKey): string {
  return DICTIONARY[key]?.label ?? key;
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
