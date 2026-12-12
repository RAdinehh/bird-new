/**
 * form/FormErrorSummary.tsx — نمایشگر هوشمند و تطبیقی خطا بالای دکمه ذخیره
 *
 * قواعد قفل‌شده:
 *  - خطای بیزینسی (root.business) همیشه در ErrorBox نمایش داده می‌شود.
 *  - جمله شمارنده («N فیلد نیاز به اصلاح دارد») فقط وقتی ظاهر می‌شود که
 *    فرم/مودال واقعاً اسکرول داشته باشد (اگر همه چیز جلوی چشم است، نمایش نمی‌دهد).
 *  - بدون اسکرول اجباری، بدون چیپ، بدون لیست بازشونده.
 */
import { useEffect, useRef, useState } from 'react';
import type { FieldErrors, FieldValues } from 'react-hook-form';
import { ErrorBox } from '../ui/Form';

const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
function toFa(n: number): string {
  return String(n).replace(/\d/g, d => FA_DIGITS[Number(d)]);
}

/** شمارش تمام خطاهای برگ (leaf) در درخت خطاهای RHF (به‌جز root) */
export function countFormErrors(errors: FieldErrors<FieldValues>, prefix = ''): number {
  let count = 0;
  for (const [key, val] of Object.entries(errors)) {
    if (!val || (prefix === '' && key === 'root')) continue;
    const obj = val as Record<string, unknown>;
    if (typeof obj.message === 'string' && obj.message.length > 0) {
      count += 1;
    } else if (Array.isArray(val)) {
      for (let i = 0; i < val.length; i++) {
        if (val[i] && typeof val[i] === 'object') {
          count += countFormErrors(val[i] as FieldErrors<FieldValues>, `${prefix}${key}.${i}.`);
        }
      }
    } else if (typeof val === 'object') {
      count += countFormErrors(val as FieldErrors<FieldValues>, `${prefix}${key}.`);
    }
  }
  return count;
}

/** شمارش خطاها در مجموعه‌ای از مسیرها (برای نشانگر قرمز روی تب یا FormSection بسته) */
export function countErrorsInPaths(
  errors: FieldErrors<FieldValues>,
  paths: readonly string[],
): number {
  let count = 0;
  for (const p of paths) {
    const parts = p.split('.');
    let cur: unknown = errors;
    for (const part of parts) {
      if (cur && typeof cur === 'object' && part in (cur as Record<string, unknown>)) {
        cur = (cur as Record<string, unknown>)[part];
      } else {
        cur = undefined;
        break;
      }
    }
    if (!cur || typeof cur !== 'object') continue;
    const obj = cur as Record<string, unknown>;
    if (typeof obj.message === 'string' && obj.message.length > 0) {
      count += 1;
    } else {
      count += countFormErrors(cur as FieldErrors<FieldValues>, p + '.');
    }
  }
  return count;
}

/** یافتن نزدیک‌ترین والد اسکرول‌دار (Modal body / Sheet / Document) */
function findScrollContainer(el: HTMLElement | null): HTMLElement | null {
  let cur = el?.parentElement ?? null;
  while (cur && cur !== document.body) {
    const style = window.getComputedStyle(cur);
    const oy = style.overflowY;
    if (oy === 'auto' || oy === 'scroll' || oy === 'overlay') {
      return cur;
    }
    cur = cur.parentElement;
  }
  return document.documentElement;
}

export function FormErrorSummary({
  errors,
  isSubmitted,
  forceShow = false,
}: {
  errors: FieldErrors<FieldValues>;
  isSubmitted?: boolean;
  /** فقط برای موارد خاص که حتی بدون اسکرول هم نمایش شمارنده لازم باشد */
  forceShow?: boolean;
}) {
  const anchorRef = useRef<HTMLDivElement | null>(null);
  const [isScrollable, setIsScrollable] = useState(false);

  const rootErr = (errors.root as Record<string, { message?: string }> | undefined)?.business?.message;
  const fieldCount = isSubmitted ? countFormErrors(errors) : 0;

  useEffect(() => {
    if (forceShow || fieldCount === 0 || typeof window === 'undefined') return;
    const container = findScrollContainer(anchorRef.current);
    if (!container) return;

    const check = () => {
      setIsScrollable(container.scrollHeight > container.clientHeight + 8);
    };
    check();

    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(check);
    ro.observe(container);
    return () => ro.disconnect();
  }, [fieldCount, forceShow]);

  const showCounter = fieldCount > 0 && (forceShow || isScrollable);

  return (
    <div ref={anchorRef} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      {rootErr && <ErrorBox>{rootErr}</ErrorBox>}
      {showCounter && (
        <div
          role="status"
          style={{
            fontSize: 'var(--fs-xs)',
            fontWeight: 600,
            color: 'var(--danger)',
            background: 'var(--danger-soft)',
            border: '1px solid color-mix(in srgb, var(--danger) 28%, transparent)',
            borderRadius: 'var(--r-sm)',
            textAlign: 'center',
            padding: '4px 10px',
            lineHeight: 1.5,
          }}
        >
          {fieldCount === 1
            ? '۱ فیلد نیاز به اصلاح دارد'
            : `${toFa(fieldCount)} فیلد نیاز به اصلاح دارد`}
        </div>
      )}
    </div>
  );
}
