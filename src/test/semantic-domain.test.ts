import { describe, it, expect } from 'vitest';
import {
  resolveCompositeTone,
  resolveLifecycleEntityTone,
  resolveMetricTone,
  getDomainSemantic,
  toAlertBoxTone,
  toTagTone,
  toCssToneVars,
  DOMAIN_STATE_SEMANTICS,
  type DomainSemanticKey,
} from '../shr/ui/uiTokens';

describe('Semantic Domain Color & State Governance (Phase 1)', () => {
  it('resolves multi-state conflict via deterministic severity lattice (danger > warn > purple > info > accent > neutral)', () => {
    // معامله سودآور (accent) + مشارکتی (purple) + چک در جریان (warn) + قسط معوق (danger)
    expect(resolveCompositeTone(['accent', 'purple', 'warn', 'danger'])).toBe('danger');
    expect(resolveCompositeTone(['accent', 'purple', 'warn'])).toBe('warn');
    expect(resolveCompositeTone(['accent', 'info', 'purple'])).toBe('purple');
    expect(resolveCompositeTone(['neutral', 'info', 'accent'])).toBe('info');
    expect(resolveCompositeTone(['neutral', 'accent'])).toBe('accent');
    expect(resolveCompositeTone([])).toBe('neutral');
  });

  it('handles polarity inversion accurately for FCR/mortality (lower-is-better) vs production/profit (higher-is-better)', () => {
    // تولید بالاتر از هدف => مطلوب (accent)
    expect(resolveMetricTone({ actual: 92, target: 85, polarity: 'higher-is-better' })).toBe('accent');
    // تولید ۵٪ پایین‌تر از هدف (داخل آستانه ۱۰٪) => هشدار خفیف (warn)
    expect(resolveMetricTone({ actual: 81, target: 85, polarity: 'higher-is-better' })).toBe('warn');
    // تولید ۲۰٪ پایین‌تر از هدف => بحرانی (danger)
    expect(resolveMetricTone({ actual: 68, target: 85, polarity: 'higher-is-better' })).toBe('danger');

    // ضریب تبدیل (FCR) پایین‌تر یا مساوی استاندارد => مطلوب (accent)
    expect(resolveMetricTone({ actual: 1.85, target: 1.95, polarity: 'lower-is-better' })).toBe('accent');
    // FCR ۵٪ بالاتر از استاندارد => هشدار (warn)
    expect(resolveMetricTone({ actual: 2.04, target: 1.95, polarity: 'lower-is-better' })).toBe('warn');
    // FCR ۱۵٪ بالاتر از استاندارد => بحرانی (danger)
    expect(resolveMetricTone({ actual: 2.25, target: 1.95, polarity: 'lower-is-better' })).toBe('danger');
  });

  it('supports target-band metrics (temperature, humidity, hall density)', () => {
    // داخل بازه مطلوب [20, 24]
    expect(resolveMetricTone({ actual: 22, target: 20, bandMax: 24, polarity: 'target-band' })).toBe('accent');
    // کمی خارج از بازه (زیر ۱۰٪ انحراف)
    expect(resolveMetricTone({ actual: 25.5, target: 20, bandMax: 24, polarity: 'target-band' })).toBe('warn');
    // خروج شدید از بازه
    expect(resolveMetricTone({ actual: 30, target: 20, bandMax: 24, polarity: 'target-band' })).toBe('danger');
  });

  it('distinguishes null/missing baseline from real zero actual values', () => {
    // داده ناموجود => neutral
    expect(resolveMetricTone({ actual: null, target: 85, polarity: 'higher-is-better' })).toBe('neutral');
    expect(resolveMetricTone({ actual: 85, target: null, polarity: 'higher-is-better' })).toBe('neutral');

    // تولید واقعی صفر در حالی که هدف ۸۵ بوده => danger
    expect(resolveMetricTone({ actual: 0, target: 85, polarity: 'higher-is-better' })).toBe('danger');

    // تلفات هدف صفر و تلفات واقعی صفر => accent؛ تلفات واقعی > 0 => danger
    expect(resolveMetricTone({ actual: 0, target: 0, polarity: 'lower-is-better' })).toBe('accent');
    expect(resolveMetricTone({ actual: 2, target: 0, polarity: 'lower-is-better' })).toBe('danger');
  });

  it('preserves open financial/withdrawal obligations on archived entities without breaking muted shell', () => {
    const cleanArchived = resolveLifecycleEntityTone({ isArchived: true, activeObligationTones: [] });
    expect(cleanArchived).toEqual({ shellTone: 'neutral', alertTone: null });

    const archivedWithOverdue = resolveLifecycleEntityTone({
      isArchived: true,
      activeObligationTones: ['accent', 'danger'],
    });
    expect(archivedWithOverdue).toEqual({ shellTone: 'neutral', alertTone: 'danger' });
  });

  it('maps all domain semantic keys to valid CSS tokens and AlertBox/Tag component tones', () => {
    const keys = Object.keys(DOMAIN_STATE_SEMANTICS) as DomainSemanticKey[];
    expect(keys.length).toBeGreaterThanOrEqual(20);

    for (const key of keys) {
      const spec = getDomainSemantic(key);
      const css = toCssToneVars(spec.tone);
      expect(css.fg.startsWith('var(--')).toBe(true);
      expect(css.soft.startsWith('var(--')).toBe(true);
      expect(spec.icon.length).toBeGreaterThan(0);

      const alertTone = toAlertBoxTone(spec.tone);
      expect(['warn', 'danger', 'info', 'success', 'accent']).toContain(alertTone);

      const tagTone = toTagTone(spec.tone);
      expect(['green', 'amber', 'red', 'blue', 'gray', 'purple', 'accent', 'warn', 'danger', 'info', 'dim']).toContain(tagTone);
    }
  });
});
