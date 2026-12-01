import { t } from '../../../../shr/domain/dictionary';
/**
 * broilers.ts — استانداردهای مرجع مرغ گوشتی
 * منابع: کاتالوگ‌های رسمی Aviagen Ross 308 (زربال ۱۴۰۵)، Cobb 500 (2022)،
 * Indian River (2022)، Arbor Acres Plus (2022) و استاندارد سویه آرین
 */

import type { BirdStandard, EnvRange, FeedRange, SpaceStandard, EquipmentRatios, IncubationStandard, LitterStandard, MortalityRange } from '../types';

const BROILER_ENV: EnvRange[] = [
  { dayFrom: 1,  dayTo: 3,  temp: { min: 31, max: 35, target: 33 }, humidity: { min: 60, max: 70, target: 65 }, light: { hours: 23, lux: 30 } },
  { dayFrom: 4,  dayTo: 7,  temp: { min: 28, max: 31, target: 30 }, humidity: { min: 60, max: 65, target: 62 }, light: { hours: 22, lux: 25 } },
  { dayFrom: 8,  dayTo: 14, temp: { min: 25, max: 28, target: 26 }, humidity: { min: 55, max: 65, target: 60 }, light: { hours: 20, lux: 20 } },
  { dayFrom: 15, dayTo: 21, temp: { min: 22, max: 25, target: 23 }, humidity: { min: 55, max: 65, target: 60 }, light: { hours: 18, lux: 15 } },
  { dayFrom: 22, dayTo: 28, temp: { min: 19, max: 23, target: 21 }, humidity: { min: 55, max: 65, target: 60 }, light: { hours: 18, lux: 12 } },
  { dayFrom: 29, dayTo: 35, temp: { min: 18, max: 21, target: 20 }, humidity: { min: 55, max: 65, target: 60 }, light: { hours: 18, lux: 10 } },
  { dayFrom: 36, dayTo: 56, temp: { min: 18, max: 21, target: 19 }, humidity: { min: 55, max: 65, target: 60 }, light: { hours: 20, lux: 10 } },
];

const BROILER_FEED: FeedRange[] = [
  { dayFrom: 1,  dayTo: 10, feedG: 35,  waterMl: 70,  phaseName: 'استارتر',    feedForm: 'crumble', proteinPct: 22.0, energyKcal: 2950, lysinePct: 1.28, methioninePct: 0.51, calciumPct: 0.96, availablePhosphorusPct: 0.48, saltPct: 0.25, mainIngredients: ['ذرت', 'کنجاله سویا', 'روغن گیاهی', 'مکمل معدنی و ویتامینه'] },
  { dayFrom: 11, dayTo: 24, feedG: 95,  waterMl: 190, phaseName: 'گروئر',      feedForm: 'pellet',  proteinPct: 20.0, energyKcal: 3050, lysinePct: 1.15, methioninePct: 0.47, calciumPct: 0.84, availablePhosphorusPct: 0.42, saltPct: 0.22, mainIngredients: ['ذرت', 'کنجاله سویا', 'گندم', 'روغن', 'مکمل'] },
  { dayFrom: 25, dayTo: 39, feedG: 165, waterMl: 330, phaseName: 'فینیشر ۱',   feedForm: 'pellet',  proteinPct: 18.5, energyKcal: 3150, lysinePct: 1.03, methioninePct: 0.43, calciumPct: 0.76, availablePhosphorusPct: 0.38, saltPct: 0.20, mainIngredients: ['ذرت', 'گندم', 'کنجاله سویا', 'روغن', 'مکمل'] },
  { dayFrom: 40, dayTo: 56, feedG: 220, waterMl: 420, phaseName: 'فینیشر ۲',   feedForm: 'pellet',  proteinPct: 17.5, energyKcal: 3200, lysinePct: 0.95, methioninePct: 0.39, calciumPct: 0.70, availablePhosphorusPct: 0.35, saltPct: 0.20, mainIngredients: ['ذرت', 'گندم', 'کنجاله سویا', 'روغن', 'مکمل'] },
];

const BROILER_SPACE: SpaceStandard = { densityMax: 16, feederSpaceCm: 5, drinkerSpaceCm: 2 };

