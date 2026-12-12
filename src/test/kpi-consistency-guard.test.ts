import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { createFormatter } from "../shr/units/useFormat";
import type { Units } from "../shr/units/types";

const FA_TOMAN_UNITS: Units = {
  currency: "toman",
  usdRate: 60000,
  weight: "kg",
  volume: "l",
  length: "m",
  area: "m2",
  temp: "c",
  numberFormat: "fa",
  thousandSep: "fa",
  decimals: 1,
  calendar: "jalali",
};

function collectKpiBarFiles(dir: string, acc: string[] = []): string[] {
  if (!fs.existsSync(dir)) return acc;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectKpiBarFiles(full, acc);
    } else if (entry.name.endsWith("KpiBar.tsx")) {
      acc.push(full);
    }
  }
  return acc;
}

describe("KPI Architecture, Typography, Spacing & Compact Money Guard", () => {
  it("formats compact million/billion/trillion without 'تومان' and without trailing '.0' / '٫۰'", () => {
    const fmt = createFormatter(FA_TOMAN_UNITS);

    const mExact = fmt.money(2_000_000, { compact: true, withUnit: false });
    expect(mExact).toContain("میلیون");
    expect(mExact).not.toContain("تومان");
    expect(mExact).not.toContain("٫۰");

    const mDec = fmt.money(1_500_000, { compact: true, withUnit: false });
    expect(mDec).toContain("۱٫۵");
    expect(mDec).toContain("میلیون");
    expect(mDec).not.toContain("تومان");

    const bExact = fmt.money(3_000_000_000, { compact: true, withUnit: false });
    expect(bExact).toContain("میلیارد");
    expect(bExact).not.toContain("تومان");
    expect(bExact).not.toContain("٫۰");

    const tExact = fmt.money(4_000_000_000_000, { compact: true, withUnit: false });
    expect(tExact).toContain("هزار میلیارد");
    expect(tExact).not.toContain("تومان");
    expect(tExact).not.toContain("٫۰");
  });

  it("keeps KpiCard shared component sizes, spacing, and unified text color intact", () => {
    const kpiCardPath = path.resolve(__dirname, "../shr/components/ui/KpiCard.tsx");
    const src = fs.readFileSync(kpiCardPath, "utf8");

    expect(src).toContain("export function KpiGrid");
    expect(src).toContain("export function KpiCard");
    expect(src).toContain("size === 'sm'");
    expect(src).toContain("size === 'lg'");
    expect(src).toContain("marginTop: 6");
    expect(src).toContain("marginBottom: 10");
    expect(src).toContain("color: 'var(--text)'");
  });

  it("keeps bento-kpi.css hierarchy, spacing, and alignment rules locked", () => {
    const cssPath = path.resolve(__dirname, "../shr/styles/bento/bento-kpi.css");
    const css = fs.readFileSync(cssPath, "utf8");

    expect(css).toContain("html[data-ui="bento"] .pm-ui-kpi-grid");
    expect(css).toContain("margin-top: 6px !important;");
    expect(css).toContain("margin-bottom: 10px !important;");
    expect(css).toContain("font-size: 14px !important;");
    expect(css).toContain("font-weight: 600 !important;");
    expect(css).toContain("font-size: 11px !important;");
  });

  it("enforces shared KpiCard/KpiGrid and size='sm' across all *KpiBar.tsx modules", () => {
    const modRoot = path.resolve(__dirname, "../mod");
    const kpiBars = collectKpiBarFiles(modRoot);

    expect(kpiBars.length).toBeGreaterThan(0);

    for (const file of kpiBars) {
      const content = fs.readFileSync(file, "utf8");
      expect(content).toContain("KpiGrid");
      expect(content).toContain("KpiCard");
      expect(content).toContain('size="sm"');
    }
  });

  it("protects WarehouseKpiBar and EggKpiBar against regressions", () => {
    const whsPath = path.resolve(__dirname, "../mod/whs/components/WarehouseKpiBar.tsx");
    const whsSrc = fs.readFileSync(whsPath, "utf8");
    expect(whsSrc).toContain('size="sm"');
    expect(whsSrc).toContain("compact: true");
    expect(whsSrc).not.toContain("unit_toman");

    const eggPath = path.resolve(__dirname, "../mod/egg/components/EggKpiBar.tsx");
    const eggSrc = fs.readFileSync(eggPath, "utf8");
    expect(eggSrc).toContain("healthyCount");
    expect(eggSrc).toContain("brokenCount");
    expect(eggSrc).toContain("totalCount");
  });

  it("protects exact-value Popover edge cases across light/dark themes and large numbers", () => {
    const kpiCardPath = path.resolve(__dirname, "../shr/components/ui/KpiCard.tsx");
    const cssPath = path.resolve(__dirname, "../shr/styles/bento/bento-kpi.css");
    const cardSrc = fs.readFileSync(kpiCardPath, "utf8");
    const cssSrc = fs.readFileSync(cssPath, "utf8");

    expect(cardSrc).toContain("pm-ui-kpi-popover");
    expect(cardSrc).toContain("popoverOffsetX");
    expect(cardSrc).toContain("tabular-nums");
    expect(cssSrc).toContain(".pm-ui-kpi-popover");
    expect(cssSrc).toContain('html[data-theme="dark"] .pm-ui-kpi-popover');
    expect(cssSrc).toContain("tabular-nums");
    expect(cssSrc).toContain("calc(100vw - 24px)");
    expect(cssSrc).toContain(".pm-ui-kpi-scale");
  });
});

