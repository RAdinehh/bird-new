import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {
  normalizeUsageTypes,
  normalizeEquipmentStatus,
  normalizeEquipmentUnit,
  mapEggTypeToWhs,
  calcTotalPurchasePrice,
} from '../shr/utils/whsIoAdapter';

/**
 * گارد جامع قرارداد I/O انبار (فازهای ۱ تا ۴)
 */
describe('WHS I/O Contract — Shared Adapter & Cross-Module Consistency', () => {
  const read = (rel: string) => fs.readFileSync(path.resolve(__dirname, rel), 'utf-8');

  it('unit-tests ioAdapter normalization and pricing helpers', () => {
    expect(normalizeUsageTypes(['drinking_water', 'injectable', 'feed'])).toEqual(['water', 'injection', 'feed']);
    expect(normalizeEquipmentStatus('broken')).toBe('repair');
    expect(normalizeEquipmentStatus('maintenance')).toBe('repair');
    expect(normalizeEquipmentStatus('retired')).toBe('scrapped');
    expect(normalizeEquipmentStatus('active')).toBe('active');
    expect(normalizeEquipmentUnit('L')).toBe('l');
    expect(normalizeEquipmentUnit('kg')).toBe('kg');
    expect(normalizeEquipmentUnit('other')).toBe('pcs');
    expect(mapEggTypeToWhs('eating')).toEqual({ category: 'egg', subCategory: 'edible' });
    expect(mapEggTypeToWhs('fertile')).toEqual({ category: 'egg', subCategory: 'fertile' });
    expect(mapEggTypeToWhs('broken')).toEqual({ category: 'broken', subCategory: 'sellable' });
    expect(calcTotalPurchasePrice(4, 25000)).toBe(100000);
    expect(calcTotalPurchasePrice(0, 25000)).toBe(25000);
  });

  it('persists initialPrice and uses normalizeUsageTypes in ItemsPage', () => {
    const pageSrc = read('../mod/whs/ItemsPage.tsx');
    expect(pageSrc).toContain('initialPrice: num(form.initialPrice)');
    expect(pageSrc).toContain('lastPrice: num(form.initialPrice)');
    expect(pageSrc).not.toContain('lastPrice: 0,');
    expect(pageSrc).toContain('normalizeUsageTypes(');
  });

  it('uses shared ioAdapter across tra and hal for purchasePrice, status, and unit', () => {
    expect(read('../mod/tra/applyStock.ts')).toContain('calcTotalPurchasePrice(');
    expect(read('../mod/tra/invoiceHelpers.ts')).toContain('calcTotalPurchasePrice(');
    const halSrc = read('../mod/hal/api/equipmentWhs.ts');
    expect(halSrc).toContain('normalizeEquipmentStatus(');
    expect(halSrc).toContain('normalizeEquipmentUnit(');
    expect(halSrc).toContain('calcTotalPurchasePrice(');
  });
});
