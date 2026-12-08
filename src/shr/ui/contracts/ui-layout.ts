import type { BentoRhythm, DisclosureLevel, TypographyRole } from './ui-layout.d';

export const UI_LAYOUT_RULES = {
  /**
   * مقیاس فاصله‌گذاری استاندارد (پیکسل) برای حفظ ریتم منظم بین کارت‌ها و بخش‌ها.
   */
  spacingScalePx: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 24,
  },

  /**
   * قواعد تایپوگرافی داده‌محور:
   * - اعداد شمارشی، تاریخ، سن و مبالغ باید از اعداد هم‌عرض (tabular-nums) استفاده کنند.
   * - در حالت دارک، متون راهنما و فرعی نباید در پس‌زمینه محو شوند.
   */
  typographyRules: {
    tabularNumbersOnMetrics: true,
    preventTextOverflowInFlexAndGrid: true,
    rtlAwareAlignment: true,
  },

  /**
   * سطوح مجاز نمایش اطلاعات.
   */
  disclosureLevels: ['primary', 'contextual', 'advanced'] satisfies readonly DisclosureLevel[],

  /**
   * الگوهای ریتم بنتو در نماهای مختلف.
   */
  bentoRhythms: ['compact-grid', 'balanced-cards', 'monitoring-overview'] satisfies readonly BentoRhythm[],
} as const;

export function roleHasTabularNumerics(role: TypographyRole): boolean {
  return role === 'metricValue';
}
