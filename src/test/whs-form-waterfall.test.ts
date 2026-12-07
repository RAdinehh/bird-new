import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

/**
 * گارد معماری فاز ۳ — سلسله‌مراتب و آبشار هوشمند فرم اقلام انبار (ItemsFormModal)
 *
 * قوانین ثبت‌شده برای توسعه‌دهندگان و هوش مصنوعی بعدی:
 * 1. فیلد «دسته» (label_category) باید قبل از «نام قلم» قرار گیرد تا آبشار واحد/پلیسهولدر/آیکون منطقی باشد.
 * 2. لیست واحدهای پایه باید از spec.allowedUnits خوانده شود، نه لیست خام همه واحدها.
 * 3. فرم باید از spec.suggestedSubUnits برای پیشنهاد واحد فرعی و از spec.namePlaceholder استفاده کند.
 * 4. لیبل قیمت اولیه باید صراحتاً واحد پایه را ذکر کند (`قیمت هر ${unitLabel}`) و ارزش کل را نمایش دهد.
 */
describe('WHS ItemsFormModal Hierarchy & Waterfall Guard (Phase 3)', () => {
  const modalPath = path.resolve(__dirname, '../mod/whs/components/ItemsFormModal.tsx');
  const src = fs.readFileSync(modalPath, 'utf-8');

  it('places category field before item name field (top-down waterfall)', () => {
    const catIdx = src.indexOf("label={t('label_category')}");
    const nameIdx = src.indexOf('label="نام قلم"');
    expect(catIdx).toBeGreaterThan(-1);
    expect(nameIdx).toBeGreaterThan(-1);
    expect(catIdx).toBeLessThan(nameIdx);
  });

  it('wires ItemsFormModal directly to getCategorySpec (allowedUnits, suggestedSubUnits, namePlaceholder)', () => {
    expect(src).toContain('getCategorySpec(');
    expect(src).toContain('spec.allowedUnits');
    expect(src).toContain('spec.suggestedSubUnits');
    expect(src).toContain('spec.namePlaceholder');
  });

  it('eliminates initial price ambiguity by showing per-unit label and live total value', () => {
    expect(src).toContain('label={`قیمت هر ${unitLabel}`}');
    expect(src).toContain('ارزش کل موجودی اولیه:');
  });
});
