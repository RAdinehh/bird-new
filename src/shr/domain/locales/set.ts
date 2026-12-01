import type { DictionaryEntry } from '../dictionary';

export const SET_LOCALE = {
  settings: { label: 'تنظیمات', icon: 'gear_config' },
  set_backup: { label: 'پشتیبان‌گیری', icon: 'gear_config' },
  set_restore: { label: 'بازیابی', icon: 'gear_config' },
  set_theme: { label: 'پوسته ظاهری', icon: 'ui_sparkles' },
  set_dark_mode: { label: 'حالت شب', icon: 'moon_night' },
  set_language: { label: 'زبان برنامه', icon: 'iran' },
  set_storage: { label: 'حافظه و ذخیره‌سازی', icon: 'ui_briefcase' },
  set_archive: { label: 'آرشیو داده‌ها', icon: 'ui_clipboard' },
  set_guide: { label: 'راهنمای سامانه', icon: 'ui_search' },
  set_about: { label: 'درباره سامانه', icon: 'alert_info' },
  set_standards: { label: 'استانداردهای پرورش', icon: 'breed' },
  set_market_prices: { label: 'قیمت‌های بازار', icon: 'scale' },
  set_drive_sync: { label: 'همگام‌سازی ابری', icon: 'gear_config' },
  set_reset_defaults: { label: 'بازنشانی تنظیمات', icon: 'undo_reset' },
} as const satisfies Record<string, DictionaryEntry>;
