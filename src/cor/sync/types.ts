import type {
  EntityId,
  ErrorTrace,
  ExecutionContext,
  IsoDateTime,
  JalaliOrIsoDate,
  SyncState,
} from '../context/types';

export interface SoftDeleteMeta {
  isDeleted: boolean;
  deletedAt?: IsoDateTime;
  deletedBy?: EntityId;
}

export interface SyncMeta extends SoftDeleteMeta {
  idempotencyKey: string;
  syncState: SyncState;
  version: number;
  serverVersion?: number;
  lastSyncedAt?: IsoDateTime;
  conflictReason?: string;
}

export interface OutboxMutation<TPayload = unknown> {
  id: EntityId;
  idempotencyKey: string;
  module: string;
  action: string;
  context: ExecutionContext;
  occurredAt: JalaliOrIsoDate;
  createdAt: IsoDateTime;
  syncState: SyncState;
  retryCount: number;
  lastError?: ErrorTrace;
  payload: TPayload;
}
