/**
 * توکن‌های مرکزی سیستم طراحی (Design System Tokens)
 * با تغییر هر عدد در این فایل، کل بخش‌های متصل در سراسر برنامه به صورت یکپارچه به‌روز می‌شوند.
 */
export const UI_TOKENS = {
  icon: {
    /** آیکون‌های کوچک راهنما، قفل، برچسب‌های وضعیت و هشدارهای خطی (بازه قبلی: 12-16px) */
    inlineHint: 16,
    /** آیکون داخل فیلدها، تب‌ها و دکمه‌های انتخاب بسته با ارتفاع 38px (بازه قبلی: 17-20px) */
    fieldControl: 20,
    /** آیکون سرتیتر گروه‌های فرم مثل هویت، مکان، تاریخ‌ها، واکسن (بازه قبلی: 21-22px) */
    sectionHeader: 22,
    /** آیکون ردیف‌های لیست بازشده در مودال و Bottom Sheet (بازه قبلی: 24px) */
    modalOption: 21,
    /** آیکون داخل کادر مربعی کارت‌ها مثل سالن و گله (کادر 40–48px) */
    cardAvatar: 30,
    /** آیکون کارت‌های آماری و شاخص‌های کلیدی بالای صفحات (بازه قبلی: 26-32px) */
    kpiCard: 32,
    /** آیکون مودال‌های انتخاب و کارت‌های گالری (بازه قبلی: 34-42px) */
    galleryCard: 40,
    /** آیکون‌های بزرگ صفحات خالی و شروع سریع (بازه قبلی: 44-52px) */
    heroEmpty: 46,
  },
  sectionHeader: {
    fontSize: 'var(--fs-base)',
    fontWeight: 700,
    gap: 6,
    paddingTop: 10,
    marginBottom: 8,
  },
} as const;

export * from './contracts/ui-foundation';
export * from './contracts/ui-layout';
export * from './contracts/ui-motion';
export * from './contracts/ui-accessibility';
export * from './contracts/ui-breed-module';
export * from './semanticDomain';
