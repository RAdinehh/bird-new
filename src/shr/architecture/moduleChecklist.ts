import { getRemainingWorkItems, markWorkItemDone, summarizeWorkProgress, type TrackedWorkItem } from './workTracker';

export type SectionDimensionKey =
  | 'identity_and_name'
  | 'responsibilities'
  | 'behavior_and_flow'
  | 'structures_and_types'
  | 'root_cause_bugs'
  | 'relations_and_coupling'
  | 'inputs_and_outputs'
  | 'calculations_and_invariants'
  | 'libraries_and_deps'
  | 'phasing_rework_and_dedup';

export interface SectionDimensionSpec {
  readonly key: SectionDimensionKey;
  readonly title: string;
  readonly guidingQuestion: string;
  readonly generalLaw: string;
}

export const DEFAULT_SECTION_DIMENSIONS: readonly SectionDimensionSpec[] = [
  {
    key: 'identity_and_name',
    title: 'نام و هویت بخش',
    guidingQuestion: 'اسم این بخش چیست و محدوده دقیق آن کجاست؟',
    generalLaw: 'محدوده بخش را به صورت عمومی و شفاف تعریف کن و فایل‌ها و مرزهای واقعی را بررسی کن.',
  },
  {
    key: 'responsibilities',
    title: 'وظایف اصلی بخش',
    guidingQuestion: 'وظایف این بخش چیست و چه چیزی در وظیفه آن نیست؟',
    generalLaw: 'مسئولیت‌ها را مشخص و متمرکز نگه دار تا هر بخش کار خودش را انجام دهد.',
  },
  {
    key: 'behavior_and_flow',
    title: 'عملکرد و جریان اجرا',
    guidingQuestion: 'این بخش در حالت عادی، مرزی و خطا چطور عمل می‌کند؟',
    generalLaw: 'مسیر اجرای اصلی، حالت‌های مرزی و مسیرهای خطا را صریح نگه دار و خطا را بی‌صدا نپوشان.',
  },
  {
    key: 'structures_and_types',
    title: 'ساختارها، مدل‌ها و تایپ‌ها',
    guidingQuestion: 'ساختارهای داده، تایپ‌ها و کامپوننت‌های این بخش کدام‌اند؟',
    generalLaw: 'از ساختارها و تایپ‌های دقیق و استاندارد استفاده کن و از any بی‌دلیل بپرهیز.',
  },
  {
    key: 'root_cause_bugs',
    title: 'باگ‌ها و ریشه‌یابی',
    guidingQuestion: 'باگ‌ها کجا هستند و اگر ریشه‌ای یا قدیمی باشند چطور باید رفع شوند؟',
    generalLaw: 'علت ریشه‌ای باگ را پیدا و درمان کن، هم‌خانواده‌ها را بررسی کن و تست رگرسیون بساز.',
  },
  {
    key: 'relations_and_coupling',
    title: 'روابط و وابستگی بین‌بخش‌ها',
    guidingQuestion: 'این بخش با چه بخش‌ها یا ماژول‌های دیگری در ارتباط است؟',
    generalLaw: 'وابستگی‌ها را از مسیر مجاز نگه دار و اثر تغییر را در کل زنجیره بسنج.',
  },
  {
    key: 'inputs_and_outputs',
    title: 'ورودی‌ها و خروجی‌ها',
    guidingQuestion: 'ورودی‌های بخش از کجا می‌آیند و خروجی‌ها به کجا می‌روند؟',
    generalLaw: 'ورودی‌ها را اعتبارسنجی کن، مرز صفر و نامشخص را جدا نگه دار و خروجی را سازگار تحویل بده.',
  },
  {
    key: 'calculations_and_invariants',
    title: 'محاسبات و قیود پایدار',
    guidingQuestion: 'محاسبات کلیدی و قیود پایدار این بخش چیست؟',
    generalLaw: 'فرمول‌ها و قیود پایدار را در یک منبع حقیقت واحد نگه دار و عملیات چندبخشی را اتمی مدیریت کن.',
  },
  {
    key: 'libraries_and_deps',
    title: 'کتابخانه‌ها و ابزارهای مصرفی',
    guidingQuestion: 'این بخش از چه کتابخانه‌ها یا ابزارهای استاندارد و جهانی استفاده می‌کند؟',
    generalLaw: 'از کتابخانه‌ها و الگوهای استاندارد استفاده کن و وابستگی شکننده نساز.',
  },
  {
    key: 'phasing_rework_and_dedup',
    title: 'فازبندی، اصلاح فاز اشتباه و جلوگیری از دوباره‌کاری',
    guidingQuestion: 'فازها چطور چیده شوند و اگر فاز/تغییری اشتباه بود یا تکراری بود چطور رفتار شود؟',
    generalLaw: 'پیش از تغییر، بررسی کن آیا این کار قبلاً در بخش دیگری انجام شده؛ مسیر اشتباه را اصلاح کن و باقی‌مانده‌ها را در پایان بازبینی کن.',
  },
] as const;

