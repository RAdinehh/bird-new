import { t } from '../../../../shr/domain/dictionary';
/**
 * breeders.ts — استانداردهای مرجع گله مادر / مولد (Parent Stock)
 * منابع: مرغ اجداد زربال ۱۴۰۵ / Aviagen Ross 308 FF (2021)،
 * Aviagen Indian River PS (2021)، Arbor Acres Plus PS (2021)، Cobb 500 PS و Hy-Line Brown PS
 */

import type { BirdStandard, EnvRange, SpaceStandard, EquipmentRatios, IncubationStandard, LitterStandard, MortalityRange } from '../types';

const BREEDER_ENV: EnvRange[] = [
  { dayFrom: 1,   dayTo: 3,    temp: { min: 32, max: 34, target: 33 }, humidity: { min: 60, max: 70, target: 65 }, light: { hours: 23, lux: 30 } },
  { dayFrom: 4,   dayTo: 14,   temp: { min: 27, max: 31, target: 29 }, humidity: { min: 55, max: 65, target: 60 }, light: { hours: 16, lux: 20 } },
  { dayFrom: 15,  dayTo: 146,  temp: { min: 19, max: 23, target: 21 }, humidity: { min: 50, max: 65, target: 58 }, light: { hours: 8,  lux: 10 } },
  { dayFrom: 147, dayTo: 174,  temp: { min: 19, max: 22, target: 20 }, humidity: { min: 50, max: 65, target: 58 }, light: { hours: 14, lux: 35 } },
  { dayFrom: 175, dayTo: 448,  temp: { min: 18, max: 22, target: 20 }, humidity: { min: 50, max: 65, target: 58 }, light: { hours: 16, lux: 40 } },
];

const BREEDER_SPACE: SpaceStandard = {
  densityMax: 5.5,
  feederSpaceCm: 15,
  drinkerSpaceCm: 3.1,
  nestBirdsPerHole: 4.5,
};

const BREEDER_EQUIPMENT: EquipmentRatios = {
  feeder: { chainCmPerBird: 15, panBirdsPerUnit: 14, tubeCmPerBird: 11.75, manualCmPerBird: 15, bucketBirdsPerUnit: 40, chickFeederBirdsPerUnit: 50, chickTrayBirdsPerUnit: 80 },
  drinker: { nippleBirdsPerUnit: 6, cupBirdsPerUnit: 12, troughCmPerBird: 3.1, manualCmPerBird: 3, fountainBirdsPerUnit: 50 },
  lampWattPerM2: 4,
  fanM3PerKg: 4.5,
};

const BREEDER_INCUBATION: IncubationStandard = {
  totalDays: 21, lockdownDay: 18, setterTemp: 37.7, setterHumidity: 55, hatcherTemp: 37.2, hatcherHumidity: 65,
  weightLossMinPct: 11, weightLossMaxPct: 13, estMinTemp: 37.5, estMaxTemp: 38.0, turningAngleDeg: 45, co2MaxPct: 0.5, o2MinPct: 20,
  tempProfile: [
    { dayFrom: 1,  dayTo: 7,  temp: 37.8, humidity: 55.0, label: 'استقرار' },
    { dayFrom: 8,  dayTo: 14, temp: 37.6, humidity: 53.0, label: 'رشد' },
    { dayFrom: 15, dayTo: 17, temp: 37.4, humidity: 50.0, label: 'بلوغ' },
    { dayFrom: 18, dayTo: 21, temp: 37.2, humidity: 65.0, label: 'هچر' },
  ],
};

const BREEDER_LITTER: LitterStandard = {
  recommended: ['wood_shavings', 'rice_hull', 'straw'],
  kgPerM2ByMaterial: { wood_shavings: 4.0, rice_hull: 4.0, straw: 6.0, sand: 25.0, sawdust: 5.0, peat: 6.0, paper_roll: 0.3, none: 0 },
  thicknessCm: 8, lifetimeDays: 448, replacementsPerCycle: 0,
};

