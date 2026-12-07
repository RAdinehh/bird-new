import type {
  EntityId,
  ExecutionContext,
  IsoDateTime,
} from '../../cor/context/types';
import {
  advanceSyncCursor,
  applyOutboxPushResult,
  reconcileRecordWithRemote,
  type ConflictStrategy,
  type DeltaPullBatch,
  type SyncConflictRecord,
  type SyncableLike,
} from '../../cor/sync/syncEngine';
import type { WhsOutboxMutation } from './phase2Outbox';

export interface WhsDeltaSyncResult<T extends SyncableLike> {
  nextCursor: string;
  mergedRecords: T[];
  conflicts: SyncConflictRecord<T>[];
}

export function mergeWhsDeltaBatch<T extends SyncableLike>(params: {
  entityType: 'item' | 'movement' | 'transfer' | 'stocktake';
  currentRecords: readonly T[];
  batch: DeltaPullBatch<T>;
  context: ExecutionContext;
  strategy?: ConflictStrategy;
  nowIso?: IsoDateTime;
}): WhsDeltaSyncResult<T> {
  const strategy = params.strategy ?? 'manual-review';
  const nowIso = params.nowIso ?? new Date().toISOString();

  const byId = new Map<EntityId, T>();
  for (const rec of params.currentRecords) {
    byId.set(rec.id, rec);
  }

  const conflicts: SyncConflictRecord<T>[] = [];

  for (const remoteRec of params.batch.upserts) {
    const localRec = byId.get(remoteRec.id);
    const reconciled = reconcileRecordWithRemote({
      entityType: params.entityType,
      localRecord: localRec,
      remoteRecord: remoteRec,
      context: params.context,
      strategy,
      nowIso,
    });
    byId.set(remoteRec.id, reconciled.record);
    if (reconciled.conflict) {
      conflicts.push(reconciled.conflict);
    }
  }

  const nextCursor = advanceSyncCursor(params.batch.nextCursor, params.batch.upserts);

  return {
    nextCursor,
    mergedRecords: Array.from(byId.values()),
    conflicts,
  };
}

export function settleWhsOutboxMutation(params: {
  queue: readonly WhsOutboxMutation[];
  idempotencyKey: string;
  accepted: boolean;
  conflictReason?: string;
  nowIso?: IsoDateTime;
}): WhsOutboxMutation[] {
  const nowIso = params.nowIso ?? new Date().toISOString();
  if (params.accepted) {
    return applyOutboxPushResult({
      queue: params.queue,
      idempotencyKey: params.idempotencyKey,
      outcome: { ok: true },
    });
  }

  return applyOutboxPushResult({
    queue: params.queue,
    idempotencyKey: params.idempotencyKey,
    outcome: {
      ok: false,
      kind: 'conflict',
      error: {
        code: 'WHS_SYNC_REJECTED_CONFLICT',
        scope: 'whs.phase3.settleOutbox',
        idempotencyKey: params.idempotencyKey,
        details: {
          reason: params.conflictReason || 'REMOTE_CONFLICT',
          settledAt: nowIso,
        },
      },
    },
  });
}
