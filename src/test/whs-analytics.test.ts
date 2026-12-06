import { describe, it, expect, beforeEach } from 'vitest';
import { useWhs } from '../mod/whs/store';
import {
  calcDaysOfSupply,
  calcReorderSuggestion,
  getEffectiveExpiry,
  getWarehouseKpi,
} from '../mod/whs/analytics';
import { bus } from '../cor/events';

describe('whs Phase 2 — analytics & domain events', () => {
  beforeEach(() => {
    useWhs.setState({ items: [], movements: [], isLoading: false });
  });

  it('calcDaysOfSupply و calcReorderSuggestion را بر اساس مصرف واقعی محاسبه می‌کند', () => {
    const id = useWhs.getState().addItem({
      name: 'ذرت دامی',
      category: 'feed',
      unit: 'kg',
      minStock: 100,
      currentStock: 140,
      lastPrice: 20_000,
      supplierId: '',
      expireDate: '',
      withdrawalDays: null,
      storage: 'room',
      notes: '',
    });

    // مصرف 140 کیلو در 14 روز = میانگین 10 کیلو در روز
    useWhs.getState().addMovement({
      itemId: id,
      type: 'out',
      quantity: 140,
      unitPrice: 0,
      reason: 'consumption',
      date: '1405/09/10',
      partyId: '',
      notes: 'مصرف گله',
    });

    // موجودی 50 کیلو شارژ شود → 5 روز دوام (soon)
    useWhs.getState().addMovement({
      itemId: id,
      type: 'in',
      quantity: 50,
      unitPrice: 22_000,
      reason: 'purchase',
      date: '1405/09/15',
      partyId: 'sup-1',
      notes: 'خرید',
    });

    const { items, movements } = useWhs.getState();
    const dos = calcDaysOfSupply(items[0], movements, 14);
    expect(dos.avgDailyUse).toBe(10);
    expect(dos.daysLeft).toBe(5);
    expect(dos.status).toBe('soon');

    // هدف = 10 * (5 + 2) = 70؛ موجودی 50 → پیشنهاد 20 کیلو
    const reorder = calcReorderSuggestion(items[0], movements, 5, 2);
    expect(reorder.basis).toBe('consumption');
    expect(reorder.suggestedQty).toBe(20);
  });

  it('getEffectiveExpiry نزدیک‌ترین تاریخ انقضای بچ (FEFO) را برمی‌گرداند', () => {
    const id = useWhs.getState().addItem({
      name: 'واکسن نیوکاسل',
      category: 'vaccine',
      unit: 'vial',
      minStock: 10,
      currentStock: 20,
      lastPrice: 50_000,
      supplierId: '',
      expireDate: '1406/12/01',
      withdrawalDays: 0,
      storage: 'fridge',
      notes: '',
    });

    useWhs.getState().addMovement({
      itemId: id,
      type: 'in',
      quantity: 5,
      unitPrice: 50_000,
      reason: 'purchase',
      date: '1405/09/10',
      partyId: 'sup-1',
      expiryDate: '1405/10/01',
      notes: 'بچ نزدیک‌تر',
    });

    const { items, movements } = useWhs.getState();
    const exp = getEffectiveExpiry(items[0], movements);
    expect(exp.source).toBe('batch');
    expect(exp.nearestDate).toBe('1405/10/01');
  });

  it('رویدادهای whs:price:changed و whs:stock:critical با source: whs منتشر می‌شوند', () => {
    const priceEvents: any[] = [];
    const criticalEvents: any[] = [];
    const off1 = bus.on('whs:price:changed', (e) => priceEvents.push(e));
    const off2 = bus.on('whs:stock:critical', (e) => criticalEvents.push(e));

    const id = useWhs.getState().addItem({
      name: 'سویا',
      category: 'feed',
      unit: 'kg',
      minStock: 100,
      currentStock: 60,
      lastPrice: 30_000,
      supplierId: '',
      expireDate: '',
      withdrawalDays: null,
      storage: 'room',
      notes: '',
    });

    useWhs.getState().addMovement({
      itemId: id,
      type: 'in',
      quantity: 10,
      unitPrice: 35_000,
      reason: 'purchase',
      date: '1405/09/15',
      partyId: 'sup-1',
      notes: '',
    });

    useWhs.getState().addMovement({
      itemId: id,
      type: 'out',
      quantity: 70,
      unitPrice: 0,
      reason: 'consumption',
      date: '1405/09/16',
      partyId: '',
      notes: '',
    });

    off1();
    off2();

    expect(priceEvents).toHaveLength(1);
    expect(priceEvents[0].source).toBe('whs');
    expect(priceEvents[0].nextPrice).toBe(35_000);

    expect(criticalEvents).toHaveLength(1);
    expect(criticalEvents[0].source).toBe('whs');
    expect(criticalEvents[0].currentStock).toBe(0);

    const kpi = getWarehouseKpi(useWhs.getState().items, useWhs.getState().movements);
    expect(kpi.activeCount).toBe(1);
    expect(kpi.criticalStockCount).toBe(1);
    expect(kpi.integrityDriftCount).toBe(0);
  });
});