const BREEDER_MORTALITY: MortalityRange[] = [
  { dayFrom: 1,   dayTo: 140, maxPct: 4.5 },
  { dayFrom: 141, dayTo: 448, maxPct: 8.0 },
];

// ═══ ۱. راس ۳۰۸ (گله مادر — مرغ اجداد زربال ۱۴۰۵ / Aviagen 2021) ═══
export const ROSS_308_BREEDER: BirdStandard = {
  key: 'ross-308-breeder',
  standardTier: 'official',
  source: 'مرغ اجداد زربال ۱۴۰۵ / Aviagen',
  publishYear: 2021,
  region: 'international',
  birdName: t('chicken'),
  birdKind: 'chicken',
  purposes: ['breeder'],
  primaryPurpose: 'breeder',
  nameFa: 'راس ۳۰۸',
  nameEn: 'Ross 308 Parent Stock',
  category: 'industrial',
  sexingAgeDay: 1,
  capabilities: { hasFcr: false, hasEggProduction: true, hasIncubation: true, hasCarcassYield: false },
  biology: {
    sexualMaturityDay: 147, layingStartDay: 175, peakLayingDay: 217,
    endOfCycleDay: 448, cullDay: 448, incubationDays: 21, maleFemaleRatio: 10, lightStimulationDay: 147,
  },
  env: BREEDER_ENV,
  feed: [
    { dayFrom: 1,   dayTo: 28,  feedG: 27,  maleFeedG: 45,  femaleFeedG: 27,  waterMl: 60,  phaseName: 'استارتر مادر',    proteinPct: 19.0, energyKcal: 2800, energyKcalPerDay: 95,  calciumPct: 1.00, availablePhosphorusPct: 0.45 },
    { dayFrom: 29,  dayTo: 133, feedG: 63,  maleFeedG: 77,  femaleFeedG: 63,  waterMl: 135, phaseName: 'رشد (محدودیت)',    proteinPct: 15.0, energyKcal: 2750, energyKcalPerDay: 178, calciumPct: 0.90, availablePhosphorusPct: 0.40 },
    { dayFrom: 134, dayTo: 174, feedG: 105, maleFeedG: 112, femaleFeedG: 105, waterMl: 215, phaseName: 'پیش‌تخم‌گذاری',    proteinPct: 16.0, energyKcal: 2800, energyKcalPerDay: 295, calciumPct: 1.50, availablePhosphorusPct: 0.42 },
    { dayFrom: 175, dayTo: 245, feedG: 165, maleFeedG: 128, femaleFeedG: 165, waterMl: 320, phaseName: 'تولید ۱ (پیک)',    proteinPct: 15.5, energyKcal: 2800, energyKcalPerDay: 462, calciumPct: 3.10, availablePhosphorusPct: 0.38 },
    { dayFrom: 246, dayTo: 448, feedG: 158, maleFeedG: 142, femaleFeedG: 158, waterMl: 310, phaseName: 'تولید ۲ (پساپیک)', proteinPct: 14.5, energyKcal: 2800, energyKcalPerDay: 442, calciumPct: 3.30, availablePhosphorusPct: 0.35 },
  ],
  growth: {
    weightByAge: [
      { dayFrom: 1,   dayTo: 28,   weightG: 465,  adgG: 15.2, fcr: 1.8, maleWeightG: 755,  femaleWeightG: 465 },
      { dayFrom: 29,  dayTo: 70,   weightG: 1095, adgG: 15.0, fcr: 2.5, maleWeightG: 1670, femaleWeightG: 1095 },
      { dayFrom: 71,  dayTo: 140,  weightG: 2230, adgG: 16.2, fcr: 3.2, maleWeightG: 3035, femaleWeightG: 2230 },
      { dayFrom: 141, dayTo: 175,  weightG: 2970, adgG: 21.1, fcr: 3.6, maleWeightG: 3825, femaleWeightG: 2970 },
      { dayFrom: 176, dayTo: 217,  weightG: 3450, adgG: 11.4, fcr: 3.8, maleWeightG: 4180, femaleWeightG: 3450 },
      { dayFrom: 218, dayTo: 350,  weightG: 3925, adgG: 3.6,  fcr: 4.1, maleWeightG: 4750, femaleWeightG: 3925 },
      { dayFrom: 351, dayTo: 9999, weightG: 4085, adgG: 1.6,  fcr: 4.3, maleWeightG: 5170, femaleWeightG: 4085 },
    ],
    finalWeightG: 4085,
    finalMaleWeightG: 5170,
    finalFemaleWeightG: 4085,
  },
  space: BREEDER_SPACE,
  equipment: BREEDER_EQUIPMENT,
  incubation: BREEDER_INCUBATION,
  litter: BREEDER_LITTER,
  production: {
    layingStartDay: 175,
    peakLayingPct: 86.9,
    eggsPerYear: 185,
    eggWeightG: 62.5,
    cycleDays: 448,
    fertilityPct: 93.0,
    hatchabilityPct: 85.3,
    hatchingEggsPerHen: 178.5,
    chicksPerHen: 152.2,
    feedPer100ChicksKg: 36.7,
    feedPer100HatchingEggsKg: 31.3,
  },
  mortality: BREEDER_MORTALITY,
  mortalityTotalPct: 12.0,
  keyMilestones: {
    firstEggDay: 175, peakProductionDay: 217, peakProductionPct: 86.9, endOfCycleDay: 448, cullDay: 448,
    adultWeightMaleG: 5170, adultWeightFemaleG: 4085,
    notes: 'تحریک نوری بعد از ۱۴۷ روزگی (۲۱ هفتگی) — ۱۸۵.۲ تخم کل و ۱۷۸.۵ تخم قابل جوجه‌کشی تا هفته ۶۴',
  },
  notes: 'استاندارد رسمی گله مادر راس ۳۰۸ (مرغ اجداد زربال ۱۴۰۵) — ویژه سالن‌های بسته (In-Season)',
};

