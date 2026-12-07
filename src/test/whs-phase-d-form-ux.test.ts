import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

/**
 * گارد فاز D — UX فرم اقلام، زیردسته، قفل ویرایش ایمن و استفاده از راهنمای مشترک (?)
 */
describe('WHS Phase D — ItemsFormModal UX, Subcategory & Edit Lock Guard', () => {
  const modalSrc = fs.readFileSync(
    path.resolve(__dirname, '../mod/whs/components/ItemsFormModal.tsx'),
    'utf-8'
  );

  it('includes subcategory selector and dynamic placeholder resolver', () => {
    expect(modalSrc).toContain('label="زیردسته"');
    expect(modalSrc).toContain('getDynamicPlaceholder(');
  });

  it('locks category & unit when editing an item with movement history and wires HELP.whs.item', () => {
    expect(modalSrc).toContain('disabled={isEditingWithHistory}');
    expect(modalSrc).toContain('HELP.whs.item.categoryLocked');
    expect(modalSrc).toContain('HELP.whs.item.initialPrice');
    expect(modalSrc).toContain('HELP.whs.item.minStock');
  });

  it('does not use autoToday on item expiry date picker', () => {
    const expSection = modalSrc.slice(
      modalSrc.indexOf('label="تاریخ انقضا"'),
      modalSrc.indexOf('label="تاریخ انقضا"') + 220
    );
    expect(expSection).not.toContain('autoToday');
  });
});
