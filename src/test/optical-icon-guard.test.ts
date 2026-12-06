import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import ts from 'typescript';
import { describe, it, expect } from 'vitest';

describe('Optical Weight & Frame-Aware Icon Guard (AST)', () => {
  it('verifies AST structure of getOpticalSize, ResizeObserver frame support, and RAW_OPTICAL_WEIGHTS', () => {
    const appIconsFile = path.resolve(process.cwd(), 'src/shr/icons/AppIcons.tsx');
    const weightsFile = path.resolve(process.cwd(), 'src/shr/icons/opticalWeights.generated.ts');

    expect(fs.existsSync(appIconsFile)).toBe(true);
    expect(fs.existsSync(weightsFile)).toBe(true);

    const appSrc = fs.readFileSync(appIconsFile, 'utf8');
    const appSf = ts.createSourceFile(appIconsFile, appSrc, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);

    let hasGetOpticalSizeFn = false;
    let hasWeightsImport = false;
    let usesResizeObserver = false;

    const visitApp = (node: ts.Node) => {
      if (ts.isFunctionDeclaration(node) && node.name?.text === 'getOpticalSize') {
        hasGetOpticalSizeFn = true;
      }
      if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
        if (node.moduleSpecifier.text.includes('opticalWeights.generated')) {
          hasWeightsImport = true;
        }
      }
      if (ts.isIdentifier(node) && node.text === 'ResizeObserver') {
        usesResizeObserver = true;
      }
      ts.forEachChild(node, visitApp);
    };
    visitApp(appSf);

    expect(hasGetOpticalSizeFn).toBe(true);
    expect(hasWeightsImport).toBe(true);
    expect(usesResizeObserver).toBe(true);

    const weightsSrc = fs.readFileSync(weightsFile, 'utf8');
    const weightsSf = ts.createSourceFile(weightsFile, weightsSrc, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
    const parsedWeights = new Map<string, { scale: number; fillRatio: number }>();

    const visitWeights = (node: ts.Node) => {
      if (ts.isPropertyAssignment(node)) {
        const keyName = ts.isStringLiteral(node.name) || ts.isIdentifier(node.name) ? node.name.text : null;
        if (keyName && ts.isArrayLiteralExpression(node.initializer) && node.initializer.elements.length === 2) {
          const sNode = node.initializer.elements[0];
          const rNode = node.initializer.elements[1];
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
  });

  it('protects key emoji SVGs against accidental tampering', () => {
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
