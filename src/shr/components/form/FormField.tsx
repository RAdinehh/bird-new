/**
 * form/FormField.tsx — پل استاندارد اتصال RHF Controller + Field + FieldHint
 *
 * - مدیریت خودکار onBlur و error از formState
 * - اتصال خودکار hasError به FieldHint (قانون یک کانال در لحظه)
 */
import React from 'react';
import {
  Controller,
  type Control,
  type ControllerRenderProps,
  type FieldPath,
  type FieldValues,
} from 'react-hook-form';
import { Field } from '../ui/Field';
import { FieldHint } from '../../intelligence/FieldHint';
import type { AnalysisContext } from '../../intelligence/types';

export interface FormFieldProps<
  T extends FieldValues,
  N extends FieldPath<T> = FieldPath<T>,
> {
  control: Control<T>;
  name: N;
  label: React.ReactNode;
  required?: boolean;
  locked?: boolean;
  lockedFrom?: string;
  hint?: string;
  persistentHint?: boolean;
  warning?: string;
  autoFrom?: string;
  help?: string;
  /** مسیر فیلد در موتور Intelligence (اختیاری) */
  intelPath?: string;
  /** کانتکست موتور Intelligence (اختیاری) */
  intelContext?: AnalysisContext;
  /** رندر کنترل ورودی (Input, NumField, MoneyField, Select, SmartSelect, ...) */
  render: (
    field: ControllerRenderProps<T, N>,
    meta: { error?: string; invalid: boolean },
  ) => React.ReactNode;
}

export function FormField<
  T extends FieldValues,
  N extends FieldPath<T> = FieldPath<T>,
>({
  control,
  name,
  label,
  required,
  locked,
  lockedFrom,
  hint,
  persistentHint,
  warning,
  autoFrom,
  help,
  intelPath,
  intelContext,
  render,
}: FormFieldProps<T, N>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => {
        const errorMsg = fieldState.error?.message;
        const hasError = Boolean(errorMsg);
        return (
          <Field
            label={label}
            required={required}
            locked={locked}
            lockedFrom={lockedFrom}
            hint={hint}
            persistentHint={persistentHint}
            warning={warning}
            autoFrom={autoFrom}
            help={help}
            error={errorMsg}
            onTouch={field.onBlur}
          >
            {render(field, { error: errorMsg, invalid: fieldState.invalid })}
            {intelPath && (
              <FieldHint
                fieldPath={intelPath}
                value={field.value as string | number | null | undefined}
                context={intelContext}
                hasError={hasError}
              />
            )}
          </Field>
        );
      }}
    />
  );
}
