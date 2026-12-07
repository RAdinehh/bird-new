import { describe, it, expect } from 'vitest';
import { ContractGuardError } from '../cor/context/contextResolver';
import {
  calcWarehouseStockByLocation,
  calcWarehouseWeightedAvgPrice,
  createAtomicTransferPair,
  type ScopedMovementLike,
} from '../mod/whs/phase1Engine';

describe('whs Phase 1 — محاسبات چندانباره، بازمحاسبهٔ زمانی و انتقال اتمیک', () => {
  it('موجودی و میانگین موزون را به تفکیک انبار و با ترتیب زمانی واقعی (شامل حرکت تاریخ‌گذشته) محاسبه می‌کند', () => {
    const item = {
      id: 'feed-1',
      tenantId: 'farm-1',
      initialStock: 0,
      initialPrice: 0,
      lastPrice: 0,
    };

    // ثبت خارج از ترتیب زمانی: روز ۲۰، سپس روز ۲۵، سپس خرید با تاریخ گذشتهٔ روز ۱۰
    const movements: ScopedMovementLike[] = [
      {
        id: 'm-day20',
        tenantId: 'farm-1',
        warehouseId: 'wh-a',
        locationId: 'stock',
        itemId: 'feed-1',
        type: 'in',
        quantity: 100,
        unitPrice: 20000,
        occurredAt: '1404/10/20',
        createdAt: '2026-01-10T10:00:00.000Z',
        isDeleted: false,
      },
      {
        id: 'm-day25',
        tenantId: 'farm-1',
        warehouseId: 'wh-a',
        locationId: 'stock',
        itemId: 'feed-1',
        type: 'out',
        quantity: 50,
        occurredAt: '1404/10/25',
        createdAt: '2026-01-10T11:00:00.000Z',
        isDeleted: false,
      },
      {
        id: 'm-day10-backdated',
        tenantId: 'farm-1',
        warehouseId: 'wh-a',
        locationId: 'stock',
        itemId: 'feed-1',
        type: 'in',
        quantity: 100,
        unitPrice: 10000,
        occurredAt: '1404/10/10',
        createdAt: '2026-01-10T12:00:00.000Z',
        isDeleted: false,
      },
      // حرکت در انبار دیگر نباید روی wh-a اثر بگذارد
      {
        id: 'm-whb',
        tenantId: 'farm-1',
        warehouseId: 'wh-b',
        locationId: 'cold-1',
        itemId: 'feed-1',
        type: 'in',
        quantity: 999,
        unitPrice: 50000,
        occurredAt: '1404/10/11',
        createdAt: '2026-01-10T12:05:00.000Z',
        isDeleted: false,
      },
    ];

    const stockA = calcWarehouseStockByLocation(item, movements, {
      tenantId: 'farm-1',
      warehouseId: 'wh-a',
      itemId: 'feed-1',
    });
    const avgA = calcWarehouseWeightedAvgPrice(item, movements, {
      tenantId: 'farm-1',
      warehouseId: 'wh-a',
      itemId: 'feed-1',
    });

    expect(stockA.total).toBe(150);
    expect(stockA.byLoc.stock).toBe(150);
    expect(avgA.avg).toBe(15000);
    expect(avgA.stock).toBe(150);
  });

  it('انتقال بین‌انبارهٔ اتمیک را با transferGroupId مشترک می‌سازد و انبار نامعتبر را رد می‌کند', () => {
    const pair = createAtomicTransferPair({
      transferGroupId: 'tr-grp-1',
      sourceMovementId: 'tr-out-1',
      targetMovementId: 'tr-in-1',
      itemId: 'med-1',
      sourceWarehouseId: 'wh-central',
      targetWarehouseId: 'wh-hall-2',
      sourceLocationId: 'shelf-a',
      targetLocationId: 'cold-1',
      quantity: 40,
      unitPrice: 12500,
      occurredAt: '1404/10/22',
      recordedAt: '2026-01-11T08:30:00.000Z',
      context: {
        tenantId: 'farm-1',
        actorId: 'user-3',
        deviceId: 'tab-1',
      },
    });

    expect(pair.outLeg.warehouseId).toBe('wh-central');
    expect(pair.outLeg.counterpartyWarehouseId).toBe('wh-hall-2');
    expect(pair.outLeg.quantity).toBe(-40);
    expect(pair.outLeg.transferGroupId).toBe('tr-grp-1');
    expect(pair.outLeg.idempotencyKey).toBe('whs.transfer.out:tr-grp-1:tr-out-1');

    expect(pair.inLeg.warehouseId).toBe('wh-hall-2');
    expect(pair.inLeg.counterpartyWarehouseId).toBe('wh-central');
    expect(pair.inLeg.quantity).toBe(40);
    expect(pair.inLeg.transferGroupId).toBe('tr-grp-1');
    expect(pair.inLeg.idempotencyKey).toBe('whs.transfer.in:tr-grp-1:tr-in-1');

    expect(() =>
      createAtomicTransferPair({
        transferGroupId: 'tr-grp-bad',
        sourceMovementId: 'tr-out-2',
        targetMovementId: 'tr-in-2',
        itemId: 'med-1',
        sourceWarehouseId: 'wh-same',
        targetWarehouseId: 'wh-same',
        quantity: 10,
        unitPrice: 5000,
        occurredAt: '1404/10/22',
        recordedAt: '2026-01-11T08:30:00.000Z',
        context: {
          tenantId: 'farm-1',
          actorId: 'user-3',
          deviceId: 'tab-1',
        },
      })
    ).toThrow(ContractGuardError);
  });
});
