import { describe, it, expect, beforeEach } from 'vitest';
import { useWhs, getStockAt, recalcStockByLocation, checkIntegrity } from '../mod/whs/store';
import { getEffectiveExpiry } from '../mod/whs/analytics';
import { useEgg } from '../mod/egg/store';
import { bus } from '../cor/events';
import { registerEggWhsHandlers } from '../mod/whs/handlers';

describe('whs Phase 5.2 — regression edge cases', () => {
  beforeEach(() => {
    bus.reset();
    useWhs.setState({ items: [], movements: [] });
    useEgg.setState({ productions: [], sales: [] });
  });

  it('حرکت با تاریخ گذشته (Backdated) موجودی و میانگین موزون را به‌درستی بازمحاسبه می‌کند', () => {
    const itemId = useWhs.getState().addItem({
      name: 'ذرت برزیلی',
      category: 'feed',
      unit: 'kg',
      minStock: 100,
      currentStock: 0,
      lastPrice: 0,
    });

    // خرید جدیدتر (روز ۲۰)
    useWhs.getState().addMovement({
      itemId,
      type: 'in',
      reason: 'purchase',
      partyId: 'sup-1',
      quantity: 100,
      unitPrice: 20000,
      date: '1405/08/20',
    });

    // مصرف (روز ۲۵)
    useWhs.getState().addMovement({
      itemId,
      type: 'out',
      reason: 'consumption',
      quantity: 50,
      unitPrice: 0,
      date: '1405/08/25',
    });

    // خرید با تاریخ گذشته (روز ۱۰) با قیمت پایین‌تر
    useWhs.getState().addMovement({
      itemId,
      type: 'in',
      reason: 'purchase',
      partyId: 'sup-1',
      quantity: 100,
      unitPrice: 10000,
      date: '1405/08/10',
    });

    const item = useWhs.getState().items.find((i) => i.id === itemId)!;
    expect(item.currentStock).toBe(150);
    // روز ۱۰: ۱۰۰ @ ۱۰,۰۰۰ | روز ۲۰: +۱۰۰ @ ۲۰,۰۰۰ => میانگین ۱۵,۰۰۰ | روز ۲۵: -۵۰ => میانگین ثابت ۱۵,۰۰۰
    expect(item.avgPrice).toBe(15000);
    expect(checkIntegrity(useWhs.getState().items, useWhs.getState().movements)).toHaveLength(0);
  });

  it('تغییر نام کالای تخم‌مرغ باعث ساخت کالای تکراری در تولید بعدی نمی‌شود', async () => {
    registerEggWhsHandlers();

    await bus.emit('egg:production:created', {
      prodId: 'p-1',
      production: { id: 'p-1', date: '1405/08/01', flockId: 'f-1', eatingCount: 100, fertileCount: 0, brokenCount: 0 },
    }, { source: 'test' });

    const firstEgg = useWhs.getState().items.find((i) => i.category === 'egg')!;
    expect(firstEgg).toBeDefined();

    // تغییر نام کالا توسط کاربر
    useWhs.getState().updateItem(firstEgg.id, { name: 'تخم مرغ رسمی درجه یک' });

    await bus.emit('egg:production:created', {
      prodId: 'p-2',
      production: { id: 'p-2', date: '1405/08/02', flockId: 'f-1', eatingCount: 50, fertileCount: 0, brokenCount: 0 },
    }, { source: 'test' });

    const eggItems = useWhs.getState().items.filter((i) => i.category === 'egg');
    expect(eggItems).toHaveLength(1);
    expect(eggItems[0].currentStock).toBe(150);
  });

  it('تعدیل انبارگردانی (adjustStockTo) سند adjust می‌سازد و موجودی را دقیقاً روی عدد شمارش قفل می‌کند', () => {
    const itemId = useWhs.getState().addItem({
      name: 'کنجاله سویا',
      category: 'feed',
      unit: 'kg',
      minStock: 50,
      currentStock: 0,
      lastPrice: 0,
    });

    useWhs.getState().addMovement({
      itemId,
      type: 'in',
      reason: 'purchase',
      partyId: 'sup-1',
      quantity: 200,
      unitPrice: 30000,
      date: '1405/08/01',
    });

    const adjId = useWhs.getState().adjustStockTo(itemId, 185, { date: '1405/08/05', notes: 'شمارش دوره‌ای' });
    const adjMove = useWhs.getState().movements.find((m) => m.id === adjId)!;
    const item = useWhs.getState().items.find((i) => i.id === itemId)!;

    expect(adjMove.type).toBe('adjust');
    expect(adjMove.reason).toBe('adjustment');
    expect(item.currentStock).toBe(185);
  });

  it('تفکیک موجودی بر اساس موقعیت (locationId) بدون تداخل محاسبه می‌شود', () => {
    const itemId = useWhs.getState().addItem({
      name: 'واکسن نیوکاسل',
      category: 'vaccine',
      unit: 'ml',
      minStock: 100,
      currentStock: 0,
      lastPrice: 0,
    });

    useWhs.getState().addMovement({
      itemId,
      type: 'in',
      reason: 'purchase',
      partyId: 'sup-1',
      quantity: 500,
      unitPrice: 1000,
      date: '1405/08/01',
      locationId: 'fridge-1',
    });

    useWhs.getState().addMovement({
      itemId,
      type: 'in',
      reason: 'purchase',
      partyId: 'sup-1',
      quantity: 300,
      unitPrice: 1000,
      date: '1405/08/02',
      locationId: 'fridge-2',
    });

    useWhs.getState().addMovement({
      itemId,
      type: 'out',
      reason: 'consumption',
      quantity: 200,
      unitPrice: 0,
      date: '1405/08/03',
      locationId: 'fridge-1',
    });

    const item = useWhs.getState().items.find((i) => i.id === itemId)!;
    const byLoc = recalcStockByLocation(item, useWhs.getState().movements);

    expect(byLoc.total).toBe(600);
    expect(getStockAt(item, 'fridge-1')).toBe(300);
    expect(getStockAt(item, 'fridge-2')).toBe(300);
  });

  it('موتور FEFO نزدیک‌ترین تاریخ انقضای بچ فعال را گزارش می‌دهد', () => {
    const itemId = useWhs.getState().addItem({
      name: 'آنتی‌بیوتیک محلول',
      category: 'medicine',
      unit: 'ml',
      minStock: 50,
      currentStock: 0,
      lastPrice: 0,
    });

    useWhs.getState().addMovement({
      itemId,
      type: 'in',
      reason: 'purchase',
      partyId: 'sup-1',
      quantity: 100,
      unitPrice: 5000,
      date: '1405/08/01',
      expiryDate: '1406/02/01',
    });

    useWhs.getState().addMovement({
      itemId,
      type: 'in',
      reason: 'purchase',
      partyId: 'sup-1',
      quantity: 100,
      unitPrice: 5000,
      date: '1405/08/02',
      expiryDate: '1405/10/15',
    });

    const item = useWhs.getState().items.find((i) => i.id === itemId)!;
    const eff = getEffectiveExpiry(item, useWhs.getState().movements);

    expect(eff.source).toBe('batch');
    expect(eff.nearestDate).toBe('1405/10/15');
  });
});