const BROILER_EQUIPMENT: EquipmentRatios = {
  feeder: { chainCmPerBird: 5, panBirdsPerUnit: 65, tubeCmPerBird: 4, manualCmPerBird: 5, bucketBirdsPerUnit: 60, chickFeederBirdsPerUnit: 50, chickTrayBirdsPerUnit: 80 },
  drinker: { nippleBirdsPerUnit: 11, cupBirdsPerUnit: 12, troughCmPerBird: 2.5, manualCmPerBird: 2, fountainBirdsPerUnit: 50 },
  lampWattPerM2: 3,
  fanM3PerKg: 3.7,
};

const BROILER_INCUBATION: IncubationStandard = {
  totalDays: 21, lockdownDay: 18, setterTemp: 37.7, setterHumidity: 55, hatcherTemp: 37.2, hatcherHumidity: 65,
  weightLossMinPct: 11, weightLossMaxPct: 13, estMinTemp: 37.5, estMaxTemp: 38.0, turningAngleDeg: 45, co2MaxPct: 0.5, o2MinPct: 20,
  tempProfile: [
    { dayFrom: 1,  dayTo: 7,  temp: 37.8, humidity: 55.0, label: 'استقرار' },
    { dayFrom: 8,  dayTo: 14, temp: 37.6, humidity: 53.0, label: 'رشد' },
    { dayFrom: 15, dayTo: 17, temp: 37.4, humidity: 50.0, label: 'بلوغ' },
    { dayFrom: 18, dayTo: 21, temp: 37.2, humidity: 65.0, label: 'هچر' },
  ],
};

const BROILER_LITTER: LitterStandard = {
  recommended: ['wood_shavings', 'rice_hull', 'straw'],
  kgPerM2ByMaterial: { wood_shavings: 3.0, rice_hull: 3.0, straw: 5.0, sand: 25.0, sawdust: 4.0, peat: 5.0, paper_roll: 0.3, none: 0 },
  thicknessCm: 5, lifetimeDays: 45, replacementsPerCycle: 0,
};

const BROILER_MORTALITY: MortalityRange[] = [
  { dayFrom: 1,  dayTo: 7,  maxPct: 1.0 },
  { dayFrom: 8,  dayTo: 21, maxPct: 1.5 },
  { dayFrom: 22, dayTo: 42, maxPct: 2.0 },
  { dayFrom: 43, dayTo: 56, maxPct: 2.5 },
];

