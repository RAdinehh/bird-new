import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { describe, it, expect } from 'vitest';

/**
 * Phase 3 — RCA Architecture Guard (Cycles & Shared Component Enforcement)
 *
 * پوشش ارتقایافته:
 * - بررسی چرخه‌های استاتیک شامل import و re-export (export ... from)
 * - بررسی <Select>، <select>، تغییر نام (Select as X) و <*.Select> در src/mod/
 */

const RCA_BASELINE = {
  runtimeCircularImports: 10, // هدف نهایی: 0
  rawSelectFilesInMod: 22,   // هدف نهایی: 0 (جایگزین: src/shr/components/SmartSelect.tsx)
} as const;

const ROOT = process.cwd();

function walkTs(dir: string, acc: string[] = []): string[] {
  if (!fs.existsSync(dir)) return acc;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) walkTs(full, acc);
    else if (
      /\.(ts|tsx)$/.test(e.name) &&
      !/\.test\.(ts|tsx)$/.test(e.name) &&
      !full.replace(/\\/g, '/').includes('src/test/')
    ) {
      acc.push(full);
    }
  }
  return acc;
}

function resolveImport(fromRel: string, spec: string): string | null {
  if (!spec.startsWith('.')) return null;
  const base = path.posix.normalize(path.posix.join(path.posix.dirname(fromRel), spec));
  for (const c of [base, base + '.ts', base + '.tsx', base + '/index.ts', base + '/index.tsx']) {
    if (fs.existsSync(path.join(ROOT, c))) return c;
  }
  return null;
}

