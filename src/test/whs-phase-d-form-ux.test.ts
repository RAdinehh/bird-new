import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

/**
 * گارد فاز D — UX فرم اقلام، زیردسته، قفل ویرایش ایمن و قاعده محدود علامت سؤال (?)
 */
describe('WHS Phase D — ItemsFormModal UX, Subcategory & Edit Lock Guard', () => {
  const modalSrc = fs.readFileSync(
    path.resolve(__dirname, '../mod/whs/components/ItemsFormModal.tsx'),
    'utf-8'
  );
  const subSrc = fs.readFileSync(
    path.resolve(__dirname, '../shr/components/SubUnitEditor.tsx'),
    'utf-8'
  );

  it('includes subcategory selector, concise subcategory summary, and dynamic placeholder resolver', () => {
    expect(modalSrc).toContain('label="زیردسته"');
    expect(modalSrc).toContain('زیرمجموعه‌ها:');
    expect(modalSrc).toContain('getDynamicPlaceholder(');
  });

  it('locks category & unit when editing an item with movement history and restricts (?) to non-DAN & subUnits', () => {
    expect(modalSrc).toContain('disabled={isEditingWithHistory}');
    expect(fs.readFileSync(path.resolve(__dirname, '../shr/components/ItemCategoryFields.tsx'), 'utf-8')).toContain('HELP.whs.item.feedRation');
    expect(subSrc).toContain('help={HELP.whs.item.subUnits}');
  });

  it('does not use autoToday on item expiry date picker', () => {
    const expIdx = modalSrc.indexOf('label="تاریخ انقضا"');
    const expSection = modalSrc.slice(expIdx, expIdx + 220);
    expect(expSection).not.toContain('autoToday');
  });
});
