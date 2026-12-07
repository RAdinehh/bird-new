import type {
  EntityId,
  ErrorTrace,
  ExecutionContext,
  IsoDateTime,
} from '../context/types';
import {
  enqueueOutboxMutation,
  markOutboxConflict,
  markOutboxSynced,
} from './outboxStore';
import type { OutboxMutation, SyncMeta } from './types';

export type ConflictStrategy = 'server-wins' | 'client-wins' | 'manual-review';

export interface SyncConflictRecord<TData = unknown> {
  id: EntityId;
  entityType: 'item' | 'movement' | 'transfer' | 'stocktake';
  entityId: EntityId;
  idempotencyKey: string;
  warehouseId?: EntityId;
  actorId?: EntityId;
  reason: string;
  detectedAt: IsoDateTime;
  resolved: boolean;
  resolution?: ConflictStrategy;
  localData: TData;
  remoteData: TData;
}

export interface DeltaPullBatch<TRecord> {
  nextCursor: string;
  upserts: readonly TRecord[];
}

export interface SyncableLike extends Partial<SyncMeta> {
  id: EntityId;
  tenantId?: EntityId;
  warehouseId?: EntityId;
  updatedAt?: IsoDateTime;
}

export function advanceSyncCursor(
  currentCursor: string,
  records: readonly SyncableLike[]
): string {
  let latest = currentCursor;
  for (const rec of records) {
    if (rec.updatedAt && rec.updatedAt.localeCompare(latest) > 0) {
      latest = rec.updatedAt;
    }
  }
  return latest;
}

export function reconcileRecordWithRemote<T extends SyncableLike>(params: {
  entityType: 'item' | 'movement' | 'transfer' | 'stocktake';
  localRecord: T | undefined;
  remoteRecord: T;
  context: ExecutionContext;
  strategy: ConflictStrategy;
  nowIso: IsoDateTime;
}): {
  record: T;
  conflict?: SyncConflictRecord<T>;
} {
  const { entityType, localRecord, remoteRecord, context, strategy, nowIso } = params;

  if (!localRecord) {
    return { record: remoteRecord };
  }

  // احترام به حذف نرم (Tombstone): اگر یکی حذف نرم شده و دیگری نسخهٔ متفاوت دارد
  if (localRecord.isDeleted && !remoteRecord.isDeleted) {
    const localVer = localRecord.version ?? 1;
    const remoteVer = remoteRecord.serverVersion ?? remoteRecord.version ?? 1;
    if (strategy === 'server-wins' && remoteVer > localVer) {
      return { record: remoteRecord };
    }
    if (strategy === 'manual-review') {
      return {
        record: localRecord,
        conflict: {
          id: `conf-${remoteRecord.id}-${nowIso}`,
          entityType,
          entityId: remoteRecord.id,
          idempotencyKey: remoteRecord.idempotencyKey || localRecord.idempotencyKey || remoteRecord.id,
          warehouseId: remoteRecord.warehouseId ?? localRecord.warehouseId ?? context.warehouseId,
          actorId: context.actorId,
          reason: 'TOMBSTONE_VS_ACTIVE_REMOTE',
          detectedAt: nowIso,
          resolved: false,
          localData: localRecord,
          remoteData: remoteRecord,
        },
      };
    }
    return { record: localRecord };
  }

  const localDirty = localRecord.syncState === 'pending' || localRecord.syncState === 'conflict';
  const remoteVer = remoteRecord.serverVersion ?? remoteRecord.version ?? 1;
  const syncedVer = localRecord.serverVersion ?? 0;

  if (!localDirty) {
    return { record: remoteRecord };
  }

  // تغییر محلی هم‌زمان با تغییر جدیدتر در سرور
  if (remoteVer > syncedVer && localRecord.updatedAt !== remoteRecord.updatedAt) {
    if (strategy === 'server-wins') {
      return { record: remoteRecord };
    }
    if (strategy === 'client-wins') {
      return { record: localRecord };
    }

    const conflict: SyncConflictRecord<T> = {
      id: `conf-${remoteRecord.id}-${nowIso}`,
      entityType,
      entityId: remoteRecord.id,
      idempotencyKey: remoteRecord.idempotencyKey || localRecord.idempotencyKey || remoteRecord.id,
      warehouseId: remoteRecord.warehouseId ?? localRecord.warehouseId ?? context.warehouseId,
      actorId: context.actorId,
      reason: 'CONCURRENT_MODIFICATION',
      detectedAt: nowIso,
      resolved: false,
      localData: localRecord,
      remoteData: remoteRecord,
    };

    return {
      record: {
        ...localRecord,
        syncState: 'conflict',
        conflictReason: conflict.reason,
      },
      conflict,
    };
  }

  return { record: localRecord };
}

export function applyOutboxPushResult<TPayload>(params: {
  queue: readonly OutboxMutation<TPayload>[];
  idempotencyKey: string;
  outcome:
    | { ok: true }
    | { ok: false; kind: 'conflict'; error: ErrorTrace }
    | { ok: false; kind: 'retry'; error: ErrorTrace };
}): OutboxMutation<TPayload>[] {
  const { queue, idempotencyKey, outcome } = params;
  if (outcome.ok) {
    return markOutboxSynced(queue, idempotencyKey);
  }
  if (outcome.kind === 'conflict') {
    return markOutboxConflict(queue, idempotencyKey, outcome.error);
  }
  return queue.map((item) =>
    item.idempotencyKey === idempotencyKey
      ? { ...item, retryCount: item.retryCount + 1, lastError: outcome.error }
      : item
  );
}

export { enqueueOutboxMutation };
