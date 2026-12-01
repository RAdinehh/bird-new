import { t } from '../../../shr/domain/dictionary';
/**
 * types.ts — انواع استانداردهای محیطی، تغذیه‌ای، رشد، تولیدی و بازده لاشه
 *
 * Priority Chain:
 *   1. Override (کاربر در Hall/Flock) — بالاترین
 *   2. Settings (پنل تنظیمات)
 *   3. Default (استاندارد مرجع / الگوی پایه داخلی)
 *   4. Derived Parent (استاندارد پایه در صورت الگوبرداری)
 *   5. Fallback
 */

export type BirdCategory = 'native' | 'industrial' | 'fancy';

/** سطح اعتبار استاندارد (معماری ۳ سطحی) */
export type StandardTier = 'official' | 'derived' | 'custom';

/** جنسیت در جداول عملکردی */
export type BirdSex = 'mixed' | 'male' | 'female';

/** نوع پرنده (گونه‌های اصلی + پشتیبانی از گونه‌های سفارشی کاربر مثل طوطی‌سانان) */
export type BirdKind =
  | 'chicken'
  | 'turkey'
  | 'duck'
  | 'goose'
  | 'swan_goose'
  | 'quail'
  | 'pigeon'
  | (string & {});

/** هدف پرورش (نژادها می‌تونن چندتایی داشته باشن) */
export type BirdPurpose =
  | 'broiler'      // گوشتی
  | 'layer'        // تخم‌گذار
  | 'breeder'      // مولد / مادر
  | 'dual'         // دومنظوره
  | 'ornamental'   // زینتی
  | 'racing'       // مسافتی (کبوتر)
  | 'high_flying'; // پرشی (کبوتر)

export const BIRD_KIND_LABEL: Record<string, string> = {
  chicken: t('chicken'),
  turkey: 'بوقلمون',
  duck: 'اردک',
  goose: 'غاز',
  swan_goose: 'قوغاز',
  quail: 'بلدرچین',
  pigeon: 'کبوتر',
};

export const BIRD_PURPOSE_LABEL: Record<BirdPurpose, string> = {
  broiler: t('farm_broiler'),
  layer: t('farm_layer'),
  breeder: 'مولد',
  dual: 'دومنظوره',
  ornamental: 'زینتی',
  racing: 'مسافتی',
  high_flying: 'پرشی',
};

export const STANDARD_TIER_LABEL: Record<StandardTier, string> = {
  official: 'استاندارد مرجع',
  derived: 'الگوی پایه (قابل ویرایش)',
  custom: 'سفارشی مزرعه',
};

/** قابلیت‌های پویا برای گونه‌های غیرصنعتی (طوطی‌سانان، کبوتر پرشی و...) */
export interface StandardCapabilities {
  hasFcr?: boolean;
  hasEggProduction?: boolean;
  hasIncubation?: boolean;
  hasCarcassYield?: boolean;
  hasFlightMetrics?: boolean;
}

// ═══ محیط ═══
export interface EnvRange {
  dayFrom: number;
  dayTo: number;
  temp: { min: number; max: number; target: number };
  humidity: { min: number; max: number; target?: number };
  light: { hours: number; lux?: number };
}

// ═══ تغذیه ═══
export interface FeedRange {
  dayFrom: number;
  dayTo: number;
  feedG: number;
  waterMl: number;
  /** سرانه دان خروس/نر (گرم/روز) — ویژه گله مادر و تفکیک جنسیتی */
  maleFeedG?: number;
  /** سرانه دان مرغ/ماده (گرم/روز) */
  femaleFeedG?: number;
  /** مصرف انرژی روزانه (kcal/bird/day) */
  energyKcalPerDay?: number;
  proteinPct?: number;
  energyKcal?: number;
  /** نام فاز (استارتر، گروئر، فینیشر، لِی...) */
  phaseName?: string;
  /** فرم دان (کرامبل، پلت، آردی) */
  feedForm?: 'crumble' | 'pellet' | 'mash';
  lysinePct?: number;
  methioninePct?: number;
  methionineCystinePct?: number;
  threoninePct?: number;
  argininePct?: number;
  calciumPct?: number;
  availablePhosphorusPct?: number;
  saltPct?: number;
  mainIngredients?: string[];
}

// ═══ تولید ═══
export interface ProductionStandard {
  layingStartDay: number;
  peakLayingPct: number;
  eggsPerYear: number;
  eggWeightG: number;
  cycleDays: number;
  fertilityPct?: number;
  hatchabilityPct?: number;
  /** تعداد تخم قابل جوجه‌کشی به ازای مرغ پای تولید */
  hatchingEggsPerHen?: number;
  /** تعداد جوجه سالم به ازای مرغ پای تولید */
  chicksPerHen?: number;
  /** مصرف دان به ازای ۱۰۰ جوجه (کیلوگرم) */
  feedPer100ChicksKg?: number;
  /** مصرف دان به ازای ۱۰۰ تخم قابل جوجه‌کشی (کیلوگرم) */
  feedPer100HatchingEggsKg?: number;
}

// ═══ تلفات ═══
export interface MortalityRange {
  dayFrom: number;
  dayTo: number;
  maxPct: number;
}

