from pathlib import Path
import subprocess

BASE = Path.home() / "Bird-new"
uf_path = BASE / "src/shr/hooks/useFocusParam.ts"

code = """import { useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';

const HIGHLIGHT_CLASS = 'pm-entity-focused';
const HIGHLIGHT_DURATION_MS = 4500;
const MAX_LOOKUP_FRAMES = 36;
const MAX_SETTLE_FRAMES = 10;

type ScrollTarget =
  | { kind: 'element'; el: HTMLElement }
  | { kind: 'window' };

function resolveScrollTarget(el: Element): ScrollTarget | null {
  let curr = el.parentElement;
  while (curr && curr !== document.body && curr !== document.documentElement) {
    const style = window.getComputedStyle(curr);
    const overflowY = style.overflowY;
    if (
      (overflowY === 'auto' || overflowY === 'scroll' || overflowY === 'overlay') &&
      curr.scrollHeight > curr.clientHeight + 2
    ) {
      return { kind: 'element', el: curr };
    }
    curr = curr.parentElement;
  }

  const docEl = document.documentElement;
  const bodyEl = document.body;
  const docScrollable =
    (docEl && docEl.scrollHeight > docEl.clientHeight + 2) ||
    (bodyEl && bodyEl.scrollHeight > bodyEl.clientHeight + 2);

  if (docScrollable) {
    return { kind: 'window' };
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

export function useFocusParam(autoClear = true): string | null {
  const [params, setParams] = useSearchParams();
  const focusId = params.get('focus');

  const highlightElRef = useRef<HTMLElement | null>(null);
  const highlightTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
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

    const performScrollIfNeeded = (el: HTMLElement) => {
      const target = resolveScrollTarget(el);
      if (!target) return;

      const vh = window.innerHeight || document.documentElement.clientHeight;
      const topObs = getTopObstructionBottom(el);

      let currentTop = 0;
      let maxScroll = 0;
      let topSafe = topObs;
      let bottomSafe = vh - 24;

      if (target.kind === 'element') {
        const container = target.el;
        const cRect = container.getBoundingClientRect();
        currentTop = container.scrollTop;
        maxScroll = Math.max(0, container.scrollHeight - container.clientHeight);
        topSafe = Math.max(cRect.top, topObs);
        bottomSafe = Math.min(cRect.bottom || vh, vh - 24);
      } else {
        const docEl = document.documentElement;
        const bodyEl = document.body;
        currentTop =
          window.scrollY || docEl.scrollTop || bodyEl.scrollTop || 0;
        const totalHeight = Math.max(
          docEl ? docEl.scrollHeight : 0,
          bodyEl ? bodyEl.scrollHeight : 0
        );
        maxScroll = Math.max(0, totalHeight - vh);
        topSafe = topObs;
        bottomSafe = vh - 24;
      }

      if (maxScroll <= 2) return;

      const rect = el.getBoundingClientRect();

      // اگر کل کادر در محدوده امن قرار دارد، نیازی به اسکرول نیست
      if (rect.top >= topSafe && rect.bottom <= bottomSafe) {
        return;
      }

      // استاندارد نمایش کامل کادر: اگر از پایین بیرون است تا دیده شدن کامل پایین بکش، وگرنه اگر از بالا بیرون است تا زیر محدوده بالا بکش
      let delta = 0;
      if (rect.bottom > bottomSafe) {
        delta = rect.bottom - bottomSafe;
        // اگر با این اسکرول بالای کادر زیر هدر می‌رود، تا جایی که ممکن است متعادل شود
        if (rect.top - delta < topSafe && rect.height <= bottomSafe - topSafe) {
          delta = rect.top - topSafe;
        }
      } else if (rect.top < topSafe) {
        delta = rect.top - topSafe;
      }

      if (Math.abs(delta) <= 2) return;

      const desiredTop = Math.min(maxScroll, Math.max(0, currentTop + delta));
      if (Math.abs(desiredTop - currentTop) <= 1) return;

      if (target.kind === 'element') {
        target.el.scrollTo({ top: desiredTop, behavior: 'smooth' });
      } else {
        window.scrollTo({ top: desiredTop, behavior: 'smooth' });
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
      performScrollIfNeeded(found);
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
print("✅ Updated src/shr/hooks/useFocusParam.ts with unified element + window scroll handling.")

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
