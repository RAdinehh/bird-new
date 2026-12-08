import type { ErgonomicTargetRole, TouchTargetSpec } from './ui-accessibility.d';

export const UI_ACCESSIBILITY_RULES = {
  /**
   * حداقل ابعاد لمسی و فاصله ایمن برای جلوگیری از خطای لمس روی موبایل و تبلت.
   */
  touchTargets: {
    'primary-action': { minHeightPx: 44, minGapPx: 8 },
    'destructive-action': { minHeightPx: 44, minGapPx: 10 },
    'nav-item': { minHeightPx: 44, minGapPx: 4 },
    'form-field': { minHeightPx: 42, minGapPx: 8 },
  } satisfies Record<ErgonomicTargetRole, TouchTargetSpec>,

  /**
   * قواعد دسترسی‌پذیری و کنتراست:
   * - پیام‌های وضعیت و خطا نباید فقط با رنگ منتقل شوند (همراه با متن/آیکون/ساختار).
   * - فوکوس کیبورد/پیمایش (`focus-visible`) باید واضح و غیرمبهم باشد.
   * - در مودال‌ها و دیالوگ‌ها، فوکوس به عنصر منطقی بازگردد و در حالات خطر روی مسیر امن قرار گیرد.
   */
  accessibilityPrinciples: [
    'never-rely-on-color-alone',
    'clear-focus-visible-indicator',
    'safe-default-focus-on-destructive-dialogs',
    'restorable-focus-on-overlay-close',
    'high-contrast-across-light-and-dark',
  ] as const,
} as const;
