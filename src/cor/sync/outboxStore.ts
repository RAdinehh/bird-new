import type {
  EntityId,
  ErrorTrace,
  ExecutionContext,
  IsoDateTime,
  JalaliOrIsoDate,
  SyncState,
} from '../context/types';
import type { OutboxMutation } from './types';

export interface EnqueueMutationInput<TPayload = unknown> {
  id: EntityId;
  idempotencyKey: string;
  module: string;
  action: string;
  context: ExecutionContext;
  occurredAt: JalaliOrIsoDate;
  createdAt?: IsoDateTime;
  payload: TPayload;
}

export interface OutboxScopeFilter {
  tenantId?: EntityId;
  warehouseId?: EntityId;
  module?: string;
  syncState?: SyncState;
}

export function enqueueOutboxMutation<TPayload>(
  queue: readonly OutboxMutation<TPayload>[],
  input: EnqueueMutationInput<TPayload>
): { queue: OutboxMutation<TPayload>[]; entry: OutboxMutation<TPayload>; deduplicated: boolean } {
  const cleanKey = input.idempotencyKey.trim();
  const existing = queue.find((m) => m.idempotencyKey === cleanKey);
  if (existing) {
    return {
      queue: [...queue],
      entry: existing,
      deduplicated: true,
    };
  }

  const createdAt = input.createdAt ?? new Date().toISOString();
  const entry: OutboxMutation<TPayload> = {
    id: input.id,
    idempotencyKey: cleanKey,
    module: input.module,
    action: input.action,
    context: { ...input.context },
    occurredAt: input.occurredAt,
    createdAt,
    syncState: 'pending',
    retryCount: 0,
    payload: input.payload,
  };

  return {
    queue: [...queue, entry],
    entry,
    deduplicated: false,
  };
}

export function incrementOutboxRetry<TPayload>(
  queue: readonly OutboxMutation<TPayload>[],
  idempotencyKey: string,
  error?: ErrorTrace
): OutboxMutation<TPayload>[] {
  return queue.map((item) => {
    if (item.idempotencyKey !== idempotencyKey) return item;
    return {
      ...item,
      retryCount: item.retryCount + 1,
      ...(error ? { lastError: error } : {}),
    };
  });
}

export function markOutboxSynced<TPayload>(
  queue: readonly OutboxMutation<TPayload>[],
  idempotencyKey: string
): OutboxMutation<TPayload>[] {
  return queue.map((item) => {
    if (item.idempotencyKey !== idempotencyKey) return item;
    const next: OutboxMutation<TPayload> = {
      ...item,
      syncState: 'synced',
    };
    delete next.lastError;
    return next;
  });
}

export function markOutboxConflict<TPayload>(
  queue: readonly OutboxMutation<TPayload>[],
  idempotencyKey: string,
  error: ErrorTrace
): OutboxMutation<TPayload>[] {
  return queue.map((item) => {
    if (item.idempotencyKey !== idempotencyKey) return item;
    return {
      ...item,
      syncState: 'conflict',
      retryCount: item.retryCount + 1,
      lastError: error,
    };
  });
}

export function filterOutboxMutations<TPayload>(
  queue: readonly OutboxMutation<TPayload>[],
  filter: OutboxScopeFilter
): OutboxMutation<TPayload>[] {
  return queue.filter((item) => {
    if (filter.tenantId && item.context.tenantId !== filter.tenantId) return false;
    if (filter.warehouseId && item.context.warehouseId !== filter.warehouseId) return false;
    if (filter.module && item.module !== filter.module) return false;
    if (filter.syncState && item.syncState !== filter.syncState) return false;
    return true;
  });
}
