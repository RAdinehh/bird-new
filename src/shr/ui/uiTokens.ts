/**
 * توکن‌های مرکزی سیستم طراحی (Design System Tokens)
 * با تغییر هر عدد در این فایل، کل بخش‌های متصل در سراسر برنامه به صورت یکپارچه به‌روز می‌شوند.
 */
export const UI_TOKENS = {
  icon: {
    /** آیکون سرتیتر گروه‌های فرم (مثل هویت، مکان، تاریخ‌ها، برنامه واکسن) - استاندارد: 20px */
    sectionHeader: 20,
    /** آیکون داخل فیلدها و دکمه‌های انتخاب بسته - استاندارد: 20px */
    fieldControl: 20,
    /** آیکون ردیف‌های لیست بازشده (Bottom Sheet / Modal) - استاندارد: 24px */
    modalOption: 24,
    /** آیکون کارت‌های آماری و شاخص‌های کلیدی - استاندارد: 26px */
    kpiCard: 26,
    /** آیکون‌های کوچک راهنما و هشدارهای خطی - استاندارد: 15px */
    inlineHint: 15,
  },
  sectionHeader: {
    fontSize: 'var(--fs-base)',
    fontWeight: 700,
    gap: 6,
    paddingTop: 10,
    marginBottom: 8,
  },
} as const;
