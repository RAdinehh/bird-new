import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { CATEGORY_SPEC, ALL_ITEM_UNITS } from '../mod/whs/categorySpec';
import { CATEGORY_LABEL, type ItemCategory } from '../mod/whs/store';
import { createItemSchema } from '../shr/validation/rules/whs';

/**
 * ═══════════════════════════════════════════════════════════════════════════
 * WHS Architecture & Standards Lock (CI Guard — AI & Developer Contract)
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * قوانین غیرقابل نقض ماژول انبار (src/mod/whs):
 *
 * [WHS-ARCH-1] منبع حقیقت واحد دسته‌ها (CategorySpec SSOT):
 *   تمام دسته‌های تعریف‌شده در store.ts باید دارای Spec کامل در categorySpec.ts باشند
 *   (defaultUnit عضو allowedUnits، پیشنهاد واحد فرعی معتبر، placeholder اختصاصی و قرارداد I/O).
 *
 * [WHS-ARCH-2] همگامی کامل واحدهای Store و اعتبارسنجی Zod:
 *   تمام ItemUnitها از جمله 'l' و 'dose' باید در createItemSchema پذیرفته شوند.
 *
 * [WHS-ARCH-3] سلسله‌مراتب آبشاری فرم اقلام (ItemsFormModal):
 *   فیلد «دسته» باید پیش از «نام قلم» قرار گیرد، واحدهای پایه از spec.allowedUnits فیلتر شوند
 *   و قیمت اولیه با لیبل شفاف «قیمت هر ${unitLabel}» همراه با ارزش کل زنده نمایش داده شود.
 *
 * [WHS-ARCH-4] استاندارد IAS 2 و تحلیل‌های WMS:
 *   کارت قلم (ItemCard) برای نمایش ارزش موجودی باید از getAvgPrice(it) استفاده کند (نه lastPrice خام)
 *   و StockHealthPill باید هر دو شاخص دوام (DOS) و نقطه سفارش (ROP) را پوشش دهد.
 *
 * [WHS-ARCH-5] یکپارچگی UI کارت قلم:
 *   ItemCard باید از ExpandableCard با prop صریح id و RowGrid دو ستونه استفاده کند.
 */
describe('WHS Master Architecture Guard (Phases 2–5 Lock)', () => {
  const modalSrc = fs.readFileSync(
    path.resolve(__dirname, '../mod/whs/components/ItemsFormModal.tsx'),
    'utf-8'
  );
  const cardSrc = fs.readFileSync(
    path.resolve(__dirname, '../mod/whs/components/ItemCard.tsx'),
    'utf-8'
  );
  const pillSrc = fs.readFileSync(
    path.resolve(__dirname, '../mod/whs/components/StockHealthPill.tsx'),
    'utf-8'
  );

  it('[WHS-ARCH-1] enforces CategorySpec SSOT completeness for all categories', () => {
    const cats = Object.keys(CATEGORY_LABEL) as ItemCategory[];
    for (const cat of cats) {
      const spec = CATEGORY_SPEC[cat];
      expect(spec, `Missing CATEGORY_SPEC for ${cat}`).toBeDefined();
      expect(spec.allowedUnits).toContain(spec.defaultUnit);
      expect(spec.ioContract.inbound.length).toBeGreaterThan(0);
      expect(spec.ioContract.outbound.length).toBeGreaterThan(0);
    }
  });

  it('[WHS-ARCH-2] keeps Store ItemUnit and Zod validation 100% aligned', () => {
    const schema = createItemSchema();
    for (const unit of ALL_ITEM_UNITS) {
      const parsed = schema.safeParse({
        name: 'قلم استاندارد',
        category: unit === 'dose' ? 'vaccine' : 'feed',
        unit,
        minStock: 0,
        currentStock: 5,
        lastPrice: 1000,
        storage: 'room',
      });
      expect(parsed.success, `Zod rejected valid ItemUnit: ${unit}`).toBe(true);
    }
  });

  it('[WHS-ARCH-3] locks top-down waterfall and unambiguous per-unit pricing in ItemsFormModal', () => {
    const catPos = modalSrc.indexOf("label={t('label_category')}");
    const namePos = modalSrc.indexOf('label="نام قلم"');
    expect(catPos).toBeGreaterThan(-1);
    expect(namePos).toBeGreaterThan(-1);
    expect(catPos).toBeLessThan(namePos);
    expect(modalSrc).toContain('spec.allowedUnits');
    expect(modalSrc).toContain('label={`قیمت هر ${unitLabel}`}');
  });

  it('[WHS-ARCH-4] locks IAS 2 WAC valuation in ItemCard and DOS+ROP in StockHealthPill', () => {
    expect(cardSrc).toContain('it.currentStock > 0 && getAvgPrice(it) > 0');
    expect(pillSrc).toContain('calcDaysOfSupply');
    expect(pillSrc).toContain('calcReorderPoint');
  });

  it('[WHS-ARCH-5] locks ExpandableCard + 2-column RowGrid layout in ItemCard', () => {
    expect(cardSrc).toContain('<ExpandableCard');
    expect(cardSrc).toContain('id={it.id}');
    expect(cardSrc).toContain('<RowGrid>');
  });
});
