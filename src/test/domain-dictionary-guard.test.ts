import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { describe, it, expect } from 'vitest';
import { DICTIONARY, t, tIcon, lookupByTerm, type DictionaryKey } from '../shr/domain/dictionary';
import { normalizePersianText } from '../shr/domain/normalizeFa';
import { ICON_KEYS } from '../shr/icons/AppIcons';
import { resolveTermIcon } from '../shr/icons/semanticConcepts';

describe('Domain Dictionary & Single Source of Truth Guard (CI Gate)', () => {
  const validIcons = new Set<string>(ICON_KEYS);
  const entries = Object.entries(DICTIONARY) as [DictionaryKey, (typeof DICTIONARY)[DictionaryKey]][];

  it('has valid non-empty Persian labels and registered icon keys for every entry', () => {
    expect(entries.length).toBeGreaterThanOrEqual(80);
    for (const [key, entry] of entries) {
      expect(entry.label.trim().length, `Empty label for key "${key}"`).toBeGreaterThan(0);
      expect(validIcons.has(entry.icon), `Invalid icon "${entry.icon}" for dictionary key "${key}"`).toBe(true);
      expect(t(key)).toBe(entry.label);
      expect(tIcon(key)).toBe(entry.icon);
    }
  });

  it('has zero duplicate normalized labels or aliases across all 18 modules', () => {
    const seen = new Map<string, string>();
    for (const [key, entry] of entries) {
      const normLabel = normalizePersianText(entry.label);
      expect(seen.has(normLabel), `Duplicate label "${entry.label}" in "${key}" (already in "${seen.get(normLabel)}")`).toBe(false);
      seen.set(normLabel, key);

      if (entry.aliases) {
        for (const alias of entry.aliases) {
          const normAlias = normalizePersianText(alias);
          expect(seen.has(normAlias), `Duplicate alias "${alias}" in "${key}" (already in "${seen.get(normAlias)}")`).toBe(false);
          seen.set(normAlias, key);
        }
      }
    }
  });

  it('resolves normalized Persian text (with or without ZWNJ and Arabic letters) via lookupByTerm and resolveTermIcon', () => {
    expect(lookupByTerm('جوجه یک‌روزه')?.icon).toBe('chick');
    expect(lookupByTerm('جوجه یک روزه')?.icon).toBe('chick');
    expect(lookupByTerm('تخم نطفه دار')?.icon).toBe('fertile_egg');
    expect(lookupByTerm('كود')?.icon).toBe('manure');

    expect(resolveTermIcon('تخم نطفه‌دار')).toBe('fertile_egg');
    expect(resolveTermIcon('تخم نطفه دار')).toBe('fertile_egg');
    expect(resolveTermIcon('داروی گیاهی')).toBe('herbal');
  });

  it('prevents hardcoding any Persian label that already exists in DICTIONARY', () => {
    const labelToKey = new Map<string, DictionaryKey>();
    for (const [key, entry] of entries) {
      labelToKey.set(normalizePersianText(entry.label), key);
    }

    const ignoredDirs = new Set(['node_modules', 'test', 'domain', 'icons', 'guide', 'standards']);
    const violations: string[] = [];

    const scanFile = (fp: string) => {
      const code = fs.readFileSync(fp, 'utf8');
      const sf = ts.createSourceFile(
        fp,
        code,
        ts.ScriptTarget.Latest,
        true,
        fp.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
      );

      const report = (node: ts.Node, text: string, key: DictionaryKey) => {
        const { line } = sf.getLineAndCharacterOfPosition(node.getStart(sf));
        const rel = path.relative(process.cwd(), fp).replace(/\\/g, '/');
        violations.push(`${rel}:${line + 1} -> "${text}" (use t('${key}'))`);
      };

      const visit = (node: ts.Node) => {
        // نادیده گرفتن مقایسه‌های منطقی (===, !==, ==, !=)
        if (
          ts.isBinaryExpression(node) &&
          [
            ts.SyntaxKind.EqualsEqualsEqualsToken,
            ts.SyntaxKind.ExclamationEqualsEqualsToken,
            ts.SyntaxKind.EqualsEqualsToken,
            ts.SyntaxKind.ExclamationEqualsToken,
          ].includes(node.operatorToken.kind)
        ) {
          return;
        }

        if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
          if (ts.isImportDeclaration(node.parent) || ts.isExportDeclaration(node.parent)) return;
          if (ts.isPropertyAssignment(node.parent) && node.parent.name === node) return;
          if (
            ts.isCallExpression(node.parent) &&
            ts.isIdentifier(node.parent.expression) &&
            ['t', 'dt'].includes(node.parent.expression.text)
          ) {
            return;
          }

          if (node.text === node.text.trim()) {
            const key = labelToKey.get(normalizePersianText(node.text));
            if (key) report(node, node.text, key);
          }
        } else if (ts.isJsxText(node)) {
          const trimmed = node.getText(sf).trim();
          if (trimmed) {
            const key = labelToKey.get(normalizePersianText(trimmed));
            if (key) report(node, trimmed, key);
          }
        }

        ts.forEachChild(node, visit);
      };

      visit(sf);
    };

    const walk = (dir: string) => {
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, e.name);
        if (e.isDirectory()) {
          if (ignoredDirs.has(e.name)) continue;
          walk(full);
        } else if (/\.(ts|tsx)$/.test(e.name) && !e.name.endsWith('.d.ts') && !e.name.includes('.test.')) {
          scanFile(full);
        }
      }
    };

    walk(path.resolve(process.cwd(), 'src'));

    expect(
      violations,
      `Found ${violations.length} hardcoded dictionary terms:\n${violations.slice(0, 20).join('\n')}`,
    ).toEqual([]);
  }, 20_000);
});
