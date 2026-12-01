import { t } from '../../../shr/domain/dictionary';
/**
 * resolve.ts — توابع Priority Chain (نسخه ۳ — با پشتیبانی وراثت، جنسیت و ضریب تعدیل مزرعه)
 *
 * Priority:
 *   1. Override (کاربر در فرم)
 *   2. Settings (پنل تنظیمات — customStandards)
 *   3. Default (DEFAULT_STANDARDS)
 *   4. Derived Parent (استاندارد پایه در صورت الگوبرداری derivedFromKey)
 *   5. Fallback
 */

import type {
  EnvRange, FeedRange, GrowthRange, BirdStandard, BirdSex,
  EffectiveEnv, EffectiveFeed, EffectiveGrowth, ResolveSource,
  BiologyStandard, SpaceStandard, EquipmentRatios, ProductionStandard,
  MortalityRange, IncubationStandard,
} from './types';
import { DEFAULT_STANDARDS, FALLBACK_ENV, FALLBACK_FEED, FALLBACK_GROWTH } from './data';

function buildNameToKey(): Record<string, string> {
  const map: Record<string, string> = {};
  map[t('farm_broiler')] = 'broiler';
  map['مرغ گوشتی'] = 'broiler';
  map[t('farm_layer')] = 'layer';
  map['مرغ تخم‌گذار'] = 'layer';
  map['گلین'] = 'golin';
  Object.values(DEFAULT_STANDARDS).forEach((std) => {
    if (!std) return;
    if (std.nameFa) map[std.nameFa.trim()] = std.key;
    if (std.nameEn) map[std.nameEn.trim()] = std.key;
    if (std.key) map[std.key] = std.key;
  });
  return map;
}

const NAME_TO_KEY: Record<string, string> = buildNameToKey();

export function resolveBirdType(birdName: string | null | undefined): string | null {
  if (!birdName) return null;
  const clean = birdName.trim();
  if (NAME_TO_KEY[clean]) return NAME_TO_KEY[clean];
  for (const [name, key] of Object.entries(NAME_TO_KEY)) {
    if (clean.includes(name)) return key;
  }
  return null;
}

export function findInRange<T extends { dayFrom: number; dayTo: number }>(arr: T[], ageDays: number): T | null {
  if (!arr || arr.length === 0) return null;
  const safeAge = Math.max(1, ageDays || 0);
  for (const range of arr) {
    if (safeAge >= range.dayFrom && safeAge <= range.dayTo) return range;
  }
  return arr[arr.length - 1] || null;
}

export interface ResolveOptions {
  customStandards?: Record<string, BirdStandard>;
  migratedStandardKeys?: Record<string, string>;
  sex?: BirdSex;
  adjustmentFactorPct?: number;
}

/** ادغام وراثتی استاندارد مشتق‌شده با استاندارد مرجع والد */
function hydrateDerivedStandard(std: BirdStandard, opts?: ResolveOptions): BirdStandard {
  if (!std.derivedFromKey) return std;
  const parent = opts?.customStandards?.[std.derivedFromKey] || DEFAULT_STANDARDS[std.derivedFromKey];
  if (!parent) return std;
  return {
    ...parent,
    ...std,
    env: std.env?.length ? std.env : parent.env,
    feed: std.feed?.length ? std.feed : parent.feed,
    growth: std.growth?.weightByAge?.length ? std.growth : parent.growth,
    mortality: std.mortality?.length ? std.mortality : parent.mortality,
    space: std.space || parent.space,
    equipment: std.equipment || parent.equipment,
    incubation: std.incubation || parent.incubation,
    production: std.production || parent.production,
  };
}

function followKeyAlias(key: string, aliases?: Record<string, string>): string {
  if (!aliases) return key;
  let cur = key;
  const visited = new Set<string>();
  while (aliases[cur] && !visited.has(cur)) {
    visited.add(cur);
    cur = aliases[cur];
  }
  return cur;
}

