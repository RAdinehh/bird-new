/**
 * intelligence/FieldHint.tsx
 *
 * Wrapper: Field + AnomalyHint for forms.
 * - اگر فیلد خطای Zod دارد (hasError=true)، هشدار هوشمند مخفی می‌شود (یک کانال در لحظه).
 * - کاربر می‌تواند با کلیک روی «درست است» مقدار نادر را تایید کند.
 */
import { useState, useEffect } from 'react';
import type { AnalysisContext } from './types';
import { AnomalyHint } from './AnomalyHint';
import { useAnomalyHint, parseNumericValue } from './useAnomalyHint';
import { markConfirmed } from './historyStore';

export function FieldHint({
  fieldPath,
  value,
  context,
  hasError,
}: {
  fieldPath: string;
  value: number | string | null | undefined;
  context?: AnalysisContext;
  hasError?: boolean;
}) {
  const warning = useAnomalyHint(hasError ? undefined : fieldPath, value, context);
  const [dismissedVal, setDismissedVal] = useState<string | null>(null);
  const valKey = String(value ?? '');

  useEffect(() => {
    if (dismissedVal !== null && dismissedVal !== valKey) {
      setDismissedVal(null);
    }
  }, [valKey, dismissedVal]);

  if (hasError || !warning || dismissedVal === valKey) return null;

  const handleConfirm = () => {
    const n = parseNumericValue(value);
    if (n !== null) {
      markConfirmed(fieldPath, n, { ctx: context });
    }
    setDismissedVal(valKey);
  };

  return <AnomalyHint warning={warning} onConfirm={handleConfirm} />;
}
