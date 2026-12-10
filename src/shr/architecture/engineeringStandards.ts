export type EngineeringDomain =
  | 'planning_and_phasing'
  | 'discovery_and_scope'
  | 'architecture_and_ssot'
  | 'code_quality_and_types'
  | 'data_and_transactions'
  | 'debugging_and_resilience'
  | 'ui_ux_and_rtl'
  | 'security_and_verification';

export type PracticeArea =
  | 'coding_style'
  | 'root_cause_debugging'
  | 'global_standards'
  | 'feature_and_pattern_growth'
  | 'complex_scenarios';

export type RuleSeverity = 'error' | 'warn';

export interface EngineeringStandardRule {
  readonly id: string;
  readonly domain: EngineeringDomain;
  readonly practice: PracticeArea;
  readonly severity: RuleSeverity;
  readonly title: string;
  readonly rule: string;
  readonly checkMethod: string;
  readonly falsePositiveReviewNote?: string;
}

export const ENGINEERING_STANDARDS: readonly EngineeringStandardRule[] = [
  {
    id: 'PLN-01',
    domain: 'planning_and_phasing',
    practice: 'feature_and_pattern_growth',
    severity: 'error',
    title: 'فازبندی، نقشه راه و حرکت مرحله‌به‌مرحله',
    rule: 'پیش از تغییرات چندبخشی یا افزودن قابلیت/الگو، فازها و اولویت‌ها را مشخص کن؛ از زیربنای ریشه‌ای شروع کن و در پایان هر فاز، خروجی و اثر را بسنج.',
    checkMethod: 'تعریف فازها و اولویت‌ها پیش از تغییر و راستی‌آزمایی پایان هر فاز',
  },
  {
    id: 'DSC-01',
    domain: 'discovery_and_scope',
    practice: 'feature_and_pattern_growth',
    severity: 'error',
    title: 'کشف وضعیت موجود، نقاط اثر و هم‌خانواده‌ها',
    rule: 'قبل از تغییر، کد و منطق واقعی بخش را بررسی کن تا کارهای انجام‌شده، موارد ناقص، زنجیره اثر و هم‌خانواده‌ها مشخص شوند؛ الگوی موجود را در صورت تطابق گسترش بده و بدون نیاز واقعی الگوی موازی نساز.',
    checkMethod: 'بررسی کد و هم‌خانواده‌ها پیش از ویرایش و پایش اثر پس از تغییر',
  },
  {
    id: 'ARC-01',
    domain: 'architecture_and_ssot',
    practice: 'global_standards',
    severity: 'error',
    title: 'مرز لایه‌ها، جهت وابستگی و منبع حقیقت واحد (SSOT)',
    rule: 'نمایش، منطق دامنه و ذخیره را جدا نگه دار؛ وابستگی بین ماژول‌ها را از مسیر مجاز و قرارداد روشن انجام بده و یک مرجع حقیقت واحد برای داده و محاسبه حفظ کن.',
    checkMethod: 'گاردهای معماری، بررسی importها و کنترل SSOT',
  },
  {
    id: 'COD-01',
    domain: 'code_quality_and_types',
    practice: 'coding_style',
    severity: 'error',
    title: 'تک‌مسئولیتی، پرهیز از تکرار و تایپ‌ایمنی',
    rule: 'هر واحد یک مسئولیت منسجم داشته باشد، از تکثیر منطق یا پیچیده‌سازی اضافی بپرهیز و بدون دلیل مستند از any یا as any استفاده نکن.',
    checkMethod: 'tsc --noEmit و بازبینی ساختار توابع و تایپ‌ها',
  },
  {
    id: 'DAT-01',
    domain: 'data_and_transactions',
    practice: 'complex_scenarios',
    severity: 'error',
    title: 'هویت پایدار، مرز صفر/نامشخص و تراکنش اتمی',
    rule: 'در سناریوهای پیچیده و چندبخشی، شناسه پایدار را از برچسب نمایشی جدا کن، صفر را با نامشخص یکی نگیر، تاریخچه را پاک نکن و عملیات وابسته به هم را به صورت اتمی و سازگار با حالت آفلاین اجرا کن.',
    checkMethod: 'تست‌های یکپارچگی، rollback، مرز صفر/نامشخص و مهاجرت داده',
  },
  {
    id: 'DBG-01',
    domain: 'debugging_and_resilience',
    practice: 'root_cause_debugging',
    severity: 'error',
    title: 'درمان ریشه‌ای، عدم بلعیدن خطا و تست رگرسیون',
    rule: 'علت ریشه‌ای خطا را حل کن نه وصله سطحی؛ خطاها را با catch خالی نپوشان، خطای واقعی را به لایه تصمیم/کاربر برسان، ورودی کاربر را در خطای قابل اصلاح حفظ کن و برای باگ‌های مهم تست رگرسیون بساز.',
    checkMethod: 'بررسی مسیرهای خطا، بازتولید خطا و اجرای تست‌های رگرسیون',
  },
  {
    id: 'UIX-01',
    domain: 'ui_ux_and_rtl',
    practice: 'global_standards',
    severity: 'warn',
    title: 'هماهنگی UI/UX، راست‌به‌چپ (RTL) و بازبینی فایل در سخت‌گیری کاذب',
    rule: 'از کامپوننت‌ها و توکن‌های مشترک و استانداردهای پذیرفته‌شده استفاده کن، چیدمان RTL، اعداد/تاریخ، هدف لمسی و حالت‌های خالی/خطا/در حال انجام را حفظ کن و در صورت بروز سخت‌گیری، کد و منطق واقعی فایل را بازبینی کن.',
    checkMethod: 'گاردهای UI و بازبینی کد و چیدمان در سناریوهای مختلف',
    falsePositiveReviewNote: 'اگر قاعده یا گاردی روی یک الگوی درست خطا داد، فایل و منطق را بازبینی کن و فقط با دلیل روشن تصمیم بگیر.',
  },
  {
    id: 'VER-01',
    domain: 'security_and_verification',
    practice: 'complex_scenarios',
    severity: 'error',
    title: 'بررسی محتوایی تست‌ها، امنیت مرزها و راستی‌آزمایی کامل',
    rule: 'پیش از ساخت تست جدید، محتوای واقعی تست‌های موجود را بررسی کن تا تکراری یا سطحی نباشد؛ ورودی‌های بیرونی را در مرز اعتبارسنجی کن، رازها را لو نده و قبل از پایان کار، بررسی تایپ و تست‌ها/گاردها را اجرا کن.',
    checkMethod: 'مقایسه محتوای تست‌ها و اجرای tsc و vitest',
  },
] as const;

export function getRulesByDomain(domain: EngineeringDomain): readonly EngineeringStandardRule[] {
  return ENGINEERING_STANDARDS.filter((item) => item.domain === domain);
}

export function getRulesByPractice(practice: PracticeArea): readonly EngineeringStandardRule[] {
  return ENGINEERING_STANDARDS.filter((item) => item.practice === practice);
}

export function getStrictRules(): readonly EngineeringStandardRule[] {
  return ENGINEERING_STANDARDS.filter((item) => item.severity === 'error');
}

export function getWarningRules(): readonly EngineeringStandardRule[] {
  return ENGINEERING_STANDARDS.filter((item) => item.severity === 'warn');
}
