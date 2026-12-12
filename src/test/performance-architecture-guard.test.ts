import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const SRC_ROOT = path.resolve(__dirname, '..');

function walkSrc(dir: string, acc: string[] = []): string[] {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (['node_modules', 'dist', '.git', 'test'].includes(e.name)) continue;
    const full = path.join(dir, e.name);
    if (e.isDirectory()) walkSrc(full, acc);
    else if (/\.(ts|tsx|css)$/.test(e.name)) acc.push(full);
  }
  return acc;
}

describe('Performance & Scale Architecture Guard (CI Gate)', () => {
  it('[PERF-1:NO-NEW-TRANSITION-ALL] blocks any new transition: all across src/ (GPU-only ratchet)', () => {
    const files = walkSrc(SRC_ROOT);
    let count = 0;
    for (const f of files) {
      const src = fs.readFileSync(f, 'utf8');
      count += (src.match(/transition\s*:\s*['"]?all\b/gi) || []).length;
    }
    expect(
      count,
      `❌ [PERF-1] تعداد transition: all از سقف 12 بیشتر شد (${count}). فقط transform/opacity/color را انیمیت کنید.`
    ).toBeLessThanOrEqual(12);
  });

  it('[PERF-2:NO-NEW-UNFILTERED-STORES] blocks any new unfiltered core Zustand store subscription (useShallow/atomic selector ratchet)', () => {
    const files = walkSrc(SRC_ROOT).filter((f) => f.endsWith('.ts') || f.endsWith('.tsx'));
    const coreStoreRe = /\buse(Dlg|Tra|Whs|Flk|Brd|Hal|Ctc|Inc|Egg|Fed)\(\s*\)/g;
    let count = 0;
    for (const f of files) {
      const src = fs.readFileSync(f, 'utf8');
      count += (src.match(coreStoreRe) || []).length;
    }
    expect(
      count,
      `❌ [PERF-2] تعداد اشتراک بی‌فیلتر استورهای اصلی از سقف 145 بیشتر شد (${count}). از selector اتمی یا useShallow استفاده کنید.`
    ).toBeLessThanOrEqual(145);
  });

  it('[PERF-3:WINDOWED-LIST-EDGE-CASES] locks WindowedList foundation with focusKey & beforeprint edge-case support', () => {
    const wlPath = path.join(SRC_ROOT, 'shr/components/ui/WindowedList.tsx');
    const src = fs.readFileSync(wlPath, 'utf8');
    expect(src).toContain('focusKey');
    expect(src).toContain('beforeprint');
    expect(src).toContain('contentVisibility');
  });
});