// ═══ بیولوژی ═══
export interface BiologyStandard {
  sexualMaturityDay: number | null;
  layingStartDay: number | null;
  peakLayingDay: number | null;
  endOfCycleDay: number | null;
  cullDay: number | null;
  incubationDays: number | null;
  maleFemaleRatio: number | null;
  /** سن تحریک نوری (روز) — در راس ۳۰۸ و ایندین ریور: ۱۴۷ روز */
  lightStimulationDay?: number | null;
}

// ═══ رشد ═══
export interface GrowthRange {
  dayFrom: number;
  dayTo: number;
  weightG: number;
  adgG: number;
  fcr: number;
  /** افزایش وزن روزانه مقطعی (Daily Gain g) */
  dailyGainG?: number;
  /** مصرف خوراک تجمعی تا پایان این بازه (گرم) */
  cumulativeFeedG?: number;
  /** وزن خروس / نر (گرم) */
  maleWeightG?: number;
  /** وزن مرغ / ماده (گرم) */
  femaleWeightG?: number;
  /** ضریب تبدیل خروس / نر */
  maleFcr?: number;
  /** ضریب تبدیل مرغ / ماده */
  femaleFcr?: number;
  /** مصرف خوراک تجمعی خروس / نر (گرم) */
  maleCumulativeFeedG?: number;
  /** مصرف خوراک تجمعی مرغ / ماده (گرم) */
  femaleCumulativeFeedG?: number;
  /** شاخص کارایی تولید اروپا (EPEF) */
  epef?: number;
}

export interface GrowthStandard {
  weightByAge: GrowthRange[];
  finalWeightG: number;
  /** وزن نهایی خروس / نر (گرم) */
  finalMaleWeightG?: number;
  /** وزن نهایی مرغ / ماده (گرم) */
  finalFemaleWeightG?: number;
}

// ═══ بازده لاشه و قطعه‌بندی (کاتالوگ‌های گوشتی راس/کاب/ایندین ریور/پلاس) ═══
export interface CarcassYieldRange {
  liveWeightG: number;
  sex: BirdSex;
  evisceratedPct: number;
  breastPct: number;
  wholeLegPct?: number;
  thighPct?: number;
  drumstickPct?: number;
  wingPct?: number;
  totalMeatPct?: number;
}

// ═══ فضا ═══
export interface SpaceStandard {
  densityMax: number;
  feederSpaceCm: number;
  drinkerSpaceCm: number;
  /** فضای قفس به سانتی‌متر مربع (برای تخم‌گذار قفسی) */
  cageAreaCm2?: number;
  /** تعداد مرغ به ازای هر لانه تخم‌گذاری (مادر: ۴ تا ۵) */
  nestBirdsPerHole?: number;
}

// ═══ تجهیزات (نسبت‌ها) ═══
export interface EquipmentRatios {
  feeder: {
    chainCmPerBird: number | null;
    panBirdsPerUnit: number | null;
    tubeCmPerBird: number | null;
    manualCmPerBird: number | null;
    bucketBirdsPerUnit?: number | null;
    chickFeederBirdsPerUnit?: number | null;
    chickTrayBirdsPerUnit?: number | null;
  };
  drinker: {
    nippleBirdsPerUnit: number | null;
    cupBirdsPerUnit: number | null;
    troughCmPerBird: number | null;
    manualCmPerBird: number | null;
    fountainBirdsPerUnit?: number | null;
  };
  lampWattPerM2: number;
  fanM3PerKg: number;
}

// ═══ انکوباسیون ═══
export interface IncubationStandard {
  totalDays: number;
  lockdownDay: number;
  setterTemp: number;
  setterHumidity: number;
  hatcherTemp: number;
  hatcherHumidity: number;
  turningPerDay?: number;
  candlingDays?: number[];
  chickYieldPct?: number;
  airExchangePer1000Eggs?: number;
  weightLossMinPct?: number;
  weightLossMaxPct?: number;
  tempProfile?: IncubationPhase[];
  estMinTemp?: number;
  estMaxTemp?: number;
  turningAngleDeg?: number;
  co2MaxPct?: number;
  o2MinPct?: number;
}

export interface IncubationPhase {
  dayFrom: number;
  dayTo: number;
  temp: number;
  humidity: number;
  label?: string;
}

// ═══ بستر ═══
export type LitterMaterial =
  | 'wood_shavings' | 'straw' | 'sand' | 'rice_hull' | 'paper_roll'
  | 'sawdust' | 'peat' | 'none';

export interface LitterStandard {
  recommended: LitterMaterial[];
  kgPerM2ByMaterial: Record<LitterMaterial, number>;
  thicknessCm: number;
  lifetimeDays: number;
  replacementsPerCycle?: number;
  notes?: string;
}

export const DEFAULT_LITTER_KG_PER_M2: Record<LitterMaterial, number> = {
  wood_shavings: 3.0,
  rice_hull: 3.0,
  straw: 5.0,
  sand: 25.0,
  sawdust: 4.0,
  peat: 5.0,
  paper_roll: 0.3,
  none: 0,
};

