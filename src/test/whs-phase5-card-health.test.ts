import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

/**
 * گارد فاز ۵ — نمایشگر سلامت موجودی (DOS + ROP) و صحت نمایش ارزش/واحدهای فرعی در ItemCard
 */
describe('WHS Phase 5 — StockHealthPill & ItemCard Guard', () => {
  const pillSrc = fs.readFileSync(
    path.resolve(__dirname, '../mod/whs/components/StockHealthPill.tsx'),
    'utf-8'
  );
  const cardSrc = fs.readFileSync(
    path.resolve(__dirname, '../mod/whs/components/ItemCard.tsx'),
    'utf-8'
  );

  it('wires StockHealthPill to both calcDaysOfSupply and calcReorderPoint', () => {
    expect(pillSrc).toContain('calcDaysOfSupply');
    expect(pillSrc).toContain('calcReorderPoint');
    expect(pillSrc).toContain('نقطه سفارش:');
  });

  it('uses getAvgPrice(it) > 0 for ItemCard inventory value banner (IAS 2 / WAC)', () => {
    expect(cardSrc).toContain('it.currentStock > 0 && getAvgPrice(it) > 0');
    expect(cardSrc).not.toContain('it.currentStock > 0 && it.lastPrice > 0');
  });

  it('renders subUnits conversions inside ItemCard when defined', () => {
    expect(cardSrc).toContain('واحدهای فرعی');
    expect(cardSrc).toContain('it.subUnits');
  });
});
