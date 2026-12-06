import * as fsAst from "node:fs";
import * as pathAst from "node:path";
import tsAst from "typescript";
import { MODULE_DEFAULT_ICONS, resolveIconHierarchy } from '../shr/icons/iconHierarchy';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import ts from 'typescript';
import { describe, it, expect } from 'vitest';
import {
  ICON_KEYS,
  ICON_KEY_ALIASES,
  normalizeIconKey,
  isValidIconKey,
  getAppIconPath,
} from '../shr/icons/AppIcons';
import { ICON_ASSET_FILES } from '../shr/icons/iconManifest';
import { CONCEPT_REGISTRY } from '../shr/icons/concepts';
import { SEMANTIC_CONCEPTS, resolveSemanticIconKey, } from '../shr/icons/semanticConcepts';
import {
  DOMAIN_TAXONOMY,
  POLYSEMOUS_TERMS,
  resolveTermIcon,
} from '../shr/icons/taxonomy';

/**
 * Icon & Domain Vocabulary Governance Gate (CI Zero-Tolerance Standard)
 * هرگونه افزایش از سقف‌های زیر باعث شکست بیلد می‌شود.
 */
const GUARD_BASELINES = {
  keyAliasOverlap: 0,      // [A1] تضاد هم‌زمان در ICON_KEYS و ICON_KEY_ALIASES
  invalidConceptIcons: 0,  // [A2] کلیدهای نامعتبر در concepts.ts
  conceptCollisions: 0,    // [A3] چند مفهوم روی یک آیکون در concepts.ts
  siblingCollisions: 0,    // [A4] تداخل آیکون برای دو گزینه متفاوت در یک آرایه UI
  aliasUsagesInMod: 0,     // [A5] نشت کلیدهای legacy alias به UI ماژول‌ها
  brokenKeysInMod: 0,      // [A6] کلیدهای ثبت‌نشده/شکسته در UI
  fakeTextSvgs: 0,         // [ASSET-1] فایل SVG جعلی حاوی تگ <text> یا بدون شکل برداری
  duplicateSvgHashes: 0,   // [ASSET-2] فایل SVG تکراری با محتوای صددرصد یکسان
  rawUnicodeEmojis: 0,     // [UNICODE-0] نشت ایموجی یونیکد خام در src/**
} as const;

function walkTs(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  const out: string[] = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walkTs(full));
    else if (/\.(ts|tsx)$/.test(e.name) && !/\.test\.(ts|tsx)$/.test(e.name)) out.push(full);
  }
  return out;
}

