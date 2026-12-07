import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(__dirname, '../..');
const EC_PATH = path.join(ROOT, 'src/shr/components/ExpandableCard.tsx');
const MOD_DIR = path.join(ROOT, 'src/mod');

const EXEMPT_FILES = new Set([
  'src/mod/dlg/components/FlockPickerSheet.tsx',
  'src/mod/set/LogsTab.tsx',
]);

function walkTsx(dir: string): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkTsx(full));
    } else if (entry.isFile() && entry.name.endsWith('.tsx') && !entry.name.endsWith('.test.tsx')) {
      out.push(full);
    }
  }
  return out;
}

/** استخراج کامل بلوک پراپ‌های <ExpandableCard ...> با لحاظ عمق آکولاد JSX */
function extractExpandableCardOpenTags(src: string): string[] {
  const tags: string[] = [];
  const needle = '<ExpandableCard';
  let idx = 0;
  while ((idx = src.indexOf(needle, idx)) !== -1) {
    const nextChar = src[idx + needle.length];
    if (nextChar && !/\s|>|\//.test(nextChar)) {
      idx += needle.length;
      continue;
    }
    let i = idx + needle.length;
    let braceDepth = 0;
    let quote: string | null = null;
    while (i < src.length) {
      const ch = src[i];
      if (quote) {
        if (ch === '\\') { i += 2; continue; }
        if (ch === quote) quote = null;
      } else {
        if (ch === '"' || ch === "'" || ch === '`') quote = ch;
        else if (ch === '{') braceDepth++;
        else if (ch === '}') braceDepth = Math.max(0, braceDepth - 1);
        else if (ch === '>' && braceDepth === 0) {
          tags.push(src.slice(idx + needle.length, i));
          break;
        }
      }
      i++;
    }
    idx = i + 1;
  }
  return tags;
}

describe('ExpandableCard Architecture & Focus Guard', () => {
  it('enforces core invariants in shared ExpandableCard.tsx', () => {
    const src = fs.readFileSync(EC_PATH, 'utf-8');

    const focusAttrMatches = src.match(/data-focus-id=\{focusId\}/g) || [];
    expect(focusAttrMatches.length).toBeGreaterThanOrEqual(2);

    const minHeightMatches = src.match(/overflow:\s*'hidden',\s*minHeight:\s*0/g) || [];
    expect(minHeightMatches.length).toBeGreaterThanOrEqual(2);

    expect(src).toContain('aria-expanded={isOpen}');
    expect(src).toContain('else if (onTap) onTap();');

    const innerSection = src.split('// ─── Multi-Select ───')[0];
    expect(innerSection).toContain('{badge && (');
  });

  it('ensures every outer ExpandableCard in src/mod passes id or data-focus-id', () => {
    const files = walkTsx(MOD_DIR);
    const violations: string[] = [];

    for (const file of files) {
      const rel = path.relative(ROOT, file).replace(/\\/g, '/');
      if (EXEMPT_FILES.has(rel)) continue;

      const src = fs.readFileSync(file, 'utf-8');
      if (!src.includes('<ExpandableCard')) continue;

      for (const propsBlock of extractExpandableCardOpenTags(src)) {
        const isInner = /variant\s*=\s*['"]inner['"]/.test(propsBlock);
        if (isInner) continue;

        const hasFocusKey =
          /\bid\s*=/.test(propsBlock) || /data-focus-id\s*=/.test(propsBlock);
        if (!hasFocusKey) {
          violations.push(rel);
          break;
        }
      }
    }

    expect(
      violations,
      `کارت‌های بیرونی زیر فاقد id یا data-focus-id هستند:\n${violations.join('\n')}`
    ).toEqual([]);
  });

  it('prevents duplicating RowGrid definitions inside src/mod helpers', () => {
    const files = walkTsx(MOD_DIR);
    const dupes: string[] = [];
    for (const file of files) {
      const src = fs.readFileSync(file, 'utf-8');
      if (/export\s+(?:function|const)\s+RowGrid\b/.test(src)) {
        dupes.push(path.relative(ROOT, file).replace(/\\/g, '/'));
      }
    }
    expect(dupes).toEqual([]);
  });
});
