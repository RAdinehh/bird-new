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

import {
  evaluateMetric,
  evaluateWithBand,
  combineEvaluations,
  toKpiTone,
} from "../shr/ui/metricEngine";

describe("Enterprise Metric Engine (Phase 1.5.C Edge Cases)", () => {
  it("handles null/undefined and zeroIsNeutral cleanly", () => {
    expect(evaluateMetric({ value: null, optMin: 10 }).status).toBe("no_data");
    expect(evaluateMetric({ value: undefined, optMin: 10 }).tone).toBe("neutral");

    const zeroInactive = evaluateMetric({
      value: 0,
      polarity: "categorical-presence",
      zeroIsNeutral: true,
      favorableTone: "accent",
    });
    expect(zeroInactive.status).toBe("no_data");
    expect(zeroInactive.tone).toBe("neutral");
    expect(zeroInactive.reasonCode).toBe("ZERO_INACTIVE");
  });

  it("detects NaN/Infinity and physical sanity outliers without false alerts", () => {
    const invalid = evaluateMetric({ value: Number.NaN, optMax: 5 });
    expect(invalid.status).toBe("invalid");
    expect(invalid.isAnomaly).toBe(true);
    expect(invalid.tone).toBe("neutral");

    const outlier = evaluateMetric({
      value: 500,
      polarity: "target-band",
      optMin: 18,
      optMax: 26,
      sanityBounds: { min: -20, max: 60 },
    });
    expect(outlier.status).toBe("data_anomaly");
    expect(outlier.tone).toBe("warn");
    expect(outlier.isAnomaly).toBe(true);
    expect(outlier.reasonCode).toBe("SANITY_OUTLIER");
  });

  it("marks expired telemetry as stale neutral", () => {
    const stale = evaluateMetric({
      value: 22,
      polarity: "target-band",
      optMin: 18,
      optMax: 26,
      ageHours: 72,
      maxAgeHours: 24,
    });
    expect(stale.status).toBe("stale");
    expect(stale.tone).toBe("neutral");
    expect(stale.reasonCode).toBe("STALE_DATA");
  });

  it("evaluates lower-is-better, higher-is-better, and target-band thresholds", () => {
    // Mortality (lower-is-better)
    expect(evaluateMetric({ value: 1.5, polarity: "lower-is-better", optMax: 2, warnHigh: 5, critHigh: 10 }).tone).toBe("accent");
    expect(evaluateMetric({ value: 6, polarity: "lower-is-better", optMax: 2, warnHigh: 5, critHigh: 10 }).tone).toBe("warn");
    expect(evaluateMetric({ value: 12, polarity: "lower-is-better", optMax: 2, warnHigh: 5, critHigh: 10 }).tone).toBe("danger");

    // Production (higher-is-better)
    expect(evaluateMetric({ value: 92, polarity: "higher-is-better", optMin: 85, warnLow: 75, critLow: 60 }).tone).toBe("accent");
    expect(evaluateMetric({ value: 50, polarity: "higher-is-better", optMin: 85, warnLow: 75, critLow: 60 }).tone).toBe("danger");

    // Band adapter
    const bandRes = evaluateWithBand(22, { min: 18, max: 26, target: 22 }, { favorableTone: "info" });
    expect(bandRes.status).toBe("optimal");
    expect(bandRes.tone).toBe("info");
  });

  it("applies hysteresis deadband, trend detection, and composite severity", () => {
    const held = evaluateMetric({
      value: 25.5,
      polarity: "target-band",
      optMin: 18,
      optMax: 26,
      previousStatus: "warn",
      hysteresis: 1,
    });
    expect(held.reasonCode).toBe("HYSTERESIS_HOLD");
    expect(held.tone).toBe("warn");

    const trendingUpMortality = evaluateMetric({
      value: 4,
      polarity: "lower-is-better",
      optMax: 5,
      previousValue: 1,
    });
    expect(trendingUpMortality.trend).toBe("worsening");

    const combined = combineEvaluations([
      evaluateMetric({ value: 22, polarity: "target-band", optMin: 18, optMax: 26 }),
      evaluateMetric({ value: 12, polarity: "lower-is-better", optMax: 2, critHigh: 10 }),
    ]);
    expect(combined.tone).toBe("danger");
    expect(combined.breachCount).toBe(1);
    expect(toKpiTone("success")).toBe("accent");
  });
});

describe("Domain Semantics vs Metric Threshold Guard (Phase 5 Lock)", () => {
  it("preserves categorical/flow domain tones independently from numeric threshold evaluation", () => {
    expect(DOMAIN_STATE_SEMANTICS["tra.sale"].tone).toBe("accent");
    expect(DOMAIN_STATE_SEMANTICS["tra.purchase"].tone).toBe("warn");
    expect(DOMAIN_STATE_SEMANTICS["tra.overdue"].tone).toBe("danger");

    const zeroFlow = evaluateMetric({
      value: 0,
      polarity: "categorical-presence",
      zeroIsNeutral: true,
      favorableTone: "accent",
    });
    expect(zeroFlow.tone).toBe("neutral");
    expect(zeroFlow.status).toBe("no_data");
  });

  it("keeps threshold polarity consistent for min/max and band metrics", () => {
    const maxBreach = evaluateMetric({
      value: 15,
      polarity: "lower-is-better",
      optMax: 2,
      warnHigh: 5,
      critHigh: 10,
    });
    expect(maxBreach.status).toBe("critical");
    expect(maxBreach.tone).toBe("danger");
    expect(maxBreach.direction).toBe("above");

    const minBreach = evaluateMetric({
      value: 50,
      polarity: "higher-is-better",
      optMin: 85,
      warnLow: 75,
      critLow: 60,
    });
    expect(minBreach.status).toBe("critical");
    expect(minBreach.tone).toBe("danger");
    expect(minBreach.direction).toBe("below");
  });
});