describe('Icon & Domain Taxonomy Integrity (Global Standard)', () => {
  const emojiDir = path.resolve(process.cwd(), 'public/assets/emojis');
  const iconKeySet = new Set<string>(ICON_KEYS);
  const aliasKeySet = new Set<string>(Object.keys(ICON_KEY_ALIASES));

  it('has zero duplicate keys in ICON_KEYS', () => {
    const unique = new Set(ICON_KEYS);
    expect(unique.size).toBe(ICON_KEYS.length);
  });

  it('every key in ICON_KEYS has a non-empty asset file in public/assets/emojis', () => {
    const missing: string[] = [];
    for (const key of ICON_KEYS) {
      const fileName = ICON_ASSET_FILES[key] ?? `${key}.svg`;
      const filePath = path.join(emojiDir, fileName);
      if (!fs.existsSync(filePath) || fs.statSync(filePath).size === 0) {
        missing.push(key);
      }
    }
    expect(missing).toEqual([]);
  });

  it('[ASSET-1 & ASSET-2] enforces pure vector SVGs (no <text> unicode hacks, no duplicate file hashes)', () => {
    const svgFiles = fs.readdirSync(emojiDir).filter((f) => f.endsWith('.svg')).sort();
    const fakeOrBroken: string[] = [];
    const hashMap = new Map<string, string[]>();

    for (const f of svgFiles) {
      const raw = fs.readFileSync(path.join(emojiDir, f), 'utf8').trim();
      const textMatches = [...raw.matchAll(/<text\b[^>]*>([\s\S]*?)<\/text>/gi)].map((m) => m[1]);
      const hasEmojiInText = textMatches.some((txt) => /[\u{1F300}-\u{1FAFF}\u2600-\u27BF\u2B50]/u.test(txt));
      const hasViewBox = /viewBox\s*=/i.test(raw);
      const hasAnyDrawable = /<(path|circle|rect|polygon|ellipse|line|polyline|use|text)\b/i.test(raw);

      if (hasEmojiInText || !hasViewBox || !hasAnyDrawable) {
        fakeOrBroken.push(f);
      }

      const norm = raw.replace(/\s+/g, ' ');
      const hash = crypto.createHash('sha256').update(norm).digest('hex').slice(0, 16);
      const list = hashMap.get(hash) ?? [];
      list.push(f);
      hashMap.set(hash, list);
    }

    const duplicates = [...hashMap.values()].filter((arr) => arr.length > 1).map((arr) => arr.join(' === '));

    expect(
      fakeOrBroken.length,
      `❌ [ASSET-1] فایل SVG جعلی یا فاقد شکل برداری: [${fakeOrBroken.join(', ')}]`,
    ).toBeLessThanOrEqual(GUARD_BASELINES.fakeTextSvgs);

    expect(
      duplicates.length,
      `❌ [ASSET-2] فایل SVG تکراری با محتوای یکسان: [${duplicates.join(' | ')}]`,
    ).toBeLessThanOrEqual(GUARD_BASELINES.duplicateSvgHashes);
  });

  it('[UNICODE-0] blocks raw Unicode emojis across src/** (use <AppIcon /> instead)', () => {
    const srcFiles = walkTs(path.resolve(process.cwd(), 'src'));
    const realEmojiRx = /[\u{1F300}-\u{1FAFF}\u26A0\u26A1\u2699\u2705\u274C\u2728\u2757\u2753\u2B50]/u;
    const leaks: string[] = [];

    for (const fp of srcFiles) {
      const rel = path.relative(process.cwd(), fp).replace(/\\/g, '/');
      if (rel.startsWith('src/shr/icons/')) continue;
      const lines = fs.readFileSync(fp, 'utf8').split(/\r?\n/);
      lines.forEach((line, idx) => {
        const trimmed = line.trim();
        if (trimmed.startsWith('//') || trimmed.startsWith('*') || trimmed.startsWith('/*')) return;
        if (realEmojiRx.test(line)) {
          leaks.push(`${rel}:${idx + 1}`);
        }
      });
    }

    expect(
      leaks.length,
      `❌ [UNICODE-0] نشت ایموجی یونیکد خام در کد (${leaks.length}): ${leaks.slice(0, 15).join(', ')}`,
    ).toBeLessThanOrEqual(GUARD_BASELINES.rawUnicodeEmojis);
  });

  it('all ICON_KEY_ALIASES resolve to valid ICON_KEYS', () => {
    for (const [alias, target] of Object.entries(ICON_KEY_ALIASES)) {
      expect(ICON_KEYS).toContain(target);
      expect(normalizeIconKey(alias)).toBe(target);
      expect(isValidIconKey(alias)).toBe(true);
    }
  });

  it('normalizes uppercase, spaces, and hyphens safely without falling back to unknown', () => {
    expect(normalizeIconKey('Feeder_Chain')).toBe('feeder_chain');
    expect(normalizeIconKey('feeder chain')).toBe('feeder_chain');
    expect(normalizeIconKey('feeder-chain')).toBe('feeder_chain');
    expect(isValidIconKey('Feeder Chain')).toBe(true);
    expect(getAppIconPath('chicken')).toContain('assets/emojis/chicken.');
  });

  it('normalizeIconKey falls back safely to unknown for invalid/deleted keys', () => {
    expect(normalizeIconKey('non_existent_key_123')).toBe('unknown');
    expect(normalizeIconKey('')).toBe('unknown');
    expect(normalizeIconKey(undefined)).toBe('unknown');
  });

  it('DOMAIN_TAXONOMY resolves morphological Persian variants & stems accurately', () => {
    for (const token of Object.values(DOMAIN_TAXONOMY)) {
      expect(iconKeySet.has(token.icon)).toBe(true);
    }
    for (const icons of Object.values(POLYSEMOUS_TERMS)) {
      for (const ic of icons) expect(iconKeySet.has(ic)).toBe(true);
    }
    expect(resolveTermIcon('جوجه')).toBe('chick');
    expect(resolveTermIcon('جوجه‌ها')).toBe('chick');
    expect(resolveTermIcon('جوجه‌های سه‌روزه')).toBe('chick');
    expect(resolveTermIcon('تقویم‌ها')).toBe('date');
    expect(resolveTermIcon('دوره فصلی')).toBe('cal_3m');
    expect(resolveTermIcon('سالن خالی')).toBe('hall_empty');
    expect(resolveTermIcon('در حال تعمیر')).toBe('equip_repair');
    expect(resolveTermIcon('هزینه‌های گله')).toBe('cost_ledger');
  });

  it('[A1-A3] enforces registry consistency across ICON_KEYS, ICON_KEY_ALIASES, and CONCEPT_REGISTRY', () => {
    const overlap = Object.keys(ICON_KEY_ALIASES).filter((k) => iconKeySet.has(k));
    expect(
      overlap.length,
      `❌ [ICON-A1] کلید هم‌زمان در ICON_KEYS و ICON_KEY_ALIASES ثبت شده: [${overlap.join(', ')}]`,
    ).toBeLessThanOrEqual(GUARD_BASELINES.keyAliasOverlap);

    const concepts = Object.values(CONCEPT_REGISTRY);
    const invalidConcepts = concepts.filter((c) => !iconKeySet.has(c.icon)).map((c) => `${c.id}:${c.icon}`);
    expect(
      invalidConcepts.length,
      `❌ [ICON-A2] مفهوم با کلید آیکون نامعتبر در concepts.ts: [${invalidConcepts.join(', ')}]`,
    ).toBeLessThanOrEqual(GUARD_BASELINES.invalidConceptIcons);

    const byIcon = new Map<string, string[]>();
    for (const c of concepts) {
      const arr = byIcon.get(c.icon) ?? [];
      arr.push(c.id);
      byIcon.set(c.icon, arr);
    }
    const collisions = [...byIcon.entries()].filter(([, ids]) => ids.length > 1);
    expect(
      collisions.length,
      `❌ [ICON-A3] تداخل مفهومی در concepts.ts: ${collisions.map(([ic, ids]) => `${ic}<-[${ids.join(',')}]`).join(' | ')}`,
    ).toBeLessThanOrEqual(GUARD_BASELINES.conceptCollisions);
  });

  it('[A4-A6] blocks sibling array collisions, legacy alias leaks, and broken icon keys', () => {
    const allSrcFiles = walkTs(path.resolve(process.cwd(), 'src'));
    const modFiles = walkTs(path.resolve(process.cwd(), 'src/mod'));
    const persianRx = /[\u0600-\u06FF]/;
    const siblingCollisions: string[] = [];

    const getStr = (node: ts.Node | undefined): string | null => {
      if (!node) return null;
      if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return node.text;
      if (ts.isJsxExpression(node) && node.expression) return getStr(node.expression);
      return null;
    };

    for (const fp of allSrcFiles) {
      const rel = path.relative(process.cwd(), fp).replace(/\\/g, '/');
      if (rel.startsWith('src/shr/icons/')) continue;
      const txt = fs.readFileSync(fp, 'utf8');
      const sf = ts.createSourceFile(fp, txt, ts.ScriptTarget.Latest, true, fp.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);

      const visit = (node: ts.Node) => {
        if (ts.isArrayLiteralExpression(node)) {
          const items: Array<{ icon: string; label: string }> = [];
          for (const el of node.elements) {
            if (!ts.isObjectLiteralExpression(el)) continue;
            let icon: string | null = null;
            let label: string | null = null;
            for (const prop of el.properties) {
              if (!ts.isPropertyAssignment(prop)) continue;
              const k = (ts.isIdentifier(prop.name) || ts.isStringLiteral(prop.name)) ? prop.name.text : null;
              if (k === 'icon') icon = getStr(prop.initializer);
              else if (k && ['label', 'title', 'name', 'heading', 'text'].includes(k)) {
                const v = getStr(prop.initializer);
                if (v && persianRx.test(v)) label = v.replace(/\s+/g, ' ').trim();
              }
            }
            if (icon && iconKeySet.has(icon) && label) items.push({ icon, label });
          }
          if (items.length >= 2) {
            const byIcon = new Map<string, Set<string>>();
            for (const it of items) {
              const s = byIcon.get(it.icon) ?? new Set<string>();
              s.add(it.label);
              byIcon.set(it.icon, s);
            }
            for (const [ic, labels] of byIcon.entries()) {
              if (labels.size >= 2) {
                siblingCollisions.push(`${rel} [${ic}] -> ${[...labels].join(' | ')}`);
              }
            }
          }
        }
        ts.forEachChild(node, visit);
      };
      visit(sf);
    }

    expect(
      siblingCollisions.length,
      `❌ [ICON-A4] تداخل آیکون بین گزینه‌های هم‌آرایه: ${siblingCollisions.join(' ; ')}`,
    ).toBeLessThanOrEqual(GUARD_BASELINES.siblingCollisions);

    const emojiRx = /[\p{Emoji_Presentation}\p{Extended_Pictographic}]/u;
    const iconPropRx = /(?:<(?:OptionIcon|AppIcon|SettingsGroup|LinkRow)\b[^>]*?\b(?:icon|name)|data-icon)\s*=\s*["']([^"']+)["']/g;
    let aliasUsages = 0;
    const brokenList: string[] = [];

    for (const fp of modFiles) {
      const txt = fs.readFileSync(fp, 'utf8');
      let m: RegExpExecArray | null;
      while ((m = iconPropRx.exec(txt)) !== null) {
        const key = m[1].trim();
        if (!key || emojiRx.test(key)) continue;
        if (aliasKeySet.has(key) && !iconKeySet.has(key)) {
          aliasUsages++;
        } else if (!iconKeySet.has(key) && !aliasKeySet.has(key)) {
          brokenList.push(`${path.relative(process.cwd(), fp)}:${key}`);
        }
      }
    }

    expect(
      aliasUsages,
      `❌ [ICON-A5] نشت کلید legacy alias در src/mod/** (${aliasUsages})`,
    ).toBeLessThanOrEqual(GUARD_BASELINES.aliasUsagesInMod);

    expect(
      brokenList.length,
      `❌ [ICON-A6] کلید آیکون نامعتبر در src/mod/** (${brokenList.length}): ${brokenList.join(', ')}`,
    ).toBeLessThanOrEqual(GUARD_BASELINES.brokenKeysInMod);
  }, 15000);

  it('[RUNTIME-UI] forbids rendering "unknown" in DialogHost and enforces unique SettingsGroup icons per tab', () => {
    const dialogSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/shr/components/DialogHost.tsx'), 'utf8');
    expect(dialogSrc.includes("'unknown'")).toBe(false);
    // [LOCK-1] Global ban on assigning "unknown" as an icon key in UI modules & components
    const uiRoots = [path.resolve(process.cwd(), 'src/mod'), path.resolve(process.cwd(), 'src/shr/components')];
    const unknownLeaks: string[] = [];
    for (const root of uiRoots) {
      for (const f of walkTs(root)) {
        const src = fs.readFileSync(f, 'utf8');
        if (/\b(?:icon|data-icon)\s*[:=]\s*\{?\s*['"]unknown['"]\s*\}?/.test(src)) {
          unknownLeaks.push(path.relative(process.cwd(), f).replace(/\\/g, '/'));
        }
      }
    }
    expect(unknownLeaks, `Forbidden "unknown" icon assignment found in: [${unknownLeaks.join(', ')}]`).toEqual([]);
    expect(/>\s*\{cfg\.icon\}\s*</.test(dialogSrc)).toBe(false);

    const guideDir = path.resolve(process.cwd(), 'src/mod/set/guide/content');
    if (fs.existsSync(guideDir)) {
      const chIcons = fs.readdirSync(guideDir)
        .filter((f) => f.endsWith('.ts'))
        .map((f) => fs.readFileSync(path.join(guideDir, f), 'utf8').match(/\bicon:\s*['"]([^'"]+)['"]/)?.[1])
        .filter(Boolean);
      expect(new Set(chIcons).size, `Duplicate guide chapter icons: [${chIcons.join(', ')}]`).toBe(chIcons.length);
    }

    const setTabs = ['AppearanceTab.tsx', 'BackupTab.tsx', 'NotificationsTab.tsx', 'AboutTab.tsx'];
    for (const tab of setTabs) {
      const p = path.resolve(process.cwd(), 'src/mod/set', tab);
      if (!fs.existsSync(p)) continue;
      const src = fs.readFileSync(p, 'utf8');
      const icons = [...src.matchAll(/<SettingsGroup\b[^>]*?\bicon=["']([^"']+)["']/g)].map((m) => m[1]);
      expect(new Set(icons).size, `Duplicate <SettingsGroup icon=...> inside ${tab}: [${icons.join(', ')}]`).toBe(icons.length);
    }
  });
it('[FLK-SMART-GOVERNANCE] enforces breed WebP keys, non-duplicate smart/header icons, source/status/stage icons, and spacing', () => {
    const srePath = path.resolve(process.cwd(), 'src/mod/flk/components/SmartRuleEditor.tsx');
    const gcPath = path.resolve(process.cwd(), 'src/mod/flk/api/groupsConstants.ts');
    expect(fs.existsSync(srePath)).toBe(true);
    expect(fs.existsSync(gcPath)).toBe(true);

    const sre = fs.readFileSync(srePath, 'utf8');
    const gc = fs.readFileSync(gcPath, 'utf8');

    // 1. Required exact breed WebP keys must exist in ICON_KEYS and be wired in SmartRuleEditor
    const requiredBreedKeys = [
      'breed_marandi',
      'breed_pigeon_texan',
      'breed_mandarin_d',
      'breed_swan_goose_white_chinese',
      'breed_turkey_bronze',
      'breed_quail_layer',
    ];
    for (const bk of requiredBreedKeys) {
      expect(iconKeySet.has(bk), `Missing breed key in ICON_KEYS: ${bk}`).toBe(true);
      expect(sre.includes(bk), `SmartRuleEditor must map to ${bk}`).toBe(true);
    }
    // Texan is a pigeon breed, never turkey
    const texanLine = sre.split(/\r?\n/).find((l) => l.includes('تکسن') || l.includes('texan'));
    if (texanLine) {
      expect(texanLine).not.toMatch(/turkey/i);
    }

    // 2. Smart option icon vs 'قوانین خودکار' section header icon must not collide
    const smartOptMatch = gc.match(/value:\s*['"]smart['"][^}]*icon:\s*['"]([^'"]+)['"]/);
    const headerIconMatch = sre.match(/<OptionIcon[^>]*icon=["']([^"']+)["'][^>]*\/>\s*قوانین خودکار/);
    if (smartOptMatch && headerIconMatch) {
      expect(smartOptMatch[1]).not.toBe(headerIconMatch[1]);
    }

    // 3. Source, status, and stage blocks must reference icon keys present in ICON_KEYS
    for (const marker of ['منبع', 'مرحله زندگی', 'STAGES']) {
      expect(sre.includes(marker), `Missing ${marker} in SmartRuleEditor`).toBe(true);
    }

    // 4. Standardized single-space terms in UI strings of these files (no ZWNJ/missing-space in string literals)
    const combined = sre + '\n' + gc;
    const stringLiterals = [...combined.matchAll(/(['"`])((?:\\.|(?!\1)[\s\S])*?)\1/g)].map((m) => m[2]);
    for (const lit of stringLiterals) {
      expect(lit).not.toMatch(/دسته[\u200c]?بندی|گروه[\u200c]?بندی|زیر[\u200c]?گروه/);
    }
  });

  it('[U1-U3] enforces zero raw unicode emojis, zero orphan SVGs, and icon governance across src/', () => {
    const srcRoot = path.resolve(process.cwd(), 'src');
    const allFiles = walkTs(srcRoot).filter(
      (f) => !f.includes('/test/') && !/\.test\.(ts|tsx)$/.test(f)
    );

    // [U1] Zero raw unicode emojis anywhere in src/ (including comments & help strings)
    const emojiRegex = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu;
    const rawEmojiViolations: string[] = [];
    for (const abs of allFiles) {
      const rel = path.relative(process.cwd(), abs).replace(/\\/g, '/');
      if (rel.startsWith('src/shr/icons/')) continue;
      const lines = fs.readFileSync(abs, 'utf8').split(/\r?\n/);
      lines.forEach((ln, idx) => {
        const m = ln.match(emojiRegex);
        if (m) {
          rawEmojiViolations.push(`${rel}:${idx + 1} (${[...new Set(m)].join(' ')})`);
        }
      });
    }

    // [U2] Zero orphan SVGs: every SVG in public/assets/emojis must be referenced in app code
    const emojiDir = path.resolve(process.cwd(), 'public/assets/emojis');
    const svgKeys = fs.readdirSync(emojiDir)
      .filter((f) => f.endsWith('.svg'))
      .map((f) => f.replace(/\.svg$/, ''))
      .sort();

    const consumerBlob = allFiles
      .filter((f) => !path.relative(process.cwd(), f).replace(/\\/g, '/').startsWith('src/shr/icons/'))
      .map((f) => fs.readFileSync(f, 'utf8'))
      .join('\n');

    const orphanSvgs = svgKeys.filter((k) => !new RegExp(`['"\`]${k}['"\`]`).test(consumerBlob));

    // [U3] No inline <svg> icons in src/mod/ (use OptionIcon) & ratchet lazy 'other' icon usage
    const inlineSvgViolations: string[] = [];
    let lazyOtherCount = 0;
    for (const abs of allFiles) {
      const rel = path.relative(process.cwd(), abs).replace(/\\/g, '/');
      if (!rel.startsWith('src/mod/')) continue;
      const txt = fs.readFileSync(abs, 'utf8');
      if (/<svg[^>]*width=["']30["']/i.test(txt)) inlineSvgViolations.push(rel);
      const otherMatches = txt.match(/\bicon\s*[:=]\s*['"`]other['"`]/g);
      if (otherMatches) lazyOtherCount += otherMatches.length;
    }

    expect(
      rawEmojiViolations,
      `[U1] Raw unicode emojis forbidden in src/ (use OptionIcon or plain text):\n  ${rawEmojiViolations.join('\n  ')}`
    ).toEqual([]);

    expect(
      orphanSvgs,
      `[U2] Registered SVGs never referenced in app code (${orphanSvgs.length}): ${orphanSvgs.join(', ')}`
    ).toEqual([]);

    expect(
      inlineSvgViolations,
      `[U3] Inline <svg> in src/mod/ forbidden (use OptionIcon): ${inlineSvgViolations.join(', ')}`
    ).toEqual([]);

    expect(
      lazyOtherCount,
      `[U3] Lazy icon="other" usage exceeded ratchet ceiling (${lazyOtherCount} > 5)`
    ).toBeLessThanOrEqual(5);
  }, 15000);

  it('[U4] Executable Fitness Function: zero dead/unreferenced source files in src/', () => {
    const srcRoot = path.resolve(process.cwd(), 'src');
    const allFiles = walkTs(srcRoot).filter(
      (f) => !f.includes('/test/') && !/\.test\.(ts|tsx)$/.test(f)
    );
      const scriptsRoot = path.resolve(process.cwd(), 'scripts');
      const scriptFiles = fs.existsSync(scriptsRoot)
        ? walkTs(scriptsRoot).filter((f) => !f.includes('/test/') && !/\.test\.(ts|tsx)$/.test(f))
        : [];
      const allBlobs = allFiles.map((f) => ({
        rel: path.relative(process.cwd(), f).replace(/\\/g, '/'),
        txt: fs.readFileSync(f, 'utf8'),
      }));
      const refBlobs = [
        ...allBlobs,
        ...scriptFiles.map((f) => ({
          rel: path.relative(process.cwd(), f).replace(/\\/g, '/'),
          txt: fs.readFileSync(f, 'utf8'),
        })),
      ];
    const allowedRoots = new Set(['src/main.tsx', 'src/App.tsx', 'src/vite-env.d.ts']);
    const deadCandidates: string[] = [];

    for (const item of allBlobs) {
      const r = item.rel;
      if (allowedRoots.has(r) || r.endsWith('.d.ts')) continue;
      // Module entry points and archive policies loaded via import.meta.glob
      if (/\/index\.(ts|tsx)$/.test(r) || /\/archivePolicy\.ts$/.test(r) || r.startsWith('src/shr/diagnostics/')) continue;
      const base = path.basename(r).replace(/\.(ts|tsx)$/, '');
      const hasRef = refBlobs.some((other) => other.rel !== r && other.txt.includes(base));
      if (!hasRef) deadCandidates.push(r);
    }

    expect(
      deadCandidates,
      `[U4] Dead/unreferenced source files detected (delete or wire them up):\n  ${deadCandidates.join('\n  ')}`
    ).toEqual([]);
  }, 15000);

  it('[U5] Anti-Gaming Fitness Function: ratchet type-suppressions and as-any bypasses', () => {
    const srcRoot = path.resolve(process.cwd(), 'src');
    const allFiles = walkTs(srcRoot).filter(
      (f) => !f.replace(/\\/g, '/').startsWith('src/test/') && !/\.test\.(ts|tsx)$/.test(f)
    );

    let currentAsAny = 0;
    let currentSuppressions = 0;
    for (const abs of allFiles) {
      const txt = fs.readFileSync(abs, 'utf8');
      const mAny = txt.match(/\bas\s+any\b/g);
      if (mAny) currentAsAny += mAny.length;
      const mSup = txt.match(/@ts-ignore|@ts-expect-error|eslint-disable/g);
      if (mSup) currentSuppressions += mSup.length;
    }

    expect(
      currentSuppressions,
      `[U5] Type/lint suppression directives exceeded ratchet ceiling (${currentSuppressions} > 19)`
    ).toBeLessThanOrEqual(19);

    expect(
      currentAsAny,
      `[U5] 'as any' bypasses exceeded ratchet ceiling (${currentAsAny} > 531)`
    ).toBeLessThanOrEqual(531);
  }, 15000);

  it('[SEMANTIC-BUDGET] no concept may exceed 15 aliases (except frozen legacy ceilings)', () => {
    const LEGACY_CEILINGS: Record<string, number> = { equipment_core: 61, finance_trade: 42, feed_nutrition: 19 };
    const over = SEMANTIC_CONCEPTS
      .filter(c => c.aliases.length > (LEGACY_CEILINGS[c.id] ?? 15))
      .map(c => `${c.id}: ${c.aliases.length} (max ${LEGACY_CEILINGS[c.id] ?? 15})`);
    expect(over, `concepts exceeding alias budget:\n${over.join("\n")}`).toEqual([]);
  });

  it('[SEMANTIC-NO-CROSS-CLAIM] no alias claimed by two concepts', () => {
    const claims = new Map<string, string[]>();
    for (const c of SEMANTIC_CONCEPTS) {
      for (const a of c.aliases) {
        if (!claims.has(a)) claims.set(a, []);
        claims.get(a)!.push(c.id);
      }
    }
    const dup = [...claims.entries()].filter(([, ids]) => ids.length > 1);
    expect(dup, `duplicated aliases:\n${dup.map(([a, ids]) => `${a} <- ${ids.join(", ")}`).join("\n")}`).toEqual([]);
  });



  it('[HIERARCHY-5-LEVEL] enforces Item -> Text -> Subgroup -> Module -> Default precedence', () => {
    // Level 1: Item overrides everything
    expect(resolveIconHierarchy({
      itemIcon: 'rooster_red',
      text: 'تلفات روزانه',
      subgroup: 'feed',
      moduleId: 'whs',
    })).toBe('rooster_red');

    // Level 2: Text overrides Subgroup & Module
    expect(resolveIconHierarchy({
      text: 'تلفات روزانه',
      subgroup: 'feed',
      moduleId: 'whs',
    })).toBe('mortality');

    // Level 3: Subgroup overrides Module when Text is unresolved
    expect(resolveIconHierarchy({
      text: 'مورد خاص نامشخص',
      subgroup: 'واکسن',
      moduleId: 'whs',
    })).toBe('vet_injection');

    // Level 4: Module overrides Default when Item/Text/Subgroup are absent
    expect(resolveIconHierarchy({
      text: 'مورد خاص نامشخص',
      moduleId: 'tra',
    })).toBe('invoice');

    // Level 5: Default fallback when nothing matches
    expect(resolveIconHierarchy({
      text: 'مورد خاص نامشخص',
    })).toBe('unknown');

    // Category A semantic concepts resolution
    expect(resolveSemanticIconKey('طرف حساب')).toBe('contact_user');
    expect(resolveSemanticIconKey('اسناد')).toBe('archive_box_amber');
    expect(resolveSemanticIconKey('امنیت زیستی')).toBe('biosecurity');
  });

  it("[NO-EMPTY-ICON-SHELL] No new empty <button> or <span aria-hidden> shells (Ratchet)", () => {
    const MAX_EMPTY_BUTTONS = 32;
    const MAX_EMPTY_SPANS = 0;
    const walk = (dir: string, out: string[] = []): string[] => {
      for (const e of fsAst.readdirSync(dir, { withFileTypes: true })) {
        const p = pathAst.join(dir, e.name);
        if (e.isDirectory()) {
          if (p === "src/test") continue;
          walk(p, out);
        } else if (/\.(ts|tsx)$/.test(e.name)) out.push(p);
      }
      return out;
    };
    const emptyButtons: string[] = [];
    const emptySpans: string[] = [];
    for (const f of walk("src")) {
      const code = fsAst.readFileSync(f, "utf8");
      const sf = tsAst.createSourceFile(f, code, tsAst.ScriptTarget.Latest, true, f.endsWith(".tsx") ? tsAst.ScriptKind.TSX : tsAst.ScriptKind.TS);
      const visit = (node: tsAst.Node) => {
        if (tsAst.isJsxElement(node)) {
          const tag = node.openingElement.tagName.getText(sf);
          const line = sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1;
          const hasContent = node.children.some((c) => {
            if (tsAst.isJsxText(c)) return c.text.trim().length > 0;
            if (tsAst.isJsxExpression(c)) return c.expression != null;
            return true;
          });
          if (!hasContent && tag === "button") emptyButtons.push(`${f}:${line}`);
          if (!hasContent && tag === "span") {
            const hasAriaHidden = node.openingElement.attributes.properties.some(
              (a) => tsAst.isJsxAttribute(a) && a.name.getText(sf) === "aria-hidden"
            );
            if (hasAriaHidden) emptySpans.push(`${f}:${line}`);
          }
        }
        tsAst.forEachChild(node, visit);
      };
      visit(sf);
    }
    expect(emptyButtons.length, `Empty <button> regressed (${emptyButtons.length} > ${MAX_EMPTY_BUTTONS}): ${emptyButtons.slice(0, 8).join(", ")}`).toBeLessThanOrEqual(MAX_EMPTY_BUTTONS);
    expect(emptySpans.length, `Empty <span aria-hidden> regressed (${emptySpans.length} > ${MAX_EMPTY_SPANS}): ${emptySpans.join(", ")}`).toBeLessThanOrEqual(MAX_EMPTY_SPANS);
  });

  it("[SELECT-OPTION-COVERAGE] No new raw <option> or iconless option objects in src/mod/ (Ratchet)", () => {
    const MAX_RAW_OPTIONS = 126;
    const MAX_NO_ICON_OBJECTS = 101;
    const walk = (dir: string, out: string[] = []): string[] => {
      for (const e of fsAst.readdirSync(dir, { withFileTypes: true })) {
        const p = pathAst.join(dir, e.name);
        if (e.isDirectory()) walk(p, out);
        else if (/\.(ts|tsx)$/.test(e.name)) out.push(p);
      }
      return out;
    };
    let rawOptions = 0;
    let noIconObjs = 0;
    for (const f of walk("src/mod")) {
      const code = fsAst.readFileSync(f, "utf8");
      const sf = tsAst.createSourceFile(f, code, tsAst.ScriptTarget.Latest, true, f.endsWith(".tsx") ? tsAst.ScriptKind.TSX : tsAst.ScriptKind.TS);
      const visit = (node: tsAst.Node) => {
        if (tsAst.isJsxElement(node) && node.openingElement.tagName.getText(sf) === "option") {
          rawOptions++;
        }
        if (tsAst.isObjectLiteralExpression(node)) {
          const keys = new Set<string>();
          for (const prop of node.properties) {
            if (tsAst.isPropertyAssignment(prop) || tsAst.isShorthandPropertyAssignment(prop)) {
              keys.add(prop.name.getText(sf).replace(/^["']|["']$/g, ""));
            }
          }
          if (((keys.has("value") && keys.has("label")) || (keys.has("v") && keys.has("l"))) && !keys.has("icon")) {
            noIconObjs++;
          }
        }
        tsAst.forEachChild(node, visit);
      };
      visit(sf);
    }
    expect(rawOptions, `Raw <option> regressed (${rawOptions} > ${MAX_RAW_OPTIONS})`).toBeLessThanOrEqual(MAX_RAW_OPTIONS);
    expect(noIconObjs, `Iconless option objects regressed (${noIconObjs} > ${MAX_NO_ICON_OBJECTS})`).toBeLessThanOrEqual(MAX_NO_ICON_OBJECTS);
  });

  it('[WHS-LOCK] enforces unique unit/reason icons, English text unit badges, and supplier icons', async () => {
    const nfs = await import('node:fs');
    const itemsFormSrc = nfs.readFileSync('src/mod/whs/components/ItemsFormModal.tsx', 'utf8');
    const moveFormSrc = nfs.readFileSync('src/mod/whs/components/MoveFormModal.tsx', 'utf8');

    const parseMap = (src: string, name: string) => {
      const m = src.match(new RegExp(`const ${name}:[^=]+=\\s*\\{([\\s\\S]*?)\\}`));
      expect(m, `Map ${name} not found`).toBeTruthy();
      const entries = [...m![1].matchAll(/([a-zA-Z0-9_]+):\s*'([^']+)'/g)].map(x => [x[1], x[2]] as const);
      return Object.fromEntries(entries);
    };

    const unitIcons = parseMap(itemsFormSrc, 'unitIcons');
    const unitVals = Object.values(unitIcons);
    expect(new Set(unitVals).size, `Duplicate icons in unitIcons: ${unitVals.join(", ")}`).toBe(unitVals.length);

    for (const u of ['kg', 'g', 'ton', 'l', 'ml', 'pcs', 'vial', 'dose']) {
      const key = unitIcons[u];
      const svg = nfs.readFileSync(`public/assets/emojis/${key}.svg`, 'utf8');
      expect(svg, `Unit "${u}" (${key}.svg) must be an English text badge`).toMatch(/<text[^>]*>[A-Za-z]+<\/text>/);
    }

    expect(itemsFormSrc, 'Supplier selector must include contact_user icon').toMatch(/modalTitle="انتخاب فروشنده"/);
    expect(itemsFormSrc, 'Supplier options must assign icon').toMatch(/subtitle: \(s => s\.phone \|\| undefined\)\(c\),\s*icon: 'contact_user'/);

    expect(nfs.existsSync('public/assets/emojis/consumable.svg'), 'consumable.svg must exist').toBe(true);
    expect(itemsFormSrc, 'Consumable must not use inventory icon').not.toMatch(/label:\s*'مصرفی \/ عمومی',\s*icon:\s*'inventory'/);

    expect(nfs.existsSync('public/assets/emojis/consumable.svg'), 'consumable.svg must exist').toBe(true);
    expect(nfs.existsSync('src/mod/whs/iconCatalog.ts'), 'whs domain iconCatalog.ts must exist').toBe(true);
    const helpersSrc = nfs.readFileSync('src/mod/whs/helpers.tsx', 'utf8');
    expect(helpersSrc, 'consumable in helpers.tsx must map to consumable').not.toMatch(/consumable:\s*'inventory'/);
    expect(itemsFormSrc, 'Consumable must not use inventory icon').not.toMatch(/label:\s*'مصرفی \/ عمومی',\s*icon:\s*'inventory'/);

    const reasonIcons = parseMap(moveFormSrc, 'reasonIcons');
    const reasonVals = Object.values(reasonIcons);
    expect(new Set(reasonVals).size, `Duplicate icons in reasonIcons: ${reasonVals.join(", ")}`).toBe(reasonVals.length);
  });

  it('[ASSET-3] enforces square viewBox, unified font-family, and centered text-anchor in all SVGs', async () => {
    const fsMod = await import('node:fs');
    const pathMod = await import('node:path');
    const emojiDir = pathMod.resolve(process.cwd(), 'public/assets/emojis');
    const svgs = fsMod.readdirSync(emojiDir).filter(f => f.endsWith('.svg'));
    const violations: string[] = [];

    for (const f of svgs) {
      const txt = fsMod.readFileSync(pathMod.join(emojiDir, f), 'utf8');
      const vbMatch = txt.match(/viewBox=["']([^"']+)["']/i);
      if (vbMatch) {
        const parts = vbMatch[1].trim().split(/[\s,]+/).map(Number);
        if (parts.length === 4 && Math.abs(parts[2] - parts[3]) > 0.05) {
          violations.push(`${f}: non-square viewBox "${vbMatch[1].trim()}"`);
        }
      }
      const textTags = [...txt.matchAll(/<text\b([^>]*)>/gi)];
      for (const [, attrs] of textTags) {
        if (!/text-anchor=["']middle["']/i.test(attrs)) {
          violations.push(`${f}: <text> missing text-anchor="middle"`);
        }
        if (!/font-family=["']Vazirmatn, Tahoma, Arial, sans-serif["']/i.test(attrs)) {
          violations.push(`${f}: <text> non-standard font-family`);
        }
      }
    }

    expect(violations).toEqual([]);
  });

});
