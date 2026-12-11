import ts from 'typescript';
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = process.cwd();
const read = (rel: string) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const getBentoCssFiles = () => {
  const dir = path.join(ROOT, 'src/shr/styles/bento');
  return fs.readdirSync(dir).filter((f) => f.endsWith('.css')).sort().map((f) => path.join('src/shr/styles/bento', f));
};
const readAllBentoCss = () => getBentoCssFiles().map((f) => read(f)).join('\n');

describe('Bento+ UI Architecture & Phase Guards', () => {
  it('[PHASE-1:KPI] FlocksKpiCards must use shared KpiGrid/KpiCard without local duplicates', () => {
    const src = read('src/mod/flk/components/FlocksKpiCards.tsx');
    expect(src).toContain("from '../../../shr/components/ui/KpiCard'");
    expect(src).toContain('<KpiGrid');
    expect(src).toContain('<KpiCard');
    expect(src).not.toMatch(/function\s+KpiCard\s*\(/);
  });

  it('[PHASE-1:KPI] Shared KpiCard must support hero number/unit separation, progress bar, and clean timer cleanup', () => {
    const src = read('src/shr/components/ui/KpiCard.tsx');
    expect(src).toContain('pm-ui-kpi-num');
    expect(src).toContain('pm-ui-kpi-unit');
    expect(src).toContain('pm-ui-kpi-popover');
    expect(src).toContain('pm-ui-kpi-progress');
    expect(src).toContain('clearTimeout(timer)');
  });

  it('[CORE:PERF] bento.css must respect pm-low-power and prefers-reduced-motion for Bento+ effects', () => {
    const css = readAllBentoCss();
    expect(css).toContain('html[data-ui="bento"].pm-low-power .pm-ui-kpi-card');
    expect(css).toContain('html[data-ui="bento"].pm-low-power .pm-ui-kpi-popover');
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
  });

  it('[PHASE-2:UPCOMING] UpcomingFlocks must expose semantic Bento+ hooks without Box-in-Box duplication', () => {
    const src = read('src/mod/flk/components/UpcomingFlocks.tsx');
    expect(src).toContain('pm-ui-upcoming-header');
    expect(src).toContain('pm-ui-upcoming-badge');
    expect(src).toContain('pm-ui-upcoming-list');
    expect(src).toContain('pm-ui-upcoming-item');
    expect(src).toContain('pm-ui-upcoming-remain');
  });

  it('[PHASE-2:UPCOMING] bento.css must eliminate Box-in-Box on .pm-ui-upcoming-item and respect pm-low-power', () => {
    const css = readAllBentoCss();
    expect(css).toContain('html[data-ui="bento"] .pm-ui-upcoming-item');
    expect(css).toContain('box-shadow: none !important;');
    expect(css).toContain('html[data-ui="bento"].pm-low-power .pm-ui-upcoming');
  });

  it('[PHASE-3:EXPANDABLE-CARD] Shared ExpandableCard must expose Bento+ JSX hooks (verified via TypeScript AST)', () => {
    const file = 'src/shr/components/ExpandableCard.tsx';
    const src = read(file);
    const sf = ts.createSourceFile(file, src, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    const classNames = new Set<string>();
    const attrNames = new Set<string>();

    const walk = (node: ts.Node) => {
      if (ts.isJsxAttribute(node)) {
        const name = node.name.getText(sf);
        attrNames.add(name);
        if (name === 'className' && node.initializer && ts.isStringLiteral(node.initializer)) {
          node.initializer.text.split(/\s+/).forEach((c) => classNames.add(c));
        }
      }
      ts.forEachChild(node, walk);
    };
    walk(sf);

    expect(classNames.has('pm-ui-ec')).toBe(true);
    expect(classNames.has('pm-ui-ec-rail')).toBe(true);
    expect(classNames.has('pm-ui-ec-trigger')).toBe(true);
    expect(classNames.has('pm-ui-ec-avatar')).toBe(true);
    expect(classNames.has('pm-ui-ec-stats')).toBe(true);
    expect(classNames.has('pm-ui-ec-body')).toBe(true);
    expect(classNames.has('pm-ui-ec-content')).toBe(true);
    expect(attrNames.has('data-open')).toBe(true);
  });

  it('[PHASE-3:EXPANDABLE-CARD] bento.css must style .pm-ui-ec micro-chips and respect pm-low-power', () => {
    const css = readAllBentoCss();
    expect(css).toContain('html[data-ui="bento"] .pm-ui-ec');
    expect(css).toContain('html[data-ui="bento"] .pm-ui-ec-stats > span');
    expect(css).toContain('html[data-ui="bento"].pm-low-power .pm-ui-ec');
  });

  it('[PHASE-3B:ROW-GRID] Shared Row/RowGrid must expose Bento+ micro-tile hooks (verified via TypeScript AST)', () => {
    const file = 'src/shr/components/ui/Row.tsx';
    const src = read(file);
    const sf = ts.createSourceFile(file, src, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    const classNames = new Set<string>();

    const walk = (node: ts.Node) => {
      if (ts.isJsxAttribute(node) && node.name.getText(sf) === 'className' && node.initializer && ts.isStringLiteral(node.initializer)) {
        node.initializer.text.split(/\s+/).forEach((c) => classNames.add(c));
      }
      ts.forEachChild(node, walk);
    };
    walk(sf);

    expect(classNames.has('pm-ui-row-grid')).toBe(true);
    expect(classNames.has('pm-ui-row')).toBe(true);
    expect(classNames.has('pm-ui-row-inner')).toBe(true);
    expect(classNames.has('pm-ui-row-label')).toBe(true);
    expect(classNames.has('pm-ui-row-value')).toBe(true);
  });

  it('[PHASE-3B:ROW-GRID] bento.css must prevent numeric mid-break and span odd last Row items', () => {
    const css = readAllBentoCss();
    expect(css).toContain('.pm-ui-row-grid > .pm-ui-row:last-child:nth-child(odd)');
    expect(css).toContain('word-break: keep-all !important;');
    expect(css).toContain('--bento-tile-h: 38px;');
    expect(css).toContain('flex-wrap: wrap !important;');
  });

  it('[LAW:MAX-500-LINES] Every Bento+ CSS module and core UI component must stay <= 500 lines', () => {
    const targets = [
      ...getBentoCssFiles(),
      'src/shr/components/ExpandableCard.tsx',
      'src/shr/components/ui/Row.tsx',
      'src/shr/components/ui/CardActions.tsx',
      'src/shr/components/ui/Tabs.tsx',
      'src/mod/flk/components/FlockValueSection.tsx',
      'src/shr/components/ui/KpiCard.tsx',
      'src/mod/flk/components/FlocksKpiCards.tsx',
      'src/mod/flk/components/UpcomingFlocks.tsx',
      'src/cor/ui/FloatingAdd.tsx',
    ];
    for (const rel of targets) {
      const lines = read(rel).split('\n').length;
      expect(lines, `${rel} has ${lines} lines (max 500)`).toBeLessThanOrEqual(500);
    }
  });

  it('[LAW:NO-AS-ANY] Upgraded Bento+ KPI and Upcoming components must not use "as any"', () => {
    const targets = [
      'src/shr/components/ui/KpiCard.tsx',
      'src/mod/flk/components/FlocksKpiCards.tsx',
      'src/mod/flk/components/UpcomingFlocks.tsx',
      'src/cor/ui/FloatingAdd.tsx',
      'src/shr/components/ui/CardActions.tsx',
      'src/mod/flk/components/FlockValueSection.tsx',
    ];
    for (const rel of targets) {
      expect(read(rel), `${rel} must not contain "as any"`).not.toMatch(/\bas\s+any\b/);
    }
  });

  it('[PHASE-3B:HIERARCHY] bento-rows.css must enforce Level-2 muted section headers inside ExpandableCard', () => {
    const css = readAllBentoCss();
    expect(css).not.toContain('.pm-ui-ec-content > div:not(.pm-ui-row-grid):not([class])::before');
  });

  it('[PHASE-3C:EC-POLISH] ExpandableCard must have smooth open/close motion, compact action buttons, and clean icon-free Row labels', () => {
    const css = readAllBentoCss();
    expect(css).toContain('html[data-ui="bento"] .pm-ui-ec-body');
    expect(css).toContain('html[data-ui="bento"] .pm-ui-card-actions button');
    expect(css).toContain('.pm-ui-financial-grid');
    expect(css).toContain('min-height: 36px !important;');
    expect(css).toContain('html[data-ui="bento"] .pm-ui-row-label > svg');
  });

  it('[PHASE-3J:CARD-ACTIONS] Shared CardActions must cap Bento+ to 1 row (max 3), keep ActionMenu, and clear FAB', () => {
    const actionsSrc = read('src/shr/components/ui/CardActions.tsx');
    const css = readAllBentoCss();
    expect(actionsSrc).toContain('pm-ui-card-actions');
    expect(actionsSrc).toContain('const maxCap = isBentoUi ? 3 : 6;');
    expect(actionsSrc).toContain('ActionMenu');
  });

  it('[PHASE-3J:UNIFIED-VALUE-AND-SHELL] FlockValueSection must use shared RowGrid and FAB clearance must live in Shell', () => {
    const valSrc = read('src/mod/flk/components/FlockValueSection.tsx');
    const shellCss = read('src/shr/styles/bento/bento-shell.css');
    expect(valSrc).toContain('<RowGrid>');
    expect(valSrc).toContain('pm-ui-section-label');
    expect(shellCss).toContain('padding-bottom: calc(120px + env(safe-area-inset-bottom, 0px)) !important;');
  });

  it('[PHASE-4:CONTROLS] Tabs must prevent scroll bleed, FilterBar sort must not compete with FAB, and Tag must expose Bento+ hook', () => {
    const tabsSrc = read('src/shr/components/ui/Tabs.tsx');
    const fbSrc = read('src/shr/filter/FilterBar.tsx');
    const cardSrc = read('src/shr/components/ui/Card.tsx');
    const css = readAllBentoCss();
    expect(tabsSrc).toContain('pm-ui-tabs-bar');
    expect(fbSrc).toContain('pm-ui-filter-btn');
    expect(cardSrc).toContain('pm-ui-tag');
    expect(css).toContain('html[data-ui="bento"].pm-low-power .pm-ui-tabs-bar');
    expect(css).toContain('data-filter-kind="sort"');
    expect(read('src/shr/styles/bento/bento.css')).toContain("./bento-controls.css");
  });

  it('[PHASE-4B:POLISH] Motion, double-separator fix, tertiary More button, LifecycleBar gradient, and overscroll lock must stay intact', () => {
    const css = readAllBentoCss();
    const lcSrc = read('src/mod/flk/components/LifecycleBar.tsx');
    const panelSrc = read('src/mod/flk/components/FlockTabPanel.tsx');

    // انیمیشن نامتقارن کارت (60fps و ایمن برای باتری)
    expect(css).toContain('Bento+ ExpandableCard Asymmetric Motion');
    expect(css).toContain('grid-template-rows 240ms cubic-bezier(0.22, 1, 0.36, 1)');
    expect(css).toContain('grid-template-rows 190ms cubic-bezier(0.22, 1, 0.36, 1)');

    // مهار کشش اسکرول تب‌ها
    expect(css).toContain('overscroll-behavior-y: none');

    // دکمه سطح ۳ «بیشتر» بدون کادر و خط‌چین
    expect(css).toContain('.pm-ui-card-actions-more');

    // حذف جداکننده دوتایی نوار سبز مالی
    expect(css).not.toContain('inset 0 1px 0 color-mix(in srgb, var(--accent) 26%, transparent)');

    // طیف تدریجی نوار تخم‌گذاری و دکمه ریست حالت خالی
    expect(lcSrc).toContain('pm-ui-lifecycle');
    expect(lcSrc).toContain('linear-gradient(270deg');
    expect(panelSrc).toContain('پاک کردن فیلترها');
  });

  it('[PHASE-4:SHARED-MODAL-HOOKS] Shared Modal, AlertBox, SummaryCard, Card & SettingsGroup must expose .pm-ui-* hooks', () => {
    const read = (rel: string) => fs.readFileSync(path.resolve(__dirname, '..', rel), 'utf8');
    expect(read('shr/components/ui/Modal.tsx')).toContain('pm-ui-modal-header');
    expect(read('shr/components/ui/Modal.tsx')).toContain('pm-ui-modal-footer');
    expect(read('shr/components/ui/AlertBox.tsx')).toContain('pm-ui-callout');
    expect(read('shr/components/ui/SummaryCard.tsx')).toContain('pm-ui-summary-box');
    expect(read('shr/components/ui/Card.tsx')).toContain('pm-ui-card');
    expect(read('shr/components/ui/Card.tsx')).toContain('pm-ui-chip');
    expect(read('mod/set/SettingsGroup.tsx')).toContain('pm-ui-settings-group');
  });

  it('[PHASE-5:UNIFIED-UI-SYSTEM] All core shared primitives (Layout, Form, Field, Segmented) must expose .pm-ui-* hooks for any theme', () => {
    const read = (rel: string) => fs.readFileSync(path.resolve(__dirname, '..', rel), 'utf8');
    expect(read('shr/components/ui/Layout.tsx')).toContain('pm-ui-grid-2');
    expect(read('shr/components/ui/Layout.tsx')).toContain('pm-ui-sec-head');
    expect(read('shr/components/ui/Layout.tsx')).toContain('pm-ui-section-card');
    expect(read('shr/components/ui/Form.tsx')).toContain('pm-ui-error-box');
    expect(read('shr/components/ui/Field.tsx')).toContain('pm-ui-field');
    expect(read('shr/components/ui/Field.tsx')).toContain('pm-ui-locked');
    expect(read('shr/components/ui/Segmented.tsx')).toContain('pm-ui-seg-tab');
    expect(read('shr/components/ui/Segmented.tsx')).toContain('pm-ui-show-more');
  });
});
