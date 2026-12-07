import {
  HIGHLIGHT_CLASS,
  HIGHLIGHT_DURATION_MS,
  pickActiveFocusElement,
  scrollElementIntoSmartView,
} from './smartScroll';

export function scrollToFocusId(focusId: string, delay = 150): void {
  if (!focusId) return;

  setTimeout(() => {
    const el =
      pickActiveFocusElement(focusId) ||
      (document.querySelector(`[data-focus-id="${focusId}"]`) as HTMLElement | null);
    if (!el) return;

    scrollElementIntoSmartView(el);

    el.classList.remove(HIGHLIGHT_CLASS);
    void el.offsetWidth;
    el.classList.add(HIGHLIGHT_CLASS);
    setTimeout(() => {
      el.classList.remove(HIGHLIGHT_CLASS);
    }, HIGHLIGHT_DURATION_MS);
  }, delay);
}
