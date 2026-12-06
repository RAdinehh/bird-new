import { t } from '../../shr/domain/dictionary';
import { bus } from '../../cor/events';
import { useWhs, type ItemCategory } from './store';

interface EggProductionPayload {
  flockId?: string;
  date: string;
  eatingCount?: number;
  fertileCount?: number;
  brokenCount?: number;
  softCount?: number;
  dirtyCount?: number;
  eatingMovementId?: string;
  fertileMovementId?: string;
  consumptionMovementId?: string;
}

type EggKind = 'eating' | 'fertile' | 'consumption';

/**
 * No-op — cascade فاکتورها از طریق applyInvoiceStock مستقیم انجام می‌شود.
 * برای سازگاری با main.tsx نگه داشته شده است.
 */
export function registerWhsHandlers(): () => void {
  return () => {};
}

// ═══════════════════════════════════════════════
// egg:production:* — cascade تخم به انبار
// ═══════════════════════════════════════════════

const EGG_META: Record<EggKind, { name: string; category: ItemCategory; sourceCode: string }> = {
  eating: { name: 'تخم مرغ', category: 'egg', sourceCode: 'egg_eating' },
  fertile: { name: t('fertile_egg'), category: 'egg', sourceCode: 'egg_fertile' },
  consumption: { name: t('broken_egg'), category: 'broken', sourceCode: 'egg_consumption' },
};

function ensureEggItem(kind: EggKind): string {
  const { name, category, sourceCode } = EGG_META[kind];
  const whs = useWhs.getState();
  const found = whs.items.find(
    (i) => i.sourceCode === sourceCode || (i.category === category && i.name === name)
  );
  if (found) {
    if (!found.sourceCode) {
      whs.updateItem(found.id, { sourceCode });
    }
    return found.id;
  }
  const newId = whs.addItem({
    name,
    category,
    unit: 'pcs',
    minStock: 0,
    currentStock: 0,
    lastPrice: 0,
    supplierId: '',
    expireDate: '',
    withdrawalDays: null,
    sourceCode,
    storage: 'room',
    notes: 'ساخته‌شده خودکار توسط ماژول تخم',
  });
  return newId || '';
}

function eggApplyCascade(productionId: string, p: EggProductionPayload): void {
  const consumptionCount = (p.brokenCount || 0) + (p.softCount || 0) + (p.dirtyCount || 0);

  if ((p.eatingCount || 0) > 0) {
    const itemId = ensureEggItem('eating');
    if (itemId) {
      const mid = useWhs.getState().addMovement({
        itemId, type: 'in', quantity: p.eatingCount!, unitPrice: 0,
        reason: 'production', date: p.date, partyId: '',
        notes: 'تولید تخم — خوراکی',
        flockId: p.flockId, sourceModule: 'egg', sourceId: productionId,
      });
      p.eatingMovementId = mid || '';
    }
  }
  if ((p.fertileCount || 0) > 0) {
    const itemId = ensureEggItem('fertile');
    if (itemId) {
      const mid = useWhs.getState().addMovement({
        itemId, type: 'in', quantity: p.fertileCount!, unitPrice: 0,
        reason: 'production', date: p.date, partyId: '',
        notes: 'تولید تخم — نطفه‌دار',
        flockId: p.flockId, sourceModule: 'egg', sourceId: productionId,
      });
      p.fertileMovementId = mid || '';
    }
  }
  if (consumptionCount > 0) {
    const itemId = ensureEggItem('consumption');
    if (itemId) {
      const mid = useWhs.getState().addMovement({
        itemId, type: 'in', quantity: consumptionCount, unitPrice: 0,
        reason: 'production', date: p.date, partyId: '',
        notes: 'تخم مصرفی',
        flockId: p.flockId, sourceModule: 'egg', sourceId: productionId,
      });
      p.consumptionMovementId = mid || '';
    }
  }
}

function eggDeleteCascade(prev: EggProductionPayload): void {
  const whs = useWhs.getState();
  if (prev.eatingMovementId) whs.deleteMovement(prev.eatingMovementId);
  if (prev.fertileMovementId) whs.deleteMovement(prev.fertileMovementId);
  if (prev.consumptionMovementId) whs.deleteMovement(prev.consumptionMovementId);
}

export function registerEggWhsHandlers(): () => void {
  const off1 = bus.on('egg:production:created', (data) => {
    try {
      if (!data.production) return;
      eggApplyCascade(data.prodId, data.production as EggProductionPayload);
    } catch (e) { console.error('[whs] egg created failed:', e); throw e; }
  });
  const off2 = bus.on('egg:production:updated', (data) => {
    try {
      if (data.prevProduction) eggDeleteCascade(data.prevProduction as EggProductionPayload);
      if (data.production) eggApplyCascade(data.prodId, data.production as EggProductionPayload);
    } catch (e) { console.error('[whs] egg updated failed:', e); throw e; }
  });
  const off3 = bus.on('egg:production:deleted', (data) => {
    try {
      if (data.production) eggDeleteCascade(data.production as EggProductionPayload);
    } catch (e) { console.error('[whs] egg deleted failed:', e); throw e; }
  });
  return () => { off1(); off2(); off3(); };
}
