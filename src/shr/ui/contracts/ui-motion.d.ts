/**
 * نوع تعامل حرکتی برای حفظ تداوم فضایی یا بازخورد لمسی.
 */
export type MotionIntent = 'tactile-press' | 'state-change' | 'overlay-reveal' | 'attention-cue';

/**
 * دسته‌بندی ریسک عملکردی برای جلوگیری از هانگ و مصرف باتری اضافه.
 */
export type PerformanceRisk = 'gpu-cheap' | 'layout-thrash' | 'compositor-blur' | 'unbounded-loop';