describe('Phase 3 RCA Architecture Guard (Cycles & Shared Components)', () => {
  const files = walkTs(path.join(ROOT, 'src'));
  const graph = new Map<string, string[]>();
  const rawSelectFiles: string[] = [];

  for (const abs of files) {
    const rel = path.relative(ROOT, abs).replace(/\\/g, '/');
    const txt = fs.readFileSync(abs, 'utf8');
    const sf = ts.createSourceFile(abs, txt, ts.ScriptTarget.Latest, true);
    const deps: string[] = [];
    const aliasedSelectNames = new Set<string>();
    let hasRawSelect = false;

    const visit = (node: ts.Node) => {
      // Static imports
      if (ts.isImportDeclaration(node) && !node.importClause?.isTypeOnly && ts.isStringLiteral(node.moduleSpecifier)) {
        const target = resolveImport(rel, node.moduleSpecifier.text);
        if (target) deps.push(target);

        // Track "import { Select as MySelect }"
        const named = node.importClause?.namedBindings;
        if (named && ts.isNamedImports(named)) {
          for (const el of named.elements) {
            const orig = el.propertyName ? el.propertyName.text : el.name.text;
            if (orig === 'Select') aliasedSelectNames.add(el.name.text);
          }
        }
      }

      // Static re-exports (export ... from './x')
      if (ts.isExportDeclaration(node) && !node.isTypeOnly && node.moduleSpecifier && ts.isStringLiteral(node.moduleSpecifier)) {
        const target = resolveImport(rel, node.moduleSpecifier.text);
        if (target) deps.push(target);
      }

      // Raw Select / select / Aliased Select / Member *.Select in src/mod/
      if (rel.startsWith('src/mod/') && (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node))) {
        const tag = node.tagName.getText(sf);
        if (tag === 'Select' || tag === 'select' || aliasedSelectNames.has(tag) || tag.endsWith('.Select')) {
          hasRawSelect = true;
        }
      }

      ts.forEachChild(node, visit);
    };

    visit(sf);
    graph.set(rel, deps);
    if (hasRawSelect) rawSelectFiles.push(rel);
  }

  it(`[RCA-CYCLES] blocks any new static circular imports/re-exports (ceiling: ${RCA_BASELINE.runtimeCircularImports})`, () => {
    const visited = new Set<string>();
    const stack = new Set<string>();
    const cycles = new Set<string>();

    const dfs = (node: string, trail: string[]) => {
      visited.add(node);
      stack.add(node);
      for (const next of graph.get(node) || []) {
        if (!visited.has(next)) {
          dfs(next, [...trail, next]);
        } else if (stack.has(next)) {
          const idx = trail.indexOf(next);
          if (idx !== -1) {
            const cyc = trail.slice(idx);
            const min = [...cyc].sort()[0];
            const rot = cyc.indexOf(min);
            cycles.add([...cyc.slice(rot), ...cyc.slice(0, rot)].join(' -> '));
          }
        }
      }
      stack.delete(node);
    };

    for (const node of graph.keys()) {
      if (!visited.has(node)) dfs(node, [node]);
    }

    expect(
      cycles.size,
      `❌ [RULE: RCA-CYCLES] چرخه‌ی ایمپورت از سقف ${RCA_BASELINE.runtimeCircularImports} بیشتر شد (${cycles.size}).\n` +
        `✅ راه‌حل: وابستگی مشترک را به لایه پایین‌تر یا import type منتقل کنید.\n` +
        `چرخه‌ها:\n${[...cycles].sort().join('\n')}`,
    ).toBeLessThanOrEqual(RCA_BASELINE.runtimeCircularImports);
  });

  it(`[RCA-SHARED-UI] blocks new raw <Select>/<select>/aliased Select files in src/mod/ (ceiling: ${RCA_BASELINE.rawSelectFilesInMod})`, () => {
    expect(
      rawSelectFiles.length,
      `❌ [RULE: RCA-SHARED-UI] فایل جدید با <Select>/<select> خام در src/mod/ اضافه شد (${rawSelectFiles.length} > ${RCA_BASELINE.rawSelectFilesInMod}).\n` +
        `✅ راه‌حل: از کامپوننت مشترک src/shr/components/SmartSelect.tsx استفاده کنید.\n` +
        `فایل‌ها:\n${rawSelectFiles.sort().join('\n')}`,
    ).toBeLessThanOrEqual(RCA_BASELINE.rawSelectFilesInMod);
  });

  it(`[RCA-SHARED-UI-SHADOW] blocks duplicating shared src/shr/components/ui components inside src/mod/ (ceiling: 11)`, () => {
    const uiDir = 'src/shr/components/ui';
    const sharedUiNames = new Set<string>();
    for (const file of fs.readdirSync(uiDir)) {
      if (!file.endsWith('.tsx')) continue;
      const src = fs.readFileSync(path.join(uiDir, file), 'utf8');
      for (const m of src.matchAll(/export\s+(?:default\s+)?(?:function|const)\s+([A-Z][A-Za-z0-9]+)/g)) {
        sharedUiNames.add(m[1]);
      }
    }
    const shadows: string[] = [];
    const walkMod = (dir: string) => {
      for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
        const p = path.join(dir, ent.name);
        if (ent.isDirectory()) walkMod(p);
        else if (p.endsWith('.tsx') || p.endsWith('.ts')) {
          const src = fs.readFileSync(p, 'utf8');
          for (const m of src.matchAll(/(?:^|\n)\s*(?:export\s+)?(?:default\s+)?(?:function|const)\s+([A-Z][A-Za-z0-9]+)\s*(?:\(|=)/g)) {
            if (sharedUiNames.has(m[1])) shadows.push(`${p} -> ${m[1]}`);
          }
        }
      }
    };
    walkMod('src/mod');
    expect(
      shadows.length,
      `❌ [RULE: RCA-SHARED-UI-SHADOW] کامپوننت مشترک داخل src/mod/ دوباره ساخته شد (${shadows.length} > 11).\n` +
      `✅ راه‌حل: قبل از ساخت هر کامپوننت UI، پوشه src/shr/components/ui/ را چک کنید و از نسخه مشترک ایمپورت کنید.\n` +
      `موارد:
${shadows.sort().join('\n')}`,
    ).toBeLessThanOrEqual(11);
  });
});
