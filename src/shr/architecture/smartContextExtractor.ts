import type { SectionDimensionKey } from './moduleChecklist';
import { ENGINEERING_STANDARDS, type EngineeringStandardRule } from './engineeringStandards';

export type TaskFocusIntent = 'discovery' | 'debugging' | 'testing' | 'phasing_and_rework' | 'general';

export interface ExtractedChecklistDimension {
  readonly index: number;
  readonly dimension: string;
  readonly title: string;
  readonly sectionName: string;
  readonly done: boolean;
}

export interface ExtractedSectionContext {
  readonly sectionName: string;
  readonly intent: TaskFocusIntent;
  readonly matchedRules: readonly EngineeringStandardRule[];
  readonly checklist: readonly ExtractedChecklistDimension[];
  readonly antiForgetReminders: readonly string[];
}

const BASE_TEN_DIMENSIONS: readonly { readonly dimension: string; readonly title: string }[] = [
  { dimension: 'identity_and_name', title: 'نام و هویت بخش' },
  { dimension: 'core_responsibilities', title: 'وظایف اصلی' },
  { dimension: 'execution_flow', title: 'عملکرد و جریان اجرا' },
  { dimension: 'structures_and_types', title: 'ساختارها و تایپ‌ها' },
  { dimension: 'root_cause_bugs', title: 'باگ‌ها و ریشه‌یابی' },
  { dimension: 'relations_and_coupling', title: 'روابط و وابستگی‌ها' },
  { dimension: 'inputs_and_outputs', title: 'ورودی‌ها و خروجی‌ها' },
  { dimension: 'calculations_and_invariants', title: 'محاسبات و قیود پایدار' },
  { dimension: 'libraries_and_tooling', title: 'کتابخانه‌ها و ابزارها' },
  { dimension: 'phasing_rework_and_dedup', title: 'فازبندی، اصلاح فاز اشتباه و جلوگیری از دوباره‌کاری' },
];

function scoreRuleForIntent(rule: EngineeringStandardRule, sectionLower: string, intent: TaskFocusIntent): number {
  let score = rule.severity === 'error' ? 2 : 1;
  if (intent === 'debugging' && (rule.practice === 'root_cause_debugging' || rule.domain === 'debugging_and_resilience')) {
    score += 10;
  }
  if (intent === 'testing' && (rule.practice === 'complex_scenarios' || rule.domain === 'security_and_verification')) {
    score += 10;
  }
  if (intent === 'phasing_and_rework' && (rule.domain === 'planning_and_phasing' || rule.practice === 'feature_and_pattern_growth')) {
    score += 10;
  }
  if (intent === 'discovery' && (rule.domain === 'discovery_and_scope' || rule.domain === 'architecture_and_ssot')) {
    score += 10;
  }
  if (sectionLower && (rule.title.toLowerCase().includes(sectionLower) || rule.rule.toLowerCase().includes(sectionLower))) {
    score += 5;
  }
  return score;
}

export function extractSmartContext(
  sectionName: string,
  intent: TaskFocusIntent = 'general',
  maxRules = 6,
): ExtractedSectionContext {
  const cleanSection = sectionName.trim() || 'بخش عمومی';
  const sectionLower = cleanSection.toLowerCase();
  const limit = Math.max(1, maxRules);

  const matchedRules = [...ENGINEERING_STANDARDS]
    .sort((a, b) => scoreRuleForIntent(b, sectionLower, intent) - scoreRuleForIntent(a, sectionLower, intent))
    .slice(0, limit);

  const checklist: ExtractedChecklistDimension[] = BASE_TEN_DIMENSIONS.map((item, idx) => ({
    index: idx + 1,
    dimension: item.dimension,
    title: item.title,
    sectionName: cleanSection,
    done: false,
  }));

  const antiForgetReminders: readonly string[] = [
    'پیش از نوشتن تست یا تغییر کد، رفتار واقعی کد و تست‌های موجود را ببین تا حدس یا دوباره‌کاری نشود.',
    'خطا را در catch خالی نپوشان؛ مرز صفر، مقدار منفی/نامشخص و بازگشت‌پذیری را صریح نگه دار.',
    'اگر فاز یا تغییر اشتباه بود مسیر را اصلاح کن و در پایان کار، موارد باقی‌مانده را گزارش بده.',
  ];

  return {
    sectionName: cleanSection,
    intent,
    matchedRules,
    checklist,
    antiForgetReminders,
  };
}
