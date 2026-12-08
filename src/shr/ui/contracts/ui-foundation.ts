import type {
  EnvironmentCapabilities,
  MotionPolicy,
  SemanticRole,
  SurfaceTier,
  UiMode,
  ViewportIntent,
} from './ui-foundation.d';

export const UI_FOUNDATION_RULES = {
  /**
   * حالت کلاسیک گذرا است و ممکن است در آینده حذف شود؛
   * هیچ قابلیت یا معماری جدیدی نباید به آن وابسته شود.
   */
  transitionalLegacyMode: 'classic' satisfies UiMode,

  /**
   * ترتیب منطقی سطوح برای حفظ مرزبندی و کنتراست در روز، شب و حالت کم‌مصرف.
   */
  surfaceOrder: ['canvas', 'card', 'inset', 'overlay'] satisfies readonly SurfaceTier[],

  /**
   * نقش‌های مجاز معنایی؛ رنگ‌های هشدار و وضعیت باید کنترل‌شده و خوانا باشند.
   */
  semanticRoles: ['neutral', 'accent', 'success', 'warn', 'danger'] satisfies readonly SemanticRole[],

  /**
   * دو مسیر بهره‌برداری بدون تکرار منطق دامنه:
   * - operational: اولویت سرعت عمل، لمس دقیق، فرم‌های تمیز و صرفه‌جویی در باتری
   * - monitoring: اولویت رصد سریع وضعیت، شاخص‌ها، هشدارها و نمایش متوازن در عرض بزرگ‌تر
   */
  viewportIntents: ['operational', 'monitoring'] satisfies readonly ViewportIntent[],

  /**
   * بازه زمانی استاندارد میکرو-تعامل‌ها (میلی‌ثانیه) برای جلوگیری از کندی یا لرزش.
   */
  motionDurationMs: {
    tactilePress: 100,
    stateTransition: 160,
    layerReveal: 220,
  },

  /**
   * محدودیت‌های ایمن حالت شیشه‌ای برای حفظ خوانایی و روانی روی موبایل و دسکتاپ.
   */
  glassPolicy: {
    minOpaqueMixPercent: 86,
    maxBlurPx: 12,
    disableOnLowPower: true,
    disableOnReducedMotion: true,
  },

  /**
   * قواعد پایداری بلندمدت و چندمحیطی:
   * - عدم وابستگی سطح ماژول به window/document
   * - پاک‌سازی لیسنرها/تایمرها و پرهیز از انیمیشن‌های سنگین در لیست‌ها و حالت کم‌مصرف
   * - نگه داشتن رفتار خاص هر ماژول در لایه همان ماژول تا کامپوننت‌های مشترک درهم نریزند
   */
  resiliencePrinciples: [
    'env-safe-no-top-level-dom',
    'single-source-domain-logic',
    'gpu-cheap-transforms-only',
    'strict-low-power-and-reduced-motion-fallback',
    'clean-resource-teardown',
    'shared-components-stay-domain-agnostic',
  ] as const,
} as const;

export function getSafeEnvironmentCapabilities(): EnvironmentCapabilities {
  const hasDom = typeof window !== 'undefined' && typeof document !== 'undefined';
  if (!hasDom) {
    return {
      hasDom: false,
      reducedMotion: true,
      lowPower: true,
      coarsePointer: false,
    };
  }

  const reducedMotion =
    typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false;

  const coarsePointer =
    typeof window.matchMedia === 'function'
      ? window.matchMedia('(pointer: coarse)').matches
      : true;

  const lowPower =
    document.documentElement.classList.contains('pm-low-power') ||
    Boolean(document.body?.classList.contains('pm-low-power'));

  return {
    hasDom: true,
    reducedMotion,
    lowPower,
    coarsePointer,
  };
}

export function resolveMotionPolicy(opts: {
  reducedMotion?: boolean;
  lowPower?: boolean;
}): MotionPolicy {
  if (opts.reducedMotion || opts.lowPower) {
    return 'reduced';
  }
  return 'standard';
}
