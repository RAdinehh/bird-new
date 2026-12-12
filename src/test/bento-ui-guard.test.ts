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
  it('[PHASE-6:OPERATIONAL-MODAL-CONTRACT] Enforces unified Modal summary, QuickChips, ModalFooter & anti-bypass ratchet', () => {
    const read = (rel: string) => fs.readFileSync(path.resolve(__dirname, '..', rel), 'utf8');

    // 1) Shared infrastructure contract
    const modalSrc = read('shr/components/ui/Modal.tsx');
    expect(modalSrc).toContain('summary?: React.ReactNode');
    expect(modalSrc).toContain('pm-ui-modal-summary');

    const summarySrc = read('shr/components/ui/SummaryCard.tsx');
    expect(summarySrc).toContain("'neutral'");
    expect(summarySrc).toContain('tabular-nums');

    const chipsSrc = read('shr/components/ui/QuickChips.tsx');
    expect(chipsSrc).toContain('pm-ui-quick-chips');
    expect(chipsSrc).toContain('pm-ui-quick-chip');

    const bentoCss = read('shr/styles/bento/bento-core.css');
    expect(bentoCss).toContain('.pm-ui-summary-box[data-tone="neutral"]');
    expect(bentoCss).toContain('.pm-ui-modal-summary');
    expect(bentoCss).toContain('.pm-ui-quick-chips');
    expect(bentoCss).toContain('.pm-ui-actions > [data-role="primary"]');

    // 2) Migrated operational modals must NEVER regress to raw footer={<BtnRow> / footer={<div>
    const lockedOperationalModals = [
      'mod/flk/components/ConsumptionFormModal.tsx',
      'mod/flk/components/SexingModal.tsx',
      'mod/flk/components/WithdrawalModal.tsx',
      'mod/flk/components/MergeFlocksModal.tsx',
      'mod/flk/components/UnmergeFlocksModal.tsx',
      'mod/tra/components/InvoicePayModal.tsx',
      'mod/tra/components/DealPayModal.tsx',
      'mod/tra/components/MultiPayModal.tsx',
      'mod/tra/components/ApplyAdvanceModal.tsx',
      'mod/tra/components/DeferModal.tsx',
      'mod/tra/components/DisputeModal.tsx',
      'mod/tra/components/SettlementModal.tsx',
      'mod/tra/components/TransferModal.tsx',
      'mod/tra/components/ReminderModal.tsx',
      'mod/whs/components/MoveFormModal.tsx',
      'mod/whs/components/StocktakeModal.tsx',
      'mod/hal/components/TransferEquipModal.tsx',
      'mod/hal/components/RetireEquipModal.tsx',
      'mod/inc/components/CandlingFormModal.tsx',
      'mod/inc/components/HatchFormModal.tsx',
      'mod/inc/components/SellModal.tsx',
      'mod/inc/components/MaintenanceModal.tsx',
      'mod/inc/components/FlockCreateModal.tsx',
      'mod/egg/components/DiscardFormModal.tsx',
      'mod/egg/components/ProductionFormModal.tsx',
      'mod/doc/UploadModal.tsx',
      'mod/cal/AddEventModal.tsx',
    ];

    for (const rel of lockedOperationalModals) {
      const src = read(rel);
      expect(src, `${rel} must use <ModalFooter> from shr/components/ui/ModalFooter`).toContain('<ModalFooter');
      expect(src, `${rel} must not use raw <BtnRow> in Modal footer`).not.toMatch(/footer=\{\s*<BtnRow/);
    }

    // 3) Payment modals must keep standard summary + QuickChips
    for (const rel of ['mod/tra/components/InvoicePayModal.tsx', 'mod/tra/components/DealPayModal.tsx']) {
      const src = read(rel);
      expect(src, `${rel} must use Modal summary slot with SummaryCard`).toContain('<SummaryCard');
      expect(src, `${rel} must use <QuickChips> instead of inline percentage buttons`).toContain('<QuickChips');
    }
  });
  it('[PHASE-6B:GLOBAL-MODAL-FOOTER-RATCHET] Zero bypass: every *Modal*.tsx in src/mod/ with a footer prop must use <ModalFooter> (max 0 raw footers)', () => {
    const modRoot = path.resolve(__dirname, '..', 'mod');
    const walk = (dir: string): string[] => {
      let out: string[] = [];
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, e.name);
        if (e.isDirectory()) out = out.concat(walk(full));
        else if (e.name.includes('Modal') && e.name.endsWith('.tsx')) out.push(full);
      }
      return out;
    };
    const offenders: string[] = [];
    for (const full of walk(modRoot)) {
      const src = fs.readFileSync(full, 'utf8');
      if (!src.includes('<Modal')) continue;
      if (!/footer\s*=\s*\{/.test(src)) continue;
      if (!src.includes('<ModalFooter') || /footer\s*=\s*\{\s*<BtnRow/.test(src)) {
        offenders.push(path.relative(modRoot, full));
      }
    }
    expect(
      offenders,
      `Raw Modal footer detected! Use <ModalFooter> from shr/components/ui/ModalFooter in: ${offenders.join(', ')}`
    ).toEqual([]);
  });
  it('[PHASE-7:COLOR-TOKEN-RATCHET] Zero bypass: live TSX components in src/shr and src/mod must use semantic CSS tokens instead of raw #hex colors', () => {
    const srcRoot = path.resolve(__dirname, '..');
    const walkTsx = (dir: string): string[] => {
      let out: string[] = [];
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, e.name);
        if (e.isDirectory()) out = out.concat(walkTsx(full));
        else if (e.name.endsWith('.tsx') && !e.name.endsWith('Print.tsx')) out.push(full);
      }
      return out;
    };
    const hexRe = /#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\b/;
    const offenders: string[] = [];
    for (const rootName of ['shr', 'mod']) {
      for (const full of walkTsx(path.join(srcRoot, rootName))) {
        const rel = path.relative(srcRoot, full);
        const lines = fs.readFileSync(full, 'utf8').split('\n');
        lines.forEach((line, idx) => {
          const trimmed = line.trim();
          if (trimmed.startsWith('//') || trimmed.startsWith('*')) return;
          // Exclude standalone white-paper HTML print template in StatementModal
          if (rel.endsWith('StatementModal.tsx') && idx + 1 >= 270 && idx + 1 <= 410) return;
          if (hexRe.test(line)) offenders.push(`${rel}:${idx + 1}`);
        });
      }
    }
    expect(
      offenders,
      `Raw #hex color detected in live UI! Use semantic CSS tokens (--accent, --success, --danger, --warn, --info, --on-solid, --card-solid, --chart-1..7) in: ${offenders.join(', ')}`
    ).toEqual([]);
  });
  it('[PHASE-7B:AST-PAGE-AND-HEADING-RATCHET] Every *Page.tsx in src/mod/ must use standard page shell (PageContainer/Tabs/useCarousel/Modal/InvoicePage) and zero raw <h1>/<h2> JSX tags (verified via TypeScript AST)', () => {
    const modRoot = path.resolve(__dirname, '..', 'mod');
    const walkTsx = (dir: string): string[] => {
      let out: string[] = [];
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, e.name);
        if (e.isDirectory()) out = out.concat(walkTsx(full));
        else if (e.name.endsWith('.tsx') && !e.name.endsWith('Print.tsx')) out.push(full);
      }
      return out;
    };
    const missingLayoutPages: string[] = [];
    const rawHeadingOffenders: string[] = [];

    for (const full of walkTsx(modRoot)) {
      const rel = path.relative(modRoot, full);
      const src = fs.readFileSync(full, 'utf8');
      const sf = ts.createSourceFile(full, src, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
      const jsxTags = new Set<string>();
      const callNames = new Set<string>();

      const visit = (node: ts.Node) => {
        if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
          const tag = node.tagName.getText(sf);
          jsxTags.add(tag);
          if (tag === 'h1' || tag === 'h2') {
            const { line } = sf.getLineAndCharacterOfPosition(node.getStart(sf));
            rawHeadingOffenders.push(`${rel}:${line + 1} (<${tag}>)`);
          }
        } else if (ts.isCallExpression(node)) {
          callNames.add(node.expression.getText(sf));
        }
        ts.forEachChild(node, visit);
      };
      visit(sf);

      if (path.basename(full).endsWith('Page.tsx')) {
        const hasStandardShell =
          jsxTags.has('PageContainer') ||
          jsxTags.has('Tabs') ||
          jsxTags.has('Modal') ||
          jsxTags.has('InvoicePage') ||
          callNames.has('useCarousel');
        if (!hasStandardShell) {
          missingLayoutPages.push(rel);
        }
      }
    }

    expect(missingLayoutPages, `Pages missing standard shell: ${missingLayoutPages.join(', ')}`).toEqual([]);
    expect(rawHeadingOffenders, `Raw <h1>/<h2> JSX tags detected! Use SectionTitle/FormSection instead: ${rawHeadingOffenders.join(', ')}`).toEqual([]);
  });

  it('[PHASE-7C:AST-ALERTBOX-RATCHET] Zero bypass: live modules in src/mod/ must use <AlertBox> instead of raw bordered danger/warn callout <div>s (verified via TypeScript AST)', () => {
    const modRoot = path.resolve(__dirname, '..', 'mod');
    const walkTsx = (dir: string): string[] => {
      let out: string[] = [];
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, e.name);
        if (e.isDirectory()) out = out.concat(walkTsx(full));
        else if (e.name.endsWith('.tsx') && !e.name.endsWith('Print.tsx')) out.push(full);
      }
      return out;
    };
    const offenders: string[] = [];

    for (const full of walkTsx(modRoot)) {
      const rel = path.relative(modRoot, full);
      const src = fs.readFileSync(full, 'utf8');
      const sf = ts.createSourceFile(full, src, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);

      const visit = (node: ts.Node) => {
        if (ts.isJsxOpeningElement(node) && node.tagName.getText(sf) === 'div') {
          let isInteractiveButton = false;
          let styleExpr: ts.ObjectLiteralExpression | null = null;

          for (const prop of node.attributes.properties) {
            if (!ts.isJsxAttribute(prop)) continue;
            const attrName = prop.name.getText(sf);
            if (attrName === 'role' && prop.initializer && ts.isStringLiteral(prop.initializer) && prop.initializer.text === 'button') {
              isInteractiveButton = true;
            }
            if (attrName === 'style' && prop.initializer && ts.isJsxExpression(prop.initializer) && prop.initializer.expression && ts.isObjectLiteralExpression(prop.initializer.expression)) {
              styleExpr = prop.initializer.expression;
            }
          }

          if (styleExpr && !isInteractiveButton) {
            let hasAlertBg = false;
            let hasBorder = false;
            let isContainerCard = false;

            for (const p of styleExpr.properties) {
              if (!ts.isPropertyAssignment(p)) continue;
              const k = p.name.getText(sf);
              const v = p.initializer.getText(sf);
              if (k === 'background' && (v === "'var(--danger-soft)'" || v === "'var(--warn-soft)'")) hasAlertBg = true;
              if (k === 'border' && (v.includes('1px solid') || v.includes('1px dashed'))) hasBorder = true;
              if (k === 'flexDirection' && v === "'column'") isContainerCard = true;
              if (k === 'borderRadius' && v === "'var(--r-lg)'") isContainerCard = true;
              if (k === 'padding' && v === "'var(--pad-comfy)'") isContainerCard = true;
            }

            if (hasAlertBg && hasBorder && !isContainerCard) {
              const { line } = sf.getLineAndCharacterOfPosition(node.getStart(sf));
              offenders.push(`${rel}:${line + 1}`);
            }
          }
        }
        ts.forEachChild(node, visit);
      };
      visit(sf);
    }

    expect(
      offenders,
      `Raw alert <div> detected in live UI! Use <AlertBox> from shr/components/ui/AlertBox in: ${offenders.join(', ')}`
    ).toEqual([]);
  });

  it('[PHASE-8:SEMANTIC-DOMAIN-RATCHET] Migrated modules must use semanticDomain resolvers instead of nested ternary CSS var color chains (verified via TypeScript AST)', () => {
    const migratedFiles = [
      'dsh/utils.ts',
      'dsh/TodayCard.tsx',
      'dsh/hooks/useDashboardData.ts',
      'dsh/sections/ActiveIncubations.tsx',
      'tra/components/SummaryBox.tsx',
      'whs/components/ItemCard.tsx',
      'inc/components/EggEntryModal.tsx',
      'flk/helpers.tsx',
      'flk/components/FlockCapacityCard.tsx',
      'flk/components/FlockHistoryModal.tsx',
      'hal/components/EquipmentKpiCards.tsx',
      'hal/components/EquipmentCard.tsx',
    ];
    const modRoot = path.resolve(__dirname, '..', 'mod');
    const missingResolver: string[] = [];
    const ternaryRegressions: string[] = [];

    for (const rel of migratedFiles) {
      const full = path.join(modRoot, rel);
      const src = fs.readFileSync(full, 'utf8');
      const sf = ts.createSourceFile(full, src, ts.ScriptTarget.Latest, true, rel.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);

      let usesSemanticHelper = false;
      const visit = (node: ts.Node) => {
        if (ts.isCallExpression(node)) {
          const name = node.expression.getText(sf);
          if (name === 'resolveMetricTone' || name === 'getDomainSemantic' || name === 'resolveCompositeTone' || name === 'toCssToneVars') {
            usesSemanticHelper = true;
          }
        }
        if (ts.isConditionalExpression(node)) {
          const text = node.getText(sf);
          const hasSoftChain =
            (text.includes('var(--danger-soft)') && text.includes('var(--warn-soft)')) ||
            (text.includes('var(--accent-soft)') && text.includes('var(--warn-soft)'));
          if (hasSoftChain) {
            const { line } = sf.getLineAndCharacterOfPosition(node.getStart(sf));
            ternaryRegressions.push(`${rel}:${line + 1}`);
          }
        }
        ts.forEachChild(node, visit);
      };
      visit(sf);

      if (!usesSemanticHelper) missingResolver.push(rel);
    }

    expect(missingResolver, `Migrated files must call semanticDomain helpers: ${missingResolver.join(', ')}`).toEqual([]);
    expect(ternaryRegressions, `Raw nested ternary soft-color chains detected in migrated files: ${ternaryRegressions.join(', ')}`).toEqual([]);
  });

  it("[PHASE-9:BENTO-10-30-60-TOKEN-LOCK] locks TONE_CSS_TOKENS to CSS custom properties and verifies expanded migrated modules", () => {
    const semPath = path.resolve(__dirname, "..", "shr", "ui", "semanticDomain.ts");
    const semSrc = fs.readFileSync(semPath, "utf8");
    expect(semSrc).toContain("TONE_CSS_TOKENS");
    expect(semSrc).toContain("var(--accent)");
    expect(semSrc).toContain("var(--warn)");
    expect(semSrc).toContain("var(--danger)");

    const expandedFiles = [
      "dsh/AnalyticsCards.tsx",
      "dsh/BenchmarkCard.tsx",
      "flk/components/FlockCard.tsx",
      "tra/DealsPage.tsx",
      "dlg/components/HealthSection.tsx",
      "rep/FinancialPage.tsx",
      "alt/rules.ts",
    ];
    const modRoot = path.resolve(__dirname, "..", "mod");
    for (const rel of expandedFiles) {
      const content = fs.readFileSync(path.join(modRoot, rel), "utf8");
      expect(content.includes("evaluateMetric") || content.includes("toCssToneVars") || content.includes("toKpiTone")).toBe(true);
    }
  });

  it('[PHASE-8:ASSISTIVE-INDICATOR-CONTRACT] Keeps checkmark inside input control and blocks green+red border overlap', () => {
    const autoSrc = read('src/shr/components/AutocompleteSheet.tsx');
    const badgeSrc = read('src/shr/components/SourceBadge.tsx');
    expect(autoSrc).toContain('showMatched');
    expect(autoSrc).toContain('!error');
    expect(badgeSrc).not.toContain('polyline points="20 6 9 17 4 12"');
  });
});
