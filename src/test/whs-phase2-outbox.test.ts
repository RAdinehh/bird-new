import { describe, it, expect } from 'vitest';
import {
  filterOutboxMutations,
  markOutboxConflict,
  markOutboxSynced,
} from '../cor/sync/outboxStore';
import {
  enqueueWhsMovementToOutbox,
  enqueueWhsTransferToOutbox,
  type WhsOutboxMutation,
} from '../mod/whs/phase2Outbox';

describe('whs Phase 2 — صف عملیات آفلاین پایدار با idempotencyKey', () => {
  it('از ثبت آیتم تکراری با idempotencyKey یکسان جلوگیری می‌کند و وضعیت همگام‌سازی را به‌روز می‌کند', () => {
    let queue: WhsOutboxMutation[] = [];

    const first = enqueueWhsMovementToOutbox(queue, {
      mutationId: 'mut-1',
      movementId: 'mov-1',
      idempotencyKey: 'whs.movement:mov-1',
      occurredAt: '1404/11/15',
      createdAt: '2026-02-04T10:00:00.000Z',
      context: {
        tenantId: 'farm-1',
        warehouseId: 'wh-central',
        actorId: 'user-1',
        deviceId: 'dev-1',
      },
      payload: {
        movementId: 'mov-1',
        itemId: 'item-corn',
        locationId: 'stock',
        type: 'in',
        quantity: 300,
        unitPrice: 19000,
        date: '1404/11/15',
      },
    });

    queue = first.queue;
    expect(first.deduplicated).toBe(false);
    expect(queue).toHaveLength(1);
    expect(queue[0].syncState).toBe('pending');

    // تلاش مجدد پس از قطعی شبکه با همان idempotencyKey
    const retry = enqueueWhsMovementToOutbox(queue, {
      mutationId: 'mut-1-retry',
      movementId: 'mov-1',
      idempotencyKey: 'whs.movement:mov-1',
      occurredAt: '1404/11/15',
      createdAt: '2026-02-04T10:01:00.000Z',
      context: {
        tenantId: 'farm-1',
        warehouseId: 'wh-central',
        actorId: 'user-1',
        deviceId: 'dev-1',
      },
      payload: {
        movementId: 'mov-1',
        itemId: 'item-corn',
        locationId: 'stock',
        type: 'in',
        quantity: 300,
        unitPrice: 19000,
        date: '1404/11/15',
      },
    });

    queue = retry.queue;
    expect(retry.deduplicated).toBe(true);
    expect(queue).toHaveLength(1);

    queue = markOutboxSynced(queue, 'whs.movement:mov-1');
    expect(queue[0].syncState).toBe('synced');
  });

  it('انتقال بین‌انباره را به دو عملیات صف در دو انبار تفکیک می‌کند و خطای تعارض را ثبت می‌کند', () => {
    const res = enqueueWhsTransferToOutbox([], {
      transferGroupId: 'grp-90',
      sourceMovementId: 'src-90',
      targetMovementId: 'dst-90',
      itemId: 'item-vit',
      sourceWarehouseId: 'wh-central',
      targetWarehouseId: 'wh-barn-3',
      quantity: 15,
      unitPrice: 45000,
      occurredAt: '1404/11/16',
      recordedAt: '2026-02-05T07:30:00.000Z',
      context: {
        tenantId: 'farm-1',
        actorId: 'user-2',
        deviceId: 'dev-2',
      },
    });

    expect(res.queue).toHaveLength(2);
    expect(res.outEntry.context.warehouseId).toBe('wh-central');
    expect(res.inEntry.context.warehouseId).toBe('wh-barn-3');

    const barnOnly = filterOutboxMutations(res.queue, {
      tenantId: 'farm-1',
      warehouseId: 'wh-barn-3',
      syncState: 'pending',
    });
    expect(barnOnly).toHaveLength(1);
    expect(barnOnly[0].action).toBe('transfer.in');

    const conflicted = markOutboxConflict(res.queue, res.inEntry.idempotencyKey, {
      code: 'SYNC_VERSION_CONFLICT',
      scope: 'whs.sync.push',
      entityType: 'transfer',
      entityId: 'dst-90',
      warehouseId: 'wh-barn-3',
    });
    const dstItem = conflicted.find((x) => x.idempotencyKey === res.inEntry.idempotencyKey);
    expect(dstItem?.syncState).toBe('conflict');
    expect(dstItem?.lastError?.code).toBe('SYNC_VERSION_CONFLICT');
  });
});