// ═══ برنامه نوری ═══
export interface LightingPhase {
  dayFrom: number;
  dayTo: number;
  hours: number;
  lux?: number;
  colorTempK?: number;
  notes?: string;
}

export interface LightingProgram {
  phases: LightingPhase[];
  lightType?: 'LED' | 'CFL' | 'incandescent' | 'mixed';
  notes?: string;
}

// ═══ تهویه دقیق ═══
export interface VentilationStandard {
  airVolumeM3HMin?: number;
  airVolumeM3HMax?: number;
  airSpeedMS?: number;
  co2MaxPpm?: number;
  nh3MaxPpm?: number;
  coMaxPpm?: number;
  humidityOptimalPct?: number;
  ventilationType?: 'tunnel' | 'cross' | 'natural' | 'combined';
  notes?: string;
}

// ═══ کیفیت آب ═══
export interface WaterQualityStandard {
  phMin?: number;
  phMax?: number;
  tdsMaxPpm?: number;
  hardnessMaxPpm?: number;
  chlorineMaxPpm?: number;
  bacterialMaxCfu?: number;
  notes?: string;
}

// ═══ اهداف عملکردی ═══
export interface PerformanceTargets {
  targetFCR?: number;
  targetADGG?: number;
  targetMortalityPct?: number;
  targetLivabilityPct?: number;
  targetEggProdPct?: number;
  targetFeedIntakeG?: number;
  targetWeightG?: number;
}

// ═══ نقاط کلیدی بیولوژیک ═══
export interface KeyMilestones {
  firstEggDay?: number;
  peakProductionDay?: number;
  peakProductionPct?: number;
  endOfCycleDay?: number;
  cullDay?: number;
  adultWeightMaleG?: number;
  adultWeightFemaleG?: number;
  notes?: string;
}

// ═══ پارامترهای جوجه‌کشی ═══
export interface HatchingParams {
  setterCapacityEggs?: number;
  hatcherCapacityEggs?: number;
  eggStorageDaysMin?: number;
  eggStorageDaysMax?: number;
  eggStorageTempC?: number;
  eggStorageHumidityPct?: number;
  preWarmingHours?: number;
  notes?: string;
}

// ═══ استاندارد کامل پرنده ═══
export interface BirdStandard {
  /** سن پیشنهادی تفکیک جنسیت (روز) */
  sexingAgeDay?: number | null;
  // ═══ شناسه ═══
  key: string;
  birdName: string;
  birdKind?: BirdKind;
  purposes?: BirdPurpose[];
  primaryPurpose?: BirdPurpose;
  /** کلید استاندارد مولد/مادر (در صورت تغییر نقش گله به مولد) */
  breederStandardKey?: string;
  /** سن پیشنهادی تغییر فاز به مولد (روز) */
  phaseTransitionDay?: number;
  nameFa: string;
  nameEn: string;
  category: BirdCategory;

  // ═══ معماری ۳ سطحی و انعطاف‌پذیری ═══
  standardTier?: StandardTier;
  /** کلید استاندارد مرجع در صورت الگوبرداری (مثلاً مرندی مشتق از الگوی تخم‌گذار) */
  derivedFromKey?: string;
  /** ضریب تعدیل مزرعه/اقلیم (٪، پیش‌فرض ۱۰۰) */
  adjustmentFactorPct?: number;
  /** قابلیت‌های فعال این استاندارد */
  capabilities?: StandardCapabilities;

  // ═══ متادیتای منبع ═══
  source?: string;
  publishYear?: number;
  version?: number;
  lastUpdated?: string;
  region?: 'iran' | 'international';
  references?: string[];
  changelog?: Array<{
    version: number;
    date: string;
    changes: string[];
    author?: string;
  }>;

  // ═══ استانداردهای اصلی ═══
  biology: BiologyStandard;
  env: EnvRange[];
  feed: FeedRange[];
  growth: GrowthStandard;
  carcassYield?: CarcassYieldRange[];
  space: SpaceStandard;
  equipment: EquipmentRatios;
  incubation: IncubationStandard;
  litter?: LitterStandard;
  production?: ProductionStandard;
  mortality: MortalityRange[];
  mortalityTotalPct: number;

  // ═══ استانداردهای تکمیلی ═══
  lightingProgram?: LightingProgram;
  ventilation?: VentilationStandard;
  waterQuality?: WaterQualityStandard;
  targets?: PerformanceTargets;
  keyMilestones?: KeyMilestones;
  hatchingParams?: HatchingParams;

  notes?: string;
}

// ═══ Resolve ═══
export type ResolveSource = 'override' | 'settings' | 'default' | 'fallback';

export interface EffectiveEnv {
  temp: { min: number; max: number; target: number };
  humidity: { min: number; max: number; target?: number };
  light: { hours: number; lux?: number };
  source: ResolveSource;
}

export interface EffectiveFeed {
  feedG: number;
  waterMl: number;
  proteinPct?: number;
  energyKcal?: number;
  source: ResolveSource;
}

export interface EffectiveGrowth {
  weightG: number;
  adgG: number;
  fcr: number;
  cumulativeFeedG?: number;
  source: ResolveSource;
}
