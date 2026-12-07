import { describe, it, expect } from 'vitest';
import {
  buildWhsSyncStatusSummary,
  canPerformWhsUiAction,
  resolveActiveWarehouseForUi,
} from '../mod/whs/store';
import { enqueueWhsMovementToOutbox, type WhsOutboxMutation } from '../mod/whs/phase2Outbox';

describe('whs Phase 5 UI Bridge — انبار فعال، وضعیت همگام‌سازی و کنترل دسترسی در تب‌ها و فرم‌ها', () => {
  it('وضعیت همگام‌سازی و شمارش pending / conflict را برای انبار فعال محاسبه می‌کند', () => {
    const enq = enqueueWhsMovementToOutbox([], {
      mutationId: 'ui-m-1',
      movementId: 'm-ui-1',
      idempotencyKey: 'whs.movement:m-ui-1',
      occurredAt: '1404/11/20',
      createdAt: '2026-02-07T08:00:00.000Z',
      context: {
        tenantId: 'farm-1',
        warehouseId: 'wh-central',
        actorId: 'user-1',
        deviceId: 'dev-1',
      },
      payload: {
        movementId: 'm-ui-1',
        itemId: 'item-1',
        locationId: 'stock',
        type: 'in',
        quantity: 100,
        unitPrice: 12000,
        date: '1404/11/20',
      },
    });

    const queue: WhsOutboxMutation[] = enq.queue;
    const summary = buildWhsSyncStatusSummary({
      queue,
      cursor: '2026-02-07T07:50:00.000Z',
      context: {
        tenantId: 'farm-1',
        warehouseId: 'wh-central',
        actorId: 'user-1',
        deviceId: 'dev-1',
      },
    });

    expect(summary.pendingCount).toBe(1);
    expect(summary.conflictCount).toBe(0);
    expect(summary.hasConflicts).toBe(false);
    expect(summary.cacheKey).toContain('farm-1');
    expect(summary.cacheKey).toContain('wh-central');
  });

  it('انبار فعال را به محدودهٔ مجاز کاربر محدود می‌کند و دسترسی اکشن‌های فرم را می‌سنجد', () => {
    const resolved = resolveActiveWarehouseForUi({
      selectedWarehouseId: 'wh-restricted',
      availableWarehouses: [
        { id: 'wh-restricted', label: 'انبار قرنطینه' },
        { id: 'wh-hall-1', label: 'انبار سالن ۱' },
      ],
      accessContext: {
        tenantId: 'farm-1',
        warehouseId: 'wh-hall-1',
        actorId: 'op-1',
        deviceId: 'dev-1',
        role: 'operator',
        allowedWarehouseIds: ['wh-hall-1'],
      },
    });

    expect(resolved.activeWarehouseId).toBe('wh-hall-1');
    expect(resolved.allowedWarehouses).toHaveLength(1);

    const writeCheck = canPerformWhsUiAction('movement.write', {
      tenantId: 'farm-1',
      warehouseId: 'wh-hall-1',
      actorId: 'op-1',
      deviceId: 'dev-1',
      role: 'operator',
    });
    expect(writeCheck.allowed).toBe(true);

    const approveCheck = canPerformWhsUiAction('stocktake.approve', {
      tenantId: 'farm-1',
      warehouseId: 'wh-hall-1',
      actorId: 'op-1',
      deviceId: 'dev-1',
      role: 'operator',
    });
    expect(approveCheck.allowed).toBe(false);
    expect(approveCheck.code).toBe('PHASE4_PERMISSION_DENIED');
  });
});
