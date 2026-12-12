/**
 * intelligence/anomalyDetector.ts — هسته‌ی تشخیص ناهنجاری
 *
 * Pure function: از external stores فقط از طریق context و options.
 * ۵ سیگنال موازی + رأی‌گیری محافظه‌کار (≥ ۲ سیگنال برای هر سطح).
 */
import type {
  FieldProfile, AnalysisContext, Warning, Signal, AlertLevel,
} from './types';
import { getProfile } from './fieldProfiles';
import { getTempIdeal } from '../validation/biological-constants';
import { getThresholds } from '../calc/thresholds';
import { getSpeciesExpected } from '../calc/species-expected';
import type { CalcContext } from '../calc/types';
import { getHistory, HistoryOptions, getUserPattern } from './historyStore';

// ══════════════════════════════════════════════════════════════════
// Helper: resolve hard limit (number or template string)
// ══════════════════════════════════════════════════════════════════
function resolveLimit(limit: number | string, ctx: AnalysisContext): number | null {
  if (typeof limit === 'number') return limit;
  // string template: '${currentCount}' یا '-730d' یا '+30d'
  const trimmed = limit.trim();
  // date offsets — برای state فعلی نادیده می‌گیریم (لایه date جدا)
  if (/^[+-]\d+d$/.test(trimmed)) return null;
  // ${var} یا ${nested.var}
  const m = trimmed.match(/^\$\{([\w.]+)\}$/);
  if (m) {
    const parts = m[1].split('.');
    let cur: unknown = ctx;
    for (const part of parts) {
      if (cur && typeof cur === 'object' && part in (cur as Record<string, unknown>)) {
        cur = (cur as Record<string, unknown>)[part];
      } else {
        cur = undefined;
        break;
      }
    }
    if (cur === undefined && parts.length > 1) {
      cur = ctx[parts[parts.length - 1]];
    }
    if (typeof cur === 'number' && Number.isFinite(cur) && cur > 0) return cur;
    return null;
  }
  return null;
}

// ══════════════════════════════════════════════════════════════════
// Helper: cross-field expected
// ══════════════════════════════════════════════════════════════════
function getCrossFieldExpected(
  rule: string | undefined,
  ctx: AnalysisContext,
): number | null {
  if (!rule) return null;
  switch (rule) {
    case 'feed_vs_flock':
      // expected = flock × perBirdGramsPerDay / 1000 (kg)
      if (ctx.flockSize && typeof ctx.perBirdGramsPerDay === 'number') {
        return (ctx.flockSize * ctx.perBirdGramsPerDay) / 1000;
      }
      return null;
    case 'water_vs_flock':
      // expected = flock × 0.5 L
      if (ctx.flockSize) return ctx.flockSize * 0.5;
      return null;
    case 'remaining_vs_feed':
      if (typeof ctx.feedDelivered === 'number') return ctx.feedDelivered * 0.5;
      return null;
    case 'lte_female':
      return ctx.femaleCount ?? ctx.flockSize ?? null;
    case 'lte_current':
      return ctx.currentCount ?? null;
    case 'lte_initial':
      return ctx.initialCount as number ?? null;
    case 'lte_egg_count':
      return (ctx.eggCount as number) ?? null;
    case 'lte_hall':
      return (ctx.hallCapacity as number) ?? null;
    case 'lte_initial_sum':
      return (ctx.initialCount as number) ?? null;
    case 'dose_vs_flock':
      if (ctx.flockSize && typeof ctx.dose === 'number') {
        return ctx.flockSize * ctx.dose;
      }
      return null;
    default:
      return null;
  }
}

// ══════════════════════════════════════════════════════════════════
// رأی‌گیری
// ══════════════════════════════════════════════════════════════════
function decideLevel(signals: Signal[], cv?: number | null): AlertLevel | null {
  if (signals.length === 0) return null;
  // تک سیگنال: بر اساس وزن تصمیم بگیر
  if (signals.length === 1) {
    const w = signals[0].weight;
    if (w >= 5) return 'red';   // cross-field سخت (مثلاً تلفات > موجودی)
    if (w >= 3) return 'yellow'; // ratio قوی (مثلاً 10x)
    return null;
  }
  if (signals.length < 2) return null;
  // CV بالا (>0.5) = کاربر متغیر → آستانه‌ها سخت‌تر (کاهش false positive)
  const variable = cv !== null && cv !== undefined && cv > 0.5;
  const total = signals.reduce((s, x) => s + x.weight, 0);
  const redMin = variable ? 6 : 5;
  const orangeMin = variable ? 5 : 3;
  const yellowMin = variable ? 4 : 2;
  if (total >= redMin) return 'red';
  if (total >= orangeMin) return 'orange';
  if (total >= yellowMin) return 'yellow';
  return null;
}

