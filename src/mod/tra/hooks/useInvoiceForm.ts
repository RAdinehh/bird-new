import { t } from '../../../shr/domain/dictionary';
/**
 * useInvoiceForm — state و منطق فرم فاکتور
 */
import { getGlobalFormat } from '../../../shr/units/useFormat';

import { useEffect, useState, useMemo } from 'react';
import { verifyInvariantsIfDev } from '../../../shr/dev/invariants';
import { logAction } from '../../../cor/logger/auditLog';
import { format as formatJ, differenceInCalendarDays } from 'date-fns-jalali';
import { parseJalali } from '../../../shr/date/jalali';
import { toFa, toEn } from '../../../shr/utils/fa';
import { useFlk } from '../../flk/store';
import { paidSum, calcItemTotal, generateInstallments, remaining, computePartyCredit, buildAdvanceAllocations, type Invoice, type InvoiceItem, type Payment } from '../store';
import { createInvoiceSchema } from '../../../shr/validation/rules/tra';
import { recordHistory } from '../../../shr/intelligence';
import { emptyForm as empty, type F } from '../types-invoice';
import { toastMsg } from '../../../cor/store/toast';

function isSameInvoiceIdentity(a: Partial<InvoiceItem>, b: Partial<InvoiceItem>, defaultCat: string): boolean {
  const catA = a.category || defaultCat;
  const catB = b.category || defaultCat;
  return (
    catA === catB &&
    (a.unit || '') === (b.unit || '') &&
    (a.unitPrice || 0) === (b.unitPrice || 0) &&
    (a.priceUnit || '') === (b.priceUnit || '') &&
    (a.flockId || '') === (b.flockId || '') &&
    (a.hatchId || '') === (b.hatchId || '') &&
    (a.stockItemId || '') === (b.stockItemId || '') &&
    (a.birdId || '') === (b.birdId || '') &&
    (a.breedId || '') === (b.breedId || '') &&
    (a.description || '').trim() === (b.description || '').trim()
  );
}
import { showConfirmAsync } from '../../../cor/store/dialog';

import { checkHallCapacity } from '../../flk/api/hallCapacity';
import { useHal } from '../../hal/store';
import { useBreedStandard } from '../../../shr/hooks/useBreedStandard';


// ═══ نقشه استاندارد واحدها (UoM) بر اساس دسته‌بندی ═══
import { UOM_RULES, getDefaultUnit as _getDefaultUnit } from '../../../shr/units/uom';
export type { UOMUnit } from '../../../shr/units/uom';

// 🆕 منبع یکتای UOM — alias به shr/units/uom.ts
export const UOM_CATEGORIES = UOM_RULES;

/** آیا واحد انتخابی نیاز به ضریب دستی (unitWeight) دارد؟ */
export function unitNeedsWeight(cat: string, unit: string): boolean {
  const uom = UOM_CATEGORIES[cat];
  if (!uom) return false;
  const u = uom.units.find(x => x.value === unit);
  return !!u && u.factor === null;
}

/** ضریب تبدیل نهایی: از factor یا unitWeight */
export function resolveUomFactor(cat: string, unit: string, unitWeight?: number | null): number {
  const uom = UOM_CATEGORIES[cat];
  if (!uom) return 1;
  const u = uom.units.find(x => x.value === unit);
  if (!u) return 1;
  if (u.factor !== null) return u.factor;
  return unitWeight && unitWeight > 0 ? unitWeight : 1;
}


/** محاسبه ضریب تبدیل مقدار به واحد مبنای قیمت (priceUnit) */
export function resolveItemPriceFactor(
  cat: string,
  unit: string,
  unitWeight?: number | null,
  priceUnit?: string,
  liveWeight?: number | null,
  quantity?: number | null
): number {
  const catRule = UOM_CATEGORIES[cat];
  const units: any[] = catRule?.units || [];
  const unitDef = units.find((u: any) => u.value === unit);

  const qtyToBase = (() => {
    if (unitDef && unitDef.factor !== null && unitDef.factor !== undefined) return Number(unitDef.factor) || 1;
    if (unitWeight && Number(unitWeight) > 0) return Number(unitWeight);
    if ((priceUnit === 'perKg' || priceUnit === 'per_kg') && liveWeight && liveWeight > 0 && quantity && quantity > 0) {
      return liveWeight / quantity;
    }
    return 1;
  })();

  const targetPriceUnit = priceUnit || unit;
  if (!targetPriceUnit || targetPriceUnit === unit) {
    return 1;
  }

  if (targetPriceUnit === 'perKg' || targetPriceUnit === 'per_kg') {
    if (liveWeight && liveWeight > 0 && quantity && quantity > 0) {
      return liveWeight / quantity;
    }
    return qtyToBase;
  }

  const priceUnitDef = units.find((u: any) => u.value === targetPriceUnit);
  if (!priceUnitDef) return 1;

  if (priceUnitDef.factor !== null && priceUnitDef.factor !== undefined && Number(priceUnitDef.factor) > 0) {
    return qtyToBase / Number(priceUnitDef.factor);
  }

  if (unitWeight && Number(unitWeight) > 0) {
    return qtyToBase / Number(unitWeight);
  }

  return 1;
}

