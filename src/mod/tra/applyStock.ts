/**
 * applyStock.ts — خریدهای انباربر → انبار (whs)
 * delta-based: فقط تفاضل با نسخه قبلی ثبت می‌شه
 */
import { useWhs } from '../whs/store';
import { calcTotalPurchasePrice } from '../../shr/utils/whsIoAdapter';
import { getCategorySpec } from '../whs/categorySpec';
import type { Invoice, InvoiceItem } from './store';

// ─── UOM base + factors (inlined to avoid circular dep with useInvoiceForm) ───
const UOM_BASE: Record<string, string> = {
  egg: 'pcs', fertile_egg: 'pcs', chick: 'pcs', adult: 'pcs', broken: 'pcs',
  equipment: 'pcs', feed: 'kg', medicine: 'ml', herbal: 'g', vaccine: 'dose',
  manure: 'kg', other: 'pcs',
};
const UOM_FACTORS: Record<string, Record<string, number | null>> = {
  feed: { kg: 1, g: 0.001, ton: 1000, bag: 25 },
  medicine: { ml: 1, l: 1000, vial: null, pack: null },
  herbal: { g: 1, kg: 1000, l: 1000, pack: null },
  vaccine: { dose: 1, vial: null, pack: null },
  manure: { kg: 1, ton: 1000 },
  other: { pcs: 1, kg: 1, ton: 1000, l: 1, bag: null, roll: 1, pack: null, service: 1, day: 1, month: 1, bill: 1, trip: 1, km: 1, visit: 1, sample: 1, flat: 1 },
};
function uomBase(cat: string): string { return UOM_BASE[cat] || 'pcs'; }
function uomFactor(cat: string, unit: string, unitWeight?: number | null): number {
  const m = UOM_FACTORS[cat];
  if (!m) return 1;
  const f = m[unit];
  if (f !== undefined && f !== null) return f;
  return unitWeight && unitWeight > 0 ? unitWeight : 1;
}

const STOCK_CATS = ['feed', 'medicine', 'vaccine', 'herbal', 'other', 'manure', 'broken', 'egg', 'fertile_egg'];

function mapCategory(cat: string, kind?: string): any {
  if (['feed', 'medicine', 'vaccine', 'herbal', 'egg'].includes(cat)) return cat;
  if (cat === 'equipment') return kind === 'consumable' ? 'consumable' : 'equipment';
  return 'consumable';
}

function stockKey(it: InvoiceItem): string {
  return String(it.stockItemId || it.description || it.model || '').trim() + '|' + String((it as any).equipmentKind || '');
}

const NON_STOCK_COST_TYPES = ['transport', 'labor', 'utilities', 'maintenance', 'fuel', 'vet_lab', 'rent'];

function isStockItem(it: InvoiceItem, inv: Invoice): boolean {
  const cat = it.category || inv.category;
  const ct = String((it as any).costType || '');
  if (cat === 'other' && (NON_STOCK_COST_TYPES.includes(ct) || (ct === 'biosecurity' && (it.unit === 'service' || it.unit === 'flat')))) return false;
  const isStock = STOCK_CATS.includes(cat);
  const isEquipConsumable = cat === 'equipment' && (it as any).equipmentKind === 'consumable';
  return isStock || isEquipConsumable;
}

function normalizeName(s: string): string {
  return String(s || '').trim()
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/\u200c/g, '')
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

