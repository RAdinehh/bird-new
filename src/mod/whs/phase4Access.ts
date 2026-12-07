import {
  assertWarehouseActionAccess,
  buildScopedCacheKey,
  type AccessPolicyContext,
  type WhsPermission,
} from '../../cor/context/accessControl';
import type { EntityId } from '../../cor/context/types';
import type { Item } from './store';

interface ScopedItemMeta {
  tenantId?: EntityId;
  createdBy?: EntityId;
  actorId?: EntityId;
}

export function assertWhsActionPermission(
  permission: WhsPermission,
  context: AccessPolicyContext,
  entityId?: EntityId
) {
  return assertWarehouseActionAccess({
    permission,
    scope: `whs.access.${permission}`,
    entityType: 'movement',
    entityId,
    context,
  });
}

export function getScopedWhsCacheKey(params: {
  tenantId: EntityId;
  actorId: EntityId;
  warehouseId?: EntityId;
}): string {
  return buildScopedCacheKey({
    namespace: 'bird.whs',
    tenantId: params.tenantId,
    actorId: params.actorId,
    warehouseId: params.warehouseId,
  });
}

export function filterWhsItemsForTenant<T extends Item>(
  items: readonly T[],
  tenantId: EntityId,
  actorId?: EntityId,
  strictOwner = false
): T[] {
  return items.filter((item) => {
    const meta = item as ScopedItemMeta;
    if (meta.tenantId && meta.tenantId !== tenantId) return false;
    if (strictOwner && actorId) {
      const owner = meta.actorId || meta.createdBy;
      if (owner && owner !== actorId) return false;
    }
    return true;
  });
}
