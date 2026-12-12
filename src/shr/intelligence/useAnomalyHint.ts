/**
 * intelligence/useAnomalyHint.ts — hook نمایش هشدار هوشمند (Read-only حین تایپ)
 */
import { useState, useEffect } from 'react';
import type { AnalysisContext, Warning } from './types';
import { analyzeAnomaly } from './anomalyDetector';

const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';

/** تبدیل مقدار به عدد (پشتیبانی کامل از ارقام فارسی/عربی و جداکننده هزارگان) */
export function parseNumericValue(v: number | string | null | undefined): number | null {
  if (v === null || v === undefined) return null;
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  const s = String(v).trim();
  if (!s) return null;

  const normalized = s
    .replace(/[۰-۹]/g, d => String(FA_DIGITS.indexOf(d)))
    .replace(/[٠-٩]/g, d => String(AR_DIGITS.indexOf(d)))
    .replace(/[,٬_\s\u200c]/g, '')
    .replace(/[٫/]/g, '.');

  if (!normalized || normalized === '-' || normalized === '.') return null;
  const n = Number(normalized);
  return Number.isFinite(n) ? n : null;
}

/** کلید سبک برای مقایسه context بدون سربار JSON.stringify */
function buildContextKey(ctx: AnalysisContext): string {
  const keys = Object.keys(ctx);
  if (keys.length === 0) return '';
  keys.sort();
  let out = '';
  for (let i = 0; i < keys.length; i++) {
    const k = keys[i];
    const val = ctx[k];
    if (val === undefined) continue;
    out += (i ? '|' : '') + k + '=' + (typeof val === 'object' && val !== null ? '[obj]' : String(val));
  }
  return out;
}

export function useAnomalyHint(
  fieldPath: string | undefined,
  value: number | string | null | undefined,
  context: AnalysisContext = {},
): Warning | null {
  const [warning, setWarning] = useState<Warning | null>(null);
  const ctxKey = buildContextKey(context);
  const valueKey = typeof value === 'number' ? value : String(value ?? '');

  useEffect(() => {
    const timer = setTimeout(() => {
      if (!fieldPath) { setWarning(null); return; }
      const n = parseNumericValue(value);
      if (n === null) { setWarning(null); return; }
      try {
        setWarning(analyzeAnomaly(fieldPath, n, context));
      } catch {
        setWarning(null);
      }
    }, 700);
    return () => clearTimeout(timer);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fieldPath, valueKey, ctxKey]);

  return warning;
}
