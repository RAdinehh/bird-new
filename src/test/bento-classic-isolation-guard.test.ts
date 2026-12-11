import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(__dirname, '..');

function readRel(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

function walkFiles(dir: string, exts: string[]): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkFiles(full, exts));
    } else if (exts.some((e) => entry.name.endsWith(e))) {
      out.push(full);
    }
  }
  return out;
}

describe('Classic vs Bento+ Isolation Guard (Anti-Leak CI Gate)', () => {
  it('BottomNav must isolate floating capsule & comet styles strictly under html[data-ui="bento"]', () => {
    const src = readRel('shr/components/BottomNav.tsx');

    // حالت بنتو باید به صورت صریح زیر html[data-ui="bento"] باشد
    expect(src).toContain('html[data-ui="bento"] .pm-bottom-nav-wrap');
    expect(src).toContain('html[data-ui="bento"] .pm-bottom-nav-bento-frame');
    expect(src).toContain('html[data-ui="bento"] .pm-bottom-nav-shell');
    expect(src).toContain('html[data-ui="bento"].pm-low-power .pm-bottom-nav-gradient-comet');

    // جلوگیری از خطای سینتکس ویرگول قبل از @media
    expect(src).not.toMatch(/,\s*@media\s*\(/);

    // حالت کلاسیک نباید با border-radius: 24px یا 25px به صورت بدون پیشوند رندر شود
    const classicShell = src.match(/(?<!data-ui="bento"\]\s)\.pm-bottom-nav-shell\s*\{[^}]*\}/);
    expect(classicShell).toBeTruthy();
    expect(classicShell![0]).not.toMatch(/border-radius:\s*24px/);
  });

  it('bento-kpi.css must scope all .bento-stat-tile & .bento-grid rules under html[data-ui="bento"] without duplicates', () => {
    const css = readRel('shr/styles/bento/bento-kpi.css');
    const clean = css.replace(/\/\*[\s\S]*?\*\//g, '');

    // هیچ قاعده‌ی بدون پیشوند برای .bento-stat-tile یا .bento-grid مجاز نیست
    expect(clean).not.toMatch(/^\s*\.bento-(stat-tile|grid)\b/m);

    // جلوگیری از سلکتورهای شکننده‌ی inline style
    expect(clean).not.toContain('[style*="var(--accent-soft)"]');
    expect(clean).not.toContain('[style*="var(--warn-soft)"]');
    expect(clean).not.toContain('[style*="var(--danger-soft)"]');

    // جلوگیری از تکرار بلوک اصلی
    const baseMatches = clean.match(/^html\[data-ui="bento"\]\s+\.bento-stat-tile\s*\{/gm) || [];
    expect(baseMatches.length).toBeLessThanOrEqual(1);

    // رعایت قانون کم‌مصرف و کاهش حرکت
    expect(clean).toContain('html[data-ui="bento"].pm-low-power .bento-stat-tile');
    expect(clean).toContain('@media (prefers-reduced-motion: reduce)');
  });

  it('BentoStatTile must expose data-tone and avoid hardcoded inline background/border/borderRadius', () => {
    const src = readRel('shr/components/bento/BentoPrimitives.tsx');
    expect(src).toContain('data-tone={tone}');

    const tileMatch = src.match(/className="bento-stat-tile"[\s\S]*?style=\{\{([\s\S]*?)\}\}/);
    expect(tileMatch).toBeTruthy();
    const inlineStyle = tileMatch![1];
    expect(inlineStyle).not.toMatch(/\bbackground\s*:/);
    expect(inlineStyle).not.toMatch(/\bborder\s*:/);
    expect(inlineStyle).not.toMatch(/\bborderRadius\s*:/);
  });

  it('No bento-*.css file may override :root or unscoped html[data-theme] tokens (Classic theme protection)', () => {
    const bentoDir = path.join(ROOT, 'shr/styles/bento');
    for (const file of fs.readdirSync(bentoDir)) {
      if (!file.endsWith('.css')) continue;
      const css = fs.readFileSync(path.join(bentoDir, file), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
      expect(css, `${file} must not define :root`).not.toMatch(/:root\s*\{/);
      expect(css, `${file} must not define unscoped html[data-theme]`).not.toMatch(/^\s*html\[data-theme/m);
    }
  });

  it('Prevents mechanical mass-refactoring of src/mod/ to import BentoPrimitives (use shared .pm-ui-* components instead)', () => {
    const modDir = path.join(ROOT, 'mod');
    const files = walkFiles(modDir, ['.ts', '.tsx']);
    const importers = files.filter((f) => fs.readFileSync(f, 'utf8').includes('BentoPrimitives'));
    expect(
      importers.length,
      `Too many modules import BentoPrimitives (${importers.length}). Use shared src/shr/components/ui/ with .pm-ui-* hooks instead.`
    ).toBeLessThanOrEqual(12);
  });
});
