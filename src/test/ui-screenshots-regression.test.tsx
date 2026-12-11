import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const read = (rel: string) => fs.readFileSync(path.join(process.cwd(), rel), 'utf8');

describe('Screenshot-driven Root Cause Guards', () => {
  it('FlockHistoryModal filter chips format event type via formatEventTypeFa instead of raw key', () => {
    const src = read('src/mod/flk/components/FlockHistoryModal.tsx');
    expect(src).toContain('formatEventTypeFa(');
    expect(src).not.toMatch(/<Chip[^>]*>[^<]*\{t\}[^<]*<\/Chip>/);
  });

  it('BENTO_LAWS_AND_RULES.md exists and documents core rules', () => {
    const doc = read('docs/BENTO_LAWS_AND_RULES.md');
    expect(doc).toContain('Zero Raw English Keys');
    expect(doc).toContain('minWidth: 0');
    expect(doc).toContain('RTL / Bidi');
  });
});
