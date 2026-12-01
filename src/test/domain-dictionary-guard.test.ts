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
});
