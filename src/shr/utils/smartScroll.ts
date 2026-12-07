export const HIGHLIGHT_CLASS = 'pm-entity-focused';
export const HIGHLIGHT_DURATION_MS = 4500;

export type SmartScrollAlign = 'center' | 'start' | 'nearest';

export interface SmartScrollOptions {
  align?: SmartScrollAlign;
  offset?: number;
  highlight?: boolean;
  durationMs?: number;
}

export interface SmartScrollInput {
  scrollTop: number;
  maxScroll: number;
  elTop: number;
  elHeight: number;
  topSafe: number;
  bottomSafe: number;
  align?: SmartScrollAlign;
  offset?: number;
}

/**
 * محاسبهٔ هوشمند موقعیت اسکرول (منبع حقیقت واحد و قابل تست مستقل):
 * - لیست کوتاه (maxScroll <= 2): بدون اسکرول (null)
 * - کارت بلندتر از فضای امن: تراز لبهٔ بالا روی topSafe
 * - align='center' (پیش‌فرض): مرکز کارت در مرکز فضای امن + clamp در [0, maxScroll]
 * - align='start': تراز لبهٔ بالا روی topSafe
 * - align='nearest': فقط در صورت خروج از فضای امن، حداقل جابه‌جایی لازم
 */
export function computeSmartScrollTop(input: SmartScrollInput): number | null {
  const {
    scrollTop,
    maxScroll,
    elTop,
    elHeight,
    topSafe,
    bottomSafe,
    align = 'center',
    offset = 0,
  } = input;

  if (maxScroll <= 2 || elHeight <= 0) return null;

  const safeHeight = Math.max(0, bottomSafe - topSafe);
  if (safeHeight <= 0) return null;

  let delta = 0;

  if (elHeight >= safeHeight || align === 'start') {
    delta = elTop - topSafe;
  } else if (align === 'nearest') {
    const elBottom = elTop + elHeight;
    if (elTop >= topSafe && elBottom <= bottomSafe) {
      return null;
    }
    delta = elBottom > bottomSafe ? elBottom - bottomSafe : elTop - topSafe;
  } else {
    const safeCenter = topSafe + safeHeight / 2;
    const elCenter = elTop + elHeight / 2;
    delta = elCenter - safeCenter;
  }

  delta += offset;

  let desiredTop = Math.min(maxScroll, Math.max(0, scrollTop + delta));
  if (maxScroll - desiredTop <= 8 && delta > 0) {
    desiredTop = maxScroll;
  } else if (desiredTop <= 8 && delta < 0) {
    desiredTop = 0;
  }

  if (Math.abs(desiredTop - scrollTop) <= 2) return null;
  return desiredTop;
}

export function isScrollableY(el: HTMLElement): boolean {
  const style = window.getComputedStyle(el);
  const oy = style.overflowY;
  return (
    (oy === 'auto' || oy === 'scroll' || oy === 'overlay') &&
    el.scrollHeight > el.clientHeight + 2
  );
}

export function findScrollContainer(el: Element): HTMLElement | null {
  let curr = el.parentElement;
  while (curr && curr !== document.documentElement) {
    if (isScrollableY(curr)) {
      return curr;
    }
    curr = curr.parentElement;
  }

  const rootEl = document.getElementById('root') as HTMLElement | null;
  if (rootEl && rootEl.scrollHeight > rootEl.clientHeight + 2) {
    return rootEl;
  }

  const docEl = document.documentElement as HTMLElement | null;
  if (docEl && docEl.scrollHeight > docEl.clientHeight + 2) {
    return docEl;
  }

  return null;
}

export function getTopObstructionBottom(targetEl: Element): number {
  let maxBottom = 64;

  const topBars = document.querySelectorAll('header, [role="tablist"]');
  topBars.forEach((bar) => {
    const r = bar.getBoundingClientRect();
    if (r.height > 0 && r.top >= -8 && r.top < 180 && r.bottom > maxBottom) {
      maxBottom = r.bottom;
    }
  });

  const panelRoot =
    targetEl.closest('[data-tab-panel]') || targetEl.parentElement?.parentElement || document;
  const banners = panelRoot.querySelectorAll(
    '[data-help-banner], .pm-help-banner, [role="region"][aria-label*="راهنما"]'
  );
  banners.forEach((banner) => {
    const r = banner.getBoundingClientRect();
    if (r.height > 0 && r.top >= 0 && r.top < 280 && r.bottom > maxBottom) {
      maxBottom = r.bottom;
    }
  });

  return maxBottom + 12;
}

