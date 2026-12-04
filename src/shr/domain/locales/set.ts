import type { DictionaryEntry } from '../dictionary';

export const SET_LOCALE = {
  settings: { label: 'تنظیمات', icon: 'gear_config' },
  set_backup: { label: 'پشتیبان‌گیری', icon: 'cloud_upload_blue' },
  set_restore: { label: 'بازیابی', icon: 'ui_restore_folder' },
  set_theme: { label: 'پوسته ظاهری', icon: 'palette' },
  set_dark_mode: { label: 'حالت شب', icon: 'moon_night' },
  set_language: { label: 'زبان برنامه', icon: 'iran' },
  set_storage: { label: 'حافظه و ذخیره‌سازی', icon: 'ui_briefcase' },
  set_archive: { label: 'آرشیو داده‌ها', icon: 'archive_box_amber' },
  set_guide: { label: 'راهنمای سامانه', icon: 'ui_search' },
  set_about: { label: 'درباره سامانه', icon: 'ui_guide_book' },
  set_standards: { label: 'استانداردهای پرورش', icon: 'guide_book_teal' },
  set_market_prices: { label: 'قیمت‌های بازار', icon: 'price_chart_trend' },
  set_drive_sync: { label: 'همگام‌سازی ابری', icon: 'cloud_sync_dual' },
  set_reset_defaults: { label: 'بازنشانی تنظیمات', icon: 'undo_reset' },
} as const satisfies Record<string, DictionaryEntry>;
