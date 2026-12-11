/**
 * لایه حل‌گر معنایی رنگ و وضعیت در کل سیستم (Isomorphic — قابل استفاده در کلاینت و سرور)
 * مطابق با استانداردهای W3C Design Tokens و WCAG 2.2:
 * - جداسازی تشخیص موجودیت (OptionIcon) از جهت جریان و ریسک (SemanticTone)
 * - حل تعارض چندوضعیتی با شبکه اولویت قطعی (Severity Lattice)
 * - پشتیبانی از وارونگی قطبیت شاخص‌ها (FCR، تلفات، هزینه در برابر تولید و سود)
 */

import {
  TONE_SEVERITY_RANK,
  type SemanticTone,
  type MetricPolarity,
} from "./metricEngine";
export { TONE_SEVERITY_RANK, type SemanticTone, type MetricPolarity };


export type AlertBoxTone = 'warn' | 'danger' | 'info' | 'success' | 'accent';
export type TagTone =
  | 'green'
  | 'amber'
  | 'red'
  | 'blue'
  | 'gray'
  | 'purple'
  | 'accent'
  | 'warn'
  | 'danger'
  | 'info'
  | 'dim';

export interface ToneCssVars {
  readonly fg: string;
  readonly soft: string;
  readonly border: string;
}

/** نگاشت قطعی هر نقش معنایی به توکن‌های CSS تم Bento+ */
export const TONE_CSS_TOKENS: Record<SemanticTone, ToneCssVars> = {
  accent:  { fg: 'var(--accent)',  soft: 'var(--accent-soft)',  border: 'var(--accent-border)' },
  success: { fg: 'var(--success)', soft: 'var(--success-soft)', border: 'var(--success-border, var(--success))' },
  warn:    { fg: 'var(--warn)',    soft: 'var(--warn-soft)',    border: 'var(--warn)' },
  danger:  { fg: 'var(--danger)',  soft: 'var(--danger-soft)',  border: 'var(--danger)' },
  info:    { fg: 'var(--info)',    soft: 'var(--info-soft)',    border: 'var(--info)' },
  purple:  { fg: 'var(--purple)',  soft: 'var(--purple-soft)',  border: 'var(--purple)' },
  neutral: { fg: 'var(--muted)',   soft: 'var(--input-bg)',     border: 'var(--border)' },
};

/** کاهش چند وضعیت هم‌زمان به بالاترین سطح ریسک/اولویت بدون از دست دادن قطعیت */
export function resolveCompositeTone(tones: readonly SemanticTone[]): SemanticTone {
  if (tones.length === 0) return 'neutral';
  return tones.reduce((highest, curr) =>
    TONE_SEVERITY_RANK[curr] > TONE_SEVERITY_RANK[highest] ? curr : highest
  );
}

/** تفکیک کانال پوسته آرشیوی از تعهدات باز عملیاتی/مالی */
export function resolveLifecycleEntityTone(params: {
  isArchived?: boolean;
  activeObligationTones?: readonly SemanticTone[];
  baseTone?: SemanticTone;
}): { shellTone: SemanticTone; alertTone: SemanticTone | null } {
  const { isArchived = false, activeObligationTones = [], baseTone = 'neutral' } = params;
  const highestObligation =
    activeObligationTones.length > 0 ? resolveCompositeTone(activeObligationTones) : 'neutral';
  const hasActionableObligation = TONE_SEVERITY_RANK[highestObligation] >= TONE_SEVERITY_RANK['warn'];

  if (isArchived) {
    return {
      shellTone: 'neutral',
      alertTone: hasActionableObligation ? highestObligation : null,
    };
  }

  return {
    shellTone: resolveCompositeTone([baseTone, highestObligation]),
    alertTone: hasActionableObligation ? highestObligation : null,
  };
}

/** حل‌گر استاندارد شاخص‌های عددی با درنظرگرفتن قطبیت و تفکیک null از صفر واقعی */
export function resolveMetricTone(params: {
  actual: number | null | undefined;
  target: number | null | undefined;
  polarity: MetricPolarity;
  warnThresholdPct?: number;
  bandMax?: number;
  favorableTone?: 'accent' | 'success';
}): SemanticTone {
  const {
    actual,
    target,
    polarity,
    warnThresholdPct = 10,
    bandMax,
    favorableTone = 'accent',
  } = params;

  if (actual == null || Number.isNaN(actual) || target == null || Number.isNaN(target)) {
    return 'neutral';
  }

  if (polarity === 'target-band') {
    const max = bandMax ?? target;
    if (actual >= target && actual <= max) return favorableTone;
    const ref = actual < target ? Math.abs(target) : Math.abs(max);
    if (ref === 0) return 'warn';
    const distPct = actual < target
      ? ((target - actual) / ref) * 100
      : ((actual - max) / ref) * 100;
    return distPct <= warnThresholdPct ? 'warn' : 'danger';
  }

  if (target === 0) {
    if (polarity === 'lower-is-better') {
      return actual <= 0 ? favorableTone : 'danger';
    }
    return actual > 0 ? favorableTone : 'neutral';
  }

  const diffPct = ((actual - target) / Math.abs(target)) * 100;
  const favorablePct = polarity === 'higher-is-better' ? diffPct : -diffPct;

  if (favorablePct >= 0) return favorableTone;
  if (Math.abs(favorablePct) <= warnThresholdPct) return 'warn';
  return 'danger';
}

