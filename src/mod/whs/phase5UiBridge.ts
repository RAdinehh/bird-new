import {
  ContractGuardError,
  resolveExecutionContext,
} from '../../cor/context/contextResolver';
import type {
  AccessPolicyContext,
  AccessRole,
  WhsPermission,
} from '../../cor/context/accessControl';
import type { EntityId, PartialExecutionContext } from '../../cor/context/types';
import { filterOutboxMutations } from '../../cor/sync/outboxStore';
import {
  assertWhsActionPermission,
  getScopedWhsCacheKey,
} from './phase4Access';
import type { WhsOutboxMutation } from './phase2Outbox';

export interface WhsWarehouseOption {
  id: EntityId;
  label: string;
}

export interface WhsSyncStatusSummary {
  tenantId: EntityId;
  warehouseId: EntityId;
  actorId: EntityId;
  cacheKey: string;
  cursor: string;
  pendingCount: number;
  syncedCount: number;
  conflictCount: number;
  hasConflicts: boolean;
}

export function buildWhsSyncStatusSummary(params: {
  queue: readonly WhsOutboxMutation[];
  context: PartialExecutionContext;
  cursor: string;
}): WhsSyncStatusSummary {
  const ctx = resolveExecutionContext(params.context);
  const scoped = filterOutboxMutations(params.queue, {
    tenantId: ctx.tenantId,
    warehouseId: ctx.warehouseId,
  });

  let pendingCount = 0;
  let syncedCount = 0;
  let conflictCount = 0;

  for (const item of scoped) {
    if (item.syncState === 'pending') pendingCount += 1;
    else if (item.syncState === 'synced') syncedCount += 1;
    else if (item.syncState === 'conflict') conflictCount += 1;
  }

  return {
    tenantId: ctx.tenantId,
    warehouseId: ctx.warehouseId,
    actorId: ctx.actorId,
    cacheKey: getScopedWhsCacheKey({
      tenantId: ctx.tenantId,
      actorId: ctx.actorId,
      warehouseId: ctx.warehouseId,
    }),
    cursor: params.cursor,
    pendingCount,
    syncedCount,
    conflictCount,
    hasConflicts: conflictCount > 0,
  };
}

export function resolveActiveWarehouseForUi(params: {
  selectedWarehouseId?: EntityId;
  availableWarehouses: readonly WhsWarehouseOption[];
  accessContext: AccessPolicyContext;
}): {
  activeWarehouseId: EntityId;
  allowedWarehouses: WhsWarehouseOption[];
  role: AccessRole;
} {
  const ctx = resolveExecutionContext(params.accessContext);
  const role: AccessRole = params.accessContext.role ?? 'operator';
  const allowedIds = params.accessContext.allowedWarehouseIds;

  const allowedWarehouses =
    Array.isArray(allowedIds) && allowedIds.length > 0
      ? params.availableWarehouses.filter((w) => allowedIds.includes(w.id))
      : [...params.availableWarehouses];

  const candidate =
    params.selectedWarehouseId?.trim() ||
    params.accessContext.warehouseId?.trim() ||
    allowedWarehouses[0]?.id ||
    ctx.warehouseId;

  const isCandidateAllowed =
    allowedWarehouses.length === 0 ||
    allowedWarehouses.some((w) => w.id === candidate);

  const activeWarehouseId = isCandidateAllowed
    ? candidate
    : (allowedWarehouses[0]?.id ?? ctx.warehouseId);

  return {
    activeWarehouseId,
    allowedWarehouses,
    role,
  };
}

export function canPerformWhsUiAction(
  permission: WhsPermission,
  accessContext: AccessPolicyContext,
  entityId?: EntityId
): { allowed: boolean; code?: string; message?: string } {
  try {
    assertWhsActionPermission(permission, accessContext, entityId);
    return { allowed: true };
  } catch (err) {
    if (err instanceof ContractGuardError) {
      return {
        allowed: false,
        code: err.trace.code,
        message: err.message,
      };
    }
    return {
      allowed: false,
      code: 'PHASE4_ACCESS_ERROR',
      message: err instanceof Error ? err.message : 'عدم دسترسی',
    };
  }
}

