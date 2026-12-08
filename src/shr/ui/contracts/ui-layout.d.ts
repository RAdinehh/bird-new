/**
 * وزن و نقش تایپوگرافی برای حفظ سلسله‌مراتب خوانایی در نماهای عملیاتی و رصدی.
 */
export type TypographyRole =
  | 'pageTitle'
  | 'sectionTitle'
  | 'cardTitle'
  | 'metricValue'
  | 'body'
  | 'label'
  | 'hint';

/**
 * سطح افشای اطلاعات برای جلوگیری از شلوغی نگاه اول و حفظ جزئیات در دسترس.
 */
export type DisclosureLevel = 'primary' | 'contextual' | 'advanced';

/**
 * ریتم شبکه بنتو بر اساس اولویت داده و فضای موجود.
 */
export type BentoRhythm = 'compact-grid' | 'balanced-cards' | 'monitoring-overview';
