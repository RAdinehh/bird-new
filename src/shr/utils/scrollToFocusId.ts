import { focusElementById } from './smartScroll';

/**
 * اسکرول هوشمند به المان دارای data-focus-id در فرم‌ها و مودال‌ها.
 * نکته: به‌صورت پیش‌فرض بدون کادر آبی EntityLink (highlight: false) اجرا می‌شود
 * تا کادر فوکوس فقط مخصوص ناوبری با EntityLink (?focus=) باقی بماند.
 */
export function scrollToFocusId(
  focusId: string,
  delay = 150,
  options?: { highlight?: boolean }
): void {
  if (!focusId) return;
  const highlight = options?.highlight ?? false;
  window.setTimeout(() => {
    focusElementById(focusId, {
      align: 'center',
      highlight,
    });
  }, delay);
}
