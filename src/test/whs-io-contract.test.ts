import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

/**
 * گارد قرارداد I/O انبار (فاز ۱ و ۲ — یکسان‌سازی قیمت، usageTypes و equipmentStatus)
 */
describe('WHS I/O Contract — Pricing, UsageTypes & EquipmentStatus Consistency', () => {
  const read = (rel: string) => fs.readFileSync(path.resolve(__dirname, rel), 'utf-8');

  it('persists initialPrice and seeds lastPrice when creating a new item in ItemsPage', () => {
    const pageSrc = read('../mod/whs/ItemsPage.tsx');
    expect(pageSrc).toContain('initialPrice: num(form.initialPrice)');
    expect(pageSrc).toContain('lastPrice: num(form.initialPrice)');
    expect(pageSrc).not.toContain('lastPrice: 0,');
  });

  it('computes purchasePrice as total price (quantity * unitPrice) consistently across tra & hal', () => {
    const applySrc = read('../mod/tra/applyStock.ts');
    const invSrc = read('../mod/tra/invoiceHelpers.ts');
    const halSrc = read('../mod/hal/api/equipmentWhs.ts');
    expect(applySrc).toContain('purchasePrice: (Number(it.quantity) || 1) * (Number(it.unitPrice) || 0)');
    expect(invSrc).toContain('purchasePrice: (Number(it.quantity) || 1) * (Number(it.unitPrice) || 0)');
    expect(halSrc).toContain('purchasePrice: (eq.count || 0) * (eq.unitPrice || 0)');
  });

  it('normalizes legacy drinking_water -> water to match VET_METHOD_OPTIONS & MedicineUsageFields', () => {
    const pageSrc = read('../mod/whs/ItemsPage.tsx');
    expect(pageSrc).toContain("t === 'drinking_water' ? 'water'");
    expect(pageSrc).not.toContain("t === 'water' ? 'drinking_water'");
  });

  it('maps all hal equipment statuses strictly to WHS contract (active | repair | scrapped)', () => {
    const halSrc = read('../mod/hal/api/equipmentWhs.ts');
    expect(halSrc).toContain("function mapEquipmentStatus(halStatus?: string): 'active' | 'repair' | 'scrapped'");
    expect(halSrc).not.toContain("return 'broken'");
    expect(halSrc).not.toContain("return 'maintenance'");
  });
});
