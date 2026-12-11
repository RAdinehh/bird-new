/**
 * metricEngine.ts — موتور ارزیابی معنایی و پایش وضعیت (Enterprise Pure Engine)
 * طراحی‌شده مطابق استانداردهای IBM Carbon / Grafana Thresholds / SCADA Telemetry:
 * - خالص و بدون وابستگی به React/DOM (قابل اجرا در UI، موتور هشدارها و تست‌های واحد)
 * - ضد نوسان (Hysteresis / Deadband) برای جلوگیری از چشمک‌زدن هشدار در لبه‌های آستانه
 * - تشخیص روند (Trend)، جهت انحراف (Direction)، کد علت (ReasonCode) و اعتبارسنجی فیزیکی (Sanity Gate)
 */
export type SemanticTone =
  | "accent"
  | "success"
  | "warn"
  | "danger"
  | "info"
  | "purple"
  | "neutral";

export type MetricPolarity = "higher-is-better" | "lower-is-better" | "target-band";

export const TONE_SEVERITY_RANK: Record<SemanticTone, number> = {
  danger: 6,
  warn: 5,
  purple: 4,
  info: 3,
  success: 2,
  accent: 2,
  neutral: 1,
};

export type EnginePolarity = MetricPolarity | "categorical-presence";

export type MetricStatus =
  | "no_data"
  | "stale"
  | "uncalibrated"
  | "invalid"
  | "data_anomaly"
  | "optimal"
  | "warn"
  | "critical";

export type MetricDirection = "above" | "below" | "within" | "none";
export type MetricTrend = "improving" | "worsening" | "stable" | "unknown";
export type MetricConfidence = "high" | "medium" | "low";

export type MetricReasonCode =
  | "NO_VALUE"
  | "ZERO_INACTIVE"
  | "INVALID_NUMBER"
  | "SANITY_OUTLIER"
  | "STALE_DATA"
  | "UNCALIBRATED"
  | "WITHIN_OPTIMAL"
  | "BREACH_WARN_LOW"
  | "BREACH_CRIT_LOW"
  | "BREACH_WARN_HIGH"
  | "BREACH_CRIT_HIGH"
  | "HYSTERESIS_HOLD"
  | "CATEGORICAL_ACTIVE";

export interface MetricEvaluation {
  readonly status: MetricStatus;
  readonly tone: SemanticTone;
  readonly severity: 0 | 1 | 2 | 3;
  readonly direction: MetricDirection;
  readonly deviation: {
    readonly absolute: number | null;
    readonly pct: number | null;
  };
  readonly trend: MetricTrend;
  readonly confidence: MetricConfidence;
  readonly isAnomaly: boolean;
  readonly reasonCode: MetricReasonCode;
}

export interface EvaluateMetricParams {
  value: number | null | undefined;
  polarity?: EnginePolarity;
  /** کف بازه استاندارد (یا هدف در higher-is-better) */
  optMin?: number | null;
  /** سقف بازه استاندارد (یا سقف مجاز در lower-is-better) */
  optMax?: number | null;
  /** مرزهای نامتقارن صریح */
  warnLow?: number | null;
  critLow?: number | null;
  warnHigh?: number | null;
  critHigh?: number | null;
  /** درصد تحمل پیش‌فرض در صورت نبود مرزهای صریح (پیش‌فرض ۱۰٪) */
  warnThresholdPct?: number;
  /** مقدار صفر به‌معنای نبود فعالیت است (مثلاً فروش ماه ۰) */
  zeroIsNeutral?: boolean;
  /** بازه منطقی فیزیکی برای تشخیص خطای سنسور یا تایپ */
  sanityBounds?: { min?: number; max?: number };
  /** کنترل کهنه بودن داده (بر حسب ساعت) */
  ageHours?: number | null;
  maxAgeHours?: number;
  /** مقدار قبلی برای محاسبه روند (Trend) */
  previousValue?: number | null;
  /** وضعیت قبلی و باند ضد نوسان (Hysteresis) */
  previousStatus?: MetricStatus;
  hysteresis?: number;
  /** رنگ حالت مطلوب یا ماهیتی */
  favorableTone?: "accent" | "success" | "info" | "warn" | "purple";
}

function makeResult(
  status: MetricStatus,
  tone: SemanticTone,
  severity: 0 | 1 | 2 | 3,
  reasonCode: MetricReasonCode,
  extra?: Partial<Pick<MetricEvaluation, "direction" | "deviation" | "trend" | "confidence" | "isAnomaly">>
): MetricEvaluation {
  return {
    status,
    tone,
    severity,
    direction: extra?.direction ?? "none",
    deviation: extra?.deviation ?? { absolute: null, pct: null },
    trend: extra?.trend ?? "unknown",
    confidence: extra?.confidence ?? "high",
    isAnomaly: extra?.isAnomaly ?? false,
    reasonCode,
  };
}

