export type UiMode = 'classic' | 'bento';

export type ThemeMode = 'light' | 'dark';

/**
 * سطوح لایه‌بندی سطحی (Surface Layering) از پایین به بالا:
 * - canvas: بوم اصلی صفحه
 * - card: کارت استاندارد محتوا
 * - inset: زیربخش یا فیلد توکار داخل کارت
 * - overlay: لایه پوششی/شناور کنترل‌شده (شیشه یا پاپ‌آور)
 */
export type SurfaceTier = 'canvas' | 'card' | 'inset' | 'overlay';

/**
 * نقش معنایی رنگ‌ها؛ از کد رنگ خام در کامپوننت‌ها استفاده نمی‌شود.
 */
export type SemanticRole = 'neutral' | 'accent' | 'success' | 'warn' | 'danger';

/**
 * سیاست حرکت و افکت‌های بصری با احترام به کاهش حرکت و حالت کم‌مصرف.
 */
export type MotionPolicy = 'standard' | 'subtle' | 'reduced';

/**
 * سناریوی بهره‌برداری نمایشی برای حفظ یکپارچگی منطق و داده در نماهای مختلف:
 * - operational: کاربری میدانی/عملیاتی و ثبت سریع (موبایل/اندروید)
 * - monitoring: رصد مدیریتی، شاخص‌ها، روندها و هشدارها (وب/میز کار/نمای سبک)
 */
export type ViewportIntent = 'operational' | 'monitoring';

/**
 * ایمنی محیطی برای اجرا در مرورگر، دسکتاپ، نمای سبک یا شرایط غیرمرورگری/محدود.
 */
export interface EnvironmentCapabilities {
  hasDom: boolean;
  reducedMotion: boolean;
  lowPower: boolean;
  coarsePointer: boolean;
}
