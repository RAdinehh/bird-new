from pathlib import Path
import subprocess

BASE = Path.home() / "Bird-new"
uf_path = BASE / "src/shr/hooks/useFocusParam.ts"

code = """import { useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';

const HIGHLIGHT_CLASS = 'pm-entity-focused';
const HIGHLIGHT_DURATION_MS = 4500;
const MAX_LOOKUP_FRAMES = 60;
const MAX_SETTLE_FRAMES = 14;

function isScrollableY(el: HTMLElement): boolean {
  const style = window.getComputedStyle(el);
  const oy = style.overflowY;
  return (
    (oy === 'auto' || oy === 'scroll' || oy === 'overlay') &&
    el.scrollHeight > el.clientHeight + 2
  );
}

function findScrollContainer(el: Element): HTMLElement | null {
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
  if (docEl && docEl.scrollHeight > docEl.scrollHeight - docEl.clientHeight + 2) {
    return docEl;
  }

  return null;
}

function getTopObstructionBottom(targetEl: Element): number {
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

function getBottomSafeInset(vh: number): number {
  let bottomInset = 36;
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

export function useFocusParam(autoClear = true): string | null {
  const [params, setParams] = useSearchParams();
  const focusId = params.get('focus');

  const highlightElRef = useRef<HTMLElement | null>(null);
  const highlightTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const settleFollowupRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const handledIdRef = useRef<string | null>(null);

  const clearHighlight = () => {
    if (highlightTimerRef.current) {
      clearTimeout(highlightTimerRef.current);
      highlightTimerRef.current = null;
    }
    if (highlightElRef.current) {
      highlightElRef.current.classList.remove(HIGHLIGHT_CLASS);
      highlightElRef.current = null;
    }
  };

  const clearFollowup = () => {
    if (settleFollowupRef.current) {
      clearTimeout(settleFollowupRef.current);
      settleFollowupRef.current = null;
    }
  };

  const applyHighlight = (el: HTMLElement) => {
    clearHighlight();
    el.classList.remove(HIGHLIGHT_CLASS);
    void el.offsetWidth;
    el.classList.add(HIGHLIGHT_CLASS);
    highlightElRef.current = el;

    highlightTimerRef.current = setTimeout(() => {
      if (highlightElRef.current === el) {
        el.classList.remove(HIGHLIGHT_CLASS);
        highlightElRef.current = null;
      }
      highlightTimerRef.current = null;
    }, HIGHLIGHT_DURATION_MS);
  };

  useEffect(() => {
    return () => {
      clearHighlight();
      clearFollowup();
    };
  }, []);

  useEffect(() => {
    if (!focusId) {
      handledIdRef.current = null;
      return;
    }
    if (handledIdRef.current === focusId) {
      return;
    }

    let cancelled = false;
    let rafId = 0;
    let lookupFrames = 0;
    let settleFrames = 0;
    let prevTop: number | null = null;
    let prevHeight: number | null = null;

    const stepScrollOnce = (el: HTMLElement, allowRemainder: boolean) => {
      const container = findScrollContainer(el);
      if (!container) return;

      const maxScroll = Math.max(0, container.scrollHeight - container.clientHeight);
      if (maxScroll <= 2) return;

      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const cRect = container.getBoundingClientRect();
      const vh =
        window.visualViewport?.height ||
        window.innerHeight ||
        document.documentElement.clientHeight;
      const topObs = getTopObstructionBottom(el);
      const bottomInset = getBottomSafeInset(vh);

      const topSafe = Math.max(cRect.top, topObs);
      const bottomSafe = Math.min(cRect.bottom || vh, vh) - bottomInset;

      if (rect.top >= topSafe && rect.bottom <= bottomSafe) {
        return;
      }

      let delta = 0;
      if (rect.bottom > bottomSafe) {
        delta = rect.bottom - bottomSafe;
      } else if (rect.top < topSafe) {
        delta = rect.top - topSafe;
      }

      if (Math.abs(delta) <= 1) return;

      const desiredTop = Math.min(maxScroll, Math.max(0, container.scrollTop + delta));
      if (Math.abs(desiredTop - container.scrollTop) <= 1) return;

      container.scrollTo({ top: desiredTop, behavior: 'smooth' });

      if (allowRemainder) {
        clearFollowup();
        settleFollowupRef.current = setTimeout(() => {
          if (cancelled || !el.isConnected) return;
          const r2 = el.getBoundingClientRect();
          const bSafe2 =
            Math.min(
              container.getBoundingClientRect().bottom ||
                (window.visualViewport?.height || window.innerHeight),
              window.visualViewport?.height || window.innerHeight
            ) - getBottomSafeInset(window.visualViewport?.height || window.innerHeight);
          const tSafe2 = Math.max(
            container.getBoundingClientRect().top,
            getTopObstructionBottom(el)
          );
          const maxS2 = Math.max(0, container.scrollHeight - container.clientHeight);

          let remDelta = 0;
          if (r2.bottom > bSafe2) {
            remDelta = r2.bottom - bSafe2;
          } else if (r2.top < tSafe2) {
            remDelta = r2.top - tSafe2;
          }
          if (Math.abs(remDelta) > 2) {
            const finalTop = Math.min(maxS2, Math.max(0, container.scrollTop + remDelta));
            if (Math.abs(finalTop - container.scrollTop) > 1) {
              container.scrollTo({ top: finalTop, behavior: 'smooth' });
            }
          }
        }, 280);
      }
    };

    const tick = () => {
      if (cancelled) return;

      const found = document.querySelector(`[data-focus-id="${focusId}"]`) as HTMLElement | null;
      if (!found) {
        lookupFrames++;
        if (lookupFrames < MAX_LOOKUP_FRAMES) {
          rafId = requestAnimationFrame(tick);
        }
        return;
      }

      const rect = found.getBoundingClientRect();
      const isSettled =
        prevTop !== null &&
        prevHeight !== null &&
        Math.abs(rect.top - prevTop) < 1 &&
        Math.abs(rect.height - prevHeight) < 1;

      prevTop = rect.top;
      prevHeight = rect.height;
      settleFrames++;

      if (!isSettled && settleFrames < MAX_SETTLE_FRAMES) {
        rafId = requestAnimationFrame(tick);
        return;
      }

      handledIdRef.current = focusId;
      stepScrollOnce(found, true);
      applyHighlight(found);

      if (autoClear) {
        setParams(
          (prev) => {
            if (!prev.has('focus')) return prev;
            const next = new URLSearchParams(prev);
            next.delete('focus');
            return next;
          },
          { replace: true }
        );
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
    };
  }, [focusId, autoClear, setParams]);

  return focusId;
}
"""

uf_path.write_text(code, encoding="utf-8")
print("✅ Updated src/shr/hooks/useFocusParam.ts with bottom/partial-card scroll & remainder correction.")

for cmd in [
    ["npx", "vitest", "run", "src/test/whs-tsx-entitylink-guard.test.ts"],
    ["npx", "tsc", "--noEmit"],
    ["npm", "run", "verify:guards", "--", "--testTimeout=20000"],
]:
    print("▶", " ".join(cmd))
    res = subprocess.run(cmd, cwd=BASE)
    if res.returncode != 0:
        raise SystemExit(f"دستور با خطای {res.returncode} متوقف شد: {' '.join(cmd)}")

print("✅ تمام تست‌ها، tsc و verify:guards با موفقیت پاس شدند.")