export interface DomainSemanticSpec {
  readonly tone: SemanticTone;
  readonly icon: string;
}

/** رجیستری مرکزی مفاهیم دامنه‌ای در کل ماژول‌های نرم‌افزار */
export const DOMAIN_STATE_SEMANTICS = {
  // ۱. جریان مالی و معاملات (tra, rep, dsh)
  'tra.sale':          { tone: 'accent',  icon: 'sale' },
  'tra.purchase':      { tone: 'warn',    icon: 'purchase' },
  'tra.partnership':   { tone: 'purple',  icon: 'handshake' },
  'tra.overdue':       { tone: 'danger',  icon: 'alert_critical' },
  'tra.pending_check': { tone: 'warn',    icon: 'cal_today' },
  'tra.settled':       { tone: 'info',    icon: 'ui_privacy_lock' },
  'tra.draft':         { tone: 'neutral', icon: 'daily_log' },

  // ۲. زیست‌شناسی و چرخه گله (flk, brd)
  'flk.active':        { tone: 'accent',  icon: 'flock' },
  'flk.withdrawal':    { tone: 'warn',    icon: 'meds' },
  'flk.mortality_alert':{ tone: 'danger', icon: 'alert_important' },
  'flk.archived':      { tone: 'neutral', icon: 'archive_box' },

  // ۳. جوجه‌کشی (inc)
  'inc.fertile':       { tone: 'accent',  icon: 'egg' },
  'inc.lockdown':      { tone: 'purple',  icon: 'ui_privacy_lock' },
  'inc.near_hatch':    { tone: 'info',    icon: 'hatch' },
  'inc.hatched':       { tone: 'success', icon: 'chick' },
  'inc.withdrawn':     { tone: 'danger',  icon: 'alert_important' },

  // ۴. انبار و تغذیه (whs, fed)
  'whs.optimal':       { tone: 'accent',  icon: 'equip_healthy' },
  'whs.low_stock':     { tone: 'warn',    icon: 'inventory' },
  'whs.expiring_soon': { tone: 'warn',    icon: 'expiring_soon' },
  'whs.stockout':      { tone: 'danger',  icon: 'alert_critical' },
  'fed.unlinked':      { tone: 'warn',    icon: 'feed' },

  // ۵. سالن و تجهیزات (hal, inc)
  'hal.healthy':       { tone: 'accent',  icon: 'equip_healthy' },
  'hal.near_capacity': { tone: 'warn',    icon: 'alert_important' },
  'hal.over_capacity': { tone: 'danger',  icon: 'equip_broken' },
  'hal.broken':        { tone: 'danger',  icon: 'equip_broken' },
  'hal.warranty_soon': { tone: 'warn',    icon: 'expiring_soon' },

  // ۶. حاکمیت، قفل‌ها و ممیزی (cor, set)
  'gov.verified':      { tone: 'success', icon: 'equip_healthy' },
  'gov.locked':        { tone: 'info',    icon: 'ui_privacy_lock' },
  'gov.correction':    { tone: 'warn',    icon: 'alert_important' },
  'gov.conflict':      { tone: 'danger',  icon: 'alert_critical' },
} as const satisfies Record<string, DomainSemanticSpec>;

export type DomainSemanticKey = keyof typeof DOMAIN_STATE_SEMANTICS;

export function getDomainSemantic(key: DomainSemanticKey): DomainSemanticSpec {
  return DOMAIN_STATE_SEMANTICS[key];
}

/** آداپتور بدون شکست برای کامپوننت فعلی <AlertBox> */
export function toAlertBoxTone(tone: SemanticTone): AlertBoxTone {
  if (tone === 'purple' || tone === 'neutral') return 'info';
  return tone;
}

/** آداپتور بدون شکست برای کامپوننت فعلی <Tag> */
export function toTagTone(tone: SemanticTone): TagTone {
  if (tone === 'neutral') return 'gray';
  if (tone === 'success') return 'green';
  return tone;
}

/** دریافت توکن‌های CSS (رنگ متن، پس‌زمینه نرم و حاشیه) برای استایل‌های سفارشی */
export function toCssToneVars(tone: SemanticTone): ToneCssVars {
  return TONE_CSS_TOKENS[tone];
}

export {
  evaluateMetric,
  evaluateWithBand,
  combineEvaluations,
  toKpiTone,
  type EnginePolarity,
  type MetricStatus,
  type MetricDirection,
  type MetricTrend,
  type MetricConfidence,
  type MetricReasonCode,
  type MetricEvaluation,
  type CompositeEvaluation,
  type EvaluateMetricParams,
} from './metricEngine';
