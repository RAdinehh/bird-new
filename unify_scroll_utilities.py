from pathlib import Path
import subprocess

BASE = Path.home() / "Bird-new"
util_path = BASE / "src/shr/utils/scrollToFocusId.ts"

code = """const HIGHLIGHT_CLASS = 'pm-entity-focused';
const HIGHLIGHT_DURATION_MS = 4500;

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
  if (docEl && docEl.scrollHeight > docEl.clientHeight + 2) {
    return docEl;
  }

  return null;
}

function getTopObstructionBottom(): number {
  let maxBottom = 64;
  const topBars = document.querySelectorAll('header, [role="tablist"]');
  topBars.forEach((bar) => {
    const r = bar.getBoundingClientRect();
    if (r.height > 0 && r.top >= -8 && r.top < 180 && r.bottom > maxBottom) {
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

export function scrollToFocusId(focusId: string, delay = 150): void {
  if (!focusId) return;

  window.setTimeout(() => {
    const el = document.querySelector(`[data-focus-id="${focusId}"]`) as HTMLElement | null;
    if (!el) return;

    const container = findScrollContainer(el);
    if (container) {
      const maxScroll = Math.max(0, container.scrollHeight - container.clientHeight);
      const rect = el.getBoundingClientRect();
      if (maxScroll > 2 && rect.width > 0 && rect.height > 0) {
        const cRect = container.getBoundingClientRect();
        const vh =
          window.visualViewport?.height ||
          window.innerHeight ||
          document.documentElement.clientHeight;
        const topSafe = Math.max(cRect.top, getTopObstructionBottom());
        const bottomSafe = Math.min(cRect.bottom || vh, vh) - getBottomSafeInset(vh);

        let delta = 0;
        if (rect.bottom > bottomSafe) {
          delta = rect.bottom - bottomSafe;
        } else if (rect.top < topSafe) {
          delta = rect.top - topSafe;
        }

        if (Math.abs(delta) > 1) {
          let desiredTop = Math.min(maxScroll, Math.max(0, container.scrollTop + delta));
          if (maxScroll - desiredTop <= 10 && delta > 0) {
            desiredTop = maxScroll;
          }
          if (Math.abs(desiredTop - container.scrollTop) > 1) {
            container.scrollTo({ top: desiredTop, behavior: 'auto' });
          }
        }
      }
    }

    el.classList.remove(HIGHLIGHT_CLASS);
    void el.offsetWidth;
    el.classList.add(HIGHLIGHT_CLASS);
    window.setTimeout(() => {
      el.classList.remove(HIGHLIGHT_CLASS);
    }, HIGHLIGHT_DURATION_MS);
  }, delay);
}
"""

util_path.write_text(code, encoding="utf-8")
print("✅ Unified src/shr/utils/scrollToFocusId.ts with shared scroll container, safe bounds & 4.5s highlight.")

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