// ═══ ۱. راس ۳۰۸ (Aviagen 2022 / مرغ اجداد زربال ۱۴۰۵) ═══
export const ROSS_308: BirdStandard = {
  key: 'ross-308',
  standardTier: 'official',
  source: 'Aviagen / مرغ اجداد زربال',
  publishYear: 2022,
  region: 'international',
  birdName: t('chicken'),
  birdKind: 'chicken',
  purposes: ['broiler'],
  primaryPurpose: 'broiler',
  breederStandardKey: 'ross-308-breeder',
  nameFa: 'راس ۳۰۸',
  nameEn: 'Ross 308',
  category: 'industrial',
  capabilities: { hasFcr: true, hasEggProduction: false, hasIncubation: true, hasCarcassYield: true },
  biology: {
    sexualMaturityDay: 147, layingStartDay: 175, peakLayingDay: 217,
    endOfCycleDay: 42, cullDay: 49, incubationDays: 21, maleFemaleRatio: 10,
  },
  env: BROILER_ENV,
  feed: BROILER_FEED,
  growth: {
    weightByAge: [
      { dayFrom: 1,  dayTo: 7,    weightG: 213,  adgG: 24.0, fcr: 0.780, cumulativeFeedG: 166,  maleWeightG: 213,  femaleWeightG: 214,  maleFcr: 0.759, femaleFcr: 0.800, maleCumulativeFeedG: 161,  femaleCumulativeFeedG: 171 },
      { dayFrom: 8,  dayTo: 14,   weightG: 533,  adgG: 35.0, fcr: 1.005, cumulativeFeedG: 535,  maleWeightG: 541,  femaleWeightG: 525,  maleFcr: 1.000, femaleFcr: 1.009, maleCumulativeFeedG: 542,  femaleCumulativeFeedG: 529 },
      { dayFrom: 15, dayTo: 21,   weightG: 1012, adgG: 46.0, fcr: 1.142, cumulativeFeedG: 1155, maleWeightG: 1046, femaleWeightG: 978,  maleFcr: 1.122, femaleFcr: 1.142, maleCumulativeFeedG: 1193, femaleCumulativeFeedG: 1117 },
      { dayFrom: 22, dayTo: 28,   weightG: 1616, adgG: 56.0, fcr: 1.269, cumulativeFeedG: 2051, maleWeightG: 1697, femaleWeightG: 1536, maleFcr: 1.248, femaleFcr: 1.273, maleCumulativeFeedG: 2147, femaleCumulativeFeedG: 1956 },
      { dayFrom: 29, dayTo: 35,   weightG: 2296, adgG: 64.0, fcr: 1.399, cumulativeFeedG: 3211, maleWeightG: 2441, femaleWeightG: 2150, maleFcr: 1.390, femaleFcr: 1.408, maleCumulativeFeedG: 3394, femaleCumulativeFeedG: 3028 },
      { dayFrom: 36, dayTo: 42,   weightG: 2998, adgG: 70.0, fcr: 1.531, cumulativeFeedG: 4586, maleWeightG: 3222, femaleWeightG: 2774, maleFcr: 1.517, femaleFcr: 1.545, maleCumulativeFeedG: 4886, femaleCumulativeFeedG: 4286 },
      { dayFrom: 43, dayTo: 49,   weightG: 3681, adgG: 74.0, fcr: 1.663, cumulativeFeedG: 6115, maleWeightG: 3991, femaleWeightG: 3372, maleFcr: 1.643, femaleFcr: 1.683, maleCumulativeFeedG: 6556, femaleCumulativeFeedG: 5674 },
      { dayFrom: 50, dayTo: 9999, weightG: 4318, adgG: 76.0, fcr: 1.793, cumulativeFeedG: 7733, maleWeightG: 4714, femaleWeightG: 3922, maleFcr: 1.768, femaleFcr: 1.819, maleCumulativeFeedG: 8332, femaleCumulativeFeedG: 7133 },
    ],
    finalWeightG: 4318,
    finalMaleWeightG: 4714,
    finalFemaleWeightG: 3922,
  },
  carcassYield: [
    { liveWeightG: 2000, sex: 'male',   evisceratedPct: 71.34, breastPct: 23.39, thighPct: 13.34, drumstickPct: 9.88, wingPct: 7.61, totalMeatPct: 39.46 },
    { liveWeightG: 2000, sex: 'female', evisceratedPct: 71.78, breastPct: 25.15, thighPct: 13.32, drumstickPct: 9.36, wingPct: 7.57, totalMeatPct: 41.19 },
    { liveWeightG: 2800, sex: 'male',   evisceratedPct: 73.13, breastPct: 25.51, thighPct: 13.87, drumstickPct: 9.80, wingPct: 7.52, totalMeatPct: 42.58 },
    { liveWeightG: 2800, sex: 'female', evisceratedPct: 73.73, breastPct: 27.65, thighPct: 13.64, drumstickPct: 9.19, wingPct: 7.48, totalMeatPct: 43.99 },
    { liveWeightG: 3200, sex: 'male',   evisceratedPct: 73.68, breastPct: 26.17, thighPct: 14.04, drumstickPct: 9.78, wingPct: 7.49, totalMeatPct: 43.55 },
  ],
  space: BROILER_SPACE,
  equipment: BROILER_EQUIPMENT,
  incubation: BROILER_INCUBATION,
  litter: BROILER_LITTER,
  mortality: BROILER_MORTALITY,
  mortalityTotalPct: 4.5,
  targets: { targetFCR: 1.531, targetADGG: 70.0, targetMortalityPct: 4.5, targetLivabilityPct: 95.5, targetWeightG: 2998 },
  notes: 'استاندارد رسمی مرغ گوشتی راس ۳۰۸ (Aviagen 2022 / زربال ۱۴۰۵) — وزن ۴۲ روزگی مخلوط ۲۹۹۸ گرم با FCR 1.531',
};

