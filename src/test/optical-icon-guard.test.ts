import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import ts from 'typescript';
import { describe, it, expect } from 'vitest';
import { resolveIconHierarchy } from '../shr/icons/iconHierarchy';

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
        if (keyName && ts.isArrayLiteralExpression(node.initializer) && node.initializer.elements.length === 2) {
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
    expect(parsedWeights.get('hall')?.scale).toBeGreaterThanOrEqual(1.1);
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
});
