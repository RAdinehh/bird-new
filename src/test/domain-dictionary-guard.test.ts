import { EXACT_TERM_ICON_MAP } from '../shr/icons/semanticConcepts';
import { DOMAIN_TAXONOMY } from '../shr/icons/taxonomy';
import { DEFAULT_SPECIES } from '../mod/brd/species';
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { describe, it, expect } from 'vitest';
import { DICTIONARY, t, tIcon, lookupByTerm, type DictionaryKey } from '../shr/domain/dictionary';
import { normalizePersianText } from '../shr/domain/normalizeFa';
import { ICON_KEYS } from '../shr/icons/AppIcons';
import { ICON_ASSET_FILES } from '../shr/icons/iconManifest';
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
  it('has zero duplicate dictionary keys across all locale modules', () => {
    const localesDir = path.resolve(process.cwd(), 'src/shr/domain/locales');
    const localeFiles = fs.readdirSync(localesDir).filter((f) => f.endsWith('.ts'));
    expect(localeFiles.length).toBeGreaterThanOrEqual(18);

    const seenKeys = new Map<string, string>();
    for (const file of localeFiles) {
      const fp = path.join(localesDir, file);
      const code = fs.readFileSync(fp, 'utf8');
      const sf = ts.createSourceFile(fp, code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);

      const visit = (node: ts.Node) => {
        if (ts.isVariableDeclaration(node) && node.initializer) {
          let objExpr: ts.Expression = node.initializer;
          while (ts.isAsExpression(objExpr) || ts.isSatisfiesExpression(objExpr)) {
            objExpr = objExpr.expression;
          }
          if (ts.isObjectLiteralExpression(objExpr)) {
            for (const prop of objExpr.properties) {
              if (ts.isPropertyAssignment(prop)) {
                const keyName = ts.isIdentifier(prop.name) || ts.isStringLiteral(prop.name)
                  ? prop.name.text
                  : prop.name.getText(sf);
                expect(
                  seenKeys.has(keyName),
                  `Duplicate dictionary key "${keyName}" found in "${file}" (already defined in "${seenKeys.get(keyName)}")`,
                ).toBe(false);
                seenKeys.set(keyName, file);
              }
            }
          }
        }
        ts.forEachChild(node, visit);
      };

      visit(sf);
    }

    expect(seenKeys.size).toBe(entries.length);
  });

  it('has a valid SVG asset file on disk for every registered ICON_KEY', () => {
    const emojiDir = [
      path.resolve(process.cwd(), 'public/assets/emojis'),
      path.resolve(process.cwd(), 'assets/emojis'),
    ].find((d) => fs.existsSync(d));

    expect(emojiDir, 'Emoji assets directory not found').toBeDefined();
    const existingFiles = new Set(fs.readdirSync(emojiDir!));
    const missingAssets: string[] = [];

    for (const key of ICON_KEYS) {
      const fileName = ICON_ASSET_FILES[key] ?? `${key}.svg`;
      if (!existingFiles.has(fileName)) {
        missingAssets.push(`${key} -> ${fileName}`);
      }
    }

    expect(
      missingAssets,
      ['Missing SVG files for ICON_KEYS:', ...missingAssets].join(' | '),
    ).toEqual([]);
  });
  it('has zero duplicate ICON_KEYS and no orphan SVG files on disk', () => {
    const seen = new Set<string>();
    const duplicates: string[] = [];
    for (const key of ICON_KEYS) {
      if (seen.has(key)) duplicates.push(key);
      seen.add(key);
    }
    expect(duplicates, `Duplicate ICON_KEYS: ${duplicates.join(', ')}`).toEqual([]);

    const emojiDir = [
      path.resolve(process.cwd(), 'public/assets/emojis'),
      path.resolve(process.cwd(), 'assets/emojis'),
    ].find((d) => fs.existsSync(d));

    expect(emojiDir, 'Emoji assets directory not found').toBeDefined();
    const expectedFiles = new Set<string>(
      ICON_KEYS.map((key) => path.basename(ICON_ASSET_FILES[key] ?? `${key}.svg`)),
    );

    const orphanFiles = fs
      .readdirSync(emojiDir!)
      .filter((f) => f.endsWith('.svg') && !expectedFiles.has(f) && !seen.has(f.slice(0, -4)));

    expect(
      orphanFiles,
      `Orphan/unregistered SVG files found on disk: ${orphanFiles.join(', ')}`,
    ).toEqual([]);
  });
  it('has every built-in species from species.ts registered in DICTIONARY and ICON_KEYS', () => {
    const iconKeySet = new Set<string>(ICON_KEYS as readonly string[]);
    const missingInDict: string[] = [];
    const missingIcons: string[] = [];

    for (const sp of DEFAULT_SPECIES) {
      if (!(sp.kind in DICTIONARY)) missingInDict.push(sp.kind);
      if (!iconKeySet.has(sp.icon)) missingIcons.push(`${sp.kind}->${sp.icon}`);
    }

    expect(missingInDict, `Species missing in DICTIONARY: ${missingInDict.join(', ')}`).toEqual([]);
    expect(missingIcons, `Species icons missing in ICON_KEYS: ${missingIcons.join(', ')}`).toEqual([]);
  });

  it('enforces 1-to-1 Icon Lock for locked keys and ratchets total shared icons in DICTIONARY', () => {
    const byIcon = new Map<string, string[]>();
    for (const [key, entry] of Object.entries(DICTIONARY)) {
      const list = byIcon.get(entry.icon) ?? [];
      list.push(key);
      byIcon.set(entry.icon, list);
    }

    const LOCKED_UNIQUE_ICONS = [
      'gear_config', 'ornamental', 'hall_zones', 'cloud_sync_dual', 'cloud_upload_blue',
      'archive_box_amber', 'price_chart_trend', 'storage_disk',
      'action_edit', 'action_delete', 'action_bulk_delete', 'action_cancel',
      'action_close', 'action_deselect_all', 'label_no', 'unit_gram', 'unit_ml',
      'palette', 'ui_guide_book', 'guide_book_teal', 'ui_numbers', 'home',
      'handshake_deal_green', 'coin_stack_gold', 'wallet_coins', 'syrup_dropper',
      'breed', 'water', 'ui_sparkles',
    ];

    const lockViolations: string[] = [];
    for (const icon of LOCKED_UNIQUE_ICONS) {
      const users = byIcon.get(icon) ?? [];
      if (users.length > 1) lockViolations.push(`${icon} -> [${users.join(', ')}]`);
    }
    expect(lockViolations, `1-to-1 Icon Lock violated: ${lockViolations.join(' | ')}`).toEqual([]);

    const sharedGroups = Array.from(byIcon.entries()).filter(([, list]) => list.length > 1);
    const excessAssignments = sharedGroups.reduce((acc, [, list]) => acc + (list.length - 1), 0);
    // Ratchet ceiling: can only decrease toward 0 as remaining shared groups are split
    expect(sharedGroups.length, `Shared icon groups exceeded ratchet (30)`).toBeLessThanOrEqual(30);
    expect(excessAssignments, `Excess shared icon assignments exceeded ratchet (48)`).toBeLessThanOrEqual(48);
  });

  it('enforces zero icon conflicts between DICTIONARY, EXACT_TERM_ICON_MAP, and DOMAIN_TAXONOMY', () => {
    const labelToDict = new Map<string, { key: string; icon: string }>();
    for (const [key, entry] of Object.entries(DICTIONARY)) {
      labelToDict.set(entry.label.trim(), { key, icon: entry.icon });
      for (const al of (entry as { aliases?: readonly string[] }).aliases ?? []) {
        labelToDict.set(al.trim(), { key, icon: entry.icon });
      }
    }

    const conflicts: string[] = [];
    for (const [term, semIcon] of Object.entries(EXACT_TERM_ICON_MAP)) {
      const d = labelToDict.get(term.trim());
      if (d && d.icon !== semIcon) conflicts.push(`SEMANTIC "${term}": DICT=${d.icon} != ${semIcon}`);
    }
    for (const [tKey, tVal] of Object.entries(DOMAIN_TAXONOMY)) {
      for (const term of tVal.aliases ?? []) {
        const d = labelToDict.get(term.trim());
        if (d && d.icon !== tVal.icon) conflicts.push(`TAXONOMY "${term}" (${tKey}): DICT=${d.icon} != ${tVal.icon}`);
      }
    }
    expect(conflicts, `Icon conflicts detected: ${conflicts.join(' | ')}`).toEqual([]);
  });
});
