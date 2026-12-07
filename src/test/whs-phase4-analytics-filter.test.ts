import { describe, it, expect } from 'vitest';
import { calcReorderPoint, calcAbcClassification } from '../mod/whs/analytics';
import { getWhsItemsConfig, getWhsMovesConfig } from '../shr/filter/configs/whs';
import type { Item, Movement } from '../mod/whs/store';

function makeItem(overrides: Partial<Item> = {}): Item {
  return {
    id: 'i1',
    name: 'دان استارتر',
    category: 'feed',
    unit: 'kg',
    minStock: 100,
    currentStock: 50,
    lastPrice: 20000,
    avgPrice: 20000,
    supplierId: '',
    expireDate: '',
    withdrawalDays: null,
    storage: 'room',
    notes: '',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...overrides,
  };
}

/**
 * گارد فاز ۴ — محاسبات استاندارد WMS (ROP و ABC) و تکمیل فیلتر/مرتب‌سازی انبار
 */
describe('WHS Phase 4 — Analytics (ROP / ABC) & Filter/Sort Configs', () => {
  it('computes ROP = d * L + SS from recent consumption movements', () => {
    const item = makeItem({ id: 'f1', currentStock: 60, minStock: 10 });
    const moves: Movement[] = [
      {
        id: 'm1',
        itemId: 'f1',
        type: 'out',
        quantity: 140, // 140 / 14 days = 10/day
        unitPrice: 20000,
        reason: 'consumption',
        date: '1405/09/15',
        partyId: '',
        notes: '',
        createdAt: new Date().toISOString(),
      },
    ];
    // lead=5, safety=2 => safetyStock=20, rop=50+20=70 => current(60) <= 70 => shouldReorder=true
    const res = calcReorderPoint(item, moves, 5, 2);
    expect(res.safetyStock).toBe(20);
    expect(res.rop).toBe(70);
    expect(res.shouldReorder).toBe(true);
  });

  it('classifies active items into A, B, C by inventory value', () => {
    const items = [
      makeItem({ id: 'a1', currentStock: 100, avgPrice: 800 }), // 80,000 (80%)
      makeItem({ id: 'b1', currentStock: 100, avgPrice: 150 }), // 15,000 (15%)
      makeItem({ id: 'c1', currentStock: 100, avgPrice: 50 }),  //  5,000 (5%)
    ];
    const cls = calcAbcClassification(items);
    expect(cls.a1).toBe('A');
    expect(cls.b1).toBe('B');
    expect(cls.c1).toBe('C');
  });

  it('includes priority & expiry sorts for items and adjust type filter for movements', () => {
    const itemCfg = getWhsItemsConfig({ suppliers: [] });
    const sortKeys = itemCfg.sortDefs.map((s) => s.key);
    expect(sortKeys).toContain('priority');
    expect(sortKeys).toContain('expiry');

    const moveCfg = getWhsMovesConfig({ items: [] });
    const typeFilter = moveCfg.filterDefs.find((f) => f.key === 'type');
    const typeValues = (typeFilter?.options || []).map((o) => o.value);
    expect(typeValues).toContain('in');
    expect(typeValues).toContain('out');
    expect(typeValues).toContain('adjust');
  });
});