describe('KPI Standardization & Anti-Duplication Guards (Phase 4 Lock)', () => {
  const fsMod = require('fs');
  const pathMod = require('path');

  function walkTsx(dir: string, acc: string[] = []): string[] {
    if (!fsMod.existsSync(dir)) return acc;
    for (const entry of fsMod.readdirSync(dir, { withFileTypes: true })) {
      if (['node_modules', 'dist', '.git', 'test'].includes(entry.name)) continue;
      const full = pathMod.join(dir, entry.name);
      if (entry.isDirectory()) walkTsx(full, acc);
      else if (/\.(ts|tsx)$/.test(entry.name)) acc.push(full);
    }
    return acc;
  }

  it('prevents duplicate static KpiCard labels within the same module', () => {
    const violations: string[] = [];
    const modDir = pathMod.resolve(process.cwd(), 'src/mod');
    for (const modName of fsMod.readdirSync(modDir)) {
      const fullMod = pathMod.join(modDir, modName);
      if (!fsMod.statSync(fullMod).isDirectory()) continue;
      const seen = new Map<string, string>();
      for (const file of walkTsx(fullMod)) {
        const src = fsMod.readFileSync(file, 'utf8');
        const regex = /<KpiCard[\s\S]*?\blabel="([^"]+)"[\s\S]*?\/>/g;
        let m: RegExpExecArray | null;
        while ((m = regex.exec(src)) !== null) {
          const label = m[1].trim();
          const rel = pathMod.relative(process.cwd(), file);
          if (seen.has(label)) {
            violations.push(`[${modName}] duplicate KpiCard label "${label}" in ${seen.get(label)} and ${rel}`);
          } else {
            seen.set(label, rel);
          }
        }
      }
    }
    expect(violations).toEqual([]);
  });

  it('prevents hardcoded English unit="kg" on KpiCard', () => {
    const violations: string[] = [];
    for (const file of walkTsx(pathMod.resolve(process.cwd(), 'src/mod'))) {
      const src = fsMod.readFileSync(file, 'utf8');
      if (/<KpiCard[\s\S]*?unit="kg"[\s\S]*?\/>/.test(src)) {
        violations.push(pathMod.relative(process.cwd(), file));
      }
    }
    expect(violations).toEqual([]);
  });

  it('prevents duplicating splitCompactValue outside shared KpiCard.tsx', () => {
    const violations: string[] = [];
    for (const file of walkTsx(pathMod.resolve(process.cwd(), 'src/mod'))) {
      const src = fsMod.readFileSync(file, 'utf8');
      if (/function\s+splitCompactValue\s*\(/.test(src)) {
        violations.push(pathMod.relative(process.cwd(), file));
      }
    }
    expect(violations).toEqual([]);
  });

  it('prevents pairing compact money formatting with redundant toman unit on KpiCard', () => {
    const violations: string[] = [];
    for (const file of walkTsx(pathMod.resolve(process.cwd(), 'src/mod'))) {
      const src = fsMod.readFileSync(file, 'utf8');
      const cards = src.match(/<KpiCard[\s\S]*?\/>/g) || [];
      for (const card of cards) {
        if (/compact:\s*true/.test(card) && /(unit_toman|unit="تومان"|unit=\{`تومان)/.test(card)) {
          violations.push(pathMod.relative(process.cwd(), file));
        }
      }
    }
    expect(violations).toEqual([]);
  });
});
