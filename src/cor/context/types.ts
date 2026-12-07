export type EntityId = string;
export type IsoDateTime = string;
export type JalaliOrIsoDate = string;

export type SyncState = 'pending' | 'synced' | 'conflict';

export interface ExecutionContext {
  tenantId: EntityId;
  warehouseId: EntityId;
  actorId: EntityId;
  deviceId: string;
  sessionId?: string;
}

export interface PartialExecutionContext {
  tenantId?: EntityId;
  warehouseId?: EntityId;
  actorId?: EntityId;
  deviceId?: string;
  sessionId?: string;
}

export interface TemporalStamp {
  occurredAt: JalaliOrIsoDate;
  recordedAt: IsoDateTime;
  updatedAt: IsoDateTime;
}

export interface ErrorTrace {
  code: string;
  scope: string;
  entityType?: 'item' | 'movement' | 'transfer' | 'stocktake';
  entityId?: EntityId;
  warehouseId?: EntityId;
  actorId?: EntityId;
  idempotencyKey?: string;
  details?: Record<string, unknown>;
}
