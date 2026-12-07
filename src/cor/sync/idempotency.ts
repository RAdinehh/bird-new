import type { EntityId, IsoDateTime, SyncState } from '../context/types';
import type { SyncMeta } from './types';

const VALID_SYNC_STATES: ReadonlySet<SyncState> = new Set([
  'pending',
  'synced',
  'conflict',
]);

export function buildIdempotencyKey(
  scope: string,
  entityId: EntityId,
  salt?: string
): string {
  const cleanScope = scope.trim() || 'record';
  const cleanId = entityId.trim() || 'unknown';
  return salt ? `${cleanScope}:${cleanId}:${salt}` : `${cleanScope}:${cleanId}`;
}

export function normalizeSyncMeta(
  existing: Partial<SyncMeta> | undefined,
  defaults: { idempotencyKey: string; nowIso: IsoDateTime }
): SyncMeta {
  const existingKey =
    typeof existing?.idempotencyKey === 'string' && existing.idempotencyKey.trim().length > 0
      ? existing.idempotencyKey.trim()
      : defaults.idempotencyKey;

  const rawState = existing?.syncState;
  const syncState: SyncState =
    rawState && VALID_SYNC_STATES.has(rawState) ? rawState : 'pending';

  const version =
    typeof existing?.version === 'number' && Number.isFinite(existing.version) && existing.version >= 1
      ? Math.floor(existing.version)
      : 1;

  const isDeleted = Boolean(existing?.isDeleted);

  return {
    idempotencyKey: existingKey,
    syncState,
    version,
    ...(typeof existing?.serverVersion === 'number' ? { serverVersion: existing.serverVersion } : {}),
    ...(existing?.lastSyncedAt ? { lastSyncedAt: existing.lastSyncedAt } : {}),
    ...(existing?.conflictReason ? { conflictReason: existing.conflictReason } : {}),
    isDeleted,
    ...(isDeleted && existing?.deletedAt ? { deletedAt: existing.deletedAt } : {}),
    ...(isDeleted && existing?.deletedBy ? { deletedBy: existing.deletedBy } : {}),
  };
}