// ═══ ۲. ایندین ریور (گله مادر — Aviagen Indian River PS 2021) ═══
export const INDIAN_RIVER_BREEDER: BirdStandard = {
  key: 'indian-river-breeder',
  standardTier: 'official',
  source: 'Aviagen (Indian River PS)',
  publishYear: 2021,
  region: 'international',
  birdName: t('chicken'),
  birdKind: 'chicken',
  purposes: ['breeder'],
  primaryPurpose: 'breeder',
  nameFa: 'ایندین ریور',
  nameEn: 'Indian River Parent Stock',
  category: 'industrial',
  sexingAgeDay: 1,
  capabilities: { hasFcr: false, hasEggProduction: true, hasIncubation: true, hasCarcassYield: false },
  biology: {
    sexualMaturityDay: 147, layingStartDay: 175, peakLayingDay: 217,
    endOfCycleDay: 448, cullDay: 448, incubationDays: 21, maleFemaleRatio: 10, lightStimulationDay: 147,
  },
  env: BREEDER_ENV,
  feed: [
    { dayFrom: 1,   dayTo: 28,  feedG: 28,  maleFeedG: 45,  femaleFeedG: 28,  waterMl: 60,  phaseName: 'استارتر مادر',    proteinPct: 19.0, energyKcal: 2800, energyKcalPerDay: 96 },
    { dayFrom: 29,  dayTo: 133, feedG: 64,  maleFeedG: 77,  femaleFeedG: 64,  waterMl: 135, phaseName: 'رشد (محدودیت)',    proteinPct: 15.0, energyKcal: 2750, energyKcalPerDay: 178 },
    { dayFrom: 134, dayTo: 174, feedG: 106, maleFeedG: 112, femaleFeedG: 106, waterMl: 215, phaseName: 'پیش‌تخم‌گذاری',    proteinPct: 16.0, energyKcal: 2800, energyKcalPerDay: 296 },
    { dayFrom: 175, dayTo: 245, feedG: 168, maleFeedG: 128, femaleFeedG: 168, waterMl: 325, phaseName: 'تولید ۱ (پیک)',    proteinPct: 15.5, energyKcal: 2800, energyKcalPerDay: 469 },
    { dayFrom: 246, dayTo: 448, feedG: 160, maleFeedG: 142, femaleFeedG: 160, waterMl: 310, phaseName: 'تولید ۲ (پساپیک)', proteinPct: 14.5, energyKcal: 2800, energyKcalPerDay: 447 },
  ],
  growth: {
    weightByAge: [
      { dayFrom: 1,   dayTo: 28,   weightG: 470,  adgG: 15.3, fcr: 1.8, maleWeightG: 745,  femaleWeightG: 470 },
      { dayFrom: 29,  dayTo: 70,   weightG: 1100, adgG: 15.0, fcr: 2.5, maleWeightG: 1655, femaleWeightG: 1100 },
      { dayFrom: 71,  dayTo: 140,  weightG: 2240, adgG: 16.3, fcr: 3.2, maleWeightG: 3000, femaleWeightG: 2240 },
      { dayFrom: 141, dayTo: 175,  weightG: 2965, adgG: 20.7, fcr: 3.6, maleWeightG: 3830, femaleWeightG: 2965 },
      { dayFrom: 176, dayTo: 217,  weightG: 3455, adgG: 11.7, fcr: 3.8, maleWeightG: 4140, femaleWeightG: 3455 },
      { dayFrom: 218, dayTo: 350,  weightG: 3935, adgG: 3.6,  fcr: 4.1, maleWeightG: 4710, femaleWeightG: 3935 },
      { dayFrom: 351, dayTo: 9999, weightG: 4095, adgG: 1.6,  fcr: 4.3, maleWeightG: 5130, femaleWeightG: 4095 },
    ],
    finalWeightG: 4095,
    finalMaleWeightG: 5130,
    finalFemaleWeightG: 4095,
  },
  space: BREEDER_SPACE,
  equipment: BREEDER_EQUIPMENT,
  incubation: BREEDER_INCUBATION,
  litter: BREEDER_LITTER,
  production: {
    layingStartDay: 175,
    peakLayingPct: 88.5,
    eggsPerYear: 188,
    eggWeightG: 62.5,
    cycleDays: 448,
    fertilityPct: 93.5,
    hatchabilityPct: 86.6,
    hatchingEggsPerHen: 179.0,
    chicksPerHen: 155.0,
    feedPer100ChicksKg: 36.0,
    feedPer100HatchingEggsKg: 31.2,
  },
  mortality: BREEDER_MORTALITY,
  mortalityTotalPct: 12.0,
  notes: 'استاندارد رسمی گله مادر ایندین ریور (Aviagen 2021) — ۱۵۵ جوجه به ازای مرغ پای تولید تا ۶۴ هفتگی',
};