// --- Phase 5 Live Store State Hook ---
export interface WhsLiveStoreSnapshot {
  items?: readonly unknown[];
  movements?: readonly unknown[];
  warehouses?: readonly { id?: unknown; name?: unknown }[];
  activeWarehouseId?: unknown;
  activeTenantId?: unknown;
  activeActorId?: unknown;
  deviceId?: unknown;
  syncCursor?: unknown;
}

type WhsLiveStateReader = () => WhsLiveStoreSnapshot;

let liveStateReader: WhsLiveStateReader | null = null;

export function registerWhsLiveStateReader(reader: WhsLiveStateReader): void {
  liveStateReader = reader;
}

export interface LiveWhsUiSnapshot {
  activeWarehouseId: string;
  allowedWarehouses: WhsWarehouseOption[];
  role: AccessRole;
  syncSummary: WhsSyncStatusSummary;
  canWriteMovement: boolean;
  canExecuteTransfer: boolean;
  canApproveStocktake: boolean;
  canDeleteRecord: boolean;
  canManageSync: boolean;
  itemCount: number;
  movementCount: number;
}

export function buildLiveWhsUiSnapshot(params?: {
  selectedWarehouseId?: string;
  tenantId?: string;
  actorId?: string;
  deviceId?: string;
  role?: AccessRole;
  allowedWarehouseIds?: readonly string[];
  availableWarehouses?: readonly WhsWarehouseOption[];
  cursor?: string;
}): LiveWhsUiSnapshot {
  const rawState: Record<string, unknown> = liveStateReader
    ? (liveStateReader() as Record<string, unknown>)
    : {};
  const storeWarehouseId =
    typeof rawState.activeWarehouseId === 'string' && rawState.activeWarehouseId.trim()
      ? rawState.activeWarehouseId.trim()
      : 'main-warehouse';
  const storeTenantId =
    typeof rawState.activeTenantId === 'string' && rawState.activeTenantId.trim()
      ? rawState.activeTenantId.trim()
      : 'default-tenant';
  const storeActorId =
    typeof rawState.activeActorId === 'string' && rawState.activeActorId.trim()
      ? rawState.activeActorId.trim()
      : 'system-actor';
  const storeDeviceId =
    typeof rawState.deviceId === 'string' && rawState.deviceId.trim()
      ? rawState.deviceId.trim()
      : 'local-device';
  const storeCursor =
    typeof rawState.syncCursor === 'string' ? rawState.syncCursor : '';

  const tenantId = params?.tenantId?.trim() || storeTenantId;
  const actorId = params?.actorId?.trim() || storeActorId;
  const deviceId = params?.deviceId?.trim() || storeDeviceId;
  const role: AccessRole = params?.role ?? 'warehouse_manager';

  const warehousesFromStore = Array.isArray(rawState.warehouses)
    ? (rawState.warehouses as Array<Record<string, unknown>>)
        .filter((w) => typeof w.id === 'string' && w.id.trim().length > 0)
        .map((w) => ({
          id: String(w.id).trim(),
          label:
            typeof w.name === 'string' && w.name.trim()
              ? w.name.trim()
              : String(w.id).trim(),
        }))
    : [];

  const availableWarehouses =
    params?.availableWarehouses && params.availableWarehouses.length > 0
      ? [...params.availableWarehouses]
      : warehousesFromStore.length > 0
        ? warehousesFromStore
        : [{ id: storeWarehouseId, label: storeWarehouseId }];

  const resolved = resolveActiveWarehouseForUi({
    selectedWarehouseId: params?.selectedWarehouseId ?? storeWarehouseId,
    availableWarehouses,
    accessContext: {
      tenantId,
      warehouseId: storeWarehouseId,
      actorId,
      deviceId,
      role,
      allowedWarehouseIds: params?.allowedWarehouseIds
        ? [...params.allowedWarehouseIds]
        : undefined,
    },
  });

  const accessCtx: AccessPolicyContext = {
    tenantId,
    warehouseId: resolved.activeWarehouseId,
    actorId,
    deviceId,
    role: resolved.role,
    allowedWarehouseIds: params?.allowedWarehouseIds
      ? [...params.allowedWarehouseIds]
      : undefined,
  };

  const syncSummary = buildWhsSyncStatusSummary({
    queue: [],
    cursor: params?.cursor ?? storeCursor,
    context: accessCtx,
  });

  return {
    activeWarehouseId: resolved.activeWarehouseId,
    allowedWarehouses: resolved.allowedWarehouses,
    role: resolved.role,
    syncSummary,
    canWriteMovement: canPerformWhsUiAction('movement.write', accessCtx).allowed,
    canExecuteTransfer: canPerformWhsUiAction('transfer.execute', accessCtx).allowed,
    canApproveStocktake: canPerformWhsUiAction('stocktake.approve', accessCtx).allowed,
    canDeleteRecord: canPerformWhsUiAction('record.delete', accessCtx).allowed,
    canManageSync: canPerformWhsUiAction('sync.manage', accessCtx).allowed,
    itemCount: Array.isArray(rawState.items) ? rawState.items.length : 0,
    movementCount: Array.isArray(rawState.movements) ? rawState.movements.length : 0,
  };
}