// ═══ ۲. کاب ۵۰۰ (Cobb-Vantress 2022 Supplement) ═══
export const COBB_500: BirdStandard = {
  key: 'cobb-500',
  standardTier: 'official',
  source: 'Cobb-Vantress',
  publishYear: 2022,
  region: 'international',
  birdName: t('chicken'),
  birdKind: 'chicken',
  purposes: ['broiler'],
  primaryPurpose: 'broiler',
  breederStandardKey: 'cobb-500-breeder',
  nameFa: 'کاب ۵۰۰',
  nameEn: 'Cobb 500',
  category: 'industrial',
  capabilities: { hasFcr: true, hasEggProduction: false, hasIncubation: true, hasCarcassYield: true },
  biology: {
    sexualMaturityDay: 147, layingStartDay: 175, peakLayingDay: 217,
    endOfCycleDay: 42, cullDay: 49, incubationDays: 21, maleFemaleRatio: 10,
  },
  env: BROILER_ENV,
  feed: [
    { dayFrom: 1,  dayTo: 12, feedG: 45,  waterMl: 90,  phaseName: 'استارتر',  feedForm: 'crumble', proteinPct: 21.5, energyKcal: 2900, lysinePct: 1.26, methioninePct: 0.48, calciumPct: 0.96, availablePhosphorusPct: 0.58, saltPct: 0.25, mainIngredients: ['ذرت', 'کنجاله سویا', 'روغن', 'مکمل'] },
    { dayFrom: 13, dayTo: 28, feedG: 125, waterMl: 250, phaseName: 'گروئر ۱',  feedForm: 'pellet',  proteinPct: 19.5, energyKcal: 2950, lysinePct: 1.16, methioninePct: 0.47, calciumPct: 0.80, availablePhosphorusPct: 0.40, saltPct: 0.22, mainIngredients: ['ذرت', 'کنجاله سویا', 'گندم', 'مکمل'] },
    { dayFrom: 29, dayTo: 39, feedG: 187, waterMl: 375, phaseName: 'گروئر ۲',  feedForm: 'pellet',  proteinPct: 18.5, energyKcal: 3050, lysinePct: 1.06, methioninePct: 0.44, calciumPct: 0.74, availablePhosphorusPct: 0.37, saltPct: 0.20, mainIngredients: ['ذرت', 'گندم', 'کنجاله سویا', 'مکمل'] },
    { dayFrom: 40, dayTo: 49, feedG: 230, waterMl: 450, phaseName: 'فینیشر ۱', feedForm: 'pellet',  proteinPct: 17.5, energyKcal: 3100, lysinePct: 0.96, methioninePct: 0.40, calciumPct: 0.72, availablePhosphorusPct: 0.36, saltPct: 0.20, mainIngredients: ['ذرت', 'گندم', 'کنجاله سویا', 'مکمل'] },
    { dayFrom: 50, dayTo: 56, feedG: 258, waterMl: 500, phaseName: 'فینیشر ۲', feedForm: 'pellet',  proteinPct: 17.5, energyKcal: 3150, lysinePct: 0.86, methioninePct: 0.35, calciumPct: 0.68, availablePhosphorusPct: 0.34, saltPct: 0.20, mainIngredients: ['ذرت', 'گندم', 'کنجاله سویا', 'مکمل'] },
  ],
  growth: {
    weightByAge: [
      { dayFrom: 1,  dayTo: 7,    weightG: 202,  adgG: 22.9, fcr: 0.891, cumulativeFeedG: 180,  maleWeightG: 205,  femaleWeightG: 199,  maleFcr: 0.883, femaleFcr: 0.884, maleCumulativeFeedG: 182,  femaleCumulativeFeedG: 176 },
      { dayFrom: 8,  dayTo: 14,   weightG: 570,  adgG: 37.7, fcr: 1.029, cumulativeFeedG: 588,  maleWeightG: 603,  femaleWeightG: 537,  maleFcr: 1.018, femaleFcr: 1.041, maleCumulativeFeedG: 615,  femaleCumulativeFeedG: 559 },
      { dayFrom: 15, dayTo: 21,   weightG: 1116, adgG: 51.1, fcr: 1.182, cumulativeFeedG: 1320, maleWeightG: 1188, femaleWeightG: 1043, maleFcr: 1.166, femaleFcr: 1.200, maleCumulativeFeedG: 1385, femaleCumulativeFeedG: 1253 },
      { dayFrom: 22, dayTo: 28,   weightG: 1783, adgG: 62.2, fcr: 1.322, cumulativeFeedG: 2359, maleWeightG: 1904, femaleWeightG: 1662, maleFcr: 1.301, femaleFcr: 1.346, maleCumulativeFeedG: 2478, femaleCumulativeFeedG: 2237 },
      { dayFrom: 29, dayTo: 35,   weightG: 2521, adgG: 70.8, fcr: 1.441, cumulativeFeedG: 3635, maleWeightG: 2694, femaleWeightG: 2348, maleFcr: 1.417, femaleFcr: 1.469, maleCumulativeFeedG: 3819, femaleCumulativeFeedG: 3448 },
      { dayFrom: 36, dayTo: 42,   weightG: 3278, adgG: 77.1, fcr: 1.555, cumulativeFeedG: 5100, maleWeightG: 3503, femaleWeightG: 3052, maleFcr: 1.528, femaleFcr: 1.587, maleCumulativeFeedG: 5352, femaleCumulativeFeedG: 4843 },
      { dayFrom: 43, dayTo: 49,   weightG: 4001, adgG: 80.8, fcr: 1.686, cumulativeFeedG: 6749, maleWeightG: 4275, femaleWeightG: 3728, maleFcr: 1.653, femaleFcr: 1.724, maleCumulativeFeedG: 7064, femaleCumulativeFeedG: 6425 },
      { dayFrom: 50, dayTo: 9999, weightG: 4641, adgG: 82.1, fcr: 1.842, cumulativeFeedG: 8549, maleWeightG: 4953, femaleWeightG: 4329, maleFcr: 1.799, femaleFcr: 1.890, maleCumulativeFeedG: 8909, femaleCumulativeFeedG: 8180 },
    ],
    finalWeightG: 4641,
    finalMaleWeightG: 4953,
    finalFemaleWeightG: 4329,
  },
  carcassYield: [
    { liveWeightG: 2040, sex: 'mixed',  evisceratedPct: 74.38, breastPct: 24.40, wholeLegPct: 22.58, thighPct: 13.28, drumstickPct: 9.30, wingPct: 7.57 },
    { liveWeightG: 2730, sex: 'mixed',  evisceratedPct: 75.55, breastPct: 26.05, wholeLegPct: 23.01, thighPct: 13.66, drumstickPct: 9.35, wingPct: 7.58 },
    { liveWeightG: 3180, sex: 'mixed',  evisceratedPct: 76.15, breastPct: 26.93, wholeLegPct: 23.22, thighPct: 13.85, drumstickPct: 9.37, wingPct: 7.58 },
    { liveWeightG: 3180, sex: 'male',   evisceratedPct: 76.00, breastPct: 26.15, wholeLegPct: 23.69, thighPct: 13.95, drumstickPct: 9.74, wingPct: 7.68 },
    { liveWeightG: 3180, sex: 'female', evisceratedPct: 76.30, breastPct: 27.70, wholeLegPct: 22.73, thighPct: 13.73, drumstickPct: 9.00, wingPct: 7.49 },
  ],
  space: BROILER_SPACE,
  equipment: BROILER_EQUIPMENT,
  incubation: BROILER_INCUBATION,
  litter: BROILER_LITTER,
  mortality: BROILER_MORTALITY,
  mortalityTotalPct: 4.5,
  targets: { targetFCR: 1.555, targetADGG: 77.1, targetMortalityPct: 4.5, targetLivabilityPct: 95.5, targetWeightG: 3278 },
  notes: 'استاندارد رسمی مرغ گوشتی کاب ۵۰۰ (Cobb-Vantress 2022) — رشد بسیار سریع اولیه و راندمان بالای گوشت سینه',
};

