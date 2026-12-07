import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {
  CATEGORY_SPEC,
  ALL_ITEM_UNITS,
  getDynamicPlaceholder,
} from '../mod/whs/categorySpec';
import { CATEGORY_LABEL, type ItemCategory } from '../mod/whs/store';
import { FORM_LABEL } from '../shr/constants/herbal';
import { createItemSchema } from '../shr/validation/rules/whs';

/**
 * ═══════════════════════════════════════════════════════════════════════════
 * WHS Master Architecture & Standards Lock (CI Guard — AI & Developer Contract)
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * قوانین غیرقابل نقض ماژول انبار (src/mod/whs) — تثبیت‌شده در فازهای ۲ تا F:
 *
 * [WHS-ARCH-1] منبع حقیقت واحد دسته‌ها و زیردسته‌ها (CategorySpec SSOT):
 *   تمام ۹ دسته در store.ts باید دارای Spec کامل در categorySpec.ts باشند:
 *   defaultUnit عضو allowedUnits، حداقل ۲ زیردسته با شناسه یکتا،
 *   placeholderهای کوتاه استاندارد موبایل (<= ۲۸ کاراکتر) و قرارداد I/O غیرخالی.
 *
 * [WHS-ARCH-2] همگامی کامل واحدهای Store و اعتبارسنجی Zod:
 *   تمام ItemUnitها از جمله 'l' و 'dose' باید در createItemSchema پذیرفته شوند.
 *
 * [WHS-ARCH-3] UX، آبشار و قفل ایمن فرم اقلام (ItemsFormModal):
 *   - فیلد «دسته» پیش از «نام قلم»، وجود سلکتور «زیردسته» و موتور getDynamicPlaceholder.
 *   - فیلتر واحدهای پایه از spec.allowedUnits و لیبل شفاف «قیمت هر ${unitLabel}».
 *   - قفل ایمن دسته و واحد پایه در ویرایش اقلام دارای گردش (disabled={isEditingWithHistory}).
 *   - ممنوعیت استفاده از autoToday روی تاریخ انقضا.
 *
 * [WHS-ARCH-4] کامپوننت‌های مشترک و قانون محدود علامت سؤال (?):
 *   - استفاده از SubUnitEditor مشترک و getItemIconOptions(form.category) بدون تکرار.
 *   - علامت سؤال (?) فقط برای منطق‌های غیربدیهی: واحدهای فرعی (HELP.whs.item.subUnits)
 *     و بخش نوع دان/جیره (HELP.whs.item.feedRation)؛ بدون hint ایستا در SubUnitEditor.
 *
 * [WHS-ARCH-5] استاندارد IAS 2، تحلیل‌های WMS و یکپارچگی کارت قلم:
 *   - ItemCard باید از getAvgPrice(it) > 0 برای نمایش ارزش موجودی استفاده کند (نه lastPrice خام)،
 *     زیردسته را نمایش دهد و از ExpandableCard با id صریح و RowGrid دو ستونه استفاده کند.
 *   - StockHealthPill باید هر دو شاخص دوام (DOS) و نقطه سفارش (ROP) را پوشش دهد.
 *
 * [WHS-ARCH-6] هم‌ترازی ورودی/خروجی ماژول‌های متصل (fed / hal / tra):
 *   ساخت خودکار قلم در ماژول‌های جیره‌نویسی، تجهیزات سالن و فاکتورها باید از
 *   subCategory و CATEGORY_SPEC تبعیت کند.
 */
