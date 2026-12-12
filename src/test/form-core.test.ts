import { describe, it, expect } from 'vitest';
import { z } from 'zod';
import type { FieldErrors, FieldValues } from 'react-hook-form';
import {
  countFormErrors,
  countErrorsInPaths,
  useAppForm,
  FormField,
  FormErrorSummary,
} from '../shr/components/form';
import type { SchemaFactory } from '../shr/validation/types';

describe('Phase 2 — Form Core Infrastructure (RHF + Zod)', () => {
  it('exports core form primitives cleanly', () => {
    expect(typeof useAppForm).toBe('function');
    expect(typeof FormField).toBe('function');
    expect(typeof FormErrorSummary).toBe('function');
  });

  it('2C/2D: counts flat, nested, and array errors while excluding root.business', () => {
    const errors = {
      name: { type: 'too_small', message: 'نام را وارد کنید' },
      items: [
        undefined,
        {
          quantity: { type: 'too_small', message: 'تعداد نامعتبر است' },
          unitPrice: { type: 'invalid_type', message: 'قیمت نامعتبر است' },
        },
      ],
      advanced: {
        tax: { type: 'too_big', message: 'مالیات بیش از حد مجاز' },
      },
      root: {
        business: { type: 'manual', message: 'موجودی انبار کافی نیست' },
      },
    } as unknown as FieldErrors<FieldValues>;

    expect(countFormErrors(errors)).toBe(4);
    expect(countErrorsInPaths(errors, ['name'])).toBe(1);
    expect(countErrorsInPaths(errors, ['items'])).toBe(2);
    expect(countErrorsInPaths(errors, ['advanced.tax'])).toBe(1);
    expect(countErrorsInPaths(errors, ['nonexistent'])).toBe(0);
  });

  it('2B: supports dynamic context via SchemaFactory', () => {
    const createSaleSchema: SchemaFactory<{ qty: number }> = (ctx) =>
      z.object({
        qty: z.number().max(ctx?.stockAvailable ?? 999999, 'بیش از موجودی انبار'),
      });

    const schema = createSaleSchema({ stockAvailable: 50 });
    expect(schema.safeParse({ qty: 40 }).success).toBe(true);
    expect(schema.safeParse({ qty: 60 }).success).toBe(false);
  });
});
