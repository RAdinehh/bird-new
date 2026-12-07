import { describe, it, expect } from 'vitest';
import {
  mergeWhsDeltaBatch,
  settleWhsOutboxMutation,
} from '../mod/whs/phase3Sync';
import { enqueueWhsMovementToOutbox, type WhsOutboxMutation } from '../mod/whs/phase2Outbox';

describe('whs Phase 3 — همگام‌سازی تدریجی و حل تعارض هوشمند', () => {
  it('تغییرات هم‌زمان در کلاینت و سرور را با manual-review در وضعیت conflict قرار می‌دهد و cursor را جلو می‌برد', () => {
    const ctx = {
      tenantId: 'farm-1',
      warehouseId: 'wh-central',
      actorId: 'user-1',
      deviceId: 'dev-1',
    };

    const localItems = [
      {
        id: 'item-1',
        name: 'ذرت محلی (ویرایش آفلاین)',
        version: 2,
        serverVersion: 1,
        syncState: 'pending' as const,
        updatedAt: '2026-02-06T09:00:00.000Z',
        isDeleted: false,
      },
    ];

    const res = mergeWhsDeltaBatch({
      entityType: 'item',
      currentRecords: localItems,
      context: ctx,
      strategy: 'manual-review',
      nowIso: '2026-02-06T10:00:00.000Z',
      batch: {
        nextCursor: '2026-02-06T08:00:00.000Z',
        upserts: [
          {
            id: 'item-1',
            name: 'ذرت وارداتی (تغییر سرور)',
            version: 2,
            serverVersion: 2,
            syncState: 'synced' as const,
            updatedAt: '2026-02-06T09:30:00.000Z',
            isDeleted: false,
          },
        ],
      },
    });

    expect(res.nextCursor).toBe('2026-02-06T09:30:00.000Z');
    expect(res.conflicts).toHaveLength(1);
    expect(res.conflicts[0].reason).toBe('CONCURRENT_MODIFICATION');
    expect(res.mergedRecords[0].syncState).toBe('conflict');
  });

  it('وضعیت آیتم‌های صف را پس از همگام‌سازی به synced یا conflict منتقل می‌کند', () => {
    const enqueued = enqueueWhsMovementToOutbox([], {
      mutationId: 'm-sync-1',
      movementId: 'mov-sync-1',
      idempotencyKey: 'whs.movement:mov-sync-1',
      occurredAt: '1404/11/18',
      createdAt: '2026-02-06T11:00:00.000Z',
      context: {
        tenantId: 'farm-1',
        warehouseId: 'wh-central',
        actorId: 'user-1',
        deviceId: 'dev-1',
      },
      payload: {
        movementId: 'mov-sync-1',
        itemId: 'item-1',
        locationId: 'stock',
        type: 'in',
        quantity: 20,
        unitPrice: 15000,
        date: '1404/11/18',
      },
    });

    const q1: WhsOutboxMutation[] = settleWhsOutboxMutation({
      queue: enqueued.queue,
      idempotencyKey: 'whs.movement:mov-sync-1',
      accepted: true,
    });
    expect(q1[0].syncState).toBe('synced');

    const q2 = settleWhsOutboxMutation({
      queue: enqueued.queue,
      idempotencyKey: 'whs.movement:mov-sync-1',
      accepted: false,
      conflictReason: 'STALE_SERVER_VERSION',
    });
    expect(q2[0].syncState).toBe('conflict');
  });
});