describe('WHS Master Architecture Guard (Full Phases Lock)', () => {
  const read = (rel: string) => fs.readFileSync(path.resolve(__dirname, rel), 'utf-8');

  const modalSrc = read('../mod/whs/components/ItemsFormModal.tsx');
  const pageSrc = read('../mod/whs/ItemsPage.tsx');
  const cardSrc = read('../mod/whs/components/ItemCard.tsx');
  const pillSrc = read('../mod/whs/components/StockHealthPill.tsx');
  const subSrc = read('../shr/components/SubUnitEditor.tsx');
  const icfSrc = read('../shr/components/ItemCategoryFields.tsx');

  it('[WHS-ARCH-1] enforces CategorySpec SSOT, subcategories, and mobile-safe placeholders (<= 28 chars)', () => {
    const cats = Object.keys(CATEGORY_LABEL) as ItemCategory[];
    for (const cat of cats) {
      const spec = CATEGORY_SPEC[cat];
      expect(spec, `Missing CATEGORY_SPEC for ${cat}`).toBeDefined();
      expect(spec.allowedUnits).toContain(spec.defaultUnit);
      expect(spec.namePlaceholder.length).toBeLessThanOrEqual(28);
      expect(spec.subcategories.length).toBeGreaterThanOrEqual(2);
      expect(spec.ioContract.inbound.length).toBeGreaterThan(0);
      expect(spec.ioContract.outbound.length).toBeGreaterThan(0);

      for (const sub of spec.subcategories) {
        expect(sub.placeholder.length).toBeLessThanOrEqual(28);
        expect(getDynamicPlaceholder(cat, sub.id)).toBe(sub.placeholder);
      }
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

  it('[WHS-ARCH-3] locks waterfall, subcategory, edit history lock, and no autoToday on expiry', () => {
    const catPos = modalSrc.indexOf("label={t('label_category')}");
    const namePos = modalSrc.indexOf('label="نام قلم"');
    expect(catPos).toBeGreaterThan(-1);
    expect(namePos).toBeGreaterThan(-1);
    expect(catPos).toBeLessThan(namePos);
    expect(modalSrc).toContain('label="زیردسته"');
    expect(modalSrc).toContain('getDynamicPlaceholder(');
    expect(modalSrc).toContain('spec.allowedUnits');
    expect(modalSrc).toContain('label={`قیمت هر ${unitLabel}`}');
    expect(modalSrc).toContain('disabled={isEditingWithHistory}');
    expect(pageSrc).toContain('hasMovementsForEdit=');

    const expIdx = modalSrc.indexOf('label="تاریخ انقضا"');
    expect(modalSrc.slice(expIdx, expIdx + 220)).not.toContain('autoToday');
  });

  it('[WHS-ARCH-4] locks shared SubUnitEditor, category-sorted iconCatalog, and targeted (?) help', () => {
    expect(modalSrc).toContain('<SubUnitEditor');
    expect(modalSrc).toContain('getItemIconOptions(form.category)');
    expect(subSrc).toContain('help={HELP.whs.item.subUnits}');
    expect(subSrc).not.toContain('hint=');
    expect(icfSrc).toContain('help={HELP.whs.item.feedRation}');
    expect(modalSrc).toContain('hideIdentityFields');
    expect(CATEGORY_SPEC.herbal.subcategories.map((s) => s.id)).toEqual(Object.keys(FORM_LABEL));
  });

  it('[WHS-ARCH-5] locks IAS 2 WAC valuation, subCategory display, DOS+ROP pill, and ExpandableCard layout', () => {
    expect(cardSrc).toContain('it.currentStock > 0 && getAvgPrice(it) > 0');
    expect(cardSrc).toContain('getSubCategoryLabel(it.category, it.subCategory)');
    expect(cardSrc).toContain('<ExpandableCard');
    expect(cardSrc).toContain('id={it.id}');
    expect(cardSrc).toContain('<RowGrid>');
    expect(pillSrc).toContain('calcDaysOfSupply');
    expect(pillSrc).toContain('calcReorderPoint');
  });

  it('[WHS-ARCH-6] locks cross-module I/O alignment with CATEGORY_SPEC & subCategory', () => {
    expect(read('../mod/fed/store.ts')).toContain("subCategory: 'raw_material'");
    expect(read('../mod/hal/api/equipmentWhs.ts')).toContain("subCategory: 'hall_equip'");
    expect(read('../mod/tra/invoiceHelpers.ts')).toContain("subCategory: 'hall_equip'");
    expect(read('../mod/tra/applyStock.ts')).toContain('getCategorySpec(targetCat).storageDefault');
  });
});
