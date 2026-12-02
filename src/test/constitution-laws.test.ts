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

describe('Executable Constitution Laws (from CONSTITUTION.md, SAFETY.md & DESIGN-CONSISTENCY.md)', () => {
  it('[LAW-L1] State & Storage Isolation: blocks new direct localStorage usage in src/mod/', () => {
    const allowedLegacy = new Set([
      'src/mod/cal/store.ts',
      'src/mod/flk/api/flocksCalc.ts',
      'src/mod/hal/HallsPage.tsx',
      'src/mod/inc/components/EggEntryModal.tsx',
      'src/mod/inc/hooks/useEggEntriesForm.ts',
    ]);

    const violations: string[] = [];
    for (const abs of APP_FILES) {
      const rel = path.relative(process.cwd(), abs).replace(/\\/g, '/');
      if (!rel.startsWith('src/mod/') || rel.startsWith('src/mod/set/')) continue;
      if (allowedLegacy.has(rel)) continue;
      const txt = fs.readFileSync(abs, 'utf8');
      if (/\blocalStorage\.(getItem|setItem|removeItem)\b/.test(txt)) {
        violations.push(rel);
      }
    }

    expect(
      violations,
      `[LAW-L1] Direct localStorage access is forbidden in src/mod/ (use store or cor/storage):\n  ${violations.join('\n  ')}`
    ).toEqual([]);
  });

  it('[LAW-L4] Unified UX Notifications: forbids native browser alert(), confirm(), and prompt()', () => {
    const violations: string[] = [];
    for (const abs of APP_FILES) {
      const rel = path.relative(process.cwd(), abs).replace(/\\/g, '/');
      const txt = fs.readFileSync(abs, 'utf8');
      if (/\b(?:window\.)?(?:alert|confirm|prompt)\s*\(/.test(txt)) {
        violations.push(rel);
      }
    }

    expect(
      violations,
      `[LAW-L4] Native browser alert/confirm/prompt is forbidden (use showToast or dialogStore):\n  ${violations.join('\n  ')}`
    ).toEqual([]);
  });

  it('[LAW-L6] Error Handling Discipline: ratchet completely empty catch {} blocks (ceiling: 39)', () => {
    const violations: string[] = [];
    for (const abs of APP_FILES) {
      const rel = path.relative(process.cwd(), abs).replace(/\\/g, '/');
      const txt = fs.readFileSync(abs, 'utf8');
      if (/catch\s*(?:\([^)]*\))?\s*\{\s*\}/.test(txt)) {
        violations.push(rel);
      }
    }

    expect(
      violations.length,
      `[LAW-L6] Empty catch {} block count (${violations.length}) exceeded ceiling (39). Log error or add explicit /* silent */ reason.`
    ).toBeLessThanOrEqual(39);
  });

  it('[LAW-L7] Modularity Ceiling: ratchet files exceeding 500 lines (ceiling: 38)', () => {
    const bigFiles: string[] = [];
    for (const abs of APP_FILES) {
      const rel = path.relative(process.cwd(), abs).replace(/\\/g, '/');
      const lineCount = fs.readFileSync(abs, 'utf8').split(/\r?\n/).length;
      if (lineCount > 500) {
        bigFiles.push(`${rel} (${lineCount})`);
      }
    }

    expect(
      bigFiles.length,
      `[LAW-L7] Files over 500 lines (${bigFiles.length}) exceeded ceiling (38). Split large modules into focused sub-files.`
    ).toBeLessThanOrEqual(38);
  });

  it('[LAW-L9] Cross-Module Boundary Guard: blocks deep imports into another module components/ or hooks/', () => {
    const allowedCrossModal = new Set([
      'src/mod/tra/InvoicePage.tsx -> src/mod/flk/components/FlockCreateStandalone',
    ]);

    const leaks: string[] = [];
    for (const abs of APP_FILES) {
      const rel = path.relative(process.cwd(), abs).replace(/\\/g, '/');
      const mMod = rel.match(/^src\/mod\/([^/]+)\//);
      if (!mMod) continue;
      const myMod = mMod[1];
      const txt = fs.readFileSync(abs, 'utf8');
      const impRegex = /from\s+['"]([^'"]+)['"]/g;
      let m: RegExpExecArray | null;
      while ((m = impRegex.exec(txt)) !== null) {
        const spec = m[1];
        if (!spec.startsWith('.')) continue;
        const resolved = path.posix.normalize(path.posix.join(path.posix.dirname(rel), spec));
        const mTarget = resolved.match(/^src\/mod\/([^/]+)\/(components|hooks)\//);
        if (mTarget && mTarget[1] !== myMod) {
          const edge = `${rel} -> ${resolved}`;
          if (!allowedCrossModal.has(edge)) leaks.push(edge);
        }
      }
    }

    expect(
      leaks,
      `[LAW-L9] Cross-module deep imports into components/ or hooks/ are forbidden (import from module store/api/index):\n  ${leaks.join('\n  ')}`
    ).toEqual([]);
  });

  it('[LAW-SEAL] Anti-Tamper Seal: ensures no governance law test is skipped or disabled', () => {
    const selfSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/test/constitution-laws.test.ts'), 'utf8');
    expect(selfSrc).not.toMatch(/\b(it|describe)\.(skip|only)\b/);
  });
});
