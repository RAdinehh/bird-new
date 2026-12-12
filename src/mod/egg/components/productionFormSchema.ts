import { z } from 'zod';
import { MSG } from '../../../shr/validation/errorMessages';
import { t } from '../../../shr/domain/dictionary';
import { toEn } from '../../../shr/utils/fa';
import type { EggProduction } from '../store';

export interface ProductionFormData {
  id?: string;
  flockId: string;
  date: string;
  eatingCount: string;
  fertileCount: string;
  brokenCount: string;
  softCount: string;
  dirtyCount: string;
  avgWeight: string;
  notes: string;
}

export const EMPTY_PRODUCTION_FORM: ProductionFormData = {
  flockId: '',
  date: '',
  eatingCount: '',
  fertileCount: '',
  brokenCount: '',
  softCount: '',
  dirtyCount: '',
  avgWeight: '',
  notes: '',
};

export interface FlockLite {
  id: string;
  name: string;
  currentCount?: number | null;
  initialCount?: number | null;
  femaleCount?: number | null;
  birdKind?: string | null;
}

export const parseIntSafe = (s: string | undefined): number => {
  if (!s) return 0;
  const v = parseInt(toEn(String(s)), 10);
  return Number.isNaN(v) ? 0 : v;
};

export const parseFloatSafe = (s: string | undefined): number | null => {
  if (!s || !s.trim()) return null;
  const v = parseFloat(toEn(String(s)).replace('٫', '.'));
  return Number.isNaN(v) ? null : v;
};

export function createProductionFormSchema(
  activeFlocks: FlockLite[],
  productions: EggProduction[],
  editingId?: string,
  fmtCount: (n: number) => string = (n) => String(n),
) {
  return z
    .object({
      id: z.string().optional(),
      flockId: z.string().min(1, MSG.select(t('flock'))),
      date: z.string().trim().min(1, MSG.required(t('label_date'))),
      eatingCount: z.string().default(''),
      fertileCount: z.string().default(''),
      brokenCount: z.string().default(''),
      softCount: z.string().default(''),
      dirtyCount: z.string().default(''),
      avgWeight: z.string().default(''),
      notes: z.string().max(1000, MSG.maxLength(t('label_notes'), 1000)).default(''),
    })
    .superRefine((val, ctx) => {
      const eating = parseIntSafe(val.eatingCount);
      const fertile = parseIntSafe(val.fertileCount);
      const broken = parseIntSafe(val.brokenCount);
      const soft = parseIntSafe(val.softCount);
      const dirty = parseIntSafe(val.dirtyCount);

      if (eating < 0) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['eatingCount'], message: MSG.nonNegativeNumber(t('table_egg')) });
      if (fertile < 0) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['fertileCount'], message: MSG.nonNegativeNumber(t('fertile_egg')) });
      if (broken < 0) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['brokenCount'], message: MSG.nonNegativeNumber(t('broken_egg')) });
      if (soft < 0) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['softCount'], message: MSG.nonNegativeNumber('تخم نرم') });
      if (dirty < 0) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['dirtyCount'], message: MSG.nonNegativeNumber(t('dirty_egg')) });

      const healthy = eating + fertile;
      const total = healthy + broken + soft + dirty;

      if (total <= 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['eatingCount'],
          message: 'حداقل یک عدد وارد کنید.',
        });
      }

      const flock = activeFlocks.find((f) => f.id === val.flockId);
      const flockCount = flock ? (flock.currentCount || flock.initialCount || 0) : 0;

      if (flockCount > 0 && healthy > flockCount) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['eatingCount'],
          message: `تخم سالم (${fmtCount(healthy)}) نمی‌تواند از تعداد گله (${fmtCount(flockCount)}) بیشتر باشد.`,
        });
      }

      const avgW = parseFloatSafe(val.avgWeight);
      if (avgW !== null && (avgW < 0 || avgW > 200)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['avgWeight'],
          message: MSG.range('وزن میانگین تخم', 0, 200),
        });
      }

      if (!editingId && val.flockId && val.date.trim()) {
        const dup = productions.find(
          (p) =>
            p.flockId === val.flockId &&
            p.date === val.date.trim() &&
            (p.sourceType === 'manual' || (!p.sourceType && !p.sourceLogId)),
        );
        if (dup) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['date'],
            message: 'برای این گله و تاریخ قبلاً ثبت دستی شده. از ویرایش استفاده کنید.',
          });
        }
      }
    });
}
