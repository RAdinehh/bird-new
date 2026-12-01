import type { DictionaryEntry } from '../dictionary';

export const ARC_LOCALE = {
  action_archive: { label: 'آرشیو', icon: 'archive_box', aliases: ['بایگانی'] },
  action_restore: { label: 'بازگردانی', icon: 'ui_restore_folder' },
  not_recorded: { label: 'ثبت نشده', icon: 'unknown' },
  lower_is_better: { label: 'کمتر بهتر', icon: 'profit_trend' },
  higher_is_better: { label: 'بیشتر بهتر', icon: 'trophy' },
  } as const satisfies Record<string, DictionaryEntry>;
