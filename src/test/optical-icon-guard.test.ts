import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import ts from 'typescript';
import { describe, it, expect } from 'vitest';
import { resolveIconHierarchy } from '../shr/icons/iconHierarchy';
import { getOpticalSize, getOpticalTransform, RTL_FLIP_ICON_KEYS, shouldRtlFlipIcon } from '../shr/icons/AppIcons';

function parseFile(relPath: string) {
  const abs = path.resolve(process.cwd(), relPath);
  expect(fs.existsSync(abs), `Missing ${relPath}`).toBe(true);
  const src = fs.readFileSync(abs, 'utf8');
  const kind = relPath.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
  return { src, sf: ts.createSourceFile(abs, src, ts.ScriptTarget.Latest, true, kind) };
}

describe('Optical Weight, Frame-Aware & Hierarchy Icon Guard (AST + Behavioral)', () => {
  it('[OPTICAL-1] locks getOpticalSize, ResizeObserver, and opticalWeights.generated.ts bounds', () => {
    const { sf: appSf } = parseFile('src/shr/icons/AppIcons.tsx');
    let hasGetOpticalSizeFn = false;
    let hasWeightsImport = false;
    let usesResizeObserver = false;

    const visitApp = (node: ts.Node) => {
      if (ts.isFunctionDeclaration(node) && node.name?.text === 'getOpticalSize') hasGetOpticalSizeFn = true;
      if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
        if (node.moduleSpecifier.text.includes('opticalWeights.generated')) hasWeightsImport = true;
      }
      if (ts.isIdentifier(node) && node.text === 'ResizeObserver') usesResizeObserver = true;
      ts.forEachChild(node, visitApp);
    };
    visitApp(appSf);

    expect(hasGetOpticalSizeFn).toBe(true);
    expect(hasWeightsImport).toBe(true);
    expect(usesResizeObserver).toBe(true);

    const { sf: weightsSf } = parseFile('src/shr/icons/opticalWeights.generated.ts');
    const parsedWeights = new Map<string, { scale: number; fillRatio: number }>();

    const visitWeights = (node: ts.Node) => {
      if (ts.isPropertyAssignment(node)) {
        const keyName = ts.isStringLiteral(node.name) || ts.isIdentifier(node.name) ? node.name.text : null;
        if (keyName && ts.isArrayLiteralExpression(node.initializer) && node.initializer.elements.length === 4) {
          const [sNode, rNode] = node.initializer.elements;
          const scaleVal = sNode && ts.isNumericLiteral(sNode) ? Number(sNode.text) : NaN;
          const ratioVal = rNode && ts.isNumericLiteral(rNode) ? Number(rNode.text) : NaN;
          if (Number.isFinite(scaleVal) && Number.isFinite(ratioVal)) {
            parsedWeights.set(keyName, { scale: scaleVal, fillRatio: ratioVal });
          }
        }
      }
      ts.forEachChild(node, visitWeights);
    };
    visitWeights(weightsSf);

    expect(parsedWeights.size).toBeGreaterThan(100);
    for (const [k, w] of parsedWeights.entries()) {
      expect(w.scale, `Invalid scale for ${k}`).toBeGreaterThanOrEqual(0.9);
      expect(w.scale, `Scale out of bounds for ${k}`).toBeLessThanOrEqual(1.35);
      expect(w.fillRatio, `Invalid fillRatio for ${k}`).toBeGreaterThan(0);
      expect(w.fillRatio, `Invalid fillRatio > 1 for ${k}`).toBeLessThanOrEqual(1);
    }
    expect(parsedWeights.get('hall')?.scale).toBeGreaterThanOrEqual(0.95);
  });

  it('[OPTICAL-2] locks frame-aware props forwarding & hierarchy fallback in OptionIcon.tsx', () => {
    const { sf } = parseFile('src/shr/components/OptionIcon.tsx');
    let appIconCalls = 0;
    let hierarchyCalls = 0;

    const visit = (node: ts.Node) => {
      if (ts.isJsxSelfClosingElement(node) && node.tagName.getText(sf) === 'AppIcon') {
        appIconCalls++;
        const attrs = new Set(
          node.attributes.properties.filter(ts.isJsxAttribute).map((a) => a.name.getText(sf))
        );
        expect(attrs.has('frameSize'), 'OptionIcon must forward frameSize to AppIcon').toBe(true);
        expect(attrs.has('safeMargin'), 'OptionIcon must forward safeMargin to AppIcon').toBe(true);
        expect(attrs.has('hasBadge'), 'OptionIcon must forward hasBadge to AppIcon').toBe(true);
        expect(attrs.has('observeFrame'), 'OptionIcon must forward observeFrame to AppIcon').toBe(true);
      }
      if (ts.isCallExpression(node) && node.expression.getText(sf) === 'resolveIconHierarchy') {
        hierarchyCalls++;
      }
      ts.forEachChild(node, visit);
    };
    visit(sf);

    expect(appIconCalls).toBeGreaterThanOrEqual(5);
    expect(hierarchyCalls, 'OptionIcon must invoke resolveIconHierarchy both for missing and unresolved icons').toBeGreaterThanOrEqual(2);
  });

  it('[OPTICAL-3] locks ExpandableCard frameSize/safeMargin/hasBadge and uiTokens balance', () => {
    const { sf: cardSf } = parseFile('src/shr/components/ExpandableCard.tsx');
    let cardHasWiredOptionIcon = false;
    const visitCard = (node: ts.Node) => {
      if (ts.isJsxSelfClosingElement(node) && node.tagName.getText(cardSf) === 'OptionIcon') {
        const attrs = new Set(
          node.attributes.properties.filter(ts.isJsxAttribute).map((a) => a.name.getText(cardSf))
        );
        if (attrs.has('frameSize') && attrs.has('safeMargin') && attrs.has('hasBadge')) {
          cardHasWiredOptionIcon = true;
        }
      }
      ts.forEachChild(node, visitCard);
    };
    visitCard(cardSf);
    expect(cardHasWiredOptionIcon).toBe(true);

    const { sf: tokSf } = parseFile('src/shr/ui/uiTokens.ts');
    const tokens: Record<string, number> = {};
    const visitTok = (node: ts.Node) => {
      if (ts.isPropertyAssignment(node) && ts.isIdentifier(node.name) && ts.isNumericLiteral(node.initializer)) {
        tokens[node.name.text] = Number(node.initializer.text);
      }
      ts.forEachChild(node, visitTok);
    };
    visitTok(tokSf);
    expect(tokens.cardAvatar).toBeGreaterThanOrEqual(28);
    expect(tokens.kpiCard).toBeGreaterThanOrEqual(30);
    expect(tokens.galleryCard).toBeGreaterThanOrEqual(38);
  });

  it('[OPTICAL-4] enforces 5-level icon hierarchy: item -> text -> subgroup -> module -> unknown', () => {
    expect(resolveIconHierarchy({ itemIcon: 'hall', subgroup: 'flock', moduleId: 'fed' })).toBe('hall');
    expect(resolveIconHierarchy({ itemIcon: 'invalid_key_xyz', subgroup: 'flock', moduleId: 'fed' })).toBe('flock');
    expect(resolveIconHierarchy({ itemIcon: 'invalid_key_xyz', subgroup: 'invalid_sub_xyz', moduleId: 'hal' })).toBe('hall');
    expect(resolveIconHierarchy({ itemIcon: 'invalid_key_xyz', subgroup: 'invalid_sub_xyz', moduleId: 'nonexistent_mod' })).toBe('unknown');
  });

  it('[OPTICAL-5] protects key emoji SVGs against accidental tampering', () => {
    const expectedHashes: Record<string, string> = {
    "stats": "99dc829621f16e01",
    "equip_service": "1de99bd230d3a92a",
    "turn_on": "f488bf64fdf14ff4",
    "turn_off": "3f06114c821132e7",
    "turn_auto": "85c908d56487f169",
    "hall": "f761860ee21fb78b"
};
    for (const [key, expectedHash] of Object.entries(expectedHashes)) {
      const svgFile = path.resolve(process.cwd(), 'public/assets/emojis', `${key}.svg`);
      expect(fs.existsSync(svgFile), `Missing ${key}.svg`).toBe(true);
      const norm = fs.readFileSync(svgFile, 'utf8').replace(/\s+/g, ' ').trim();
      const actualHash = crypto.createHash('sha256').update(norm).digest('hex').slice(0, 16);
      expect(actualHash, `Tampered or altered ${key}.svg`).toBe(expectedHash);
    }
  });

  it('[OPTICAL-6] enforces Phase 1 True Ink & Centroid 4-tuples and bans hardcoded lightKeys in sync-icons.mjs', () => {
    const syncCode = fs.readFileSync(path.resolve(process.cwd(), 'scripts/sync-icons.mjs'), 'utf8');
    expect(syncCode.includes('lightKeys'), 'sync-icons.mjs must not rely on hardcoded lightKeys').toBe(false);
    expect(syncCode.includes('computeSvgOpticalProfile')).toBe(true);

    const { sf: weightsSf } = parseFile('src/shr/icons/opticalWeights.generated.ts');
    let tupleCount = 0;

    const readNum = (n: ts.Expression): number => {
      if (ts.isNumericLiteral(n)) return Number(n.text);
      if (ts.isPrefixUnaryExpression(n) && n.operator === ts.SyntaxKind.MinusToken && ts.isNumericLiteral(n.operand)) {
        return -Number(n.operand.text);
      }
      return NaN;
    };

    const visit = (node: ts.Node) => {
      if (ts.isPropertyAssignment(node) && ts.isArrayLiteralExpression(node.initializer)) {
        const els = node.initializer.elements;
        if (els.length === 4) {
          const [s, r, ox, oy] = els.map(readNum);
          expect(Number.isFinite(s) && Number.isFinite(r) && Number.isFinite(ox) && Number.isFinite(oy)).toBe(true);
          expect(ox).toBeGreaterThanOrEqual(-0.06);
          expect(ox).toBeLessThanOrEqual(0.06);
          expect(oy).toBeGreaterThanOrEqual(-0.06);
          expect(oy).toBeLessThanOrEqual(0.06);
          tupleCount++;
        }
      }
      ts.forEachChild(node, visit);
    };
    visit(weightsSf);
    expect(tupleCount).toBeGreaterThan(100);
  });

  it('[OPTICAL-7] enforces Phase 2 non-linear damping, circle frameShape (0.707), and centroid transform', () => {
    // 1. کادر دایره‌ای باید سقف 0.707 * frameSize - margin*2 را رعایت کند
    const circleMax = Math.floor(40 * Math.SQRT1_2) - 4; // 28 - 4 = 24
    const circleSize = getOpticalSize('hall', 32, { frameSize: 40, safeMargin: 2, frameShape: 'circle' });
    expect(typeof circleSize).toBe('number');
    expect(circleSize as number).toBeLessThanOrEqual(circleMax);

    // 2. در سایز بزرگ (48px) نسبت بزرگ‌نمایی باید کمتر یا مساوی سایز ریز (16px) باشد (میرایی غیرخطی)
    const s16 = (getOpticalSize('stats', 16) as number) / 16;
    const s48 = (getOpticalSize('stats', 48) as number) / 48;
    expect(Math.abs(s48 - 1)).toBeLessThanOrEqual(Math.abs(s16 - 1) + 0.08);

    // 3. بررسی انتقال frameShape در OptionIcon.tsx با AST
    const { sf } = parseFile('src/shr/components/OptionIcon.tsx');
    let forwardedCount = 0;
    const visit = (node: ts.Node) => {
      if (ts.isJsxSelfClosingElement(node) && node.tagName.getText(sf) === 'AppIcon') {
        const hasShape = node.attributes.properties.some(
          (p) => ts.isJsxAttribute(p) && p.name.getText(sf) === 'frameShape'
        );
        expect(hasShape, 'OptionIcon must forward frameShape to AppIcon').toBe(true);
        forwardedCount++;
      }
      ts.forEachChild(node, visit);
    };
    visit(sf);
    expect(forwardedCount).toBeGreaterThanOrEqual(5);

    // 4. بررسی فرمت خروجی getOpticalTransform
    const tr = getOpticalTransform('hall');
    if (tr !== undefined) {
      expect(tr).toMatch(/^translate\(-?\d+(\.\d+)?%,\s*-?\d+(\.\d+)?%\)$/);
    }
  });

  it('[OPTICAL-8] enforces Phase 3 Dark Mode halation, RTL flip allowlist, and Persian inline baseline', () => {
    // 1. جبران هاله‌زنی تم تاریک باید در حالت dark سایز را کوچکتر یا مساوی حالت روشن نگه دارد
    const lightSize = getOpticalSize('hall', 28, { isDark: false }) as number;
    const darkSize = getOpticalSize('hall', 28, { isDark: true }) as number;
    expect(darkSize).toBeLessThanOrEqual(lightSize);

    // 2. فقط آیکون‌های جهت‌دار در RTL_FLIP_ICON_KEYS باشند و آیکون‌های خنثی آینه نشوند
    expect(shouldRtlFlipIcon('cal_arrow_right')).toBe(true);
    expect(shouldRtlFlipIcon('price_chart_trend')).toBe(true);
    expect(RTL_FLIP_ICON_KEYS.has('hall')).toBe(false);
    expect(RTL_FLIP_ICON_KEYS.has('check_cleared')).toBe(false);
    expect(RTL_FLIP_ICON_KEYS.has('reminder')).toBe(false);

    // 3. اعمال translateY برای حالت inline فارسی و scaleX(-1) برای rtlFlip
    const inlineTr = getOpticalTransform('hall', { inline: true });
    expect(inlineTr).toContain('translateY(0.06em)');

    const flippedTr = getOpticalTransform('cal_arrow_right', { rtlFlip: true });
    expect(flippedTr).toContain('scaleX(-1)');
  });

  it('[OPTICAL-9] enforces moduleId on every OptionIcon inside src/mod/ for 5-level hierarchy', () => {
    const modDir = path.resolve(process.cwd(), 'src/mod');
    const missing: string[] = [];
    const scan = (dir: string) => {
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const p = path.join(dir, e.name);
        if (e.isDirectory()) {
          if (['node_modules', '.git', 'dist', '__tests__'].includes(e.name)) continue;
          scan(p);
        } else if (/\.tsx$/.test(e.name) && !/\.test\.tsx$/.test(e.name)) {
          const src = fs.readFileSync(p, 'utf8');
          const sf = ts.createSourceFile(p, src, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
          const visit = (node: ts.Node) => {
            if (
              (ts.isJsxSelfClosingElement(node) || ts.isJsxOpeningElement(node)) &&
              node.tagName.getText(sf) === 'OptionIcon'
            ) {
              const hasMod = node.attributes.properties.some(
                (attr) => ts.isJsxAttribute(attr) && attr.name.getText(sf) === 'moduleId'
              );
              if (!hasMod) {
                const line = sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1;
                missing.push(`${path.relative(process.cwd(), p)}:${line}`);
              }
            }
            ts.forEachChild(node, visit);
          };
          visit(sf);
        }
      }
    };
    scan(modDir);
    expect(missing, 'Every <OptionIcon> inside src/mod/ must declare moduleId').toEqual([]);
  });
});