function computeTrend(
  value: number,
  previousValue: number | null | undefined,
  polarity: EnginePolarity,
  optMid?: number
): MetricTrend {
  if (previousValue == null || !Number.isFinite(previousValue)) return "unknown";
  const delta = value - previousValue;
  if (Math.abs(delta) < 1e-6) return "stable";
  if (polarity === "higher-is-better") return delta > 0 ? "improving" : "worsening";
  if (polarity === "lower-is-better") return delta < 0 ? "improving" : "worsening";
  if (polarity === "target-band" && optMid !== undefined) {
    const prevDist = Math.abs(previousValue - optMid);
    const currDist = Math.abs(value - optMid);
    return currDist < prevDist ? "improving" : currDist > prevDist ? "worsening" : "stable";
  }
  return "stable";
}

/** موتور ارزیابی دفاعی حد واسط برای کل ماژول‌های UI و موتور هشدارها */
export function evaluateMetric(params: EvaluateMetricParams): MetricEvaluation {
  const {
    value,
    polarity = "higher-is-better",
    optMin,
    optMax,
    warnLow,
    critLow,
    warnHigh,
    critHigh,
    warnThresholdPct = 10,
    zeroIsNeutral = false,
    sanityBounds,
    ageHours,
    maxAgeHours,
    previousValue,
    previousStatus,
    hysteresis = 0,
    favorableTone = "accent",
  } = params;

  // ۱. دروازه نبود داده و اعتبارسنجی عددی (Sanity Gate)
  if (value === null || value === undefined) {
    return makeResult("no_data", "neutral", 0, "NO_VALUE");
  }
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return makeResult("invalid", "neutral", 0, "INVALID_NUMBER", { isAnomaly: true, confidence: "low" });
  }
  if (zeroIsNeutral && value === 0) {
    return makeResult("no_data", "neutral", 0, "ZERO_INACTIVE", { deviation: { absolute: 0, pct: 0 } });
  }
  if (sanityBounds) {
    if ((sanityBounds.min !== undefined && value < sanityBounds.min) ||
        (sanityBounds.max !== undefined && value > sanityBounds.max)) {
      return makeResult("data_anomaly", "warn", 2, "SANITY_OUTLIER", { isAnomaly: true, confidence: "low" });
    }
  }
  if (ageHours != null && maxAgeHours != null && ageHours > maxAgeHours) {
    return makeResult("stale", "neutral", 0, "STALE_DATA", { confidence: "low" });
  }

  const confidence: MetricConfidence =
    ageHours != null && maxAgeHours != null && ageHours > maxAgeHours * 0.75 ? "medium" : "high";

  // ۲. الگوی ماهیتی/جریانی (مثلاً فروش/خرید/موجودی انبار)
  if (polarity === "categorical-presence") {
    if (value === 0) {
      return makeResult("no_data", "neutral", 0, "ZERO_INACTIVE", { confidence });
    }
    const trend = computeTrend(value, previousValue, "higher-is-better");
    return makeResult("optimal", favorableTone, 0, "CATEGORICAL_ACTIVE", {
      direction: "within",
      trend,
      confidence,
    });
  }

  const hasMin = optMin != null && Number.isFinite(optMin);
  const hasMax = optMax != null && Number.isFinite(optMax);
  if (!hasMin && !hasMax) {
    return makeResult("uncalibrated", "neutral", 0, "UNCALIBRATED", { confidence: "low" });
  }

  // ۳. الگوی بازه دوطرفه (Optimal Band — دما، رطوبت، آب/دان)
  if (polarity === "target-band") {
    const low = hasMin ? (optMin as number) : (optMax as number);
    const high = hasMax ? (optMax as number) : (optMin as number);
    const mid = (low + high) / 2;
    const trend = computeTrend(value, previousValue, polarity, mid);

    if (value >= low && value <= high) {
      // اعمال ضد نوسان (Hysteresis) اگر تازه از وضعیت هشدار برگشته باشد
      if (hysteresis > 0 && (previousStatus === "warn" || previousStatus === "critical")) {
        if (value < low + hysteresis || value > high - hysteresis) {
          return makeResult("warn", "warn", 2, "HYSTERESIS_HOLD", {
            direction: value < low + hysteresis ? "below" : "above",
            deviation: { absolute: 0, pct: 0 },
            trend,
            confidence,
          });
        }
      }
      return makeResult("optimal", favorableTone, 0, "WITHIN_OPTIMAL", {
        direction: "within",
        deviation: { absolute: 0, pct: 0 },
        trend,
        confidence,
      });
    }

    if (value < low) {
      const abs = value - low; // منفی
      const pct = (abs / (Math.abs(low) || 1)) * 100;
      const isCrit = critLow != null ? value <= critLow : Math.abs(pct) > warnThresholdPct;
      if (isCrit) {
        return makeResult("critical", "danger", 3, "BREACH_CRIT_LOW", {
          direction: "below", deviation: { absolute: abs, pct }, trend, confidence,
        });
      }
      return makeResult("warn", "warn", 2, "BREACH_WARN_LOW", {
        direction: "below", deviation: { absolute: abs, pct }, trend, confidence,
      });
    }

    const abs = value - high; // مثبت
    const pct = (abs / (Math.abs(high) || 1)) * 100;
    const isCrit = critHigh != null ? value >= critHigh : Math.abs(pct) > warnThresholdPct;
    if (isCrit) {
      return makeResult("critical", "danger", 3, "BREACH_CRIT_HIGH", {
        direction: "above", deviation: { absolute: abs, pct }, trend, confidence,
      });
    }
    return makeResult("warn", "warn", 2, "BREACH_WARN_HIGH", {
      direction: "above", deviation: { absolute: abs, pct }, trend, confidence,
    });
  }

  // ۴. الگوی نزولی (Lower is Better — تلفات، FCR، تاخیر سررسید)
  if (polarity === "lower-is-better") {
    const limit = hasMax ? (optMax as number) : (optMin as number);
    const trend = computeTrend(value, previousValue, polarity);
    if (value <= limit) {
      if (hysteresis > 0 && (previousStatus === "warn" || previousStatus === "critical") && value > limit - hysteresis) {
        return makeResult("warn", "warn", 2, "HYSTERESIS_HOLD", {
          direction: "above", deviation: { absolute: 0, pct: 0 }, trend, confidence,
        });
      }
      return makeResult("optimal", favorableTone, 0, "WITHIN_OPTIMAL", {
        direction: "within", deviation: { absolute: 0, pct: 0 }, trend, confidence,
      });
    }
    const abs = value - limit;
    const pct = (abs / (Math.abs(limit) || 1)) * 100;
    const isCrit = critHigh != null ? value >= critHigh : (warnHigh != null ? value > warnHigh : pct > warnThresholdPct);
    if (isCrit) {
      return makeResult("critical", "danger", 3, "BREACH_CRIT_HIGH", {
        direction: "above", deviation: { absolute: abs, pct }, trend, confidence,
      });
    }
    return makeResult("warn", "warn", 2, "BREACH_WARN_HIGH", {
      direction: "above", deviation: { absolute: abs, pct }, trend, confidence,
    });
  }

  // ۵. الگوی صعودی (Higher is Better — تولید تخم، هچ، بقا، سود)
  const target = hasMin ? (optMin as number) : (optMax as number);
  const trend = computeTrend(value, previousValue, polarity);
  if (value >= target) {
    if (hysteresis > 0 && (previousStatus === "warn" || previousStatus === "critical") && value < target + hysteresis) {
      return makeResult("warn", "warn", 2, "HYSTERESIS_HOLD", {
        direction: "below", deviation: { absolute: 0, pct: 0 }, trend, confidence,
      });
    }
    return makeResult("optimal", favorableTone, 0, "WITHIN_OPTIMAL", {
      direction: "within", deviation: { absolute: 0, pct: 0 }, trend, confidence,
    });
  }
  const abs = value - target; // منفی
  const pct = (abs / (Math.abs(target) || 1)) * 100;
  const isCrit = critLow != null ? value <= critLow : (warnLow != null ? value < warnLow : Math.abs(pct) > warnThresholdPct);
  if (isCrit) {
    return makeResult("critical", "danger", 3, "BREACH_CRIT_LOW", {
      direction: "below", deviation: { absolute: abs, pct }, trend, confidence,
    });
  }
  return makeResult("warn", "warn", 2, "BREACH_WARN_LOW", {
    direction: "below", deviation: { absolute: abs, pct }, trend, confidence,
  });
}

