import { describe, it, expect } from 'vitest';
import { ContractGuardError } from '../cor/context/contextResolver';
import {
  useWhs,
  preparePhase0MovementInput,
  recalculateWarehouseItemState,
  createStoreAtomicTransfer,
  migrateWhsItem,
} from '../mod/whs/store';

describe('whs Phase 0 & 1 — اتصال به استور اصلی whs', () => {
  it('حرکت را با قرارداد فاز ۰ آماده و مهاجرت می‌دهد و روی استور ثبت می‌کند', () => {
    const baseItem = migrateWhsItem(
      {
        id: 'wired-item-1',
        name: 'کنسانتره رشد',
        category: 'feed',
        unit: 'kg',
        minStock: 10,
        currentStock: 0,
        avgPrice: 0,
        lastPrice: 0,
        stockByLocation: {},
        createdAt: '2026-02-01T08:00:00.000Z',
      },
      {
        nowIso: '2026-02-01T08:00:00.000Z',
        context: {
          tenantId: 'farm-alpha',
          warehouseId: 'wh-main',
          actorId: 'op-1',
          deviceId: 'dev-alpha',
        },
      }
    );

    const prevItems = useWhs.getState().items;
    useWhs.setState({ items: [...prevItems, baseItem] });

    const prepared = preparePhase0MovementInput(
      {
        itemId: 'wired-item-1',
        type: 'in',
        quantity: 50,
        unitPrice: 22000,
        date: '1404/11/10',
        locationId: 'stock',
        reason: 'purchase',
      } as any,
      {
        tenantId: 'farm-alpha',
        warehouseId: 'wh-main',
        actorId: 'op-1',
        deviceId: 'dev-alpha',
      },
      '2026-02-01T09:00:00.000Z'
    );

    expect(prepared.tenantId).toBe('farm-alpha');
    expect(prepared.warehouseId).toBe('wh-main');
    expect(prepared.idempotencyKey).toContain('whs.movement:');
    expect(prepared.syncState).toBe('pending');

    const addedId = useWhs.getState().addMovement({
      itemId: prepared.itemId,
      type: prepared.type,
      quantity: prepared.quantity,
      unitPrice: prepared.unitPrice,
      date: prepared.date,
      locationId: prepared.locationId,
      reason: 'purchase',
      partyId: 'sup-1',
      supplierId: 'sup-1',
      refNo: 'REF-101',
    } as any);

    expect(addedId).toBeTruthy();

    const stateAfter = recalculateWarehouseItemState(
      baseItem,
      useWhs.getState().movements,
      'farm-alpha',
      'wh-main'
    );
    expect(stateAfter.total).toBe(50);
    expect(stateAfter.avgPrice).toBe(22000);
  });

  it('انتقال بین‌انبارهٔ اتمیک را می‌سازد و در صورت تکراری بودن انبار خطا می‌دهد', () => {
    const pair = createStoreAtomicTransfer({
      transferGroupId: 'grp-wire-1',
      sourceMovementId: 'src-wire-1',
      targetMovementId: 'dst-wire-1',
      itemId: 'wired-item-1',
      sourceWarehouseId: 'wh-main',
      targetWarehouseId: 'wh-cold',
      quantity: 20,
      unitPrice: 22000,
      occurredAt: '1404/11/12',
      context: {
        tenantId: 'farm-alpha',
        actorId: 'op-1',
        deviceId: 'dev-alpha',
      },
    });

    expect(pair.outLeg.transferGroupId).toBe('grp-wire-1');
    expect(pair.inLeg.transferGroupId).toBe('grp-wire-1');
    expect(pair.outLeg.quantity).toBe(-20);
    expect(pair.inLeg.quantity).toBe(20);

    expect(() =>
      createStoreAtomicTransfer({
        transferGroupId: 'grp-wire-bad',
        sourceMovementId: 'src-wire-2',
        targetMovementId: 'dst-wire-2',
        itemId: 'wired-item-1',
        sourceWarehouseId: 'wh-main',
        targetWarehouseId: 'wh-main',
        quantity: 20,
        unitPrice: 22000,
        occurredAt: '1404/11/12',
        context: {
          tenantId: 'farm-alpha',
          actorId: 'op-1',
          deviceId: 'dev-alpha',
        },
      })
    ).toThrow(ContractGuardError);
  });
});
