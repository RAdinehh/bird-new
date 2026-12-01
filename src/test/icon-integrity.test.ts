import { resolveConceptIcon } from '../shr/icons/semanticConcepts';
import fs from "node:fs";
import path from "node:path";
import { describe, it, expect } from "vitest";
import { ICON_KEYS, ICON_KEY_ALIASES, normalizeIconKey, isValidIconKey, getAppIconPath } from "../shr/icons/AppIcons";
import { ICON_ASSET_FILES } from "../shr/icons/iconManifest";

describe("Icon System Integrity (Global Standard)", () => {
  const emojiDir = path.resolve(process.cwd(), "public/assets/emojis");

  it("has zero duplicate keys in ICON_KEYS", () => {
    const unique = new Set(ICON_KEYS);
    expect(unique.size).toBe(ICON_KEYS.length);
  });

  it("every key in ICON_KEYS has a non-empty asset file in public/assets/emojis", () => {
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

  it("all ICON_KEY_ALIASES resolve to valid ICON_KEYS", () => {
    for (const [alias, target] of Object.entries(ICON_KEY_ALIASES)) {
      expect(ICON_KEYS).toContain(target);
      expect(normalizeIconKey(alias)).toBe(target);
      expect(isValidIconKey(alias)).toBe(true);
    }
  });

  it("normalizes uppercase, spaces, and hyphens safely without falling back to unknown", () => {
    expect(normalizeIconKey("Feeder_Chain")).toBe("feeder_chain");
    expect(normalizeIconKey("feeder chain")).toBe("feeder_chain");
    expect(normalizeIconKey("feeder-chain")).toBe("feeder_chain");
    expect(isValidIconKey("Feeder Chain")).toBe(true);
    expect(getAppIconPath("chicken")).toContain("assets/emojis/chicken.");
  });

  it("normalizeIconKey falls back safely to unknown for invalid/deleted keys", () => {
    expect(normalizeIconKey("non_existent_key_123")).toBe("unknown");
    expect(normalizeIconKey("")).toBe("unknown");
    expect(normalizeIconKey(undefined)).toBe("unknown");
  });

  it('semantic concept groups resolve consistently (Single Source of Truth)', () => {
    expect(normalizeIconKey('chick')).toBe('chick');
    expect(resolveConceptIcon('جوجه یک‌روزه')).toBe('chick');
    expect(resolveConceptIcon('جوجه')).toBe('chick');
    expect(normalizeIconKey('hatch')).toBe('hatch');
    expect(resolveConceptIcon('هچری')).toBe('hatch');
    expect(normalizeIconKey('egg')).toBe('egg');
    expect(resolveConceptIcon('تخم خوراکی')).toBe('egg');
    expect(normalizeIconKey('fertile_egg')).toBe('fertile_egg');
    expect(resolveConceptIcon('تخم نطفه‌دار')).toBe('fertile_egg');
    expect(normalizeIconKey('broken_egg')).toBe('broken_egg');
    expect(normalizeIconKey('calendar')).toBe('date');
    expect(normalizeIconKey('purchase')).toBe('purchase');
  });
});