// ═══ ۳. ایندین ریور (Aviagen Indian River 2022) ═══
export const INDIAN_RIVER: BirdStandard = {
  key: 'indian-river',
  standardTier: 'official',
  source: 'Aviagen (Indian River)',
  publishYear: 2022,
  region: 'international',
  birdName: t('chicken'),
  birdKind: 'chicken',
  purposes: ['broiler'],
  primaryPurpose: 'broiler',
  breederStandardKey: 'indian-river-breeder',
  nameFa: 'ایندین ریور',
  nameEn: 'Indian River',
  category: 'industrial',
  capabilities: { hasFcr: true, hasEggProduction: false, hasIncubation: true, hasCarcassYield: true },
  biology: {
    sexualMaturityDay: 147, layingStartDay: 175, peakLayingDay: 217,
    endOfCycleDay: 42, cullDay: 49, incubationDays: 21, maleFemaleRatio: 10,
  },
  env: BROILER_ENV,
  feed: BROILER_FEED,
  growth: {
    weightByAge: [
      { dayFrom: 1,  dayTo: 7,    weightG: 211,  adgG: 24.0, fcr: 0.788, cumulativeFeedG: 167,  maleWeightG: 211,  femaleWeightG: 212,  maleFcr: 0.766, femaleFcr: 0.809, maleCumulativeFeedG: 162,  femaleCumulativeFeedG: 171 },
      { dayFrom: 8,  dayTo: 14,   weightG: 531,  adgG: 35.0, fcr: 1.003, cumulativeFeedG: 532,  maleWeightG: 539,  femaleWeightG: 522,  maleFcr: 0.996, femaleFcr: 1.009, maleCumulativeFeedG: 537,  femaleCumulativeFeedG: 527 },
      { dayFrom: 15, dayTo: 21,   weightG: 1010, adgG: 46.0, fcr: 1.142, cumulativeFeedG: 1153, maleWeightG: 1044, femaleWeightG: 976,  maleFcr: 1.138, femaleFcr: 1.145, maleCumulativeFeedG: 1189, femaleCumulativeFeedG: 1117 },
      { dayFrom: 22, dayTo: 28,   weightG: 1616, adgG: 56.0, fcr: 1.275, cumulativeFeedG: 2060, maleWeightG: 1697, femaleWeightG: 1535, maleFcr: 1.270, femaleFcr: 1.281, maleCumulativeFeedG: 2154, femaleCumulativeFeedG: 1966 },
      { dayFrom: 29, dayTo: 35,   weightG: 2295, adgG: 64.0, fcr: 1.411, cumulativeFeedG: 3238, maleWeightG: 2441, femaleWeightG: 2149, maleFcr: 1.402, femaleFcr: 1.421, maleCumulativeFeedG: 3422, femaleCumulativeFeedG: 3054 },
      { dayFrom: 36, dayTo: 42,   weightG: 2995, adgG: 70.0, fcr: 1.549, cumulativeFeedG: 4636, maleWeightG: 3219, femaleWeightG: 2770, maleFcr: 1.535, femaleFcr: 1.564, maleCumulativeFeedG: 4940, femaleCumulativeFeedG: 4331 },
      { dayFrom: 43, dayTo: 49,   weightG: 3671, adgG: 74.0, fcr: 1.686, cumulativeFeedG: 6185, maleWeightG: 3981, femaleWeightG: 3362, maleFcr: 1.667, femaleFcr: 1.706, maleCumulativeFeedG: 6634, femaleCumulativeFeedG: 5736 },
      { dayFrom: 50, dayTo: 9999, weightG: 4297, adgG: 76.0, fcr: 1.822, cumulativeFeedG: 7818, maleWeightG: 4692, femaleWeightG: 3903, maleFcr: 1.796, femaleFcr: 1.847, maleCumulativeFeedG: 8427, femaleCumulativeFeedG: 7209 },
    ],
    finalWeightG: 4297,
    finalMaleWeightG: 4692,
    finalFemaleWeightG: 3903,
  },
  carcassYield: [
    { liveWeightG: 2800, sex: 'male',   evisceratedPct: 73.10, breastPct: 24.99, thighPct: 13.87, drumstickPct: 9.80, wingPct: 7.51, totalMeatPct: 42.03 },
    { liveWeightG: 2800, sex: 'female', evisceratedPct: 73.70, breastPct: 27.13, thighPct: 13.64, drumstickPct: 9.19, wingPct: 7.47, totalMeatPct: 43.44 },
  ],
  space: BROILER_SPACE,
  equipment: BROILER_EQUIPMENT,
  incubation: BROILER_INCUBATION,
  litter: BROILER_LITTER,
  mortality: BROILER_MORTALITY,
  mortalityTotalPct: 4.5,
  targets: { targetFCR: 1.549, targetADGG: 70.0, targetMortalityPct: 4.5, targetLivabilityPct: 95.5, targetWeightG: 2995 },
  notes: 'استاندارد رسمی مرغ گوشتی ایندین ریور (Aviagen 2022) — مقاوم به تنش حرارتی با یکنواختی بالای گله',
};

