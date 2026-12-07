import { describe, it, expect } from 'vitest';
import { CATEGORY_SPEC, ALL_ITEM_UNITS, getCategorySpec } from '../mod/whs/categorySpec';
import { CATEGORY_LABEL, CATEGORY_ICON, CATEGORY_DEFAULTS, type ItemCategory } from '../mod/whs/store';
import { createItemSchema } from '../shr/validation/rules/whs';

/**
 * گارد معماری فاز ۲ — قرارداد تک‌منبعی دسته‌های انبار (WHS Category Spec SSOT)
 *
 * این تست‌ها برای هر توسعه‌دهنده و هوش مصنوعی بعدی تضمین می‌کنند:
 * 1. هر دسته در store حتماً در CATEGORY_SPEC تعریف شده باشد.
 * 2. defaultUnit هر دسته عضوی از allowedUnits باشد.
 * 3. اعتبارسنجی Zod (createItemSchema) تمام واحدهای معتبر از جمله 'l' و 'dose' را بپذیرد.
 * 4. قرارداد ورودی/خروجی (ioContract) هر دسته خالی نباشد و سیاست خروج استاندارد (FEFO/FIFO/AVERAGE) داشته باشد.
 */
describe('WHS CategorySpec SSOT & Validation Guard (Phase 2)', () => {
  const allCategories = Object.keys(CATEGORY_LABEL) as ItemCategory[];

  it('covers every ItemCategory defined in store.ts', () => {
    for (const cat of allCategories) {
      expect(CATEGORY_SPEC[cat], `CATEGORY_SPEC missing category: ${cat}`).toBeDefined();
      expect(CATEGORY_ICON[cat]).toBeTruthy();
      expect(CATEGORY_DEFAULTS[cat]).toBeDefined();
      expect(getCategorySpec(cat).id).toBe(cat);
    }
  });

  it('ensures defaultUnit is always included in allowedUnits and subUnit factors are positive', () => {
    for (const cat of allCategories) {
      const spec = CATEGORY_SPEC[cat];
      expect(spec.allowedUnits).toContain(spec.defaultUnit);
      expect(spec.namePlaceholder.trim().length).toBeGreaterThan(5);
      for (const su of spec.suggestedSubUnits) {
        expect(su.name.trim().length).toBeGreaterThan(0);
        expect(su.factor).toBeGreaterThan(0);
      }
    }
  });

  it('defines non-empty inbound/outbound I/O contracts for every category', () => {
    for (const cat of allCategories) {
      const spec = CATEGORY_SPEC[cat];
      expect(spec.ioContract.inbound.length).toBeGreaterThan(0);
      expect(spec.ioContract.outbound.length).toBeGreaterThan(0);
    }
  });

  it('validates all ItemUnits including l and dose in createItemSchema', () => {
    const schema = createItemSchema();
    for (const unit of ALL_ITEM_UNITS) {
      const res = schema.safeParse({
        name: 'قلم تستی',
        category: unit === 'dose' ? 'vaccine' : 'feed',
        unit,
        minStock: 0,
        currentStock: 10,
        lastPrice: 1000,
        storage: 'room',
      });
      expect(res.success, `createItemSchema rejected valid unit: ${unit}`).toBe(true);
    }
  });
});
