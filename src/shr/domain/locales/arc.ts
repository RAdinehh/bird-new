import type { DictionaryEntry } from '../dictionary';

export const ARC_LOCALE = {
  action_archive: { label: 'آرشیو', icon: 'archive_box', aliases: ['بایگانی'] },
  action_restore: { label: 'بازگردانی', icon: 'ui_restore_folder' },
} as const satisfies Record<string, DictionaryEntry>;
