import { resolveExecutionContext } from '../../cor/context/contextResolver';
import type {
  EntityId,
  IsoDateTime,
  JalaliOrIsoDate,
  PartialExecutionContext,
  TemporalStamp,
} from '../../cor/context/types';
import {
  buildIdempotencyKey,
  normalizeSyncMeta,
} from '../../cor/sync/idempotency';
import type { SyncMeta } from '../../cor/sync/types';

export interface LegacyWhsItemLike extends Partial<SyncMeta>, Partial<TemporalStamp> {
  id: EntityId;
  tenantId?: EntityId;
  defaultWarehouseId?: EntityId;
  createdAt?: IsoDateTime;
  updatedAt?: IsoDateTime;
  createdBy?: EntityId;
  updatedBy?: EntityId;
  [key: string]: unknown;
}

export interface LegacyWhsMovementLike extends Partial<SyncMeta>, Partial<TemporalStamp> {
  id: EntityId;
  tenantId?: EntityId;
  warehouseId?: EntityId;
  locationId?: string;
  itemId: EntityId;
  date?: JalaliOrIsoDate;
  createdAt?: IsoDateTime;
  createdBy?: EntityId;
  deviceId?: string;
  [key: string]: unknown;
}

export interface MigratedWhsItem extends SyncMeta, TemporalStamp {
  id: EntityId;
  tenantId: EntityId;
  defaultWarehouseId: EntityId;
  createdAt: IsoDateTime;
  updatedAt: IsoDateTime;
  createdBy: EntityId;
  updatedBy: EntityId;
}

export interface MigratedWhsMovement extends SyncMeta, TemporalStamp {
  id: EntityId;
  tenantId: EntityId;
  warehouseId: EntityId;
  locationId: string;
  itemId: EntityId;
  date: JalaliOrIsoDate;
  createdAt: IsoDateTime;
  createdBy: EntityId;
  deviceId: string;
}

export interface WhsMigrationOptions {
  context?: PartialExecutionContext;
  nowIso?: IsoDateTime;
}

export function migrateWhsItem<T extends LegacyWhsItemLike>(
  raw: T,
  options: WhsMigrationOptions = {}
): T & MigratedWhsItem {
  const nowIso = options.nowIso ?? new Date().toISOString();
  const ctx = resolveExecutionContext({
    ...options.context,
    tenantId: raw.tenantId ?? options.context?.tenantId,
    warehouseId: raw.defaultWarehouseId ?? options.context?.warehouseId,
  });

  const createdAt = raw.createdAt || raw.recordedAt || nowIso;
  const updatedAt = raw.updatedAt || createdAt;
  const occurredAt = raw.occurredAt || createdAt;

  const syncMeta = normalizeSyncMeta(raw, {
    idempotencyKey: buildIdempotencyKey('whs.item', raw.id, 'legacy'),
    nowIso,
  });

  return {
    ...raw,
    id: raw.id,
    tenantId: ctx.tenantId,
    defaultWarehouseId: ctx.warehouseId,
    createdAt,
    recordedAt: raw.recordedAt || createdAt,
    updatedAt,
    occurredAt,
    createdBy: raw.createdBy || ctx.actorId,
    updatedBy: raw.updatedBy || raw.createdBy || ctx.actorId,
    ...syncMeta,
  };
}

export function migrateWhsMovement<T extends LegacyWhsMovementLike>(
  raw: T,
  options: WhsMigrationOptions = {}
): T & MigratedWhsMovement {
  const nowIso = options.nowIso ?? new Date().toISOString();
  const ctx = resolveExecutionContext({
    ...options.context,
    tenantId: raw.tenantId ?? options.context?.tenantId,
    warehouseId: raw.warehouseId ?? options.context?.warehouseId,
  });

  const createdAt = raw.createdAt || raw.recordedAt || nowIso;
  const updatedAt = raw.updatedAt || createdAt;
  const date = raw.date || raw.occurredAt || createdAt;
  const occurredAt = raw.occurredAt || date;

  const syncMeta = normalizeSyncMeta(raw, {
    idempotencyKey: buildIdempotencyKey('whs.movement', raw.id, 'legacy'),
    nowIso,
  });

  return {
    ...raw,
    id: raw.id,
    tenantId: ctx.tenantId,
    warehouseId: ctx.warehouseId,
    locationId: (raw.locationId && raw.locationId.trim()) || 'stock',
    itemId: raw.itemId,
    date,
    createdAt,
    recordedAt: raw.recordedAt || createdAt,
    updatedAt,
    occurredAt,
    createdBy: raw.createdBy || ctx.actorId,
    deviceId: raw.deviceId || ctx.deviceId,
    ...syncMeta,
  };
}