/** آداپتور مستقیم برای اتصال خروجی src/shr/calc/thresholds به موتور ارزیابی */
export function evaluateWithBand(
  value: number | null | undefined,
  band: { min: number; max: number; target?: number } | null | undefined,
  options?: Omit<EvaluateMetricParams, "value" | "optMin" | "optMax">
): MetricEvaluation {
  return evaluateMetric({
    ...options,
    value,
    polarity: options?.polarity ?? "target-band",
    optMin: band?.min ?? null,
    optMax: band?.max ?? null,
  });
}

export interface CompositeEvaluation extends MetricEvaluation {
  readonly breachCount: number;
  readonly hasAnomaly: boolean;
}

/** ترکیب چند ارزیابی هم‌زمان روی یک موجودیت (مثلاً یک گله یا کالا) */
export function combineEvaluations(evals: readonly MetricEvaluation[]): CompositeEvaluation {
  if (evals.length === 0) {
    return { ...makeResult("no_data", "neutral", 0, "NO_VALUE"), breachCount: 0, hasAnomaly: false };
  }
  let worst = evals[0];
  let breachCount = 0;
  let hasAnomaly = false;
  for (const e of evals) {
    if (e.severity >= 2) breachCount++;
    if (e.isAnomaly) hasAnomaly = true;
    if (TONE_SEVERITY_RANK[e.tone] > TONE_SEVERITY_RANK[worst.tone] ||
        (TONE_SEVERITY_RANK[e.tone] === TONE_SEVERITY_RANK[worst.tone] && e.severity > worst.severity)) {
      worst = e;
    }
  }
  return { ...worst, breachCount, hasAnomaly };
}

/** آداپتور امن برای کامپوننت <KpiCard> */
export function toKpiTone(tone: SemanticTone): "accent" | "warn" | "danger" | "info" | "purple" | "neutral" {
  return tone === "success" ? "accent" : tone;
}
