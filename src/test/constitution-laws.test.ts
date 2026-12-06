import { ACCENT_PRESETS, normalizeAccentColor } from '../cor/theme/applyTheme';
import ts from 'typescript';
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

function walkTs(dir: string, acc: string[] = []): string[] {
  if (!fs.existsSync(dir)) return acc;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) walkTs(full, acc);
    else if (/\.(ts|tsx)$/.test(e.name)) acc.push(full);
  }
  return acc;
}

const SRC_ROOT = path.resolve(process.cwd(), 'src');
const APP_FILES = walkTs(SRC_ROOT).filter(
  (f) => !f.replace(/\\/g, '/').includes('/test/') && !/\.test\.(ts|tsx)$/.test(f)
);

describe('Executable Constitution Laws (CONSTITUTION.md + SAFETY.md + DELETION-RULES.md)', () => {
  it('[LAW-L1] State Isolation: ratchet .getState() calls inside UI components (.tsx) (ceiling: 42)', () => {
    const hits: string[] = [];
    for (const abs of APP_FILES) {
      const rel = path.relative(process.cwd(), abs).replace(/\\/g, '/');
      if (!rel.startsWith('src/mod/') || !rel.endsWith('.tsx')) continue;
      if (rel.includes('/api/') || rel.includes('handlers')) continue;
      const lines = fs.readFileSync(abs, 'utf8').split(/\r?\n/);
      lines.forEach((ln, i) => {
        if (/\.getState\(\)/.test(ln)) hits.push(`${rel}:${i + 1}`);
      });
    }
    expect(
      hits.length,
      `[LAW-L1] Direct .getState() inside .tsx components (${hits.length}) exceeded ceiling (42). Use reactive store selectors.`
    ).toBeLessThanOrEqual(42);
  });

  it('[LAW-L2] Event Bus Traceability (AST-verified): every bus.emit() call must include { source: "..." }', () => {
    const missingSource: string[] = [];
    for (const abs of APP_FILES) {
      const rel = path.relative(process.cwd(), abs).replace(/\\/g, '/');
      const txt = fs.readFileSync(abs, 'utf8');
      if (!txt.includes('bus.emit')) continue;
      const sf = ts.createSourceFile(
        abs,
        txt,
        ts.ScriptTarget.Latest,
        true,
        abs.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS
      );
      const checkNode = (node: ts.Node) => {
        if (
          ts.isCallExpression(node) &&
          ts.isPropertyAccessExpression(node.expression) &&
          node.expression.expression.getText(sf) === 'bus' &&
          node.expression.name.text === 'emit'
        ) {
          const optsArg = node.arguments[2];
          if (!optsArg || !/\bsource\b/.test(optsArg.getText(sf))) {
            const { line } = sf.getLineAndCharacterOfPosition(node.getStart(sf));
            missingSource.push(`${rel}:${line + 1}`);
          }
        }
        ts.forEachChild(node, checkNode);
      };
      checkNode(sf);
    }
    expect(
      missingSource,
      `[LAW-L2] bus.emit() without { source } metadata is forbidden:\n  ${missingSource.join('\n  ')}`
    ).toEqual([]);
  });

  it('[LAW-L3] Centralized Validation: ratchet raw Zod .parse()/.safeParse() in src/mod/ outside rules/ (ceiling: 5)', () => {
    const hits: string[] = [];
    for (const abs of APP_FILES) {
      const rel = path.relative(process.cwd(), abs).replace(/\\/g, '/');
      if (!rel.startsWith('src/mod/') || rel.includes('/rules/')) continue;
      const lines = fs.readFileSync(abs, 'utf8').split(/\r?\n/);
      lines.forEach((ln, i) => {
        if (/\.(?:safeParse|parse)\s*\(/.test(ln) && !/JSON\.parse\s*\(/.test(ln)) {
          hits.push(`${rel}:${i + 1}`);
        }
      });
    }
    expect(
      hits.length,
      `[LAW-L3] Raw Zod parse/safeParse in src/mod/ (${hits.length}) exceeded ceiling (5). Use shr/validation/validate().`
    ).toBeLessThanOrEqual(5);
  });

  it('[LAW-L4] Unified UX Notifications: forbids native alert/confirm/prompt and showAlert in src/mod/', () => {
    const violations: string[] = [];
    for (const abs of APP_FILES) {
      const rel = path.relative(process.cwd(), abs).replace(/\\/g, '/');
      const txt = fs.readFileSync(abs, 'utf8');
      if (/\b(?:window\.)?(?:alert|confirm|prompt)\s*\(/.test(txt)) {
        violations.push(`${rel} (native dialog)`);
      }
      if (rel.startsWith('src/mod/') && /\bshowAlert\s*\(/.test(txt)) {
        violations.push(`${rel} (showAlert)`);
      }
    }
    expect(
      violations,
      `[LAW-L4] Native alert/confirm/prompt and showAlert in modules are forbidden (use showToast):\n  ${violations.join('\n  ')}`
    ).toEqual([]);
  });

  it('[LAW-L5-U5] Type Safety & Anti-Gaming Ratchet: locks any count (<= 1136) and lint/ts suppressions (<= 19)', () => {
    let modAnyCount = 0;
    let suppressions = 0;
    for (const abs of APP_FILES) {
      const rel = path.relative(process.cwd(), abs).replace(/\\/g, '/');
      const txt = fs.readFileSync(abs, 'utf8');
      if (rel.startsWith('src/mod/')) {
        const mAny = txt.match(/:\s*any\b|<any>|\bas\s+any\b/g);
        if (mAny) modAnyCount += mAny.length;
      }
      const mSup = txt.match(/@ts-ignore|@ts-expect-error|eslint-disable/g);
      if (mSup) suppressions += mSup.length;
    }
    expect(
      suppressions,
      `[LAW-U5] Type/lint suppression directives (${suppressions}) exceeded ratchet ceiling (19).`
    ).toBeLessThanOrEqual(19);
    expect(
      modAnyCount,
      `[LAW-L5] 'any' type usages in src/mod/ (${modAnyCount}) exceeded ratchet ceiling (1136).`
    ).toBeLessThanOrEqual(1136);
  });

  it('[LAW-L6] Error Handling Discipline: ratchet completely empty catch {} blocks (ceiling: 39)', () => {
    const hits: string[] = [];
    for (const abs of APP_FILES) {
      const rel = path.relative(process.cwd(), abs).replace(/\\/g, '/');
      const txt = fs.readFileSync(abs, 'utf8');
      if (/catch\s*(?:\([^)]*\))?\s*\{\s*\}/.test(txt)) {
        hits.push(rel);
      }
    }
    expect(
      hits.length,
      `[LAW-L6] Empty catch {} blocks (${hits.length}) exceeded ceiling (39). Log error or document /* silent */.`
    ).toBeLessThanOrEqual(39);
  });

  it('[LAW-L7] Modularity Ceiling: ratchet files exceeding 500 lines (ceiling: 38)', () => {
    const bigFiles: string[] = [];
    for (const abs of APP_FILES) {
      const rel = path.relative(process.cwd(), abs).replace(/\\/g, '/');
      const lineCount = fs.readFileSync(abs, 'utf8').split(/\r?\n/).length;
      if (lineCount > 500) bigFiles.push(`${rel} (${lineCount})`);
    }
    expect(
      bigFiles.length,
      `[LAW-L7] Files over 500 lines (${bigFiles.length}) exceeded ceiling (38). Split large files into focused modules.`
    ).toBeLessThanOrEqual(38);
  });

  it('[LAW-L9] Cross-Module Boundary Guard: blocks deep imports into another module components/ or hooks/ (ceiling: 1)', () => {
    const leaks: string[] = [];
    for (const abs of APP_FILES) {
      const rel = path.relative(process.cwd(), abs).replace(/\\/g, '/');
      if (!rel.startsWith('src/mod/') || rel.includes('/api/') || rel.includes('handlers') || rel.endsWith('/store.ts')) {
        continue;
      }
      const mMod = rel.match(/^src\/mod\/([^/]+)\//);
      const myMod = mMod ? mMod[1] : '';
      const txt = fs.readFileSync(abs, 'utf8');
      const impRegex = /from\s+['"]([^'"]+)['"]/g;
      let m: RegExpExecArray | null;
      while ((m = impRegex.exec(txt)) !== null) {
        const spec = m[1];
        if (!spec.startsWith('.')) continue;
        const resolved = path.posix.normalize(path.posix.join(path.posix.dirname(rel), spec));
        const mTarget = resolved.match(/^src\/mod\/([^/]+)\/(components|hooks)\//);
        if (mTarget && mTarget[1] !== myMod) {
          leaks.push(`${rel} -> ${resolved}`);
        }
      }
    }
    expect(
      leaks.length,
      `[LAW-L9] Cross-module deep imports (${leaks.length}) exceeded ceiling (1):\n  ${leaks.join('\n  ')}`
    ).toBeLessThanOrEqual(1);
  });

  it('[LAW-L10] Core UI Primitives Integrity: ensures all 10 locked shared UI primitives exist', () => {
    const uiDir = path.resolve(process.cwd(), 'src/shr/components');
    const uiFiles = walkTs(uiDir).map((f) => path.basename(f, path.extname(f)));
    const lockedPrimitives = [
      'SelectSheetShell',
      'SmartSelect',
      'EditableSelect',
      'AutocompleteSheet',
      'DependentSelect',
      'Field',
      'Input',
      'EntityLink',
      'OverrideHint',
      'ExpandableCard',
    ];
    const missing = lockedPrimitives.filter((name) => !uiFiles.includes(name));
    expect(
      missing,
      `[LAW-L10] Locked core UI primitives missing from src/shr/components/: ${missing.join(', ')}`
    ).toEqual([]);
  });

  it('[LAW-L14] UX AutoClamp Policy: forbids autoClamp= prop during typing across all .tsx files', () => {
    const violations: string[] = [];
    for (const abs of APP_FILES) {
      const rel = path.relative(process.cwd(), abs).replace(/\\/g, '/');
      if (!rel.endsWith('.tsx')) continue;
      const txt = fs.readFileSync(abs, 'utf8');
      if (/\bautoClamp\s*=/.test(txt)) violations.push(rel);
    }
    expect(
      violations,
      `[LAW-L14] autoClamp= during typing is forbidden (use clampOnBlur for G2 fields only):\n  ${violations.join('\n  ')}`
    ).toEqual([]);
  });

  it('[LAW-DEL] Referential History Integrity (DELETION-RULES.md): forbids physical purge of item movements on delete', () => {
    const whsStore = fs.readFileSync(path.resolve(process.cwd(), 'src/mod/whs/store.ts'), 'utf8');
    expect(
      whsStore,
      '[LAW-DEL] Physical deletion of warehouse movement history (movements.filter(x => x.itemId !== id)) is forbidden.'
    ).not.toMatch(/movements\.filter\(\s*\w+\s*=>\s*\w+\.itemId\s*!==/);
  });

  it('[LAW-SEAL] Anti-Tamper Seal: ensures no governance law test is skipped or isolated', () => {
    const selfSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/test/constitution-laws.test.ts'), 'utf8');
    expect(selfSrc).not.toMatch(/\b(it|describe)\.(skip|only)\b/);
  });

  it('[LAW-DEDUP] Single Source of Truth for Laws: prevents duplicate rule IDs or redundant guard tests across src/test/', () => {
    const testDir = path.resolve(process.cwd(), 'src/test');
    const guardFiles = walkTs(testDir).filter((f) => /-(guard|laws|integrity)\.test\.ts$/.test(f));
    const seenCodes = new Map<string, string>();
    const duplicates: string[] = [];

    for (const gf of guardFiles) {
      const rel = path.relative(process.cwd(), gf).replace(/\\/g, '/');
      const txt = fs.readFileSync(gf, 'utf8');
      const matches = txt.matchAll(/it\(\s*['"`](\[[A-Z0-9-]+\])/g);
      for (const m of matches) {
        const code = m[1];
        if (seenCodes.has(code)) {
          duplicates.push(`${code} duplicated in ${seenCodes.get(code)} and ${rel}`);
        } else {
          seenCodes.set(code, rel);
        }
      }
    }

    expect(
      duplicates,
      `[LAW-DEDUP] Duplicate governance rule codes detected — consolidate instead of duplicating:\n  ${duplicates.join('\n  ')}`
    ).toEqual([]);
  });

  it('[LAW-SELECTOR-UI] Selectors, Modals & Option Lists Governance: enforces OptionIcon usage and forbids raw emojis in option/item/choice definitions', () => {
    const violations: string[] = [];
    const rawEmojiRe = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;

    for (const abs of APP_FILES) {
      const rel = path.relative(process.cwd(), abs).replace(/\\/g, '/');
      if (rel === 'src/shr/components/EmojiPicker.tsx') continue;

      const txt = fs.readFileSync(abs, 'utf8');
      const lines = txt.split(/\r?\n/);

      lines.forEach((ln, idx) => {
        if (rawEmojiRe.test(ln) && /(?:label|title|text|option|item|choice|placeholder)/i.test(ln)) {
          violations.push(`${rel}:${idx + 1} (raw emoji in UI label/option — use OptionIcon)`);
        }
      });
    }

    expect(
      violations,
      `[LAW-SELECTOR-UI] Raw emojis found in selector/modal/option labels. Replace with OptionIcon or standard UI icons:\n  ${violations.join('\n  ')}`
    ).toEqual([]);
  });

  it('[LAW-EXTRACTION-PROTOCOL] Two-Stage AST Extraction Standard: enforces AST-based structural extraction without brittle multi-line regex in guard tests', () => {
    const testDir = path.resolve(process.cwd(), 'src/test');
    const guardFiles = walkTs(testDir).filter((f) => /-(guard|laws|integrity)\.test\.ts$/.test(f));
    const violations: string[] = [];

    for (const gf of guardFiles) {
      const rel = path.relative(process.cwd(), gf).replace(/\\/g, '/');
      const txt = fs.readFileSync(gf, 'utf8');
      if (/[\s\S]\{\d+,\d+\}/.test(txt)) {
        violations.push(`${rel}: uses bounded multi-line quantifier ([\\s\\S]{m,n}) instead of AST traversal`);
      }
    }

    expect(
      violations,
      `[LAW-EXTRACTION-PROTOCOL] Stage 1 (Exhaustive AST Extraction) requires real TypeScript AST traversal rather than bounded multi-line regex:\n  ${violations.join('\n  ')}`
    ).toEqual([]);
  });

  it('[LAW-TERMUX-CAP] Termux Output Line Ceiling: enforces a <= 1900 line output cap in helper scripts so terminal copy never breaks', () => {
    const violations: string[] = [];
    const repoRoot = process.cwd();
    const candidateScripts = [
      'scripts/extract-ui-ast.mjs',
      'ai_loop.py',
      'build_ai_context.py',
      'inspect_rules_1900.py',
    ];

    for (const rel of candidateScripts) {
      const full = path.join(repoRoot, rel);
      if (!fs.existsSync(full)) continue;
      const txt = fs.readFileSync(full, 'utf8');
      const match = txt.match(/MAX_(?:OUTPUT_)?LINES\s*=\s*(\d+)/);
      if (!match) {
        violations.push(`${rel}: missing MAX_LINES / MAX_OUTPUT_LINES ceiling (must be <= 1900)`);
      } else if (Number(match[1]) > 1900) {
        violations.push(`${rel}: line cap is ${match[1]} (> 1900 Termux copy limit)`);
      }
    }

    expect(
      violations,
      `[LAW-TERMUX-CAP] Scripts must enforce a line cap <= 1900:\n  ${violations.join('\n  ')}`
    ).toEqual([]);
  });

  it('[LAW-OPTICAL-ENGINE] Global Visual Weight Engine & 5-Level Icon Hierarchy Contract (Phases 1-4)', () => {
    const opticalGuardPath = path.resolve(process.cwd(), 'src/test/optical-icon-guard.test.ts');
    expect(fs.existsSync(opticalGuardPath), '[LAW-OPTICAL-ENGINE] optical-icon-guard.test.ts must not be removed').toBe(true);

    const opticalGuardSrc = fs.readFileSync(opticalGuardPath, 'utf8');
    const requiredGates = [
      '[OPTICAL-1]', '[OPTICAL-2]', '[OPTICAL-3]', '[OPTICAL-4]', '[OPTICAL-5]',
      '[OPTICAL-6]', '[OPTICAL-7]', '[OPTICAL-8]', '[OPTICAL-9]',
    ];
    const missingGates = requiredGates.filter((g) => !opticalGuardSrc.includes(g));
    expect(
      missingGates,
      `[LAW-OPTICAL-ENGINE] Missing optical governance gates in optical-icon-guard.test.ts: ${missingGates.join(', ')}. ` +
      'Rules: (1) Build-time True Ink + Centroid 4-tuple [scale,fillRatio,offsetX,offsetY] in sync-icons.mjs (no hardcoded lightKeys); ' +
      '(2) Non-linear size damping + circle frameShape (0.707) + centroid transform in AppIcons.tsx; ' +
      '(3) Dark Mode halation (0.96), RTL_FLIP_ICON_KEYS allowlist, and Persian inline baseline; ' +
      '(4) Mandatory moduleId on every <OptionIcon> inside src/mod/ for 5-level hierarchy (item->text->subgroup->module->unknown).'
    ).toEqual([]);

    const syncSrc = fs.readFileSync(path.resolve(process.cwd(), 'scripts/sync-icons.mjs'), 'utf8');
    const appIconsSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/shr/icons/AppIcons.tsx'), 'utf8');
    const hierarchySrc = fs.readFileSync(path.resolve(process.cwd(), 'src/shr/icons/iconHierarchy.ts'), 'utf8');

    expect(syncSrc.includes('computeSvgOpticalProfile'), '[LAW-OPTICAL-ENGINE] Phase 1 geometry extractor missing').toBe(true);
    expect(appIconsSrc.includes('getOpticalSize') && appIconsSrc.includes('getOpticalTransform') && appIconsSrc.includes('shouldRtlFlipIcon'), '[LAW-OPTICAL-ENGINE] Phases 2-3 runtime optical APIs missing').toBe(true);
    expect(hierarchySrc.includes('resolveIconHierarchy'), '[LAW-OPTICAL-ENGINE] Phase 4 5-level hierarchy resolver missing').toBe(true);
  });

  it('[LAW-THEME-SYSTEM] Theme & Palette Governance: enforces WCAG AA contrast, CSS sync, fallback safety, and no hardcoded color labels', () => {
    const hexToRgb = (hex: string): [number, number, number] => {
      const clean = hex.replace('#', '');
      return [
        parseInt(clean.slice(0, 2), 16),
        parseInt(clean.slice(2, 4), 16),
        parseInt(clean.slice(4, 6), 16),
      ];
    };
    const relLum = ([r, g, b]: [number, number, number]) => {
      const toLin = (c: number) => {
        const s = c / 255;
        return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
      };
      return 0.2126 * toLin(r) + 0.7152 * toLin(g) + 0.0722 * toLin(b);
    };
    const contrast = (h1: string, h2: string) => {
      const l1 = relLum(hexToRgb(h1));
      const l2 = relLum(hexToRgb(h2));
      return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    };

    const css = fs.readFileSync(path.resolve(process.cwd(), 'src/shr/styles/global.css'), 'utf8');
    const appearanceSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/mod/set/AppearanceTab.tsx'), 'utf8');

    // 1. هر پالت باید کنتراست استاندارد متن آواتار روی رنگ اصلی (>= 3.0 در روشن و >= 4.5 در تاریک) داشته باشد
    for (const [key, preset] of Object.entries(ACCENT_PRESETS)) {
      expect(preset.label.trim().length, `[LAW-THEME-SYSTEM] Missing Persian label for accent "${key}"`).toBeGreaterThan(0);
      expect(contrast(preset.light.accent, preset.light.avatarText), `[LAW-THEME-SYSTEM] Low light contrast for "${key}"`).toBeGreaterThanOrEqual(3.0);
      expect(contrast(preset.dark.accent, preset.dark.avatarText), `[LAW-THEME-SYSTEM] Low dark contrast for "${key}"`).toBeGreaterThanOrEqual(4.5);
      if (key !== 'green') {
        expect(css.includes(`data-accent="${key}"`), `[LAW-THEME-SYSTEM] Accent "${key}" missing in global.css`).toBe(true);
      }
    }

    // 2. نرمالایز ایمن برای دادهٔ خراب یا ناشناخته در localStorage
    expect(normalizeAccentColor('corrupted_theme_xyz')).toBe('green');
    expect(normalizeAccentColor('emerald')).toBe('emerald');

    // 3. ممنوعیت هاردکد شدن نام رنگ در زیرعنوان تنظیمات ظاهر
    expect(appearanceSrc.includes('روشن • سبز'), '[LAW-THEME-SYSTEM] AppearanceTab must not hardcode color label').toBe(false);
  });
});