function ensureItem(it: InvoiceItem, inv: Invoice, whs: any): string {
  const name = String(it.description || it.model || '').trim();
  if (!name) { console.warn('[applyInvoiceStock] SKIP — empty description:', it); return ''; }
  const cat = it.category || inv.category;
  const targetCat = mapCategory(cat, (it as any).equipmentKind);

  if (it.stockItemId && whs.items.find((x: any) => x.id === it.stockItemId)) {
    return it.stockItemId;
  }
  const normalizedName = normalizeName(name);
  const existing = whs.items.find((x: any) => normalizeName(x.name) === normalizedName && x.category === targetCat);
  if (existing) return existing.id;

  try {
    return whs.addItem({
      name, category: targetCat, unit: (() => {
        const c = it.category || inv.category;
        if (c === 'equipment' && it.unit) return it.unit as any;
        return uomBase(c) as any;
      })(),
      minStock: 0, currentStock: 0,
      lastPrice: Number(it.unitPrice) || 0,
      supplierId: inv.partyId || '', expireDate: String(it.expiryDate || ''),
      withdrawalDays: Number(it.withdrawalDays) || null,
      subCategory: (it as any).subCategory || undefined,
      storage: String((it as any).storage || getCategorySpec(targetCat).storageDefault),
      notes: `از فاکتور ${inv.number || ''}`,
      brand: (it as any).brand || '', hallId: (it as any).hallId || '',
      equipmentStatus: (it as any).equipmentStatus || '',
      usageType: (it as any).usageType || '',
      usageTypes: (it as any).usageTypes || [],
      purchaseDate: inv.deliveryDate || inv.date || '',
      purchasePrice: calcTotalPurchasePrice(it.quantity, it.unitPrice),
    } as any);
  } catch (e) {
    console.error('[applyInvoiceStock] addItem failed:', e);
    return '';
  }
}


// 🆕 تشخیص خودکار کد واکسن/دارو از نام کالا
function inferSourceCode(name: string): string {
  const n = (name || '').toLowerCase();
  if (/نیوکاسل|newcastle|(^|\W)nd(\W|$)/i.test(n)) return 'ND';
  if (/برونشیت|bronchitis|(^|\W)ib(\W|$)/i.test(n)) return 'IB';
  if (/گامبورو|gumboro|(^|\W)ibd(\W|$)/i.test(n)) return 'IBD';
  if (/آنفلو|آنفولانزا|influenza|(^|\W)ai(\W|$)/i.test(n)) return 'AI';
  if (/مارک|marek|(^|\W)md(\W|$)/i.test(n)) return 'MD';
  if (/آبله|fowl\s*pox|(^|\W)fp(\W|$)/i.test(n)) return 'FP';
  if (/انسه|encephalomyelitis|(^|\W)ae(\W|$)/i.test(n)) return 'AE';
  if (/eds|کاهش.*تخم/i.test(n)) return 'EDS';
  if (/mycoplasma|مایکوپلاسما|(^|\W)mg(\W|$)/i.test(n)) return 'MG';
  if (/coccidiosis|کوکسیدیوز|(^|\W)cocc(\W|$)/i.test(n)) return 'COCC';
  if (/هپاتیت|hepatitis/i.test(n)) return 'HEP';
  if (/وبا|cholera/i.test(n)) return 'CHOL';
  return 'GEN';
}