// ═══ ۳. پلاس / آربور اکرز پلاس (گله مادر — Aviagen 2021) ═══
export const ARBOR_ACRES_PLUS_BREEDER: BirdStandard = {
  key: 'arbor-acres-plus-breeder',
  standardTier: 'official',
  source: 'Aviagen (Arbor Acres Plus PS)',
  publishYear: 2021,
  region: 'international',
  birdName: t('chicken'),
  birdKind: 'chicken',
  purposes: ['breeder'],
  primaryPurpose: 'breeder',
  nameFa: 'پلاس',
  nameEn: 'Arbor Acres Plus Parent Stock',
  category: 'industrial',
  sexingAgeDay: 1,
  capabilities: { hasFcr: false, hasEggProduction: true, hasIncubation: true, hasCarcassYield: false },
  biology: {
    sexualMaturityDay: 147, layingStartDay: 175, peakLayingDay: 217,
    endOfCycleDay: 448, cullDay: 448, incubationDays: 21, maleFemaleRatio: 10, lightStimulationDay: 147,
  },
  env: BREEDER_ENV,
  feed: [
    { dayFrom: 1,   dayTo: 28,  feedG: 28,  maleFeedG: 45,  femaleFeedG: 28,  waterMl: 60,  phaseName: 'استارتر مادر',    proteinPct: 19.0, energyKcal: 2800, energyKcalPerDay: 96 },
    { dayFrom: 29,  dayTo: 133, feedG: 64,  maleFeedG: 77,  femaleFeedG: 64,  waterMl: 135, phaseName: 'رشد (محدودیت)',    proteinPct: 15.0, energyKcal: 2750, energyKcalPerDay: 178 },
    { dayFrom: 134, dayTo: 174, feedG: 106, maleFeedG: 112, femaleFeedG: 106, waterMl: 215, phaseName: 'پیش‌تخم‌گذاری',    proteinPct: 16.0, energyKcal: 2800, energyKcalPerDay: 297 },
    { dayFrom: 175, dayTo: 245, feedG: 167, maleFeedG: 128, femaleFeedG: 167, waterMl: 325, phaseName: 'تولید ۱ (پیک)',    proteinPct: 15.5, energyKcal: 2800, energyKcalPerDay: 467 },
    { dayFrom: 246, dayTo: 448, feedG: 160, maleFeedG: 142, femaleFeedG: 160, waterMl: 310, phaseName: 'تولید ۲ (پساپیک)', proteinPct: 14.5, energyKcal: 2800, energyKcalPerDay: 448 },
  ],
  growth: {
    weightByAge: [
      { dayFrom: 1,   dayTo: 28,   weightG: 475,  adgG: 15.5, fcr: 1.8, maleWeightG: 755,  femaleWeightG: 475 },
      { dayFrom: 29,  dayTo: 70,   weightG: 1105, adgG: 15.0, fcr: 2.5, maleWeightG: 1670, femaleWeightG: 1105 },
      { dayFrom: 71,  dayTo: 140,  weightG: 2245, adgG: 16.3, fcr: 3.2, maleWeightG: 3035, femaleWeightG: 2245 },
      { dayFrom: 141, dayTo: 175,  weightG: 2970, adgG: 20.7, fcr: 3.6, maleWeightG: 3825, femaleWeightG: 2970 },
      { dayFrom: 176, dayTo: 217,  weightG: 3460, adgG: 11.7, fcr: 3.8, maleWeightG: 4180, femaleWeightG: 3460 },
      { dayFrom: 218, dayTo: 350,  weightG: 3940, adgG: 3.6,  fcr: 4.1, maleWeightG: 4750, femaleWeightG: 3940 },
      { dayFrom: 351, dayTo: 9999, weightG: 4100, adgG: 1.6,  fcr: 4.3, maleWeightG: 5100, femaleWeightG: 4100 },
    ],
    finalWeightG: 4100,
    finalMaleWeightG: 5100,
    finalFemaleWeightG: 4100,
  },
  space: BREEDER_SPACE,
  equipment: BREEDER_EQUIPMENT,
  incubation: BREEDER_INCUBATION,
  litter: BREEDER_LITTER,
  production: {
    layingStartDay: 175,
    peakLayingPct: 89.6,
    eggsPerYear: 193,
    eggWeightG: 62.0,
    cycleDays: 448,
    fertilityPct: 93.5,
    hatchabilityPct: 86.6,
    hatchingEggsPerHen: 180.6,
    chicksPerHen: 156.5,
    feedPer100ChicksKg: 36.0,
    feedPer100HatchingEggsKg: 31.0,
  },
  mortality: BREEDER_MORTALITY,
  mortalityTotalPct: 12.0,
  notes: 'استاندارد رسمی گله مادر پلاس (Arbor Acres Plus PS 2021) — پیک تولید ۸۹.۶٪ و ۱۵۶.۵ جوجه تا ۶۴ هفتگی',
};

