/**
 * معیارهای ارگونومی و دسترسی‌پذیری برای تضمین خوانایی، خطای کمتر و لمس ایمن.
 */
export type ErgonomicTargetRole = 'primary-action' | 'destructive-action' | 'nav-item' | 'form-field';

export interface TouchTargetSpec {
  minHeightPx: number;
  minGapPx: number;
}
