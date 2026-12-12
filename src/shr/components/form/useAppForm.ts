/**
 * form/useAppForm.ts — هوک استاندارد فرم‌های Bird-new روی React Hook Form + Zod
 *
 * استانداردهای قفل‌شده:
 *  - Reward Early, Punish Late (onTouched + onChange)
 *  - بدون اسکرول اجباری (shouldFocusError: false)
 *  - تک‌منبعی خطاها (formState.errors + root.business)
 */
import { useCallback, useEffect, useRef } from 'react';
import {
  useForm,
  type FieldValues,
  type UseFormProps,
  type Path,
  type UseFormReturn,
} from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { z } from 'zod';

export interface UseAppFormOptions<T extends FieldValues>
  extends Omit<UseFormProps<T>, 'resolver'> {
  schema: z.ZodType<T, z.ZodTypeDef, unknown>;
  /** فیلدهایی که پس از مکث کوتاه حین تایپ، زنده اعتبارسنجی می‌شوند (مثل نام تکراری یا بازه عددی) */
  liveValidateFields?: Path<T>[];
  /** زمان مکث قبل از اعتبارسنجی زنده (پیش‌فرض ۴۵۰ میلی‌ثانیه) */
  debounceMs?: number;
}

export interface UseAppFormReturn<T extends FieldValues> extends UseFormReturn<T> {
  /** ثبت خطای بیزینسی سطح فرم (جایگزین setErr دستی) */
  setBusinessError: (message: string) => void;
  /** پاک کردن خطای بیزینسی سطح فرم */
  clearBusinessError: () => void;
  /** آیا دکمه ذخیره باید غیرفعال باشد؟ (در Edit وقتی تغییری نشده + هنگام ارسال) */
  isSaveDisabled: (isEdit: boolean) => boolean;
}

export function useAppForm<T extends FieldValues>({
  schema,
  mode = 'onTouched',
  reValidateMode = 'onChange',
  shouldFocusError = false,
  liveValidateFields,
  debounceMs = 450,
  ...rest
}: UseAppFormOptions<T>): UseAppFormReturn<T> {
  const methods = useForm<T>({
    resolver: zodResolver(schema as Parameters<typeof zodResolver>[0]),
    mode,
    reValidateMode,
    shouldFocusError,
    ...rest
  });

  const debounceTimers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const liveKey = (liveValidateFields || []).join(',');

  useEffect(() => {
    if (!liveKey) return;
    const watched = new Set(liveKey.split(','));
    const subscription = methods.watch((values, { name }) => {
      if (!name || !watched.has(name)) return;
      if (debounceTimers.current[name]) {
        clearTimeout(debounceTimers.current[name]);
      }
      const val = (values as Record<string, unknown>)[name];
      const isEmpty = val === undefined || val === null || (typeof val === 'string' && val.trim() === '');
      // اگر فیلد خالی است و هنوز فرم ارسال نشده، خطای مزاحم نشان نده
      if (isEmpty && !methods.formState.isSubmitted) {
        methods.clearErrors(name as Path<T>);
        return;
      }
      debounceTimers.current[name] = setTimeout(() => {
        void methods.trigger(name as Path<T>);
      }, debounceMs);
    });
    return () => {
      subscription.unsubscribe();
      Object.values(debounceTimers.current).forEach(clearTimeout);
      debounceTimers.current = {};
    };
  }, [methods, liveKey, debounceMs]);

  const setBusinessError = useCallback(
    (message: string) => {
      methods.setError('root.business' as never, { type: 'manual', message });
    },
    [methods],
  );

  const clearBusinessError = useCallback(() => {
    methods.clearErrors('root.business' as never);
  }, [methods]);

  const isSaveDisabled = useCallback(
    (isEdit: boolean) => {
      if (methods.formState.isSubmitting) return true;
      if (isEdit && !methods.formState.isDirty) return true;
      return false;
    },
    [methods.formState.isSubmitting, methods.formState.isDirty],
  );

  return {
    ...methods,
    setBusinessError,
    clearBusinessError,
    isSaveDisabled,
  };
}
