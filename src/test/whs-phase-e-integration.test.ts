import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

/**
 * گارد فاز E — هم‌ترازی ورودی/خروجی بین‌ماژولی، ذخیره/نمایش زیردسته و قفل تاریخچه
 */
describe('WHS Phase E — Cross-Module I/O Alignment & Subcategory Integration Guard', () => {
  const read = (rel: string) => fs.readFileSync(path.resolve(__dirname, rel), 'utf-8');

  it('wires subCategory & hasMovementsForEdit in ItemsPage and renders subCategory in ItemCard', () => {
    const pageSrc = read('../mod/whs/ItemsPage.tsx');
    const cardSrc = read('../mod/whs/components/ItemCard.tsx');
    expect(pageSrc).toContain('subCategory: it.subCategory');
    expect(pageSrc).toContain('hasMovementsForEdit=');
    expect(cardSrc).toContain('getSubCategoryLabel(it.category, it.subCategory)');
  });

  it('aligns fed, hal, and tra auto-created items with CATEGORY_SPEC & subCategory', () => {
    expect(read('../mod/fed/store.ts')).toContain("subCategory: 'raw_material'");
    expect(read('../mod/hal/api/equipmentWhs.ts')).toContain("subCategory: 'hall_equip'");
    expect(read('../mod/tra/invoiceHelpers.ts')).toContain("subCategory: 'hall_equip'");
    expect(read('../mod/tra/applyStock.ts')).toContain('getCategorySpec(targetCat).storageDefault');
  });
});
