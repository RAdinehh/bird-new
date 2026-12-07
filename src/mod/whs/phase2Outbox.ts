import type {
  EntityId,
  IsoDateTime,
  JalaliOrIsoDate,
  PartialExecutionContext,
} from '../../cor/context/types';
import {
  enqueueOutboxMutation,
  markOutboxConflict,
  markOutboxSynced,
} from '../../cor/sync/outboxStore';
import type { OutboxMutation } from '../../cor/sync/types';
import { assertPhase0RecordContract } from './phase0Guards';
import {
  createAtomicTransferPair,
  type AtomicTransferLeg,
  type AtomicTransferRequest,
} from './phase1Engine';

export interface WhsMovementOutboxPayload {
  movementId: EntityId;
  itemId: EntityId;
  locationId: string;
  type: 'in' | 'out' | 'adjust' | 'transfer';
  quantity: number;
  unitPrice: number;
  date: JalaliOrIsoDate;
  transferGroupId?: EntityId;
  counterpartyWarehouseId?: EntityId;
}

export type WhsOutboxMutation = OutboxMutation<WhsMovementOutboxPayload>;

export function enqueueWhsMovementToOutbox(
  queue: readonly WhsOutboxMutation[],
  input: {
    mutationId: EntityId;
    movementId: EntityId;
    idempotencyKey: string;
    context: PartialExecutionContext;
    occurredAt: JalaliOrIsoDate;
    createdAt?: IsoDateTime;
    payload: WhsMovementOutboxPayload;
  }
) {
  const guarded = assertPhase0RecordContract(
    {
      entityType: 'movement',
      entityId: input.movementId,
      context: input.context,
      idempotencyKey: input.idempotencyKey,
      version: 1,
    },
    'whs.outbox.enqueueMovement'
  );

  return enqueueOutboxMutation<WhsMovementOutboxPayload>(queue, {
    id: input.mutationId,
    idempotencyKey: guarded.idempotencyKey,
    module: 'whs',
    action: 'movement.create',
    context: {
      tenantId: guarded.tenantId,
      warehouseId: guarded.warehouseId,
      actorId: guarded.actorId,
      deviceId: guarded.deviceId,
      ...(guarded.sessionId ? { sessionId: guarded.sessionId } : {}),
    },
    occurredAt: input.occurredAt,
    createdAt: input.createdAt,
    payload: input.payload,
  });
}

function legToPayload(leg: AtomicTransferLeg): WhsMovementOutboxPayload {
  return {
    movementId: leg.id,
    itemId: leg.itemId,
    locationId: leg.locationId,
    type: leg.type,
    quantity: leg.quantity,
    unitPrice: leg.unitPrice,
    date: leg.date,
    transferGroupId: leg.transferGroupId,
    counterpartyWarehouseId: leg.counterpartyWarehouseId,
  };
}

export function enqueueWhsTransferToOutbox(
  queue: readonly WhsOutboxMutation[],
  req: AtomicTransferRequest
): {
  queue: WhsOutboxMutation[];
  outEntry: WhsOutboxMutation;
  inEntry: WhsOutboxMutation;
} {
  const { outLeg, inLeg } = createAtomicTransferPair(req);

  const step1 = enqueueOutboxMutation<WhsMovementOutboxPayload>(queue, {
    id: `outbox-${outLeg.id}`,
    idempotencyKey: outLeg.idempotencyKey,
    module: 'whs',
    action: 'transfer.out',
    context: {
      tenantId: outLeg.tenantId,
      warehouseId: outLeg.warehouseId,
      actorId: outLeg.createdBy,
      deviceId: outLeg.deviceId,
    },
    occurredAt: outLeg.occurredAt,
    createdAt: outLeg.recordedAt,
    payload: legToPayload(outLeg),
  });

  const step2 = enqueueOutboxMutation<WhsMovementOutboxPayload>(step1.queue, {
    id: `outbox-${inLeg.id}`,
    idempotencyKey: inLeg.idempotencyKey,
    module: 'whs',
    action: 'transfer.in',
    context: {
      tenantId: inLeg.tenantId,
      warehouseId: inLeg.warehouseId,
      actorId: inLeg.createdBy,
      deviceId: inLeg.deviceId,
    },
    occurredAt: inLeg.occurredAt,
    createdAt: inLeg.recordedAt,
    payload: legToPayload(inLeg),
  });

  return {
    queue: step2.queue,
    outEntry: step1.entry,
    inEntry: step2.entry,
  };
}

export { markOutboxSynced, markOutboxConflict };
