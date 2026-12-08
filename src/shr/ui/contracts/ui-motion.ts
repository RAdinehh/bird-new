import type { MotionIntent, PerformanceRisk } from './ui-motion.d';

export const UI_MOTION_RULES = {
  /**
   * بازه زمانی مجاز (میلی‌ثانیه) برای حفظ حس سرعت و پاسخ‌گویی.
   */
  durationBoundsMs: {
    minInteractive: 80,
    maxInteractive: 220,
    maxOverlayReveal: 260,
  },

  /**
   * قواعد استفاده از حرکت و عملکرد:
   * - در مسیرهای پرتکرار (مثل تایپ سریع، اسکرول لیست‌های طولانی یا ثبت پیاپی) حرکت سنگین ممنوع است.
   * - در حالت کم‌مصرف (pm-low-power) یا کاهش حرکت سیستم، انیمیشن‌ها و افکت‌های شیشه‌ای خاموش می‌شوند.
   * - لایه‌های شناور/تودرتو باید بدون قفل کردن اسکرول کل صفحه یا ایجاد تداخل z-index مدیریت شوند.
   */
  motionPrinciples: [
    'purposeful-spatial-or-feedback-only',
    'short-non-blocking-durations',
    'prefer-transform-and-opacity',
    'disable-heavy-effects-on-low-power',
    'honor-prefers-reduced-motion',
  ] as const,

  intentToRiskProfile: {
    'tactile-press': 'gpu-cheap',
    'state-change': 'gpu-cheap',
    'overlay-reveal': 'compositor-blur',
    'attention-cue': 'gpu-cheap',
  } satisfies Record<MotionIntent, PerformanceRisk>,
} as const;
