import { describe, it, expect } from 'vitest';
import { ContractGuardError } from '../cor/context/contextResolver';
import {
  migrateWhsItem,
  migrateWhsMovement,
} from '../mod/whs/phase0Migration';
import { assertPhase0RecordContract } from '../mod/whs/phase0Guards';

describe('whs Phase 0 — امن‌سازی مهاجرت و گاردهای قرارداد', () => {
  it('مهاجرت رکوردهای قدیمی Item و Movement را به‌صورت idempotent انجام می‌دهد', () => {
    const legacyItem = {
      id: 'item-100',
      name: 'ذرت دامی',
      createdAt: '2026-01-10T08:00:00.000Z',
    };

    const legacyMove = {
      id: 'mov-200',
      itemId: 'item-100',
      type: 'in',
      quantity: 250,
      unitPrice: 18000,
      date: '1404/10/20',
      createdAt: '2026-01-10T09:00:00.000Z',
    };

    const opts = {
      nowIso: '2026-12-07T00:00:00.000Z',
      context: {
        tenantId: 'farm-1',
        warehouseId: 'wh-central',
        actorId: 'user-7',
        deviceId: 'android-99',
      },
    };

    const firstItem = migrateWhsItem(legacyItem, opts);
    const secondItem = migrateWhsItem(firstItem, opts);

    expect(firstItem.tenantId).toBe('farm-1');
    expect(firstItem.defaultWarehouseId).toBe('wh-central');
    expect(firstItem.idempotencyKey).toBe('whs.item:item-100:legacy');
    expect(firstItem.syncState).toBe('pending');
    expect(firstItem.version).toBe(1);
    expect(firstItem.isDeleted).toBe(false);
    expect(secondItem).toEqual(firstItem);

    const firstMove = migrateWhsMovement(legacyMove, opts);
    const secondMove = migrateWhsMovement(firstMove, opts);

    expect(firstMove.warehouseId).toBe('wh-central');
    expect(firstMove.locationId).toBe('stock');
    expect(firstMove.actorId ?? firstMove.createdBy).toBe('user-7');
    expect(firstMove.deviceId).toBe('android-99');
    expect(firstMove.idempotencyKey).toBe('whs.movement:mov-200:legacy');
    expect(secondMove).toEqual(firstMove);
  });

  it('در صورت ناقص بودن بافت یا idempotencyKey، ContractGuardError با ErrorTrace پرتاب می‌کند', () => {
    expect(() =>
      assertPhase0RecordContract(
        {
          entityType: 'movement',
          entityId: 'mov-300',
          idempotencyKey: 'key-300',
          context: {
            tenantId: 'farm-1',
            warehouseId: '',
            actorId: 'user-7',
            deviceId: 'dev-1',
          },
        },
        'whs.addMovement'
      )
    ).toThrow(ContractGuardError);

    try {
      assertPhase0RecordContract(
        {
          entityType: 'item',
          entityId: 'item-301',
          idempotencyKey: '   ',
          context: {
            tenantId: 'farm-1',
            warehouseId: 'wh-1',
            actorId: 'user-7',
            deviceId: 'dev-1',
          },
        },
        'whs.addItem'
      );
      expect.unreachable();
    } catch (err) {
      expect(err).toBeInstanceOf(ContractGuardError);
      const guarded = err as ContractGuardError;
      expect(guarded.trace.code).toBe('PHASE0_MISSING_IDEMPOTENCY_KEY');
      expect(guarded.trace.scope).toBe('whs.addItem');
      expect(guarded.trace.entityId).toBe('item-301');
      expect(guarded.trace.warehouseId).toBe('wh-1');
    }
  });
});