// ══════════════════════════════════════════════════════════════════
// API اصلی
// ══════════════════════════════════════════════════════════════════
export interface AnalyzeOptions extends HistoryOptions {
  /** آستانه تأیید/رد — بعد از ۵ رد، آستانه بازتر می‌شود */
  dismissalCount?: number;
}

export function analyzeAnomaly(
  fieldPath: string,
  value: number,
  context: AnalysisContext = {},
  opts: AnalyzeOptions = {},
): Warning | null {
  const profile: FieldProfile | null = getProfile(fieldPath);
  if (!profile) return null;  // فیلد بدون profile → بدون هشدار

  // ═══ ۱. Hard limits (همیشه) ═══
  const hMin = resolveLimit(profile.hardMin, context);
  const hMax = resolveLimit(profile.hardMax, context);
  if (hMin !== null && value < hMin) {
    return {
      level: 'red', field: fieldPath, value,
      reason: `کمتر از حداقل مجاز (${hMin})`,
      signals: [{ type: 'hard_min', weight: 10, detail: `value<${hMin}` }],
    };
  }
  if (hMax !== null && value > hMax) {
    return {
      level: 'red', field: fieldPath, value,
      reason: `بیشتر از حداکثر مجاز (${hMax})`,
      signals: [{ type: 'hard_max', weight: 10, detail: `value>${hMax}` }],
    };
  }

  // ═══ ۲. اگر hard_only → بدون هشدار نرم ═══
  if (profile.expectedFrom === 'hard_only') return null;

  // ═══ ۲.۵ Rule mode (n>=2): last vs prev (برای تجهیزات/اجاره با خرید نادر) ═══
  if (profile.mode === 'rule') {
    const hist = getHistory(profile.fieldPath, { ...opts, ctx: context });
    const values = hist?.values ?? [];
    if (values.length < 2) return null;
    const last = values[values.length - 1].v;
    const prev = values[values.length - 2].v;
    if (!prev || prev <= 0) return null;
    const ratio = last / prev;
    if (ratio >= 1.5) {
      const pct = Math.round((ratio - 1) * 100);
      return {
        level: 'orange',
        field: profile.fieldPath,
        value,
        reason: `قیمت ${pct}٪ افزایش نسبت به خرید قبلی`,
        signals: [{ type: 'rule_ratio', weight: 3, detail: `${ratio.toFixed(2)}x` }],
      };
    }
    if (ratio <= 0.66) {
      const pct = Math.round((1 - ratio) * 100);
      return {
        level: 'yellow',
        field: profile.fieldPath,
        value,
        reason: `قیمت ${pct}٪ کاهش نسبت به خرید قبلی`,
        signals: [{ type: 'rule_ratio', weight: 2, detail: `${ratio.toFixed(2)}x` }],
      };
    }
    return null;
  }

  // ═══ ۳. جمع‌آوری سیگنال‌ها ═══
  const signals: Signal[] = [];

  // ─── سیگنال ۱: نسبت به expected ───
  let expected: number | null = null;

  if (typeof context.expected === 'number' && Number.isFinite(context.expected)) {
    expected = context.expected;
  }
  let _rangeMin: number | null = null;
  let _rangeMax: number | null = null;

  if (expected === null && profile.expectedFrom === 'species_temp') {
    if (context.breedKey && context.ageDays != null) {
      try {
        const calcCtx: CalcContext = {
          breedId: context.breedKey,
          flockType: ((context as any).flockType as 'broiler' | 'layer' | 'breeder' | 'ornamental') ?? 'broiler',
          ageDays: context.ageDays,
          aliveCount: context.flockSize ?? context.currentCount ?? 0,
          initialCount: context.flockSize ?? 0,
        };
        const th = getThresholds(calcCtx);
        if (profile.kind === 'temperature' && th.temp) {
          const suffix = profile.fieldPath.slice(-3);
          expected = suffix === 'Min' ? th.temp.min
                   : suffix === 'Max' ? th.temp.max
                   : th.temp.target;
          _rangeMin = th.temp.min;
          _rangeMax = th.temp.max;
        } else if (profile.kind === 'humidity' && th.humidity) {
          const suffix = profile.fieldPath.slice(-3);
          expected = suffix === 'Min' ? th.humidity.min
                   : suffix === 'Max' ? th.humidity.max
                   : th.humidity.target;
          _rangeMin = th.humidity.min;
          _rangeMax = th.humidity.max;
        }
      } catch { /* silent — fallback to biological */ }
    }
    if (expected === null) {
      expected = getTempIdeal(context.species, profile.fieldPath);
    }
  }

  // ═══ species / species_curve — dynamic standards-aware ═══
  if (expected === null && (profile.expectedFrom === 'species' || profile.expectedFrom === 'species_curve')) {
    if (context.breedKey && context.ageDays != null) {
      try {
        const calcCtx: CalcContext = {
          breedId: context.breedKey,
          flockType: (context.flockType as 'broiler' | 'layer' | 'breeder' | 'ornamental') ?? 'broiler',
          ageDays: context.ageDays,
          aliveCount: context.flockSize ?? context.currentCount ?? 0,
          initialCount: context.flockSize ?? 0,
        };
        const sp = getSpeciesExpected(profile.fieldPath, calcCtx);
        if (sp && sp.target != null) {
          expected = sp.target;
          _rangeMin = sp.min;
          _rangeMax = sp.max;
          if (!context.expectedLabel) {
            (context as any).expectedLabel = 'استاندارد ' + sp.source;
          }
        }
      } catch { /* silent */ }
    }
  }

  if (expected === null && profile.expectedFrom === 'cross_field' && profile.crossFieldRule) {
    expected = getCrossFieldExpected(profile.crossFieldRule, context);
  }
  if (expected === null && profile.expectedFrom === 'user_pattern') {
    const pattern = getUserPattern(fieldPath, opts);
    if (pattern) expected = pattern.mean;
  }
  if (expected === null) {
    const histFb = getHistory(fieldPath, { ...opts, ctx: context });
    if (histFb?.stats) {
      expected = histFb.stats.structuralBreak && histFb.stats.recentMean
        ? histFb.stats.recentMean
        : (profile.structuralBreakAware && histFb.stats.ewma ? histFb.stats.ewma : histFb.stats.mean);
    }
  }

  // برای comparison='absolute' (cross-field سخت مثل deaths≤alive), ratio معنی ندارد
  if (profile.comparison !== 'absolute' && expected !== null && expected > 0) {
    const isMin = profile.fieldPath.endsWith('Min');
    const isMax = profile.fieldPath.endsWith('Max');
    const targetVal = context.expected ?? expected;

    // ─── دما: آستانه بر اساس اختلاف مطلق از target (برای کاربر تازه هم حساس) ───
    if (profile.kind === 'temperature' && typeof targetVal === 'number') {
      let diff = 0;
      if (_rangeMin != null && _rangeMax != null && !isMin && !isMax) {
        if (value < _rangeMin) diff = _rangeMin - value;
        else if (value > _rangeMax) diff = value - _rangeMax;
      } else if (isMin) {
        diff = Math.max(0, targetVal - value);
      } else if (isMax) {
        diff = Math.max(0, value - targetVal);
      } else {
        diff = Math.abs(value - targetVal);
      }
      if (diff > 12) signals.push({ type: 'ratio', weight: 5, detail: `${diff.toFixed(1)}°C خارج از هدف` });
      else if (diff > 8) signals.push({ type: 'ratio', weight: 4, detail: `${diff.toFixed(1)}°C خارج از هدف` });
      else if (diff > 5) signals.push({ type: 'ratio', weight: 3, detail: `${diff.toFixed(1)}°C خارج از هدف` });
      else if (diff > 3) signals.push({ type: 'ratio', weight: 2, detail: `${diff.toFixed(1)}°C خارج از هدف` });
    }
    // ─── رطوبت: آستانه اختصاصی (٪) ───
    else if (profile.kind === 'humidity' && typeof targetVal === 'number') {
      let diff = 0;
      if (_rangeMin != null && _rangeMax != null && !isMin && !isMax) {
        if (value < _rangeMin) diff = _rangeMin - value;
        else if (value > _rangeMax) diff = value - _rangeMax;
      } else if (isMin) {
        diff = Math.max(0, targetVal - value);
      } else if (isMax) {
        diff = Math.max(0, value - targetVal);
      } else {
        diff = Math.abs(value - targetVal);
      }
      if (diff > 30) signals.push({ type: 'ratio', weight: 5, detail: `${diff.toFixed(0)}٪ خارج از هدف` });
      else if (diff > 20) signals.push({ type: 'ratio', weight: 4, detail: `${diff.toFixed(0)}٪ خارج از هدف` });
      else if (diff > 12) signals.push({ type: 'ratio', weight: 3, detail: `${diff.toFixed(0)}٪ خارج از هدف` });
      else if (diff > 8) signals.push({ type: 'ratio', weight: 2, detail: `${diff.toFixed(0)}٪ خارج از هدف` });
    }
    // ─── Range check (species-aware) ───
    else if (_rangeMin != null && _rangeMax != null && typeof value === 'number') {
      const below = value < _rangeMin ? (_rangeMin - value) / Math.max(Math.abs(_rangeMin), 1) : 0;
      const above = value > _rangeMax ? (value - _rangeMax) / Math.max(Math.abs(_rangeMax), 1) : 0;
      const relOut = Math.max(below, above);
      if (relOut > 0.5) {
        signals.push({ type: 'range', weight: 5, detail: `${Math.round(relOut * 100)}% خارج از محدوده` });
      } else if (relOut > 0.2) {
        signals.push({ type: 'range', weight: 3, detail: `${Math.round(relOut * 100)}% خارج از محدوده` });
      } else if (relOut > 0.1) {
        signals.push({ type: 'range', weight: 2, detail: `${Math.round(relOut * 100)}% خارج از محدوده` });
      }
    }
    // ─── بقیه (price, count, weight, ...): آستانه‌های ratio فعلی ───
    else {
      const ratio = value / expected;
      if (ratio >= 8 && ratio <= 15) signals.push({ type: 'typo_high', weight: 4, detail: `${ratio.toFixed(1)}x (احتمال صفر اضافه)` });
      else if (ratio >= 0.05 && ratio <= 0.15) signals.push({ type: 'typo_low', weight: 4, detail: `${ratio.toFixed(2)}x (احتمال صفر کم)` });
      else if (ratio > 5) signals.push({ type: 'ratio', weight: 3, detail: `${ratio.toFixed(1)}x (خیلی بالا)` });
      else if (ratio > 3) signals.push({ type: 'ratio', weight: 2, detail: `${ratio.toFixed(1)}x (بالا)` });
      else if (ratio > 1.5) signals.push({ type: 'ratio', weight: 1, detail: `${ratio.toFixed(1)}x` });
      else if (ratio < 0.3) signals.push({ type: 'ratio', weight: 2, detail: `${ratio.toFixed(2)}x (پایین)` });
      else if (ratio < 0.5) signals.push({ type: 'ratio', weight: 1, detail: `${ratio.toFixed(2)}x (پایین)` });
    }
  }

  // ─── سیگنال ۲: Z-Score ───
  const hist = getHistory(fieldPath, { ...opts, ctx: context });
  if (hist?.stats && hist.stats.count >= 3) {
    const baselineMean = (hist.stats.structuralBreak && hist.stats.recentMean)
      ? hist.stats.recentMean
      : (profile.structuralBreakAware && hist.stats.ewma ? hist.stats.ewma : hist.stats.mean);
    const effectiveStd = Math.max(hist.stats.std, baselineMean * 0.10);
    const z = Math.abs(value - baselineMean) / effectiveStd;
    if (z > 4) signals.push({ type: 'zscore', weight: 3, detail: `z=${z.toFixed(1)}` });
    else if (z > 3) signals.push({ type: 'zscore', weight: 2, detail: `z=${z.toFixed(1)}` });
    else if (z > 2) signals.push({ type: 'zscore', weight: 1, detail: `z=${z.toFixed(1)}` });
  }

  // ─── سیگنال ۳: IQR ───
  if (hist?.stats && hist.stats.count >= 5 && !hist.stats.structuralBreak) {
    const iqr = hist.stats.p75 - hist.stats.p25;
    if (iqr > 0 && (value > hist.stats.p75 + 3 * iqr || value < hist.stats.p25 - 3 * iqr)) {
      signals.push({ type: 'iqr', weight: 2, detail: 'خارج IQR' });
    }
  }

  // ─── سیگنال ۴: خارج از محدوده زیستی ───
  if (profile.biologicalRange) {
    const br = profile.biologicalRange;
    if (value < br.min || value > br.max) {
      signals.push({ type: 'biological', weight: 1, detail: `${value} خارج ${br.min}-${br.max}` });
    }
  }

  // ─── سیگنال ۵: Cross-field سخت ───
  if (profile.crossFieldRule && profile.comparison === 'absolute') {
    const max = getCrossFieldExpected(profile.crossFieldRule, context);
    if (max !== null && value > max) {
      signals.push({ type: 'cross_absolute', weight: 5, detail: `${value} > ${max}` });
    }
  }

  // ─── سیگنال ۶: کاربر pattern (برای درصد) ───
  if (profile.expectedFrom === 'user_pattern') {
    const pattern = getUserPattern(fieldPath, opts);
    if (pattern && pattern.count >= 3) {
      let warnPct: number, critPct: number;
      if (pattern.cv < 0.10) { warnPct = 0.30; critPct = 0.50; }
      else if (pattern.cv < 0.30) { warnPct = 0.50; critPct = 0.80; }
      else { warnPct = 0.80; critPct = 1.20; }
      const dev = Math.abs(value - pattern.mean) / (pattern.mean || 1);
      if (dev > critPct) signals.push({ type: 'pattern', weight: 3, detail: `${(dev * 100).toFixed(0)}% انحراف` });
      else if (dev > warnPct) signals.push({ type: 'pattern', weight: 2, detail: `${(dev * 100).toFixed(0)}% انحراف` });
    }
  }

  // ═══ ۴. Structural Break (تورم) — استاندارد SAP ═══
  // استاندارد (expected) در بلوک بالاتر به recentMean به‌روز شده است.
  // نیازی به کاهش وزن سیگنال‌ها نیست — هشدارها با استاندارد جدید سنجیده می‌شوند.
  // (کاهش × ۰.۳ باعث over-suppression و رفتار ناهماهنگ می‌شد)

  // ═══ ۵. تصمیم نهایی ═══
  const level = decideLevel(signals, hist?.stats?.cv ?? null);
  if (!level) return null;

  // 🆕 تشخیص منبع expected (برای متن دقیق در formatWarning)
  let expectedSource: 'context' | 'cross_field' | 'pattern' | 'history' = 'history';
  if (context.expectedSource) {
    expectedSource = context.expectedSource;
  } else if (typeof context.expected === 'number' && Number.isFinite(context.expected)) {
    expectedSource = 'context';
  } else if (profile.expectedFrom === 'cross_field' && profile.crossFieldRule) {
    expectedSource = 'cross_field';
  } else if (profile.expectedFrom === 'user_pattern') {
    expectedSource = 'pattern';
  }

  return {
    level,
    field: fieldPath,
    value,
    reason: signals[0]?.detail ?? 'ناهنجاری تشخیص داده شد',
    expected: expected ?? undefined,
    expectedSource,
    expectedLabel: context.expectedLabel,
    signals,
  };
}

// ══════════════════════════════════════════════════════════════════
// wrapper برای ذخیره خودکار بعد از تحلیل
// ══════════════════════════════════════════════════════════════════
import { recordHistory } from './historyStore';

export function analyzeAndRecord(
  fieldPath: string,
  value: number,
  context: AnalysisContext = {},
  opts: AnalyzeOptions = {},
): Warning | null {
  const warning = analyzeAnomaly(fieldPath, value, context, opts);
  try {
    recordHistory(fieldPath, value, context, opts);
  } catch { /* silent */ }
  return warning;
}

export { getCrossFieldExpected };
