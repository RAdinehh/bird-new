import { t } from '../../domain/dictionary';
/**
 * validation/rules/whs.ts — انبار، کالا، گردش
 */
import { z } from 'zod';
import {
  requiredStr, optionalStr, optionalId, requiredId,
  floatNonNeg, floatPos, intNonNeg, persianDate, persianDateOpt, oneOf,
} from '../helpers';
import { MSG } from '../errorMessages';
import type { ValidationContext } from '../types';

const CATEGORIES = ['feed', 'medicine', 'vaccine', 'herbal', 'equipment', 'consumable', 'egg', 'manure', 'broken'] as const;
const UNITS = ['kg', 'g', 'l', 'L', 'ml', 'pcs', 'vial', 'pack', 'bag', 'ton', 'dose'] as const;

export function createItemSchema(_ctx: ValidationContext = {}) {
  return z.object({
    name: requiredStr('نام کالا', 2, 80),
    category: oneOf(t('label_category'), CATEGORIES),
    subCategory: optionalStr(60),
    unit: oneOf(t('label_unit'), UNITS),
    minStock: floatNonNeg('حد هشدار', 1_000_000),
    currentStock: floatNonNeg('موجودی فعلی', 10_000_000),
    lastPrice: floatNonNeg('آخرین قیمت', 100_000_000_000),
    supplierId: optionalId(),
    expireDate: persianDateOpt('تاریخ انقضا'),
    withdrawalDays: intNonNeg('دوره منع مصرف (روز)', 365).nullable().optional(),
    storage: oneOf('محل نگهداری', ['room', 'fridge', 'freezer'] as const).optional().default('room'),
    notes: optionalStr(1000),
  }).superRefine((data, ctx) => {
    const d = data as any;
    // دوره منع مصرف فقط برای دارو/واکسن
    if (d.withdrawalDays !== null && d.withdrawalDays !== undefined && d.withdrawalDays > 0) {
      if (d.category !== 'medicine' && d.category !== 'vaccine') {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'دوره منع مصرف فقط برای دارو یا واکسن قابل تعریف است',
          path: ['withdrawalDays'],
        });
      }
    }
    // دارو/واکسن → محل نگهداری یخچالی
    if ((d.category === 'medicine' || d.category === 'vaccine') && d.storage === 'room') {
      // هشدار، خطا نیست — بعضی داروها در دمای اتاق نگهداری میشن
    }
  });
}

export function createMovementSchema(_ctx: ValidationContext = {}) {
  return z.object({
    itemId: requiredId('کالا'),
    type: oneOf('نوع گردش', ['in', 'out', 'adjust'] as const),
    quantity: floatNonNeg(t('label_amount'), 1_000_000_000),
    unitPrice: floatNonNeg(t('label_unit_price'), 1_000_000_000_000),
    reason: oneOf('دلیل', ['purchase', 'consumption', 'sale', 'gift', 'loss', 'adjustment', 'production', 'return'] as const),
    date: persianDate(t('label_date')),
    partyId: optionalId(),
    notes: optionalStr(500),
    flockId: optionalId(),
    sourceModule: oneOf('ماژول مبدأ', ['egg', 'dlg', 'tra', 'inc', 'fed', 'manual', 'deal'] as const).optional(),
    locationId: optionalStr(100),
    sourceId: optionalId(),
  }).superRefine((data, ctx) => {
    // فقط adjust می‌تونه صفر باشه (تنظیم به صفر)
    if (data.type !== 'adjust' && data.quantity <= 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: MSG.positiveNumber(t('label_amount')),
        path: ['quantity'],
      });
    }
    if ((data.reason === 'purchase' || data.reason === 'sale') && !data.partyId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: MSG.select('طرف معامله'),
        path: ['partyId'],
      });
    }
  });
}

export type ItemFormData = z.infer<ReturnType<typeof createItemSchema>>;
export type MovementFormData = z.infer<ReturnType<typeof createMovementSchema>>;