// --- Phase 5 Visible JSX Bar ---
import React from 'react';

export interface WhsPhase5StatusBarProps {
  selectedWarehouseId?: string;
  onSelectWarehouse?: (warehouseId: string) => void;
  availableWarehouses?: readonly WhsWarehouseOption[];
  role?: AccessRole;
  allowedWarehouseIds?: readonly string[];
}

export function WhsPhase5StatusBar(
  props: WhsPhase5StatusBarProps
): React.JSX.Element {
  const snap = buildLiveWhsUiSnapshot({
    selectedWarehouseId: props.selectedWarehouseId,
    availableWarehouses: props.availableWarehouses,
    role: props.role,
    allowedWarehouseIds: props.allowedWarehouseIds,
  });

  const roleLabelMap: Record<AccessRole, string> = {
    viewer: 'VIEWER',
    operator: 'OPERATOR',
    warehouse_manager: 'MANAGER',
    admin: 'ADMIN',
  };

  const handleWarehouseChange = (
    event: React.ChangeEvent<HTMLSelectElement>
  ): void => {
    const nextId = event.target.value;
    if (props.onSelectWarehouse && nextId) {
      props.onSelectWarehouse(nextId);
    }
  };

  const selectEl =
    snap.allowedWarehouses.length > 0
      ? React.createElement(
          'select',
          {
            'aria-label': 'WH-SELECT',
            value: snap.activeWarehouseId,
            onChange: handleWarehouseChange,
            className: 'rounded border px-2 py-1',
          },
          snap.allowedWarehouses.map((wh) =>
            React.createElement(
              'option',
              { key: wh.id, value: wh.id },
              wh.label
            )
          )
        )
      : null;

  const leftGroup = React.createElement(
    'div',
    { className: 'flex items-center gap-2' },
    React.createElement(
      'span',
      { 'data-whs-active-warehouse': snap.activeWarehouseId },
      `WH: ${snap.activeWarehouseId}`
    ),
    selectEl
  );

  const rightGroup = React.createElement(
    'div',
    { className: 'flex items-center gap-2' },
    React.createElement(
      'span',
      { 'data-whs-sync-pending': String(snap.syncSummary.pendingCount) },
      `P:${snap.syncSummary.pendingCount}`
    ),
    React.createElement(
      'span',
      { 'data-whs-sync-synced': String(snap.syncSummary.syncedCount) },
      `S:${snap.syncSummary.syncedCount}`
    ),
    React.createElement(
      'span',
      { 'data-whs-sync-conflict': String(snap.syncSummary.conflictCount) },
      `C:${snap.syncSummary.conflictCount}`
    ),
    React.createElement(
      'span',
      { 'data-whs-role': snap.role },
      `ROLE:${roleLabelMap[snap.role]}`
    ),
    React.createElement(
      'span',
      { 'data-whs-can-write': String(snap.canWriteMovement) },
      `W:${snap.canWriteMovement ? '1' : '0'}`
    ),
    React.createElement(
      'span',
      { 'data-whs-can-approve': String(snap.canApproveStocktake) },
      `A:${snap.canApproveStocktake ? '1' : '0'}`
    )
  );

  return React.createElement(
    'div',
    {
      'data-whs-phase5-bar': 'true',
      className:
        'flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs',
    },
    leftGroup,
    rightGroup
  );
}