function getStandard(
  birdType: string | null,
  opts?: ResolveOptions,
): { std: BirdStandard | null; source: 'settings' | 'default' } {
  if (!birdType) return { std: null, source: 'default' };
  const resolvedType = followKeyAlias(birdType, opts?.migratedStandardKeys);
  const custom = opts?.customStandards?.[resolvedType];
  if (custom) return { std: custom, source: 'settings' };
  const def = DEFAULT_STANDARDS[resolvedType];
  if (def) return { std: hydrateDerivedStandard(def, opts), source: 'default' };
  return { std: null, source: 'default' };
}

function resolveKey(birdNameOrKey: string | null | undefined, opts?: ResolveOptions): string | null {
  if (!birdNameOrKey) return null;
  const aliased = followKeyAlias(birdNameOrKey, opts?.migratedStandardKeys);
  if (opts?.customStandards && aliased in opts.customStandards) return aliased;
  const direct = NAME_TO_KEY[aliased] || NAME_TO_KEY[birdNameOrKey];
  if (direct) return followKeyAlias(direct, opts?.migratedStandardKeys);
  if (aliased in DEFAULT_STANDARDS) return aliased;
  const byType = resolveBirdType(aliased) || resolveBirdType(birdNameOrKey);
  return byType ? followKeyAlias(byType, opts?.migratedStandardKeys) : null;
}

// ═══ Env ═══
export function getEffectiveEnv(
  birdNameOrKey: string | null | undefined,
  ageDays: number | null,
  overrideTemp?: number | null,
  opts?: ResolveOptions,
): EffectiveEnv {
  const key = resolveKey(birdNameOrKey, opts);
  const { std, source: stdSource } = getStandard(key, opts);

  const baseRange = std ? findInRange(std.env, ageDays || 0) : null;

  let source: ResolveSource = stdSource;
  let temp = baseRange?.temp || FALLBACK_ENV.temp;
  const humidity = baseRange?.humidity || FALLBACK_ENV.humidity;
  const light = baseRange?.light || FALLBACK_ENV.light;

  if (overrideTemp != null && !isNaN(overrideTemp)) {
    temp = { min: overrideTemp - 2, max: overrideTemp + 2, target: overrideTemp };
    source = 'override';
  } else if (!baseRange) {
    source = 'fallback';
  }

  return { temp, humidity, light, source };
}

// ═══ Feed ═══
export function getEffectiveFeed(
  birdNameOrKey: string | null | undefined,
  ageDays: number | null,
  overrideFeedG?: number | null,
  overrideWaterMl?: number | null,
  opts?: ResolveOptions,
): EffectiveFeed {
  const key = resolveKey(birdNameOrKey, opts);
  const { std, source: stdSource } = getStandard(key, opts);

  const baseRange = std ? findInRange(std.feed, ageDays || 0) : null;

  let source: ResolveSource = stdSource;
  let rawFeedG = baseRange?.feedG;
  if (opts?.sex === 'male' && baseRange?.maleFeedG != null) rawFeedG = baseRange.maleFeedG;
  if (opts?.sex === 'female' && baseRange?.femaleFeedG != null) rawFeedG = baseRange.femaleFeedG;

  let feedG = rawFeedG ?? FALLBACK_FEED.feedG;
  let waterMl = baseRange?.waterMl ?? FALLBACK_FEED.waterMl;

  if (overrideFeedG != null && !isNaN(overrideFeedG)) {
    feedG = overrideFeedG;
    source = 'override';
  }
  if (overrideWaterMl != null && !isNaN(overrideWaterMl)) {
    waterMl = overrideWaterMl;
    source = 'override';
  } else if (!baseRange && source !== 'override') {
    source = 'fallback';
  }

  return {
    feedG,
    waterMl,
    proteinPct: baseRange?.proteinPct,
    energyKcal: baseRange?.energyKcal,
    source,
  };
}

