import type { BreedModuleUiPolicy } from './ui-breed-module.d';

export const UI_BREED_MODULE_RULES = {
  /**
   * منطق گونه، نژاد و استانداردها در ماژول‌های منطقی می‌ماند؛
   * لایه نمایش فقط شاخص‌ها و مشخصات را با ریتم خوانا ارائه می‌دهد.
   */
  policy: {
    tabularNumericValues: true,
    compactStatRows: true,
    confirmDestructiveActions: true,
  } satisfies BreedModuleUiPolicy,

  /**
   * سناریوهای لبه‌ای که در پرنده و نژاد باید ایمن باشند:
   * - نام طولانی پرنده یا نژاد
   * - لیست خالی یا تعداد بالای نژادها
   * - حالت کم‌مصرف و کاهش حرکت
   */
  edgeCases: [
    'long-bird-or-breed-names',
    'empty-or-large-breed-lists',
    'low-power-and-reduced-motion',
  ] as const,
} as const;