// ═══ ۴. کاب ۵۰۰ (گله مادر — Cobb-Vantress) ═══
export const COBB_500_BREEDER: BirdStandard = {
  key: 'cobb-500-breeder',
  standardTier: 'official',
  source: 'Cobb-Vantress',
  publishYear: 2022,
  region: 'international',
  birdName: t('chicken'),
  birdKind: 'chicken',
  purposes: ['breeder'],
  primaryPurpose: 'breeder',
  nameFa: 'کاب ۵۰۰',
  nameEn: 'Cobb 500 Parent Stock',
  category: 'industrial',
  sexingAgeDay: 1,
  capabilities: { hasFcr: false, hasEggProduction: true, hasIncubation: true, hasCarcassYield: false },
  biology: {
    sexualMaturityDay: 147, layingStartDay: 175, peakLayingDay: 217,
    endOfCycleDay: 448, cullDay: 448, incubationDays: 21, maleFemaleRatio: 10, lightStimulationDay: 147,
  },
  env: BREEDER_ENV,
  feed: [
    { dayFrom: 1,   dayTo: 28,  feedG: 28,  maleFeedG: 46,  femaleFeedG: 28,  waterMl: 60,  phaseName: 'استارتر مادر',    proteinPct: 19.0, energyKcal: 2800 },
    { dayFrom: 29,  dayTo: 133, feedG: 65,  maleFeedG: 78,  femaleFeedG: 65,  waterMl: 135, phaseName: 'رشد (محدودیت)',    proteinPct: 15.0, energyKcal: 2750 },
    { dayFrom: 134, dayTo: 174, feedG: 108, maleFeedG: 115, femaleFeedG: 108, waterMl: 215, phaseName: 'پیش‌تخم‌گذاری',    proteinPct: 16.0, energyKcal: 2800 },
    { dayFrom: 175, dayTo: 245, feedG: 166, maleFeedG: 130, femaleFeedG: 166, waterMl: 325, phaseName: 'تولید ۱ (پیک)',    proteinPct: 15.5, energyKcal: 2800 },
    { dayFrom: 246, dayTo: 448, feedG: 158, maleFeedG: 142, femaleFeedG: 158, waterMl: 310, phaseName: 'تولید ۲ (پساپیک)', proteinPct: 14.5, energyKcal: 2800 },
  ],
  growth: {
    weightByAge: [
      { dayFrom: 1,   dayTo: 28,   weightG: 480,  adgG: 15.7, fcr: 1.8, maleWeightG: 760,  femaleWeightG: 480 },
      { dayFrom: 29,  dayTo: 140,  weightG: 2260, adgG: 15.9, fcr: 3.2, maleWeightG: 3050, femaleWeightG: 2260 },
      { dayFrom: 141, dayTo: 175,  weightG: 3000, adgG: 21.1, fcr: 3.6, maleWeightG: 3850, femaleWeightG: 3000 },
      { dayFrom: 176, dayTo: 350,  weightG: 3950, adgG: 5.4,  fcr: 4.1, maleWeightG: 4780, femaleWeightG: 3950 },
      { dayFrom: 351, dayTo: 9999, weightG: 4120, adgG: 1.7,  fcr: 4.3, maleWeightG: 5200, femaleWeightG: 4120 },
    ],
    finalWeightG: 4120,
    finalMaleWeightG: 5200,
    finalFemaleWeightG: 4120,
  },
  space: BREEDER_SPACE,
  equipment: BREEDER_EQUIPMENT,
  incubation: BREEDER_INCUBATION,
  litter: BREEDER_LITTER,
  production: {
    layingStartDay: 175,
    peakLayingPct: 86.0,
    eggsPerYear: 182,
    eggWeightG: 63.0,
    cycleDays: 448,
    fertilityPct: 92.5,
    hatchabilityPct: 85.0,
    hatchingEggsPerHen: 174.0,
    chicksPerHen: 148.0,
  },
  mortality: BREEDER_MORTALITY,
  mortalityTotalPct: 12.0,
  notes: 'استاندارد رسمی گله مادر کاب ۵۰۰ (Cobb-Vantress)',
};