// ═══ Growth ═══
export function getEffectiveGrowth(
  birdNameOrKey: string | null | undefined,
  ageDays: number | null,
  opts?: ResolveOptions,
): EffectiveGrowth {
  const key = resolveKey(birdNameOrKey, opts);
  const { std, source: stdSource } = getStandard(key, opts);

  const baseRange = std ? findInRange(std.growth?.weightByAge || [], ageDays || 0) : null;

  if (!baseRange) {
    return { ...FALLBACK_GROWTH, source: 'fallback' };
  }

  let weightG = baseRange.weightG;
  let fcr = baseRange.fcr;
  let cumulativeFeedG = baseRange.cumulativeFeedG;

  if (opts?.sex === 'male') {
    if (baseRange.maleWeightG != null) weightG = baseRange.maleWeightG;
    if (baseRange.maleFcr != null) fcr = baseRange.maleFcr;
    if (baseRange.maleCumulativeFeedG != null) cumulativeFeedG = baseRange.maleCumulativeFeedG;
  } else if (opts?.sex === 'female') {
    if (baseRange.femaleWeightG != null) weightG = baseRange.femaleWeightG;
    if (baseRange.femaleFcr != null) fcr = baseRange.femaleFcr;
    if (baseRange.femaleCumulativeFeedG != null) cumulativeFeedG = baseRange.femaleCumulativeFeedG;
  }

  const adjPct = opts?.adjustmentFactorPct ?? std?.adjustmentFactorPct ?? 100;
  const factor = adjPct / 100;

  return {
    weightG: Math.round(weightG * factor),
    adgG: Number((baseRange.adgG * factor).toFixed(1)),
    fcr,
    cumulativeFeedG,
    source: stdSource,
  };
}

// ═══ Biology ═══
export function getBiology(
  birdNameOrKey: string | null | undefined,
  opts?: ResolveOptions,
): BiologyStandard | null {
  const key = resolveKey(birdNameOrKey, opts);
  const { std } = getStandard(key, opts);
  return std?.biology || null;
}

// ═══ Space ═══
export function getSpace(
  birdNameOrKey: string | null | undefined,
  opts?: ResolveOptions,
): SpaceStandard | null {
  const key = resolveKey(birdNameOrKey, opts);
  const { std } = getStandard(key, opts);
  return std?.space || null;
}

// ═══ Equipment ═══
export function getEquipment(
  birdNameOrKey: string | null | undefined,
  opts?: ResolveOptions,
): EquipmentRatios | null {
  const key = resolveKey(birdNameOrKey, opts);
  const { std } = getStandard(key, opts);
  return std?.equipment || null;
}

// ═══ Production ═══
export function getProduction(
  birdNameOrKey: string | null | undefined,
  opts?: ResolveOptions,
): ProductionStandard | null {
  const key = resolveKey(birdNameOrKey, opts);
  const { std } = getStandard(key, opts);
  return std?.production || null;
}

// ═══ Mortality ═══
export function getMortalityRange(
  birdNameOrKey: string | null | undefined,
  ageDays: number | null,
  opts?: ResolveOptions,
): MortalityRange | null {
  const key = resolveKey(birdNameOrKey, opts);
  const { std } = getStandard(key, opts);
  if (!std) return null;
  return findInRange(std.mortality, ageDays || 0);
}

// ═══ Incubation ═══
export function getIncubation(
  birdNameOrKey: string | null | undefined,
  opts?: ResolveOptions,
): IncubationStandard | null {
  const key = resolveKey(birdNameOrKey, opts);
  const { std } = getStandard(key, opts);
  return std?.incubation || null;
}

// ═══ Standard کامل ═══
export function getStandardFor(
  birdNameOrKey: string | null | undefined,
  opts?: ResolveOptions,
): BirdStandard | null {
  const key = resolveKey(birdNameOrKey, opts);
  const { std } = getStandard(key, opts);
  return std;
}

// ═══ گروه‌بندی استانداردها بر اساس پرنده مادر ═══
export function getStandardsGroupedByBird(
  customStandards?: Record<string, BirdStandard>,
  migratedStandardKeys?: Record<string, string>,
): Record<string, BirdStandard[]> {
  const all: Record<string, BirdStandard> = { ...DEFAULT_STANDARDS, ...(customStandards || {}) };
  const hiddenKeys = new Set(Object.keys(migratedStandardKeys || {}));
  const groups: Record<string, BirdStandard[]> = {};
  Object.entries(all).forEach(([key, std]) => {
    if (hiddenKeys.has(key) || hiddenKeys.has(std.key)) return;
    const bird = std.birdName || t('label_other');
    if (!groups[bird]) groups[bird] = [];
    groups[bird].push(std);
  });
  return groups;
}
