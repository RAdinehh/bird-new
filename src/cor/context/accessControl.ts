import { assertExecutionContext, ContractGuardError } from './contextResolver';
import type { EntityId, PartialExecutionContext } from './types';

export type AccessRole = 'viewer' | 'operator' | 'warehouse_manager' | 'admin';

export type WhsPermission =
  | 'movement.read'
  | 'movement.write'
  | 'transfer.execute'
  | 'stocktake.approve'
  | 'record.delete'
  | 'sync.manage';

const ROLE_PERMISSIONS: Record<AccessRole, ReadonlySet<WhsPermission>> = {
  viewer: new Set(['movement.read']),
  operator: new Set(['movement.read', 'movement.write', 'transfer.execute']),
  warehouse_manager: new Set([
    'movement.read',
    'movement.write',
    'transfer.execute',
    'stocktake.approve',
    'record.delete',
    'sync.manage',
  ]),
  admin: new Set([
    'movement.read',
    'movement.write',
    'transfer.execute',
    'stocktake.approve',
    'record.delete',
    'sync.manage',
  ]),
};

export interface AccessPolicyContext extends PartialExecutionContext {
  role?: AccessRole;
  allowedWarehouseIds?: readonly EntityId[];
}

export function hasPermission(role: AccessRole | undefined, permission: WhsPermission): boolean {
  if (!role) return false;
  return ROLE_PERMISSIONS[role]?.has(permission) ?? false;
}

export function assertWarehouseActionAccess(params: {
  permission: WhsPermission;
  scope: string;
  entityType?: 'item' | 'movement' | 'transfer' | 'stocktake';
  entityId?: EntityId;
  context: AccessPolicyContext;
}): { tenantId: EntityId; warehouseId: EntityId; actorId: EntityId; role: AccessRole } {
  const ctx = assertExecutionContext(params.context, params.scope, params.entityId);
  const role: AccessRole = params.context.role ?? 'operator';

  if (
    Array.isArray(params.context.allowedWarehouseIds) &&
    params.context.allowedWarehouseIds.length > 0 &&
    !params.context.allowedWarehouseIds.includes(ctx.warehouseId)
  ) {
    throw new ContractGuardError(
      `کاربر ${ctx.actorId} به انبار ${ctx.warehouseId} دسترسی ندارد`,
      {
        code: 'PHASE4_WAREHOUSE_ACCESS_DENIED',
        scope: params.scope,
        entityType: params.entityType,
        entityId: params.entityId,
        warehouseId: ctx.warehouseId,
        actorId: ctx.actorId,
        details: { role, allowedWarehouseIds: params.context.allowedWarehouseIds },
      }
    );
  }

  if (!hasPermission(role, params.permission)) {
    throw new ContractGuardError(
      `نقش ${role} مجوز انجام عملیات ${params.permission} را ندارد`,
      {
        code: 'PHASE4_PERMISSION_DENIED',
        scope: params.scope,
        entityType: params.entityType,
        entityId: params.entityId,
        warehouseId: ctx.warehouseId,
        actorId: ctx.actorId,
        details: { role, requiredPermission: params.permission },
      }
    );
  }

  return {
    tenantId: ctx.tenantId,
    warehouseId: ctx.warehouseId,
    actorId: ctx.actorId,
    role,
  };
}

export function buildScopedCacheKey(params: {
  namespace: string;
  tenantId: EntityId;
  actorId: EntityId;
  warehouseId?: EntityId;
}): string {
  const ns = params.namespace.trim() || 'cache';
  const t = params.tenantId.trim();
  const u = params.actorId.trim();
  const w = params.warehouseId?.trim();
  return w ? `${ns}::t:${t}::u:${u}::w:${w}` : `${ns}::t:${t}::u:${u}`;
}

export function filterRecordsByTenantAndActor<
  T extends { tenantId?: EntityId; createdBy?: EntityId; actorId?: EntityId }
>(
  records: readonly T[],
  filter: { tenantId: EntityId; actorId?: EntityId; strictOwner?: boolean }
): T[] {
  return records.filter((rec) => {
    if (rec.tenantId && rec.tenantId !== filter.tenantId) return false;
    if (filter.strictOwner && filter.actorId) {
      const owner = rec.actorId || rec.createdBy;
      if (owner && owner !== filter.actorId) return false;
    }
    return true;
  });
}