// ═══ ۵. های‌لاین (گله مادر تخم‌گذار — Hy-Line) ═══
export const HY_LINE_BROWN_BREEDER: BirdStandard = {
  key: 'hy-line-brown-breeder',
  standardTier: 'official',
  source: 'Hy-Line International',
  publishYear: 2024,
  region: 'international',
  birdName: t('chicken'),
  birdKind: 'chicken',
  purposes: ['breeder'],
  primaryPurpose: 'breeder',
  nameFa: 'های‌لاین مادر',
  nameEn: 'Hy-Line Parent Stock',
  category: 'industrial',
  sexingAgeDay: 1,
  capabilities: { hasFcr: false, hasEggProduction: true, hasIncubation: true, hasCarcassYield: false },
  biology: {
    sexualMaturityDay: 133, layingStartDay: 140, peakLayingDay: 196,
    endOfCycleDay: 504, cullDay: 504, incubationDays: 21, maleFemaleRatio: 10, lightStimulationDay: 119,
  },
  env: BREEDER_ENV,
  feed: [
    { dayFrom: 1,   dayTo: 42,  feedG: 28,  maleFeedG: 34,  femaleFeedG: 28,  waterMl: 55,  phaseName: 'استارتر پولت',  proteinPct: 20.0, energyKcal: 2900 },
    { dayFrom: 43,  dayTo: 119, feedG: 62,  maleFeedG: 75,  femaleFeedG: 62,  waterMl: 125, phaseName: 'رشد پولت',     proteinPct: 16.0, energyKcal: 2750 },
    { dayFrom: 120, dayTo: 140, feedG: 88,  maleFeedG: 102, femaleFeedG: 88,  waterMl: 175, phaseName: 'پیش‌تخم‌گذاری', proteinPct: 17.5, energyKcal: 2800 },
    { dayFrom: 141, dayTo: 504, feedG: 115, maleFeedG: 125, femaleFeedG: 115, waterMl: 230, phaseName: 'تولید مادر',   proteinPct: 17.0, energyKcal: 2780 },
  ],
  growth: {
    weightByAge: [
      { dayFrom: 1,   dayTo: 42,   weightG: 460,  adgG: 10.0, fcr: 2.4, maleWeightG: 580,  femaleWeightG: 460 },
      { dayFrom: 43,  dayTo: 119,  weightG: 1420, adgG: 12.5, fcr: 3.6, maleWeightG: 1850, femaleWeightG: 1420 },
      { dayFrom: 120, dayTo: 140,  weightG: 1620, adgG: 9.5,  fcr: 4.0, maleWeightG: 2150, femaleWeightG: 1620 },
      { dayFrom: 141, dayTo: 9999, weightG: 1960, adgG: 1.2,  fcr: 4.8, maleWeightG: 2650, femaleWeightG: 1960 },
    ],
    finalWeightG: 1960,
    finalMaleWeightG: 2650,
    finalFemaleWeightG: 1960,
  },
  space: { densityMax: 7, feederSpaceCm: 10, drinkerSpaceCm: 2.5, nestBirdsPerHole: 5 },
  equipment: BREEDER_EQUIPMENT,
  incubation: BREEDER_INCUBATION,
  litter: BREEDER_LITTER,
  production: {
    layingStartDay: 140,
    peakLayingPct: 93.0,
    eggsPerYear: 295,
    eggWeightG: 62.0,
    cycleDays: 504,
    fertilityPct: 94.0,
    hatchabilityPct: 86.0,
    hatchingEggsPerHen: 265.0,
    chicksPerHen: 228.0,
  },
  mortality: BREEDER_MORTALITY,
  mortalityTotalPct: 9.0,
  notes: 'استاندارد رسمی گله مادر تخم‌گذار های‌لاین (Hy-Line International)',
};