export function getUnitForCategory(cat: string): string {
  return UOM_CATEGORIES[cat]?.default || 'pcs';
}

export function useInvoiceForm(params: {
  kind: 'purchase' | 'sale';
  invoices: Invoice[];
  contacts: any[];
  flocks?: any[];
  whsItems?: any[];
  allocations?: any[];
  addInvoice: (i: any) => string | undefined;
  updateInvoice: (id: string, patch: any) => void;
}) {
  // invoices از پارامترها گرفته می‌شود اما در openNew استفاده نمی‌شود
  // (جلوگیری از کپی داده‌ی قبلی در فرم جدید)
  const { kind, contacts, flocks = [], whsItems = [], allocations = [], invoices = [], addInvoice, updateInvoice } = params;
  const isPurchase = kind === 'purchase';

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<F>(empty(isPurchase));
  const [err, setErr] = useState('');


  // محاسبه‌ی parties بر اساس form.category
  const parties = (() => {
    if (!isPurchase) return contacts.filter((c) => c.roles.includes('customer'));
    const allSuppliers = contacts.filter((c) => c.roles.includes('supplier'));
    const cat = form?.category || '';
    if (!cat || cat === 'other') return allSuppliers;
    const matching = allSuppliers.filter((c) =>
      Array.isArray(c.supplierTypes) && c.supplierTypes.includes(cat)
    );
    return matching.length > 0 ? matching : allSuppliers;
  })();

  const num = (s: string) => s ? parseFloat(toEn(s).replace('٫','.')) || 0 : 0;

  // محاسبات
  useEffect(() => {
    let changed = false;
    const newItems = form.items.map(it => {
      const cat = it.category || form.category;
      const unit = it.unit || 'pcs';
      const unitDef = UOM_CATEGORIES[cat]?.units.find((u: any) => u.value === unit);
      const factor = resolveItemPriceFactor(cat, unit, it.unitWeight, it.priceUnit, it.liveWeight, it.quantity);
      const expected = calcItemTotal(it.quantity || 0, it.unitPrice || 0, it.discountType, it.discountValue, factor) + (it.shipping || 0);
      if (Math.abs(expected - (it.total || 0)) > 0.1) {
        changed = true;
        return { ...it, total: expected };
      }
      return it;
    });
    if (changed) {
      setForm(f => ({ ...f, items: newItems }));
    }
  }, [form.items, form.category]);

  const total = useMemo(
    () => form.items.reduce((acc, it) => {
      const cat = it.category || form.category;
      const unit = it.unit || 'pcs';
      const unitDef = UOM_CATEGORIES[cat]?.units.find((u: any) => u.value === unit);
      const factor = resolveItemPriceFactor(cat, unit, it.unitWeight, it.priceUnit, it.liveWeight, it.quantity);
      return acc + calcItemTotal(it.quantity || 0, it.unitPrice || 0, it.discountType, it.discountValue, factor) + (it.shipping || 0);
    }, 0),
    [form.items, form.category]
  );
  const paid = useMemo(() => paidSum(form.payments), [form.payments]);

  // 🆕 Hoisted: must be top-level (was inside async save → Invalid hook call)
  const breedStd = useBreedStandard();
  const rem = Math.max(0, total - paid);

  // اقلام
  const addItem = () => setForm(f => {
    const cat = f.category || (isPurchase ? 'chick' : 'egg');
    const defaultUnit = getUnitForCategory(cat);
    return { ...f, items: [...f.items, {
      id: crypto.randomUUID(), description: '', unit: defaultUnit,
      quantity: 0, unitPrice: 0, total: 0, itemId: '', movementId: '',
      discountType: '', discountValue: 0, shipping: 0,
    }] };
  });
  const updateItem = (id: string, patch: Partial<InvoiceItem>) => {
    setForm(f => {
      const target = f.items.find(x => x.id === id);
      if (!target) return f;

      const nx = { ...target, ...patch };
      const cat = nx.category || f.category;
      const unit = nx.unit || 'pcs';
      const catUnits: any[] = UOM_CATEGORIES[cat]?.units || [];
      const unitDef = catUnits.find((u: any) => u.value === unit);
      if (patch.unit !== undefined && patch.priceUnit === undefined) {
        const curPriceDef = catUnits.find((u: any) => u.value === nx.priceUnit);
        const sameDim = curPriceDef && unitDef && curPriceDef.dimension === unitDef.dimension && curPriceDef.factor !== null && unitDef.factor !== null;
        if (!sameDim && nx.priceUnit !== 'perKg' && nx.priceUnit !== 'per_kg') {
          nx.priceUnit = unit as any;
        }
      }
      const factor = resolveItemPriceFactor(cat, unit, nx.unitWeight, nx.priceUnit, nx.liveWeight, nx.quantity);
      nx.total = calcItemTotal(nx.quantity, nx.unitPrice, nx.discountType, nx.discountValue, factor) + (nx.shipping || 0);

      // auto-calc gender counts intelligently for chick/adult
      if ((cat === 'chick' || cat === 'adult') && (patch.quantity !== undefined || patch.maleCount !== undefined || patch.femaleCount !== undefined || patch.flockId !== undefined)) {
        const m = Number(nx.maleCount) || 0;
        const fe = Number(nx.femaleCount) || 0;
        const q = Number(nx.quantity) || 0;
        const rem = Math.max(0, q - m - fe);

        if (kind === 'purchase') {
          nx.unknownCount = rem;
        } else {
          const flkObj = nx.flockId ? useFlk.getState().flocks.find(x => x.id === nx.flockId) : undefined;
          const availU = flkObj?.unknownCount ?? 0;
          const availM = flkObj?.maleCount ?? 0;
          const availF = flkObj?.femaleCount ?? 0;

          if (!flkObj || availU > 0) {
            nx.unknownCount = flkObj ? Math.min(rem, availU) : rem;
          } else {
            // گله تعیین‌جنسیت شده (unknownCount === 0): هرگز نامشخص را پر نکن
            nx.unknownCount = 0;
            if (patch.flockId !== undefined && m === 0 && fe === 0 && q > 0) {
              // اگر فقط یک جنسیت در گله موجود است، همان را پیشنهاد بده
              if (availM > 0 && availF === 0) nx.maleCount = Math.min(q, availM);
              else if (availF > 0 && availM === 0) nx.femaleCount = Math.min(q, availF);
            }
          }
        }
      }

      const identityFields = ['flockId', 'hatchId', 'stockItemId', 'unit', 'unitPrice', 'birdId', 'breedId', 'description'];
      const isIdentityChange = Object.keys(patch).some(k => identityFields.includes(k));

      if (isIdentityChange) {
        const duplicate = f.items.find(y => y.id !== id && isSameInvoiceIdentity(y, nx, f.category || ''));
        if (duplicate) {
          const dupUnitDef = UOM_CATEGORIES[cat]?.units.find((u: any) => u.value === (duplicate.unit || 'pcs'));
          const dupFactor = (() => {
            if (dupUnitDef && dupUnitDef.factor !== null) return dupUnitDef.factor;
            if (duplicate.unitWeight) return duplicate.unitWeight;
            if ((duplicate.priceUnit === 'perKg' || duplicate.priceUnit === 'per_kg') && duplicate.liveWeight && duplicate.liveWeight > 0 && duplicate.quantity && duplicate.quantity > 0) {
              return duplicate.liveWeight / duplicate.quantity;
            }
            return 1;
          })();

          const mergedQty = (duplicate.quantity || 0) + (nx.quantity || 0);
          const mergedLiveWeight = (duplicate.liveWeight || 0) + (nx.liveWeight || 0);
          const mergedFactor = (() => {
            if ((duplicate.priceUnit === 'perKg' || duplicate.priceUnit === 'per_kg') && mergedLiveWeight > 0 && mergedQty > 0) {
              return mergedLiveWeight / mergedQty;
            }
            return dupFactor;
          })();

          const mergedObj = {
            ...duplicate,
            quantity: mergedQty,
            healthyCount: (duplicate.healthyCount != null || nx.healthyCount != null) ? ((duplicate.healthyCount || 0) + (nx.healthyCount || 0)) : null,
            maleCount: (duplicate.maleCount != null || nx.maleCount != null) ? ((duplicate.maleCount || 0) + (nx.maleCount || 0)) : null,
            femaleCount: (duplicate.femaleCount != null || nx.femaleCount != null) ? ((duplicate.femaleCount || 0) + (nx.femaleCount || 0)) : null,
            unknownCount: (duplicate.unknownCount != null || nx.unknownCount != null) ? ((duplicate.unknownCount || 0) + (nx.unknownCount || 0)) : null,
            liveWeight: (duplicate.liveWeight != null || nx.liveWeight != null) ? mergedLiveWeight : null,
            total: calcItemTotal(mergedQty, duplicate.unitPrice, duplicate.discountType, duplicate.discountValue, mergedFactor) + (duplicate.shipping || 0)
          };

          setTimeout(() => toastMsg.info('قلم تکراری ادغام شد — مقدار جمع شد'), 0);
          return { ...f, items: f.items.filter(y => y.id !== id).map(y => y.id === duplicate.id ? mergedObj : y) };
        }
      }

      return { ...f, items: f.items.map(x => x.id === id ? nx : x) };
    });
  };
  const removeItem = (id: string) => setForm(f => ({ ...f, items: f.items.filter(x => x.id !== id) }));

  // پرداخت‌ها
  const addPayment = () => setForm(f => ({ ...f, payments: [...f.payments, {
    id: crypto.randomUUID(), date: f.date, amount: 0, method: 'cash' as const,
    checkNo: '', bank: '', dueDate: '', notes: '',
  }] }));
  const updatePayment = (id: string, patch: Partial<Payment>) =>
    setForm(f => ({ ...f, payments: f.payments.map(x => x.id === id ? { ...x, ...patch } : x) }));
  const removePayment = (id: string) =>
    setForm(f => ({ ...f, payments: f.payments.filter(x => x.id !== id) }));

  // باز کردن فرم جدید — همیشه خالی (فقط تاریخ امروز)
  // ⚠️ هرگز داده‌ی فاکتور قبلی کپی نمی‌شود (جلوگیری از ساخت تصادفی رکورد تکراری)
  const openNew = () => {
    if (parties.length === 0) { toastMsg.error(isPurchase ? 'اول یک فروشنده تعریف کنید' : 'اول یک مشتری تعریف کنید'); return; }
    const today = formatJ(new Date(), 'yyyy/MM/dd');
    setForm({
      ...empty(isPurchase),
      date: today,
    });
    setErr(''); setOpen(true);
  };

  // ویرایش
  const openEdit = (inv: Invoice) => {
    if (inv.paidAt) {
      // 🆕 فیکس: اگر paidAt دارد ولی remaining > 0 → داده ناسازگار
      // Aging این را نشان می‌دهد (چون remaining > 0)، پس ویرایش باید باز شود
      // ⚠️ مهم: باید با allocations حساب شود (مثل Aging) — نه فقط از inv.payments
      const rem = remaining(inv, allocations);
      if (rem > 0.5) {
        console.warn('[openEdit] paidAt set but remaining > 0, allowing edit:', inv.id, rem);
      } else {
        toastMsg.error('فاکتور تسویه‌شده — ابتدا Reopen کنید');
        return;
      }
    }
    setForm({
      id: inv.id, date: inv.date, partyId: inv.partyId, category: inv.category,
      items: (inv.items || []).map((it: any) => {
        const linkedId = it.existingFlockId || it.flockId || (inv as any).relatedFlockId || '';
        return linkedId ? { ...it, existingFlockId: linkedId, flockId: it.flockId || linkedId } : it;
      }),
      paymentTerms: inv.paymentTerms || 'cash',
      installmentCount: inv.installmentCount ? getGlobalFormat().code(inv.installmentCount) : '1',
      installmentGapDays: inv.installmentGapDays ? getGlobalFormat().code(inv.installmentGapDays) : '30',
      customDueDate: inv.customDueDate || '',
      cashDiscountPct: inv.cashDiscountPct ? String(inv.cashDiscountPct) : '',
      cashDiscountDays: inv.cashDiscountDays ? String(inv.cashDiscountDays) : '',
      isPreorder: inv.isPreorder ?? false,
      deliveryDate: inv.deliveryDate || '',
      advanceType: (inv.advancePercent && inv.advancePercent > 0) ? 'percent' : 'amount',
      advanceValue: (inv.advancePercent && inv.advancePercent > 0)
        ? getGlobalFormat().code(inv.advancePercent)
        : (inv.advancePayment ? getGlobalFormat().code(inv.advancePayment) : ''),
      dueDate: inv.dueDate || '',
      payments: inv.payments || [],
      relatedFlockId: (inv as any).relatedFlockId || '',
      relatedDealId: (inv as any).relatedDealId || '',
      relatedSettlementId: (inv as any).relatedSettlementId,
      sourceType: (inv as any).sourceType,
      notes: inv.notes || '',
      installments: inv.installments || [],
    });
    setErr(''); setOpen(true);
  };

  // ذخیره
  const save = async () => {
    // ═══ فیلتر اقلام کاملاً خالی ═══
    const isEmptyItem = (it: any) =>
      (Number(it.quantity) || 0) === 0 &&
      (Number(it.unitPrice) || 0) === 0 &&
      !String(it.description || '').trim();

    const cleanedItems = (form.items || []).filter((it: any) => !isEmptyItem(it));
    if (cleanedItems.length === 0) {
      setErr('حداقل یک قلم با تعداد یا قیمت وارد کنید');
      return;
    }

    // ═══ فیلتر پرداخت‌های خالی ═══
    const cleanPayments = (form.payments || []).filter((p: any) => (Number(p.amount) || 0) > 0);

    // ═══ اعتبارسنجی Zod (منبع حقیقت) ═══
    const validationData = {
      type: kind,
      date: form.date || '',
      partyId: form.partyId || '',
      category: form.category || '',
      items: cleanedItems.map(it => ({
        ...it,
        category: it.category || form.category,
      })),
      discount: 0,
      shipping: 0,
      total,
      payments: cleanPayments,
      dueDate: form.dueDate || '',
      relatedFlockId: form.relatedFlockId || '',
      relatedEntryId: '',
      relatedDealId: (form as any).relatedDealId || '',
      relatedSettlementId: (form as any).relatedSettlementId,
      sourceType: (form as any).sourceType,
      notes: form.notes?.trim() || '',
      paymentTerms: form.paymentTerms,
      isPreorder: form.isPreorder,
      deliveryDate: form.deliveryDate || '',
    };
    const zodResult = createInvoiceSchema({ flocks, whsItems, contacts, invoices, allocations, isEdit: !!form.id, prevInvoice: form.id ? invoices.find((i: any) => i.id === form.id) : undefined } as any).safeParse(validationData);
    if (!zodResult.success) {
      const firstErr = zodResult.error.issues[0];
      const path = firstErr.path.join('.');
      const itemMatch = path.match(/^items\.(\d+)\./);
      // inline errors shown by useFormErrors (showError)
      void itemMatch; void firstErr;
      return;
    }
    // ═══ پایان اعتبارسنجی Zod ═══
    
    // inline errors shown by useFormErrors (showError)
    if (!form.partyId) return;
    if (!form.date.trim()) return;

    // ─── اعتبارسنجی منطقی تاریخ فاکتور (جلوگیری از اشتباه تایپی سال/آینده) ───
    const parsedInvoiceDate = parseJalali(form.date.trim());
    if (parsedInvoiceDate) {
      const todayDate = new Date();
      todayDate.setHours(0, 0, 0, 0);
      const diffFromToday = differenceInCalendarDays(parsedInvoiceDate, todayDate);

      if (!form.isPreorder && diffFromToday > 0) {
        setErr(
          `تاریخ فاکتور قطعی نمی‌تواند در آینده (${getGlobalFormat().date(form.date)}) باشد. ` +
          `برای ثبت سفارش آینده از گزینه «پیش‌خرید / پیش‌فروش» استفاده کنید.`
        );
        return;
      }

      if (diffFromToday < -90) {
        const pastDays = Math.abs(diffFromToday);
        const confirmOldDate = await showConfirmAsync(
          '⚠️ هشدار تاریخ قدیمی فاکتور',
          `تاریخ انتخاب‌شده (${getGlobalFormat().date(form.date)}) مربوط به ${getGlobalFormat().count(pastDays)} روز قبل است.\n` +
          `ثبت فاکتور با تاریخ قدیمی ممکن است تراز صورت‌حساب‌های گذشته و سن گله را تغییر دهد.\n\nآیا از صحت این تاریخ مطمئن هستید؟`,
          {}
        );
        if (!confirmOldDate) return;
      }
    }


    // ─── اعتبارسنجی نرم (Soft Validation) ───
    const unlinkedStockLabels: string[] = [];
    const missingBreedLabels: string[] = [];
    const missingFlockLabels: string[] = [];

    cleanedItems.forEach((it, idx) => {
      const itemAny = it as any;
      const cat = itemAny.category || form.category;
      const numLabel = `قلم ${getGlobalFormat().count(idx + 1)}`;
      const rawName = itemAny.name || itemAny.itemName || itemAny.title || '';
      const itemTitle = String(rawName).trim() ? `${numLabel} (${String(rawName).trim()})` : numLabel;

      if (kind === 'purchase') {
        if ((cat === 'chick' || cat === 'adult') && !itemAny.breedId && !itemAny.birdId) {
          missingBreedLabels.push(itemTitle);
        }
        if (['feed', 'medicine', 'vaccine', 'herbal'].includes(cat) && !itemAny.itemId && !itemAny.stockItemId) {
          unlinkedStockLabels.push(itemTitle);
        }
      } else {
        if ((cat === 'chick' || cat === 'adult') && !itemAny.flockId) {
          missingFlockLabels.push(itemTitle);
        }
      }
    });

    const warnings: string[] = [];
    if (unlinkedStockLabels.length > 0) {
      warnings.push(`${unlinkedStockLabels.join(' و ')} به انبار وصل نیست — کالای جدید به صورت خودکار ثبت و لینک می‌شود.`);
    }
    if (missingBreedLabels.length > 0) {
      warnings.push(`${missingBreedLabels.join(' و ')}: نژاد یا پرنده انتخاب نشده و گله جدید ساخته نمی‌شود.`);
    }
    if (missingFlockLabels.length > 0) {
      warnings.push(`${missingFlockLabels.join(' و ')}: گله مبدا انتخاب نشده و از موجودی گله کم نمی‌شود.`);
    }

    if (warnings.length > 0) {
      const ok = await showConfirmAsync(
        '⚠️ تأیید ذخیره فاکتور',
        warnings.join('\n') + '\n\nادامه می‌دهید؟',
        {}
      );
      if (!ok) return;
    }
    // ────────────────────────────────────────
    // ═══ چک گله تکراری + دیالوگ تأیید (Odoo/SAP standard) ═══
    // 🆕 فیکس: اگر کاربر از قبل گله موجود را انتخاب کرده، پیام تکراری نده
    const hasExistingLink = cleanedItems.some((it: any) => it.existingFlockId);
    if (kind === 'purchase' && !hasExistingLink) {
      const flkState = useFlk.getState();
      const duplicates: Array<{ item: any; dup: any }> = [];
      const prevInvForDup = form.id ? invoices.find((i: any) => i.id === form.id) : undefined;
      for (const it of cleanedItems as any[]) {
        const cat = it.category || form.category;
        if (cat !== 'chick' && cat !== 'adult') continue;
        if (it.existingFlockId) continue;
        const prevSameFlock = prevInvForDup && (prevInvForDup.items || []).find((pit: any) => pit.id === it.id && (pit.flockId || pit.existingFlockId));
        if (prevSameFlock) continue;
        if (!it.birdId || !it.breedId) continue;
        const incomingHall = String(it.hallId || '');
        const dup = flkState.flocks.find((f: any) =>
          f.status === 'active' &&
          (f.birdId || '') === it.birdId &&
          (f.breedId || '') === it.breedId &&
          String(f.hallId || '') === incomingHall
        );
        if (dup) duplicates.push({ item: it, dup });
      }

      if (duplicates.length > 0) {
        const dup = duplicates[0].dup;
        const hallHint = dup.hallId ? '' : ' (بدون سالن)';
        const count = duplicates.length;
        const msg =
          `گله مشابه موجود است:\n«${dup.name}»${hallHint}\n` +
          `${getGlobalFormat().count(dup.currentCount || 0)} پرنده\n\n` +
          (count > 1 ? `(${getGlobalFormat().count(count)} مورد مشابه یافت شد)\n\n` : '') +
          `با تأیید، گله جدید ساخته می‌شود.\n` +
          `برای اتصال به گله موجود، «لغو» را بزنید و از «اتصال به گله» استفاده کنید.`;

        const ok = await showConfirmAsync('⚠️ گله تکراری', msg, {
          confirmText: 'ادامه بده',
          cancelText: t('action_cancel'),
        });
        if (!ok) {
          return;
        }
        try {
          logAction('other', 'tra', `تایید ساخت گله تکراری — ${count} مورد: ${dup.name}`);
        } catch {}
      }
    }

    // ═══ VALIDATION: چک ظرفیت سالن/بخش با پشتیبانی از ویرایش، تغییر گله و چند قلم هم‌زمان ═══
    if (kind === 'purchase') {
      const flkState = useFlk.getState();
      const halState = useHal.getState();
      const prevInv = form.id ? invoices.find((i: any) => i.id === form.id) : undefined;
      const prevItems = prevInv ? (prevInv.items || []) : [];

      let virtualFlocks = flkState.flocks.map((f: any) => ({ ...f }));

      if (prevInv) {
        for (const pit of prevItems as any[]) {
          const pCat = pit.category || prevInv.category;
          if (pCat !== 'chick' && pCat !== 'adult') continue;
          const pCount = Number(pit.healthyCount ?? pit.quantity) || 0;
          const pFlockId = (prevInv as any).relatedFlockId || pit.flockId || pit.existingFlockId || '';
          if (pFlockId && pCount > 0) {
            virtualFlocks = virtualFlocks.map((vf: any) =>
              vf.id === pFlockId
                ? { ...vf, currentCount: Math.max(0, (vf.currentCount || 0) - pCount) }
                : vf
            );
          }
        }
      }

      for (let idx = 0; idx < cleanedItems.length; idx++) {
        const it: any = cleanedItems[idx];
        const cat = it.category || form.category;
        if (cat !== 'chick' && cat !== 'adult') continue;

        const newCount = Number(it.healthyCount ?? it.quantity) || 0;
        if (newCount <= 0) continue;

        if (it.existingFlockId) {
          const f = virtualFlocks.find((x: any) => x.id === it.existingFlockId);
          if (!f) continue;

          const targetHallId = it.hallId || f.hallId;
          const targetZoneId = it.zoneId !== undefined ? it.zoneId : f.zoneId;

          if (targetHallId) {
            const totalFutureCount = (f.currentCount || 0) + newCount;
            const capCheck = checkHallCapacity(
              targetHallId, targetZoneId, totalFutureCount,
              virtualFlocks, halState.halls, halState.zones,
              breedStd, it.existingFlockId, it.breedId || f.breedId
            );

            if (capCheck && !capCheck.ok) {
              const scope = capCheck.scope === 'zone' ? `بخش ${capCheck.scopeName}` : `سالن ${capCheck.scopeName}`;
              const msg = `انتقال/افزایش گله به ${scope} ممکن نیست: ظرفیت تکمیل است.\n` +
                          `ظرفیت کل: ${getGlobalFormat().count(capCheck.capacity)}\n` +
                          `استفاده شده (با احتساب انتقال): ${getGlobalFormat().count(capCheck.current)}\n` +
                          `بیشبود: ${getGlobalFormat().count(capCheck.over)} پرنده`;
              setErr(msg);
              return;
            }
          }

          virtualFlocks = virtualFlocks.map((vf: any) =>
            vf.id === it.existingFlockId
              ? {
                  ...vf,
                  currentCount: (vf.currentCount || 0) + newCount,
                  hallId: targetHallId || vf.hallId,
                  zoneId: targetZoneId !== undefined ? targetZoneId : vf.zoneId,
                }
              : vf
          );
        } else {
          const hallId = it.hallId || '';
          const zoneId = it.zoneId || '';

          if (hallId) {
            const capCheck = checkHallCapacity(
              hallId, zoneId, newCount,
              virtualFlocks, halState.halls, halState.zones,
              breedStd, undefined, it.breedId
            );

            if (capCheck && !capCheck.ok) {
              const scope = capCheck.scope === 'zone' ? `بخش ${capCheck.scopeName}` : `سالن ${capCheck.scopeName}`;
              const msg = `ظرفیت ${scope} تکمیل است.\n` +
                          `ظرفیت کل: ${getGlobalFormat().count(capCheck.capacity)}\n` +
                          `استفاده شده: ${getGlobalFormat().count(capCheck.current)}\n` +
                          `بیشبود: ${getGlobalFormat().count(capCheck.over)} پرنده`;
              setErr(msg);
              return;
            }
          }

          virtualFlocks.push({
            id: `__virtual_${idx}`,
            status: 'active',
            hallId,
            zoneId,
            breedId: it.breedId || '',
            currentCount: newCount,
          });
        }
      }
    }

    const normalizedItems = cleanedItems.map((it: any) => {
      const cat = it.category || form.category;
      const unit = it.unit || getUnitForCategory(cat);
      const pUnit = it.priceUnit || unit;
      if (pUnit !== unit && it.unitPrice && Number(it.unitPrice) > 0) {
        const catUnits: any[] = UOM_CATEGORIES[cat]?.units || [];
        const uDef = catUnits.find((u: any) => u.value === unit);
        const pDef = catUnits.find((u: any) => u.value === pUnit);
        if (uDef && pDef && uDef.factor !== null && pDef.factor !== null && Number(pDef.factor) > 0) {
          const ratioToUnit = Number(uDef.factor) / Number(pDef.factor);
          return {
            ...it,
            unitPrice: Number((Number(it.unitPrice) * ratioToUnit).toFixed(4)),
            priceUnit: unit,
          };
        }
      }
      return { ...it, priceUnit: pUnit };
    });
    const data: any = {
      type: kind, date: form.date, partyId: form.partyId, category: form.category,
      items: normalizedItems, discount: 0, shipping: 0, total, payments: cleanPayments,
      dueDate: form.dueDate, relatedFlockId: form.relatedFlockId || '',
      relatedEntryId: '', notes: form.notes.trim(),
      paymentTerms: form.paymentTerms,
      installmentCount: form.paymentTerms === 'installment' ? (parseInt(toEn(form.installmentCount)) || 1) : undefined,
      installmentGapDays: form.paymentTerms === 'installment' ? (parseInt(toEn(form.installmentGapDays)) || 30) : undefined,
      customDueDate: form.paymentTerms === 'custom' ? form.customDueDate : '',
      cashDiscountPct: form.cashDiscountPct ? parseFloat(toEn(form.cashDiscountPct)) : undefined,
      cashDiscountDays: form.cashDiscountDays ? parseInt(toEn(form.cashDiscountDays)) : undefined,
      isPreorder: form.category === 'other' ? false : form.isPreorder,
      deliveryDate: (form.category !== 'other' && form.isPreorder) ? form.deliveryDate : '',
      advancePercent: form.isPreorder && form.advanceType === 'percent' ? num(form.advanceValue) : 0,
      advancePayment: form.isPreorder ? (
        form.advanceType === 'percent' 
          ? (total * (num(form.advanceValue) / 100)) 
          : num(form.advanceValue)
      ) : 0,
    };
    if (form.paymentTerms === 'installment') {
      const cnt = parseInt(toEn(form.installmentCount)) || 0;
      const gap = parseInt(toEn(form.installmentGapDays)) || 30;
      const advance = form.isPreorder ? (
        form.advanceType === 'percent' 
          ? (total * (num(form.advanceValue) / 100)) 
          : num(form.advanceValue)
      ) : 0;
      const savedInst = form.installments || [];
      const savedSum = savedInst.reduce((a: number, x: any) => a + (x.amount || 0), 0);
      const expectedSum = Math.max(0, total - advance);
      const isStale = savedInst.length !== cnt || Math.abs(savedSum - expectedSum) > 100;
      if (savedInst.length > 0 && !isStale) {
        data.installments = savedInst;
      } else {
        data.installments = generateInstallments(total, cnt, gap, form.date, advance);
      }
    } else {
      data.installments = [];
    }
    // 🆕 فاز ۱: چک سقف اعتبار
    if (form.partyId && total > 0) {
      const _contact = contacts.find((c: any) => c.id === form.partyId);
      const _limit = Number(_contact?.creditLimit) || 0;
      if (_limit > 0) {
        const _currentCredit = computePartyCredit(form.partyId, invoices, allocations);
        const _oldTotal = form.id ? (invoices.find((i: any) => i.id === form.id)?.total || 0) : 0;
        const _newCredit = _currentCredit - total + _oldTotal;
        const _newDebt = Math.max(0, -_newCredit);
        if (_newDebt > _limit) {
          const _over = _newDebt - _limit;
          const _ok = await showConfirmAsync(
            'عبور از سقف اعتبار',
            `بدهی این طرف پس از این فاکتور ${getGlobalFormat().money(_newDebt, { withUnit: false })} تومان می‌شود که ${getGlobalFormat().money(_over, { withUnit: false })} تومان از سقف اعتبار (${getGlobalFormat().money(_limit, { withUnit: false })} تومان) بیشتر است. ادامه می‌دهید؟`,
            { confirmText: 'ادامه', cancelText: t('action_cancel') }
          );
          if (!_ok) return;
        }
      }
    }
        // 🆕 فاز ۳: استفاده از پیش‌پرداخت (unapplied advances)
    if (form.useAdvance && form.partyId && total > 0) {
      const _advAllocs = buildAdvanceAllocations(form.partyId, total, form.date);
      for (const _a of _advAllocs) {
        data.payments = [
          ...(data.payments || []),
          {
            id: crypto.randomUUID(),
            date: _a.date,
            amount: _a.amount,
            method: 'cash',
            type: 'advance',
            partyPaymentId: _a.partyPaymentId,
            checkNo: '',
            bank: '',
            dueDate: '',
            notes: 'مصرف از پیش‌پرداخت',
          },
        ];
      }
    }

if (form.id) {
      updateInvoice(form.id, data);
      verifyInvariantsIfDev();
    } else {
      try {
        addInvoice(data);
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        setErr('ذخیره ناموفق: ' + msg);
        return;
      }
      verifyInvariantsIfDev();
      verifyInvariantsIfDev();
    }

    // ثبت تاریخچه برای سیستم هوشمند
    try {
      for (const it of form.items) {
        const cat = it.category || form.category;
        // 🆕 Gap 8: normalize to baseUnit price (was: raw unitPrice)
        if (it.unitPrice && it.unitPrice > 0) {
          const uom = UOM_CATEGORIES[cat];
          const unitValue = it.unit || (uom as any)?.default || 'pcs';
          const unitDef = uom?.units.find((u: any) => u.value === unitValue);
          const effFactor = (() => {
            if (unitDef && unitDef.factor !== null && unitDef.factor > 0) return unitDef.factor;
            if (it.unitWeight && it.unitWeight > 0) return it.unitWeight;
            if ((it.priceUnit === 'perKg' || it.priceUnit === 'per_kg') && it.liveWeight && it.liveWeight > 0 && it.quantity && it.quantity > 0) {
              return it.liveWeight / it.quantity;
            }
            return 1;
          })();
          const priceRel = resolveItemPriceFactor(cat, unitValue, it.unitWeight, it.priceUnit, it.liveWeight, it.quantity);
            const pricePerBase = (it.unitPrice / priceRel) / effFactor;
            void pricePerBase;
            const basePrice = it.unitPrice / effFactor;
          recordHistory(`tra.price_${cat}`, basePrice, {});
        }
        if (it.quantity && it.quantity > 0) recordHistory('tra.quantity', it.quantity, {});
        if (it.discountValue && it.discountValue > 0) recordHistory('tra.discountValue', it.discountValue, {});
        if (it.shipping && it.shipping > 0) recordHistory('tra.shipping', it.shipping, {});
      }
    } catch { /* silent */ }

    // پاک کردن draft بعد از ذخیره موفق
    setOpen(false);
  };

  return {
    open, setOpen, form, setForm, err, setErr, parties,
    total, paid, rem, num,
    addItem, updateItem, removeItem,
    addPayment, updatePayment, removePayment,
    openNew, openEdit, save,
  };
}