export interface SectionChecklistItem extends TrackedWorkItem {
  readonly sectionName: string;
  readonly dimension: SectionDimensionKey;
  readonly guidingQuestion: string;
  readonly generalLaw: string;
}

export interface SectionReworkDecision {
  readonly action: 'proceed' | 'correct_phase' | 'avoid_duplicate_from_other_section';
  readonly reason: string;
  readonly referenceSection?: string;
}

export function createSectionChecklist(sectionName: string): readonly SectionChecklistItem[] {
  const cleanName = sectionName.trim() || 'بخش عمومی';
  return DEFAULT_SECTION_DIMENSIONS.map((spec: SectionDimensionSpec): SectionChecklistItem => ({
    id: `${cleanName}::${spec.key}`,
    sectionName: cleanName,
    dimension: spec.key,
    title: spec.title,
    guidingQuestion: spec.guidingQuestion,
    generalLaw: spec.generalLaw,
    status: 'pending',
  }));
}

export function tickSectionDimension(
  items: readonly SectionChecklistItem[],
  dimension: SectionDimensionKey,
  evidence?: string,
): readonly SectionChecklistItem[] {
  const updated = markWorkItemDone(
    items,
    items.find((i) => i.dimension === dimension)?.id ?? '',
    evidence,
  );
  return updated as readonly SectionChecklistItem[];
}

export function evaluateSectionRework(params: {
  alreadyImplementedInSection?: string;
  phaseIsWrong?: boolean;
  reason?: string;
}): SectionReworkDecision {
  if (params.alreadyImplementedInSection && params.alreadyImplementedInSection.trim().length > 0) {
    return {
      action: 'avoid_duplicate_from_other_section',
      referenceSection: params.alreadyImplementedInSection.trim(),
      reason: params.reason?.trim() || 'این کار پیش‌تر در بخش دیگری انجام شده؛ از دوباره‌کاری خودداری و همان را بررسی یا تکمیل کن.',
    };
  }
  if (params.phaseIsWrong) {
    return {
      action: 'correct_phase',
      reason: params.reason?.trim() || 'فاز یا مسیر فعلی اشتباه تشخیص داده شده؛ مسیر را اصلاح یا بازگردان و فاز درست را اجرا کن.',
    };
  }
  return {
    action: 'proceed',
    reason: params.reason?.trim() || 'مسیر تغییر و فازبندی معتبر است؛ طبق چک‌لیست پیش برو.',
  };
}

export function getRemainingSectionChecklist(items: readonly SectionChecklistItem[]): readonly SectionChecklistItem[] {
  return getRemainingWorkItems(items) as readonly SectionChecklistItem[];
}

export { summarizeWorkProgress };

import { extractSmartContext, type TaskFocusIntent } from './smartContextExtractor';

export function createContextualSectionChecklist(
  sectionName: string,
  intent: TaskFocusIntent = 'general',
) {
  return extractSmartContext(sectionName, intent);
}

import * as markdownReferenceModule from './markdownReference';

export function getMarkdownReferenceModule() {
  return markdownReferenceModule;
}
