import { ContractGuardError } from '../../cor/context/contextResolver';
import type {
  EntityId,
  IsoDateTime,
  JalaliOrIsoDate,
  PartialExecutionContext,
  TemporalStamp,
} from '../../cor/context/types';
import { buildIdempotencyKey } from '../../cor/sync/idempotency';
import type { SyncMeta } from '../../cor/sync/types';
import { assertPhase0RecordContract } from './phase0Guards';

export type WhsCoreMovementType = 'in' | 'out' | 'adjust' | 'transfer';

export interface ScopedMovementLike extends Partial<SyncMeta>, Partial<TemporalStamp> {
  id: EntityId;
  tenantId?: EntityId;
  warehouseId?: EntityId;
  locationId?: string;
  itemId: EntityId;
  type: WhsCoreMovementType;
  quantity: number;
  unitPrice?: number;
  date?: JalaliOrIsoDate;
  occurredAt?: JalaliOrIsoDate;
  createdAt?: IsoDateTime;
  transferGroupId?: EntityId;
  counterpartyWarehouseId?: EntityId;
}

export interface ScopedItemLike {
  id: EntityId;
  tenantId?: EntityId;
  initialStock?: number;
  initialPrice?: number;
  lastPrice?: number;
  currentStock?: number;
}

export interface WarehouseScopeFilter {
  tenantId: EntityId;
  warehouseId: EntityId;
  itemId?: EntityId;
  includeDeleted?: boolean;
}

export function movementEffectiveDate(m: ScopedMovementLike): string {
  return m.occurredAt || m.date || m.createdAt || '';
}

export function sortMovementsByOccurrence<T extends ScopedMovementLike>(
  movements: readonly T[]
): T[] {
  return [...movements].sort(
    (a, b) =>
      movementEffectiveDate(a).localeCompare(movementEffectiveDate(b)) ||
      (a.createdAt || '').localeCompare(b.createdAt || '') ||
      a.id.localeCompare(b.id)
  );
}

export function filterWarehouseMovements<T extends ScopedMovementLike>(
  movements: readonly T[],
  scope: WarehouseScopeFilter
): T[] {
  return movements.filter((m) => {
    if (!scope.includeDeleted && m.isDeleted) return false;
    if (m.tenantId && m.tenantId !== scope.tenantId) return false;
    if (m.warehouseId && m.warehouseId !== scope.warehouseId) return false;
    if (scope.itemId && m.itemId !== scope.itemId) return false;
    return true;
  });
}

export function calcWarehouseStockByLocation(
  item: ScopedItemLike,
  movements: readonly ScopedMovementLike[],
  scope: WarehouseScopeFilter,
  seedByLoc?: Record<string, number>
): { byLoc: Record<string, number>; total: number } {
  const scoped = sortMovementsByOccurrence(
    filterWarehouseMovements(movements, scope)
  );

  const byLoc: Record<string, number> = {
    ...(seedByLoc ?? (typeof item.currentStock === 'number' && scoped.length === 0 ? { stock: item.currentStock } : {})),
  };

  for (const m of scoped) {
    const loc = (m.locationId && m.locationId.trim()) || 'stock';
    const prev = byLoc[loc] ?? 0;
    if (m.type === 'in') {
      byLoc[loc] = prev + m.quantity;
    } else if (m.type === 'out') {
      byLoc[loc] = prev - m.quantity;
    } else if (m.type === 'adjust') {
      byLoc[loc] = m.quantity;
    } else if (m.type === 'transfer') {
      // در انتقال بین‌انباره، جهت حرکت در quantity یا type لحاظ می‌شود
      byLoc[loc] = prev + m.quantity;
    }
  }

  const total = Object.values(byLoc).reduce((acc, v) => acc + v, 0);
  return { byLoc, total };
}

export function calcWarehouseWeightedAvgPrice(
  item: ScopedItemLike,
  movements: readonly ScopedMovementLike[],
  scope: WarehouseScopeFilter
): { avg: number; stock: number } {
  const scoped = sortMovementsByOccurrence(
    filterWarehouseMovements(movements, scope)
  );

  let stock = item.initialStock ?? 0;
  let avg =
    typeof item.initialPrice === 'number' && item.initialPrice > 0
      ? item.initialPrice
      : item.lastPrice || 0;

  for (const m of scoped) {
    const price = typeof m.unitPrice === 'number' ? m.unitPrice : 0;
    if (m.type === 'in') {
      if (price > 0) {
        if (stock > 0 && stock + m.quantity > 0) {
          avg = (stock * avg + m.quantity * price) / (stock + m.quantity);
        } else {
          avg = price;
        }
      }
      stock += m.quantity;
    } else if (m.type === 'out') {
      stock -= m.quantity;
    } else if (m.type === 'adjust') {
      stock = m.quantity;
    } else if (m.type === 'transfer') {
      if (m.quantity > 0 && price > 0 && stock + m.quantity > 0) {
        avg = stock > 0 ? (stock * avg + m.quantity * price) / (stock + m.quantity) : price;
      }
      stock += m.quantity;
    }
  }

  return {
    avg: Math.round(avg * 100) / 100,
    stock,
  };
}

