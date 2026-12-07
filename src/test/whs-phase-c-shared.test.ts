import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { getItemIconOptions } from '../mod/whs/iconCatalog';

/**
 * گارد فاز C — کامپوننت‌های مشترک (SubUnitEditor، iconCatalog و ItemCategoryFields)
 */
describe('WHS Phase C — Shared Components & Icon Catalog Guard', () => {
  it('prioritizes category-matching icons at the top of getItemIconOptions', () => {
    const vacIcons = getItemIconOptions('vaccine');
    expect(vacIcons.length).toBeGreaterThan(20);
    expect(vacIcons[0].categories).toContain('vaccine');

    const eggIcons = getItemIconOptions('egg');
    expect(eggIcons[0].value).toBe('egg');
  });

  it('wires ItemsFormModal to shared SubUnitEditor and getItemIconOptions without duplication', () => {
    const modalSrc = fs.readFileSync(
      path.resolve(__dirname, '../mod/whs/components/ItemsFormModal.tsx'),
      'utf-8'
    );
    expect(modalSrc).toContain('<SubUnitEditor');
    expect(modalSrc).toContain('getItemIconOptions(form.category)');
  });

  it('uses shared HELP.whs.item.subUnits in SubUnitEditor without static hint', () => {
    const subSrc = fs.readFileSync(
      path.resolve(__dirname, '../shr/components/SubUnitEditor.tsx'),
      'utf-8'
    );
    expect(subSrc).toContain('help={HELP.whs.item.subUnits}');
    expect(subSrc).not.toContain('hint=');
  });
});
