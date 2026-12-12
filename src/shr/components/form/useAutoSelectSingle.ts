/**
 * form/useAutoSelectSingle.ts — انتخاب خودکار وقتی لیست انتخابی فقط ۱ گزینه دارد
 *
 * - بدون dirty کردن فرم ویرایش (shouldDirty: false)
 * - فقط وقتی مقدار فعلی خالی است اجرا می‌شود
 */
import { useEffect } from 'react';
import type { FieldPath, FieldValues, PathValue, UseFormReturn } from 'react-hook-form';

export function useAutoSelectSingle<
  T extends FieldValues,
  N extends FieldPath<T>,
>(
  methods: Pick<UseFormReturn<T>, 'getValues' | 'setValue'>,
  name: N,
  options: readonly { value: PathValue<T, N> }[],
  enabled = true,
): void {
  const singleValue = options.length === 1 ? options[0].value : undefined;

  useEffect(() => {
    if (!enabled || singleValue === undefined) return;
    const current = methods.getValues(name);
    const isEmpty = current === undefined || current === null || current === '';
    if (isEmpty) {
      methods.setValue(name, singleValue, {
        shouldDirty: false,
        shouldTouch: false,
        shouldValidate: true,
      });
    }
  }, [enabled, singleValue, name, methods]);
}