export interface AtomicTransferRequest {
  transferGroupId: EntityId;
  sourceMovementId: EntityId;
  targetMovementId: EntityId;
  itemId: EntityId;
  sourceWarehouseId: EntityId;
  targetWarehouseId: EntityId;
  sourceLocationId?: string;
  targetLocationId?: string;
  quantity: number;
  unitPrice: number;
  occurredAt: JalaliOrIsoDate;
  recordedAt: IsoDateTime;
  context: Omit<PartialExecutionContext, 'warehouseId'>;
}

export interface AtomicTransferLeg {
  id: EntityId;
  idempotencyKey: string;
  tenantId: EntityId;
  warehouseId: EntityId;
  counterpartyWarehouseId: EntityId;
  locationId: string;
  itemId: EntityId;
  type: 'transfer';
  quantity: number;
  unitPrice: number;
  date: JalaliOrIsoDate;
  occurredAt: JalaliOrIsoDate;
  recordedAt: IsoDateTime;
  updatedAt: IsoDateTime;
  createdAt: IsoDateTime;
  createdBy: EntityId;
  updatedBy: EntityId;
  deviceId: string;
  transferGroupId: EntityId;
  syncState: 'pending';
  version: number;
  isDeleted: false;
}

export function createAtomicTransferPair(
  req: AtomicTransferRequest
): { outLeg: AtomicTransferLeg; inLeg: AtomicTransferLeg } {
  const srcId = req.sourceWarehouseId?.trim() || '';
  const dstId = req.targetWarehouseId?.trim() || '';

  if (!srcId || !dstId || srcId === dstId) {
    throw new ContractGuardError(
      'انبار مبدا و مقصد برای انتقال بین‌انباره باید معتبر و متفاوت باشند',
      {
        code: 'PHASE1_INVALID_TRANSFER_WAREHOUSES',
        scope: 'whs.transfer',
        entityType: 'transfer',
        entityId: req.transferGroupId,
        warehouseId: srcId || dstId,
        actorId: req.context.actorId,
        details: {
          sourceWarehouseId: req.sourceWarehouseId,
          targetWarehouseId: req.targetWarehouseId,
        },
      }
    );
  }

  if (!Number.isFinite(req.quantity) || req.quantity <= 0) {
    throw new ContractGuardError(
      'مقدار انتقال بین‌انباره باید عددی بزرگ‌تر از صفر باشد',
      {
        code: 'PHASE1_INVALID_TRANSFER_QUANTITY',
        scope: 'whs.transfer',
        entityType: 'transfer',
        entityId: req.transferGroupId,
        warehouseId: srcId,
        actorId: req.context.actorId,
        details: { quantity: req.quantity },
      }
    );
  }

  const outKey = buildIdempotencyKey(
    'whs.transfer.out',
    req.transferGroupId,
    req.sourceMovementId
  );
  const inKey = buildIdempotencyKey(
    'whs.transfer.in',
    req.transferGroupId,
    req.targetMovementId
  );

  const srcCtx = assertPhase0RecordContract(
    {
      entityType: 'transfer',
      entityId: req.sourceMovementId,
      context: { ...req.context, warehouseId: srcId },
      idempotencyKey: outKey,
      version: 1,
    },
    'whs.transfer.out'
  );

  const dstCtx = assertPhase0RecordContract(
    {
      entityType: 'transfer',
      entityId: req.targetMovementId,
      context: { ...req.context, warehouseId: dstId },
      idempotencyKey: inKey,
      version: 1,
    },
    'whs.transfer.in'
  );

  const baseCommon = {
    tenantId: srcCtx.tenantId,
    itemId: req.itemId,
    type: 'transfer' as const,
    unitPrice: req.unitPrice,
    date: req.occurredAt,
    occurredAt: req.occurredAt,
    recordedAt: req.recordedAt,
    updatedAt: req.recordedAt,
    createdAt: req.recordedAt,
    createdBy: srcCtx.actorId,
    updatedBy: srcCtx.actorId,
    deviceId: srcCtx.deviceId,
    transferGroupId: req.transferGroupId,
    syncState: 'pending' as const,
    version: 1,
    isDeleted: false as const,
  };

  const outLeg: AtomicTransferLeg = {
    ...baseCommon,
    id: req.sourceMovementId,
    idempotencyKey: srcCtx.idempotencyKey,
    warehouseId: srcCtx.warehouseId,
    counterpartyWarehouseId: dstCtx.warehouseId,
    locationId: (req.sourceLocationId && req.sourceLocationId.trim()) || 'stock',
    quantity: -Math.abs(req.quantity),
  };

  const inLeg: AtomicTransferLeg = {
    ...baseCommon,
    id: req.targetMovementId,
    idempotencyKey: dstCtx.idempotencyKey,
    warehouseId: dstCtx.warehouseId,
    counterpartyWarehouseId: srcCtx.warehouseId,
    locationId: (req.targetLocationId && req.targetLocationId.trim()) || 'stock',
    quantity: Math.abs(req.quantity),
  };

  return { outLeg, inLeg };
}
