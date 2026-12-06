import { describe, it, expect } from 'vitest';
import type { Item, Movement } from '../mod/whs/store';
import {
  calcStocktakePriority,
  sortItemsForStocktake,
  analyzeStocktakeVariance,
} from '../mod/whs/analytics';

const baseItem = (overrides: Partial<Item> = {}): Item => ({
  id: 'it-1',
  name: 'دان استارتر',
  category: 'feed',
  unit: 'kg',
  currentStock: 100,
  minStock: 20,
  avgPrice: 200_000,
  lastPrice: 200_000,
  createdAt: new Date().toISOString(),
  ...overrides,
});

describe('whs stocktake analytics (Phase 3.5-A)', () => {
  it('prioritizes high-value and stale items above low-value recently audited items', () => {
    const now = Date.now();
    const highVal = baseItem({ id: 'high', currentStock: 100, avgPrice: 200_000 });
    const lowVal = baseItem({ id: 'low', currentStock: 10, avgPrice: 10_000 });
    const moves: Movement[] = [
      {
        id: 'm1',
        itemId: 'low',
        type: 'adjust',
        reason: 'adjustment',
        quantity: 0,
        unitPrice: 0,
        date: '1405/09/15',
        createdAt: new Date(now - 86_400_000).toISOString(),
      },
    ];

    const sorted = sortItemsForStocktake([lowVal, highVal], moves, now);
    expect(sorted[0].item.id).toBe('high');
    expect(sorted[0].priority.reasons).toContain('high_value');
    expect(sorted[0].priority.reasons).toContain('stale_count');
    expect(calcStocktakePriority(lowVal, moves, now).daysSinceLastAudit).toBe(1);
  });

  it('infers shrinkage for minor negative variance (<= 2%)', () => {
    const item = baseItem({ currentStock: 100, avgPrice: 50_000 });
    const res = analyzeStocktakeVariance(item, 98.5, []);
    expect(res.diffQty).toBe(-1.5);
    expect(res.diffValue).toBe(-75_000);
    expect(res.severity).toBe('minor');
    expect(res.suggestedReason).toBe('shrinkage');
    expect(res.isAnomalous).toBe(false);
  });

  it('infers flock_consumption when recent flock-linked out movement exists', () => {
    const item = baseItem({ id: 'feed-1', currentStock: 100 });
    const moves: Movement[] = [
      {
        id: 'm-flk',
        itemId: 'feed-1',
        type: 'out',
        reason: 'consumption',
        quantity: 20,
        unitPrice: 0,
        date: '1405/09/15',
        sourceModule: 'dlg',
        createdAt: new Date().toISOString(),
      },
    ];
    const res = analyzeStocktakeVariance(item, 80, moves);
    expect(res.severity).toBe('major');
    expect(res.suggestedReason).toBe('flock_consumption');
    expect(res.requiresReview).toBe(true);
  });

  it('flags anomalous typo jumps (> 3x or < 0.1x) and infers unrecorded_in for surplus', () => {
    const item = baseItem({ currentStock: 100 });
    const res = analyzeStocktakeVariance(item, 1000, []);
    expect(res.isAnomalous).toBe(true);
    expect(res.suggestedReason).toBe('unrecorded_in');
    expect(res.requiresReview).toBe(true);
  });
});