// 🆕 تولید شماره بچ استاندارد: CODE-YYYYMMDD-NN
function generateBatchNo(inv: any, sample: any, whs: any): string {
  const whsItem = (whs.items || []).find((x: any) => x.id === sample.stockItemId);
  const sourceCode = whsItem?.sourceCode || inferSourceCode(whsItem?.name || sample.description || '');
  const datePart = (inv.date || '').replace(/\//g, '').slice(0, 8) || '00000000';
  const prefix = `${sourceCode}-${datePart}-`;
  const existing = (whs.movements || []).filter((m: any) => m.batchNo && m.batchNo.startsWith(prefix));
  const seq = String(existing.length + 1).padStart(2, '0');
  return `${prefix}${seq}`;
}

export function applyInvoiceStock(inv: Invoice, prev?: Invoice): InvoiceItem[] {
  console.info('[applyInvoiceStock] called:', { type: inv.type, itemsCount: inv.items?.length, categories: inv.items?.map(i => i.category || inv.category) });
  // 🆕 Sale: کاهش موجودی (self-contained)
  if (inv.type === 'sale') {
    const whs = useWhs.getState();
    const outItems: InvoiceItem[] = (inv.items || []).map(it => ({ ...it }));

    const buildMap = (inv2: Invoice | undefined): Map<string, { qty: number; sample: any }> => {
      const mm = new Map<string, { qty: number; sample: any }>();
      if (!inv2) return mm;
      for (const it of inv2.items || []) {
        if (!isStockItem(it, inv2)) continue;
        const key = stockKey(it);
        if (!key || key === '|') continue;
        const cur = mm.get(key);
        if (cur) cur.qty += Number(it.quantity) || 0;
        else mm.set(key, { qty: Number(it.quantity) || 0, sample: it });
      }
      return mm;
    };

    const prevMap = buildMap(prev);
    const newMap = buildMap(inv);

    // 🆕 Phase 1 (#5 Rollback Cascade): collect deltas for ALL keys (incl. removed items)
    type SaleDelta = { key: string; itemId: string; delta: number; sample: InvoiceItem };
    const deltas: SaleDelta[] = [];
    const allKeys = new Set<string>([...prevMap.keys(), ...newMap.keys()]);

    for (const key of allKeys) {
      const prevQty = prevMap.get(key)?.qty || 0;
      const newQty = newMap.get(key)?.qty || 0;
      const delta = newQty - prevQty;
      if (delta === 0) continue;

      const rawSample = newMap.get(key)?.sample ?? prevMap.get(key)?.sample;
      if (!rawSample) continue;
      const sample: InvoiceItem = rawSample;

      let itemId = String(sample.stockItemId || '');
      if (itemId && !whs.items.find((x: any) => x.id === itemId)) itemId = '';
      if (!itemId) {
        const name = String(sample.description || sample.model || '').trim();
        const cat = sample.category || inv.category;
        const targetCat = mapCategory(cat, (sample as any).equipmentKind);
        const existing = whs.items.find((x: any) =>
          x.name === name && (x.category === targetCat || x.category === cat)
        );
        if (existing) itemId = existing.id;
        if (!itemId && (cat === 'egg' || cat === 'fertile_egg' || cat === 'broken')) {
          const eggCat = cat === 'broken' ? 'broken' : 'egg';
          const eggItem = whs.items.find((x: any) => x.category === eggCat);
          if (eggItem) {
            itemId = eggItem.id;
            console.info('[applyInvoiceStock/sale]  egg fallback used:', eggItem.name);
          }
        }
      }
      if (!itemId) {
        console.warn('[applyInvoiceStock/sale] item not found, skip:', sample.description);
        continue;
      }
      deltas.push({ key, itemId, delta, sample });
    }

    // 🆕 Phase 2 (#94 Guard): atomic pre-check — sum outgoing per itemId BEFORE any movement
    const outByItem = new Map<string, number>();
    for (const d of deltas) {
      if (d.delta > 0) {
        const qty = d.delta * uomFactor(d.sample.category || inv.category, d.sample.unit || '', (d.sample as any).unitWeight);
        outByItem.set(d.itemId, (outByItem.get(d.itemId) || 0) + qty);
      }
    }
    for (const [itemId, needed] of outByItem) {
      const stockRow = whs.items.find((x: any) => x.id === itemId);
      const available = Number(stockRow?.currentStock) || 0;
      if (available < needed) {
        const nm = stockRow?.name || itemId;
        throw new Error(`موجودی کافی نیست: ${nm} — موجودی ${available}، درخواستی ${needed}`);
      }
    }

    // 🆕 Phase 3: apply movements — 'out' for +delta, 'in' for -delta (return to stock)
    const applied: Array<{ itemId: string; reverseType: 'in' | 'out'; qty: number }> = [];
    try {
      for (const d of deltas) {
        const qty = Math.abs(d.delta) * uomFactor(d.sample.category || inv.category, d.sample.unit || '', (d.sample as any).unitWeight);
        const movementType: 'in' | 'out' = d.delta > 0 ? 'out' : 'in';
        whs.addMovement({
          itemId: d.itemId, type: movementType, quantity: qty,
          unitPrice: Number(d.sample.unitPrice) || 0,
          reason: 'sale',
          date: inv.deliveryDate || inv.date || '',
          partyId: inv.partyId || '',
          notes: `فروش — فاکتور ${inv.number || ''}`,
          sourceModule: 'tra', sourceId: inv.id,
        } as any);
        applied.push({ itemId: d.itemId, reverseType: movementType === 'out' ? 'in' : 'out', qty });

        for (const it of outItems) {
          if (isStockItem(it, inv) && stockKey(it) === d.key) {
            (it as any).stockItemId = d.itemId;
          }
        }
      }
    } catch (e) {
      console.error('[applyInvoiceStock/sale] movement failed — rolling back', applied.length, 'movements:', e);
      for (const a of applied) {
        try {
          whs.addMovement({
            itemId: a.itemId, type: a.reverseType, quantity: a.qty,
            unitPrice: 0, reason: 'adjustment',
            date: inv.deliveryDate || inv.date || '',
            notes: 'rollback بعد از خطا',
            sourceModule: 'tra', sourceId: inv.id,
          } as any);
        } catch (e2) { console.error('[applyInvoiceStock/sale] rollback movement failed:', e2); }
      }
      throw e;
    }

    return outItems;
  }

  if (inv.type !== 'purchase') return inv.items;
  const whs = useWhs.getState();
  const outItems: InvoiceItem[] = (inv.items || []).map(it => ({ ...it }));

  const prevQtyByKey = new Map<string, number>();
  if (prev) {
    for (const it of prev.items || []) {
      if (!isStockItem(it, prev)) continue;
      const key = stockKey(it);
      if (!key || key === '|') continue;
      prevQtyByKey.set(key, (prevQtyByKey.get(key) || 0) + (Number(it.quantity) || 0));
    }
  }

  const newQtyByKey = new Map<string, number>();
  for (const it of outItems) {
    if (!isStockItem(it, inv)) continue;
    const key = stockKey(it);
    if (!key || key === '|') continue;
    newQtyByKey.set(key, (newQtyByKey.get(key) || 0) + (Number(it.quantity) || 0));
  }

  const deltaByKey = new Map<string, { delta: number; sample: InvoiceItem }>();
  for (const [key, newQty] of newQtyByKey) {
    const prevQty = prevQtyByKey.get(key) || 0;
    const delta = newQty - prevQty;
    if (delta !== 0) {
      const sample = outItems.find(it => isStockItem(it, inv) && stockKey(it) === key);
      if (sample) deltaByKey.set(key, { delta, sample });
    }
  }

  for (const [key, { delta, sample }] of deltaByKey) {
    const itemId = ensureItem(sample, inv, whs);
    if (!itemId) continue;
    try {
      whs.addMovement({
        itemId, type: (delta > 0 ? 'in' : 'out') as any, quantity: Math.abs(delta) * uomFactor(sample.category || inv.category, sample.unit || '', (sample as any).unitWeight),
        unitPrice: Number(sample.unitPrice) || 0,
        reason: 'purchase',
        date: inv.deliveryDate || inv.date || '',
        partyId: inv.partyId || '',
        notes: `فاکتور ${inv.number || ''}${sample.description ? ' — ' + sample.description : ''}`,
        sourceModule: 'tra', sourceId: inv.id,
        
        expiryDate: sample.expiryDate,
        flockId: sample.flockId || '',
        batchNo: sample.batchNo || generateBatchNo(inv, sample, whs),
      } as any);
    } catch (e) {
      console.error('[applyInvoiceStock] addMovement failed:', e);
      console.warn('[applyInvoiceStock] movement done:', { itemId, qty: Math.abs(delta) * uomFactor(sample.category || inv.category, sample.unit || '', (sample as any).unitWeight), factor: uomFactor(sample.category || inv.category, sample.unit || '', (sample as any).unitWeight), rawDelta: delta });
      continue;
    }
    for (const it of outItems) {
      if (isStockItem(it, inv) && stockKey(it) === key) {
        it.stockItemId = itemId;
      }
    }
  }

  return outItems;
}