export function getBottomSafeInset(vh: number): number {
  let bottomInset = 40;
  const floatingBars = document.querySelectorAll('nav, [role="navigation"], [data-fab], .pm-fab');
  floatingBars.forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.height > 0 && r.height < 160 && r.bottom >= vh - 16 && r.top > vh - 160) {
      const needed = vh - r.top + 16;
      if (needed > bottomInset) bottomInset = needed;
    }
  });
  return bottomInset;
}

export function computeSafeBounds(el: HTMLElement, container: HTMLElement) {
  const cRect = container.getBoundingClientRect();
  const vh =
    window.visualViewport?.height ||
    window.innerHeight ||
    document.documentElement.clientHeight;
  const topObs = getTopObstructionBottom(el);
  const bottomInset = getBottomSafeInset(vh);

  const topSafe = Math.max(cRect.top, topObs);
  const bottomSafe = Math.min(cRect.bottom || vh, vh) - bottomInset;
  return { topSafe, bottomSafe };
}

export function isHorizontallyVisible(el: HTMLElement): boolean {
  const r = el.getBoundingClientRect();
  if (r.width <= 0 || r.height <= 0) return false;
  const vw =
    window.visualViewport?.width ||
    window.innerWidth ||
    document.documentElement.clientWidth;
  return r.right > 4 && r.left < vw - 4;
}

export function pickActiveFocusElement(focusId: string): HTMLElement | null {
  const matches = Array.from(
    document.querySelectorAll(`[data-focus-id="${focusId}"]`)
  ) as HTMLElement[];
  if (matches.length === 0) return null;

  for (const el of matches) {
    if (isHorizontallyVisible(el)) {
      return el;
    }
  }
  return null;
}

export function scrollElementIntoSmartView(
  el: HTMLElement,
  options: SmartScrollOptions = {}
): boolean {
  const container = findScrollContainer(el);
  if (!container) return false;

  const maxScroll = Math.max(0, container.scrollHeight - container.clientHeight);
  if (maxScroll <= 2) return false;

  const rect = el.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return false;

  const { topSafe, bottomSafe } = computeSafeBounds(el, container);
  const desiredTop = computeSmartScrollTop({
    scrollTop: container.scrollTop,
    maxScroll,
    elTop: rect.top,
    elHeight: rect.height,
    topSafe,
    bottomSafe,
    align: options.align,
    offset: options.offset,
  });

  if (desiredTop === null) return false;

  const prevBehavior = container.style.scrollBehavior;
  container.style.scrollBehavior = 'auto';
  container.scrollTo({ top: desiredTop, behavior: 'auto' });
  container.style.scrollBehavior = prevBehavior;
  return true;
}

export function applyFocusHighlight(
  el: HTMLElement,
  durationMs = HIGHLIGHT_DURATION_MS
): () => void {
  el.classList.remove(HIGHLIGHT_CLASS);
  void el.offsetWidth;
  el.classList.add(HIGHLIGHT_CLASS);

  const timer = setTimeout(() => {
    el.classList.remove(HIGHLIGHT_CLASS);
  }, durationMs);

  return () => {
    clearTimeout(timer);
    el.classList.remove(HIGHLIGHT_CLASS);
  };
}

/**
 * رابط دستوریِ یکپارچه برای فوکوس روی هر المان در صفحه‌ها و مودال‌های آینده
 */
export function focusElementById(
  focusId: string,
  options: SmartScrollOptions & { delay?: number } = {}
): void {
  if (!focusId) return;
  const { delay = 0, highlight = true, durationMs = HIGHLIGHT_DURATION_MS } = options;

  const run = () => {
    const el =
      pickActiveFocusElement(focusId) ||
      (document.querySelector(`[data-focus-id="${focusId}"]`) as HTMLElement | null);
    if (!el) return;

    scrollElementIntoSmartView(el, options);
    if (highlight) {
      applyFocusHighlight(el, durationMs);
    }
  };

  if (delay > 0) {
    setTimeout(run, delay);
  } else {
    requestAnimationFrame(run);
  }
}
