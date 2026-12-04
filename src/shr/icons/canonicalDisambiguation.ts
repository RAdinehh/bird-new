/**
 * Sub-Phase 1.3: Canonical Disambiguation Table (Single Source of Truth)
 * Defines concepts that MUST NOT share the same underlying SVG asset.
 */
export interface DisambiguationGroup {
  readonly id: string;
  readonly description: string;
  readonly distinctConcepts: readonly string[];
}

export const DISAMBIGUATION_GROUPS: readonly DisambiguationGroup[] = [
  {
    id: 'system_navigation_vs_config',
    description: 'تنظیمات کل برنامه، پیکربندی فنی، ماژول‌ها، منوی پایین و دسترسی سریع مفاهیم مجزا هستند',
    distinctConcepts: [
      'nav.settings',
      'settings.config',
      'settings.modules',
      'settings.bottom_nav',
      'dashboard.quick_actions',
    ],
  },
  {
    id: 'storage_vs_save_vs_archive',
    description: 'پشتیبان‌گیری و فضای ذخیره‌سازی با دکمه ذخیره فرم و بخش آرشیو یکسان نیستند',
    distinctConcepts: [
      'settings.backup',
      'action.save',
      'nav.archive',
      'doc.storage_size',
    ],
  },
  {
    id: 'trades_vs_partnership',
    description: 'کل ماژول معاملات باید از زیرنوع معامله شراکتی متمایز باشد',
    distinctConcepts: [
      'nav.trades',
      'trade.type.partnership',
    ],
  },
  {
    id: 'warehouse_in_vs_document',
    description: 'ورود کالا به انبار نباید آیکون سند/فایل داشته باشد',
    distinctConcepts: [
      'warehouse.stock_in',
      'doc.file',
    ],
  },
  {
    id: 'logs_vs_legal_terms',
    description: 'ثبت روزانه و لاگ سیستم از شرایط استفاده مجزا هستند',
    distinctConcepts: [
      'dlg.daily_log',
      'settings.system_logs',
      'about.terms_of_use',
    ],
  },
] as const;