// ═══ ۴. پلاس / آربور اکرز پلاس (Aviagen Arbor Acres Plus 2022) ═══
export const ARBOR_ACRES_PLUS: BirdStandard = {
  key: 'arbor-acres-plus',
  standardTier: 'official',
  source: 'Aviagen (Arbor Acres Plus)',
  publishYear: 2022,
  region: 'international',
  birdName: t('chicken'),
  birdKind: 'chicken',
  purposes: ['broiler'],
  primaryPurpose: 'broiler',
  breederStandardKey: 'arbor-acres-plus-breeder',
  nameFa: 'پلاس',
  nameEn: 'Arbor Acres Plus',
  category: 'industrial',
  capabilities: { hasFcr: true, hasEggProduction: false, hasIncubation: true, hasCarcassYield: true },
  biology: {
    sexualMaturityDay: 147, layingStartDay: 175, peakLayingDay: 217,
    endOfCycleDay: 42, cullDay: 49, incubationDays: 21, maleFemaleRatio: 10,
  },
  env: BROILER_ENV,
  feed: BROILER_FEED,
  growth: {
    weightByAge: [
      { dayFrom: 1,  dayTo: 7,    weightG: 209,  adgG: 24.0, fcr: 0.803, cumulativeFeedG: 168,  maleWeightG: 209,  femaleWeightG: 210,  maleFcr: 0.781, femaleFcr: 0.825, maleCumulativeFeedG: 163,  femaleCumulativeFeedG: 173 },
      { dayFrom: 8,  dayTo: 14,   weightG: 527,  adgG: 34.0, fcr: 1.021, cumulativeFeedG: 538,  maleWeightG: 535,  femaleWeightG: 519,  maleFcr: 1.015, femaleFcr: 1.028, maleCumulativeFeedG: 543,  femaleCumulativeFeedG: 533 },
      { dayFrom: 15, dayTo: 21,   weightG: 1006, adgG: 46.0, fcr: 1.157, cumulativeFeedG: 1163, maleWeightG: 1040, femaleWeightG: 972,  maleFcr: 1.153, femaleFcr: 1.160, maleCumulativeFeedG: 1199, femaleCumulativeFeedG: 1127 },
      { dayFrom: 22, dayTo: 28,   weightG: 1611, adgG: 56.0, fcr: 1.285, cumulativeFeedG: 2069, maleWeightG: 1691, femaleWeightG: 1530, maleFcr: 1.280, femaleFcr: 1.290, maleCumulativeFeedG: 2164, femaleCumulativeFeedG: 1974 },
      { dayFrom: 29, dayTo: 35,   weightG: 2287, adgG: 64.0, fcr: 1.416, cumulativeFeedG: 3237, maleWeightG: 2432, femaleWeightG: 2142, maleFcr: 1.407, femaleFcr: 1.425, maleCumulativeFeedG: 3422, femaleCumulativeFeedG: 3052 },
      { dayFrom: 36, dayTo: 42,   weightG: 2981, adgG: 70.0, fcr: 1.548, cumulativeFeedG: 4612, maleWeightG: 3204, femaleWeightG: 2758, maleFcr: 1.534, femaleFcr: 1.562, maleCumulativeFeedG: 4915, femaleCumulativeFeedG: 4308 },
      { dayFrom: 43, dayTo: 49,   weightG: 3649, adgG: 74.0, fcr: 1.680, cumulativeFeedG: 6125, maleWeightG: 3956, femaleWeightG: 3342, maleFcr: 1.661, femaleFcr: 1.700, maleCumulativeFeedG: 6570, femaleCumulativeFeedG: 5679 },
      { dayFrom: 50, dayTo: 9999, weightG: 4263, adgG: 75.0, fcr: 1.810, cumulativeFeedG: 7708, maleWeightG: 4654, femaleWeightG: 3872, maleFcr: 1.785, femaleFcr: 1.836, maleCumulativeFeedG: 8309, femaleCumulativeFeedG: 7108 },
    ],
    finalWeightG: 4263,
    finalMaleWeightG: 4654,
    finalFemaleWeightG: 3872,
  },
  carcassYield: [
    { liveWeightG: 2800, sex: 'male',   evisceratedPct: 73.11, breastPct: 25.24, thighPct: 13.87, drumstickPct: 9.81, wingPct: 7.52, totalMeatPct: 42.30 },
    { liveWeightG: 2800, sex: 'female', evisceratedPct: 73.72, breastPct: 27.38, thighPct: 13.65, drumstickPct: 9.20, wingPct: 7.48, totalMeatPct: 43.71 },
  ],
  space: BROILER_SPACE,
  equipment: BROILER_EQUIPMENT,
  incubation: BROILER_INCUBATION,
  litter: BROILER_LITTER,
  mortality: BROILER_MORTALITY,
  mortalityTotalPct: 4.5,
  targets: { targetFCR: 1.548, targetADGG: 70.0, targetMortalityPct: 4.5, targetLivabilityPct: 95.5, targetWeightG: 2981 },
  notes: 'استاندارد رسمی مرغ گوشتی پلاس (Arbor Acres Plus 2022) — تعادل عالی بین ضریب تبدیل و راندمان لاشه',
};

