import { describe, it, expect } from 'vitest';
import { computeSmartScrollTop } from '../shr/utils/smartScroll';

describe('computeSmartScrollTop (Universal Smart Scroll Engine)', () => {
  const baseViewport = { topSafe: 100, bottomSafe: 700 }; // safeHeight = 600, safeCenter = 400

  it('returns null for short lists (maxScroll <= 2)', () => {
    expect(
      computeSmartScrollTop({
        scrollTop: 0,
        maxScroll: 0,
        elTop: 180,
        elHeight: 80,
        ...baseViewport,
      })
    ).toBeNull();
  });

  it('centers an item in the middle of a long list', () => {
    // elCenter = 900 + 50 = 950; safeCenter = 400 -> delta = +550 -> desiredTop = 550
    const res = computeSmartScrollTop({
      scrollTop: 0,
      maxScroll: 2000,
      elTop: 900,
      elHeight: 100,
      ...baseViewport,
    });
    expect(res).toBe(550);
  });

  it('clamps to 0 for an item at the very top of a long list', () => {
    const res = computeSmartScrollTop({
      scrollTop: 400,
      maxScroll: 2000,
      elTop: -300,
      elHeight: 80,
      ...baseViewport,
    });
    expect(res).toBe(0);
  });

  it('clamps to maxScroll for an item at the bottom of a long list', () => {
    const res = computeSmartScrollTop({
      scrollTop: 0,
      maxScroll: 1200,
      elTop: 1700,
      elHeight: 100,
      ...baseViewport,
    });
    expect(res).toBe(1200);
  });

  it('aligns top edge to topSafe when card is taller than safe viewport', () => {
    // elHeight (750) >= safeHeight (600) -> delta = elTop (500) - topSafe (100) = +400
    const res = computeSmartScrollTop({
      scrollTop: 100,
      maxScroll: 2000,
      elTop: 500,
      elHeight: 750,
      ...baseViewport,
    });
    expect(res).toBe(500);
  });

  it('does not scroll in nearest mode when item is already inside safe bounds', () => {
    const res = computeSmartScrollTop({
      scrollTop: 200,
      maxScroll: 2000,
      elTop: 200,
      elHeight: 100,
      align: 'nearest',
      ...baseViewport,
    });
    expect(res).toBeNull();
  });
});

describe('scrollToFocusId (Modal / Form Scroll Guard)', () => {
  it('scrollToFocusId defaults to highlight: false so EntityLink ring never leaks into forms', async () => {
    const fs = await import('node:fs');
    const path = await import('node:path');
    const src = fs.readFileSync(
      path.resolve(__dirname, '../shr/utils/scrollToFocusId.ts'),
      'utf-8'
    );
    expect(src).toContain('options?.highlight ?? false');
  });
});
