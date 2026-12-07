import type {
  EntityId,
  ErrorTrace,
  ExecutionContext,
  PartialExecutionContext,
} from './types';

export const DEFAULT_TENANT_ID: EntityId = 'default-tenant';
export const DEFAULT_WAREHOUSE_ID: EntityId = 'main-warehouse';
export const DEFAULT_ACTOR_ID: EntityId = 'system-actor';
export const DEFAULT_DEVICE_ID: string = 'local-device';

export class ContractGuardError extends Error {
  readonly trace: ErrorTrace;

  constructor(message: string, trace: ErrorTrace) {
    super(message);
    this.name = 'ContractGuardError';
    this.trace = trace;
  }
}

function cleanId(value: string | undefined, fallback: string): string {
  const trimmed = typeof value === 'string' ? value.trim() : '';
  return trimmed.length > 0 ? trimmed : fallback;
}

export function resolveExecutionContext(
  input?: PartialExecutionContext
): ExecutionContext {
  return {
    tenantId: cleanId(input?.tenantId, DEFAULT_TENANT_ID),
    warehouseId: cleanId(input?.warehouseId, DEFAULT_WAREHOUSE_ID),
    actorId: cleanId(input?.actorId, DEFAULT_ACTOR_ID),
    deviceId: cleanId(input?.deviceId, DEFAULT_DEVICE_ID),
    ...(input?.sessionId ? { sessionId: input.sessionId } : {}),
  };
}

export function assertExecutionContext(
  ctx: PartialExecutionContext | undefined,
  scope: string,
  entityId?: EntityId
): ExecutionContext {
  const missing: string[] = [];
  if (!ctx?.tenantId || !ctx.tenantId.trim()) missing.push('tenantId');
  if (!ctx?.warehouseId || !ctx.warehouseId.trim()) missing.push('warehouseId');
  if (!ctx?.actorId || !ctx.actorId.trim()) missing.push('actorId');
  if (!ctx?.deviceId || !ctx.deviceId.trim()) missing.push('deviceId');

  if (missing.length > 0) {
    throw new ContractGuardError(
      `بافت اجرایی ناقص است (${missing.join(', ')}) در محدودهٔ ${scope}`,
      {
        code: 'PHASE0_INVALID_CONTEXT',
        scope,
        entityId,
        warehouseId: ctx?.warehouseId,
        actorId: ctx?.actorId,
        details: { missingFields: missing },
      }
    );
  }

  const tenantId = (ctx?.tenantId ?? '').trim();
  const warehouseId = (ctx?.warehouseId ?? '').trim();
  const actorId = (ctx?.actorId ?? '').trim();
  const deviceId = (ctx?.deviceId ?? '').trim();

  return {
    tenantId,
    warehouseId,
    actorId,
    deviceId,
    ...(ctx?.sessionId ? { sessionId: ctx.sessionId } : {}),
  };
}
