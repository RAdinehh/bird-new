import {
  assertExecutionContext,
  ContractGuardError,
} from '../../cor/context/contextResolver';
import type {
  EntityId,
  ExecutionContext,
  PartialExecutionContext,
} from '../../cor/context/types';

export interface Phase0RecordGuardInput {
  entityType: 'item' | 'movement' | 'transfer' | 'stocktake';
  entityId: EntityId;
  context: PartialExecutionContext;
  idempotencyKey?: string;
  version?: number;
}

export function assertPhase0RecordContract(
  input: Phase0RecordGuardInput,
  scope: string
): ExecutionContext & { idempotencyKey: string; version: number } {
  const ctx = assertExecutionContext(input.context, scope, input.entityId);

  const key =
    typeof input.idempotencyKey === 'string' ? input.idempotencyKey.trim() : '';
  if (!key) {
    throw new ContractGuardError(
      `شناسهٔ عدم‌تکرار (idempotencyKey) برای ${input.entityType} الزامی است`,
      {
        code: 'PHASE0_MISSING_IDEMPOTENCY_KEY',
        scope,
        entityType: input.entityType,
        entityId: input.entityId,
        warehouseId: ctx.warehouseId,
        actorId: ctx.actorId,
      }
    );
  }

  const version =
    typeof input.version === 'number' && Number.isFinite(input.version) && input.version >= 1
      ? Math.floor(input.version)
      : 1;

  return {
    ...ctx,
    idempotencyKey: key,
    version,
  };
}