// ═══ ۵. آرین (سویه ملی ایران — موسسه تحقیقات علوم دامی کشور) ═══
export const IRAN_BROILER: BirdStandard = {
  key: 'iran-broiler',
  standardTier: 'official',
  source: 'موسسه تحقیقات علوم دامی کشور (سویه آرین)',
  publishYear: 2024,
  region: 'iran',
  birdName: t('chicken'),
  birdKind: 'chicken',
  purposes: ['broiler'],
  primaryPurpose: 'broiler',
  nameFa: 'آرین',
  nameEn: 'Arian',
  category: 'industrial',
  capabilities: { hasFcr: true, hasEggProduction: false, hasIncubation: true, hasCarcassYield: false },
  biology: {
    sexualMaturityDay: 150, layingStartDay: 175, peakLayingDay: 220,
    endOfCycleDay: 42, cullDay: 49, incubationDays: 21, maleFemaleRatio: 10,
  },
  env: BROILER_ENV,
  feed: BROILER_FEED,
  growth: {
    weightByAge: [
      { dayFrom: 1,  dayTo: 7,    weightG: 185,  adgG: 20.5, fcr: 0.92 },
      { dayFrom: 8,  dayTo: 14,   weightG: 470,  adgG: 30.5, fcr: 1.12 },
      { dayFrom: 15, dayTo: 21,   weightG: 920,  adgG: 41.8, fcr: 1.26 },
      { dayFrom: 22, dayTo: 28,   weightG: 1490, adgG: 51.6, fcr: 1.39 },
      { dayFrom: 29, dayTo: 35,   weightG: 2120, adgG: 59.3, fcr: 1.52 },
      { dayFrom: 36, dayTo: 42,   weightG: 2750, adgG: 64.4, fcr: 1.65 },
      { dayFrom: 43, dayTo: 49,   weightG: 3350, adgG: 67.5, fcr: 1.78 },
      { dayFrom: 50, dayTo: 9999, weightG: 3900, adgG: 68.8, fcr: 1.90 },
    ],
    finalWeightG: 3900,
  },
  space: BROILER_SPACE,
  equipment: BROILER_EQUIPMENT,
  incubation: BROILER_INCUBATION,
  litter: BROILER_LITTER,
  mortality: BROILER_MORTALITY,
  mortalityTotalPct: 5.0,
  targets: { targetFCR: 1.65, targetADGG: 64.4, targetMortalityPct: 5.0, targetLivabilityPct: 95.0, targetWeightG: 2750 },
  notes: 'استاندارد سویه گوشتی ملی ایران (آرین) — سازگار با شرایط اقلیمی کشور',
};
