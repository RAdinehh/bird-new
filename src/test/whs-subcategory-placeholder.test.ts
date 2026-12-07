import { describe, it, expect } from 'vitest';
import {
  CATEGORY_SPEC,
  getDynamicPlaceholder,
  getSubCategoryLabel,
} from '../mod/whs/categorySpec';
import { CATEGORY_LABEL, type ItemCategory } from '../mod/whs/store';
import { HELP } from '../shr/help/helpTexts';

/**
 * گارد فاز B — زیردسته‌ها، سقف کاراکتر Placeholder پویا و راهنمای مشترک (?)
 *
 * قوانین ثبت‌شده:
 * 1. تمام ۹ دسته باید حداقل ۲ زیردسته با شناسه یکتا و برچسب غیرخالی داشته باشند.
 * 2. طول هر placeholder (دسته و زیردسته) باید حداکثر ۲۸ کاراکتر باشد تا در موبایل بریده نشود.
 * 3. کلیدهای راهنمای تخصصی انبار باید در مرکز مشترک HELP.whs.item تعریف شده باشند (حذف hint زیر کادرها).
 */
describe('WHS Phase B — Subcategories, Dynamic Placeholders & Shared Help Guard', () => {
  const cats = Object.keys(CATEGORY_LABEL) as ItemCategory[];

  it('defines unique subcategories with mobile-safe placeholders (<= 28 chars) for all 9 categories', () => {
    for (const cat of cats) {
      const spec = CATEGORY_SPEC[cat];
      expect(spec.namePlaceholder.length, `Category ${cat} placeholder too long`).toBeLessThanOrEqual(28);
      expect(spec.subcategories.length, `Category ${cat} needs >= 2 subcategories`).toBeGreaterThanOrEqual(2);

      const ids = new Set<string>();
      for (const sub of spec.subcategories) {
        expect(ids.has(sub.id), `Duplicate subcategory id ${sub.id} in ${cat}`).toBe(false);
        ids.add(sub.id);
        expect(sub.label.trim().length).toBeGreaterThan(0);
        expect(sub.placeholder.length, `Subcategory ${cat}.${sub.id} placeholder too long`).toBeLessThanOrEqual(28);
        expect(getDynamicPlaceholder(cat, sub.id)).toBe(sub.placeholder);
        expect(getSubCategoryLabel(cat, sub.id)).toBe(sub.label);
      }
      expect(getDynamicPlaceholder(cat)).toBe(spec.namePlaceholder);
    }
  });

  it('registers all WHS item help texts in shared HELP.whs.item', () => {
    const h = HELP.whs.item;
    expect(h.categoryLocked).toBeTruthy();
    expect(h.supplier).toBeTruthy();
    expect(h.icon).toBeTruthy();
    expect(h.subUnits).toBeTruthy();
    expect(h.initialStock).toBeTruthy();
    expect(h.minStock).toBeTruthy();
    expect(h.initialPrice).toBeTruthy();
    expect(h.withdrawalDays).toBeTruthy();
    expect(h.storage).toBeTruthy();
  });
});
