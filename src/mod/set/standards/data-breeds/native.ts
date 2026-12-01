import { t } from '../../../../shr/domain/dictionary';
import type { BirdStandard, EnvRange, FeedRange, SpaceStandard, EquipmentRatios, IncubationStandard, LitterStandard, MortalityRange } from '../types';

const BASE_CHICKEN_ENV: EnvRange[] = [
  { dayFrom: 1,  dayTo: 3,    temp: { min: 32, max: 35, target: 33 }, humidity: { min: 60, max: 70, target: 65 }, light: { hours: 23, lux: 30 } },
  { dayFrom: 4,  dayTo: 7,    temp: { min: 30, max: 33, target: 31 }, humidity: { min: 60, max: 70, target: 65 }, light: { hours: 22, lux: 25 } },
  { dayFrom: 8,  dayTo: 14,   temp: { min: 27, max: 30, target: 28 }, humidity: { min: 55, max: 65, target: 60 }, light: { hours: 18, lux: 20 } },
  { dayFrom: 15, dayTo: 42,   temp: { min: 22, max: 26, target: 24 }, humidity: { min: 55, max: 65, target: 60 }, light: { hours: 14, lux: 15 } },
  { dayFrom: 43, dayTo: 140,  temp: { min: 19, max: 23, target: 21 }, humidity: { min: 50, max: 65, target: 58 }, light: { hours: 12, lux: 15 } },
  { dayFrom: 141, dayTo: 1825, temp: { min: 18, max: 23, target: 21 }, humidity: { min: 50, max: 65, target: 58 }, light: { hours: 16, lux: 30 } },
];

const BASE_CHICKEN_INC: IncubationStandard = {
  totalDays: 21, lockdownDay: 18, setterTemp: 37.7, setterHumidity: 55, hatcherTemp: 37.2, hatcherHumidity: 65,
  weightLossMinPct: 11, weightLossMaxPct: 13, estMinTemp: 37.5, estMaxTemp: 38.0, turningAngleDeg: 45, co2MaxPct: 0.5, o2MinPct: 20,
};

const BASE_CHICKEN_EQ: EquipmentRatios = {
  feeder: { chainCmPerBird: 8.75, panBirdsPerUnit: 45, tubeCmPerBird: 6.77, manualCmPerBird: 10, bucketBirdsPerUnit: 55, chickFeederBirdsPerUnit: 50, chickTrayBirdsPerUnit: 80 },
  drinker: { nippleBirdsPerUnit: 8, cupBirdsPerUnit: 12, troughCmPerBird: 2.5, manualCmPerBird: 2.5, fountainBirdsPerUnit: 50 },
  lampWattPerM2: 4, fanM3PerKg: 4.5,
};

const BASE_LITTER: LitterStandard = {
  recommended: ['wood_shavings', 'rice_hull', 'straw'],
  kgPerM2ByMaterial: { wood_shavings: 3.0, rice_hull: 3.0, straw: 5.0, sand: 25.0, sawdust: 4.0, peat: 5.0, paper_roll: 0.3, none: 0 },
  thicknessCm: 5, lifetimeDays: 365, replacementsPerCycle: 1,
};

const NATIVE_FEED: FeedRange[] = [
  { dayFrom: 1,   dayTo: 28,   feedG: 24,  waterMl: 50,  phaseName: 'استارتر بومی',     proteinPct: 19.5, energyKcal: 2850 },
  { dayFrom: 29,  dayTo: 112,  feedG: 62,  waterMl: 125, phaseName: 'رشد بومی',         proteinPct: 16.0, energyKcal: 2750 },
  { dayFrom: 113, dayTo: 154,  feedG: 85,  waterMl: 170, phaseName: 'پیش‌تخم‌گذاری',    proteinPct: 16.5, energyKcal: 2750 },
  { dayFrom: 155, dayTo: 1825, feedG: 110, waterMl: 220, phaseName: 'تولید و نگهداری',  proteinPct: 16.0, energyKcal: 2720 },
];

const NATIVE_MORT: MortalityRange[] = [
  { dayFrom: 1, dayTo: 56, maxPct: 3.0 },
  { dayFrom: 57, dayTo: 1825, maxPct: 5.0 },
];

export const MARANDI: BirdStandard = {
  key: 'marandi',
  standardTier: 'derived',
  derivedFromKey: 'lohmann',
  source: 'موسسه تحقیقات علوم دامی کشور / دانشگاه تبریز',
  publishYear: 2024,
  region: 'iran',
  birdName: t('chicken'),
  birdKind: 'chicken',
  purposes: ['layer', 'dual', 'broiler', 'breeder', 'ornamental'],
  primaryPurpose: 'layer',
  phaseTransitionDay: 154,
  nameFa: 'مرندی',
  nameEn: 'Marandi',
  category: 'native',
  capabilities: { hasFcr: true, hasEggProduction: true, hasIncubation: true, hasCarcassYield: false },
  biology: { sexualMaturityDay: 135, layingStartDay: 140, peakLayingDay: 200, endOfCycleDay: 540, cullDay: 600, incubationDays: 21, maleFemaleRatio: 8 },
  env: [
    { dayFrom: 1,   dayTo: 3,    temp: { min: 35, max: 37, target: 36 }, humidity: { min: 60, max: 70, target: 65 }, light: { hours: 23, lux: 30 } },
    { dayFrom: 4,   dayTo: 7,    temp: { min: 31, max: 33, target: 32 }, humidity: { min: 60, max: 70, target: 65 }, light: { hours: 22, lux: 25 } },
    { dayFrom: 8,   dayTo: 14,   temp: { min: 27, max: 30, target: 28 }, humidity: { min: 55, max: 65, target: 60 }, light: { hours: 18, lux: 20 } },
    { dayFrom: 15,  dayTo: 42,   temp: { min: 22, max: 26, target: 24 }, humidity: { min: 55, max: 65, target: 60 }, light: { hours: 14, lux: 15 } },
    { dayFrom: 43,  dayTo: 1825, temp: { min: 18, max: 22, target: 20 }, humidity: { min: 50, max: 65, target: 58 }, light: { hours: 16, lux: 30 } },
  ],
  feed: [
    { dayFrom: 1,   dayTo: 14,   feedG: 30,  waterMl: 60,  phaseName: 'استارتر بومی',    proteinPct: 19.5, energyKcal: 2850 },
    { dayFrom: 15,  dayTo: 42,   feedG: 55,  waterMl: 110, phaseName: 'رشد بومی',        proteinPct: 17.0, energyKcal: 2780 },
    { dayFrom: 43,  dayTo: 140,  feedG: 80,  waterMl: 160, phaseName: 'توسعه پولت',      proteinPct: 16.0, energyKcal: 2750 },
    { dayFrom: 141, dayTo: 1825, feedG: 110, waterMl: 220, phaseName: 'تولید و نگهداری', proteinPct: 16.0, energyKcal: 2720 },
  ],
  growth: {
    weightByAge: [
      { dayFrom: 1,   dayTo: 30,   weightG: 260,  adgG: 7.5,  fcr: 2.2, maleWeightG: 290,  femaleWeightG: 245 },
      { dayFrom: 31,  dayTo: 84,   weightG: 920,  adgG: 12.2, fcr: 3.1, maleWeightG: 1120, femaleWeightG: 840 },
      { dayFrom: 85,  dayTo: 154,  weightG: 1650, adgG: 10.4, fcr: 3.9, maleWeightG: 2150, femaleWeightG: 1550 },
      { dayFrom: 155, dayTo: 1825, weightG: 1950, adgG: 2.5,  fcr: 4.4, maleWeightG: 2650, femaleWeightG: 1850 },
    ],
    finalWeightG: 1950, finalMaleWeightG: 2650, finalFemaleWeightG: 1850,
  },
  space: { densityMax: 10, feederSpaceCm: 10, drinkerSpaceCm: 3, nestBirdsPerHole: 5 },
  equipment: {
    feeder: { chainCmPerBird: 8.75, panBirdsPerUnit: 45, tubeCmPerBird: 6.77, manualCmPerBird: 10, bucketBirdsPerUnit: 55, chickFeederBirdsPerUnit: 50, chickTrayBirdsPerUnit: 80 },
    drinker: { nippleBirdsPerUnit: 10, cupBirdsPerUnit: 15, troughCmPerBird: 2.5, manualCmPerBird: 2.5, fountainBirdsPerUnit: 50 },
    lampWattPerM2: 4, fanM3PerKg: 4.5,
  },
  incubation: BASE_CHICKEN_INC, litter: BASE_LITTER,
  production: { layingStartDay: 140, peakLayingPct: 72, eggsPerYear: 170, eggWeightG: 54, cycleDays: 540, fertilityPct: 82, hatchabilityPct: 80 },
  mortality: [
    { dayFrom: 1,  dayTo: 42,   maxPct: 1.5 },
    { dayFrom: 43, dayTo: 1825, maxPct: 3.0 },
  ],
  mortalityTotalPct: 7.0,
  notes: 'الگوی پایه بومی ایران (قابل ویرایش) — نژاد اصیل مرندی: تخم‌گذار مقاوم، مناسب گله مادر، گوشتی و زینتی',
};

export const GOLPAYGANI: BirdStandard = {
  key: 'golpaygani',
  standardTier: 'derived',
  derivedFromKey: 'lohmann',
  source: 'موسسه تحقیقات علوم دامی کشور / دانشگاه اصفهان',
  publishYear: 2024,
  region: 'iran',
  birdName: t('chicken'),
  birdKind: 'chicken',
  purposes: ['dual', 'layer', 'broiler', 'breeder'],
  primaryPurpose: 'dual',
  phaseTransitionDay: 150,
  nameFa: 'گلپایگانی',
  nameEn: 'Golpaygani',
  category: 'native',
  capabilities: { hasFcr: true, hasEggProduction: true, hasIncubation: true, hasCarcassYield: false },
  biology: { sexualMaturityDay: 145, layingStartDay: 150, peakLayingDay: 210, endOfCycleDay: 540, cullDay: 600, incubationDays: 21, maleFemaleRatio: 8 },
  env: BASE_CHICKEN_ENV, feed: NATIVE_FEED,
  growth: {
    weightByAge: [
      { dayFrom: 1,   dayTo: 28,   weightG: 245,  adgG: 7.4,  fcr: 2.1, maleWeightG: 285,  femaleWeightG: 225 },
      { dayFrom: 29,  dayTo: 84,   weightG: 1120, adgG: 15.6, fcr: 2.9, maleWeightG: 1360, femaleWeightG: 1020 },
      { dayFrom: 85,  dayTo: 150,  weightG: 1920, adgG: 12.1, fcr: 3.7, maleWeightG: 2480, femaleWeightG: 1780 },
      { dayFrom: 151, dayTo: 1825, weightG: 2250, adgG: 3.0,  fcr: 4.2, maleWeightG: 2950, femaleWeightG: 2100 },
    ],
    finalWeightG: 2250, finalMaleWeightG: 2950, finalFemaleWeightG: 2100,
  },
  space: { densityMax: 8, feederSpaceCm: 10, drinkerSpaceCm: 3, nestBirdsPerHole: 5 },
  equipment: BASE_CHICKEN_EQ, incubation: BASE_CHICKEN_INC, litter: BASE_LITTER,
  production: { layingStartDay: 150, peakLayingPct: 75, eggsPerYear: 210, eggWeightG: 56, cycleDays: 540, fertilityPct: 90, hatchabilityPct: 83 },
  mortality: NATIVE_MORT, mortalityTotalPct: 7.0,
  notes: 'الگوی پایه بومی ایران (قابل ویرایش) — نژاد دومنظوره گلپایگانی: جثه سنگین‌تر با تعادل تخم و گوشت',
};

export const GOLIN: BirdStandard = {
  key: 'golin',
  standardTier: 'derived',
  derivedFromKey: 'lohmann',
  source: 'مراکز تحقیقات طیور بومی ایران',
  publishYear: 2024,
  region: 'iran',
  birdName: t('chicken'),
  birdKind: 'chicken',
  purposes: ['layer', 'dual', 'breeder'],
  primaryPurpose: 'layer',
  nameFa: 'گلین',
  nameEn: 'Golin',
  category: 'native',
  capabilities: { hasFcr: true, hasEggProduction: true, hasIncubation: true, hasCarcassYield: false },
  biology: { sexualMaturityDay: 155, layingStartDay: 160, peakLayingDay: 220, endOfCycleDay: 540, cullDay: 600, incubationDays: 21, maleFemaleRatio: 8 },
  env: BASE_CHICKEN_ENV, feed: NATIVE_FEED,
  growth: {
    weightByAge: [
      { dayFrom: 1,   dayTo: 28,   weightG: 200,  adgG: 5.8,  fcr: 2.3, maleWeightG: 230,  femaleWeightG: 185 },
      { dayFrom: 29,  dayTo: 84,   weightG: 880,  adgG: 12.1, fcr: 3.2, maleWeightG: 1080, femaleWeightG: 800 },
      { dayFrom: 85,  dayTo: 160,  weightG: 1580, adgG: 9.2,  fcr: 4.0, maleWeightG: 2050, femaleWeightG: 1480 },
      { dayFrom: 161, dayTo: 1825, weightG: 1850, adgG: 2.2,  fcr: 4.5, maleWeightG: 2450, femaleWeightG: 1750 },
    ],
    finalWeightG: 1850, finalMaleWeightG: 2450, finalFemaleWeightG: 1750,
  },
  space: { densityMax: 9, feederSpaceCm: 10, drinkerSpaceCm: 3, nestBirdsPerHole: 5 },
  equipment: BASE_CHICKEN_EQ, incubation: BASE_CHICKEN_INC, litter: BASE_LITTER,
  production: { layingStartDay: 160, peakLayingPct: 68, eggsPerYear: 180, eggWeightG: 52, cycleDays: 540, fertilityPct: 91, hatchabilityPct: 85 },
  mortality: NATIVE_MORT, mortalityTotalPct: 6.5,
  notes: 'الگوی پایه بومی ایران (قابل ویرایش) — نژاد مقاوم گلین با قدرت کرچ‌شوندگی بالا',
};

export const CHICKEN_NATIVE: BirdStandard = {
  key: 'chicken-native',
  standardTier: 'derived',
  derivedFromKey: 'golpaygani',
  source: 'میانگین مزارع پرورش طیور بومی ایران',
  publishYear: 2024,
  region: 'iran',
  birdName: t('chicken'),
  birdKind: 'chicken',
  purposes: ['dual', 'layer', 'broiler', 'breeder'],
  primaryPurpose: 'dual',
  nameFa: 'بومی',
  nameEn: 'Native Chicken',
  category: 'native',
  capabilities: { hasFcr: true, hasEggProduction: true, hasIncubation: true, hasCarcassYield: false },
  biology: { sexualMaturityDay: 155, layingStartDay: 160, peakLayingDay: 220, endOfCycleDay: 540, cullDay: 600, incubationDays: 21, maleFemaleRatio: 8 },
  env: BASE_CHICKEN_ENV, feed: NATIVE_FEED,
  growth: {
    weightByAge: [
      { dayFrom: 1,   dayTo: 28,   weightG: 210,  adgG: 6.1,  fcr: 2.3, maleWeightG: 240,  femaleWeightG: 195 },
      { dayFrom: 29,  dayTo: 84,   weightG: 900,  adgG: 12.3, fcr: 3.2, maleWeightG: 1100, femaleWeightG: 820 },
      { dayFrom: 85,  dayTo: 160,  weightG: 1600, adgG: 9.2,  fcr: 4.0, maleWeightG: 2100, femaleWeightG: 1500 },
      { dayFrom: 161, dayTo: 1825, weightG: 1900, adgG: 2.3,  fcr: 4.5, maleWeightG: 2500, femaleWeightG: 1800 },
    ],
    finalWeightG: 1900, finalMaleWeightG: 2500, finalFemaleWeightG: 1800,
  },
  space: { densityMax: 9, feederSpaceCm: 10, drinkerSpaceCm: 3, nestBirdsPerHole: 5 },
  equipment: BASE_CHICKEN_EQ, incubation: BASE_CHICKEN_INC, litter: BASE_LITTER,
  production: { layingStartDay: 160, peakLayingPct: 68, eggsPerYear: 185, eggWeightG: 53, cycleDays: 540, fertilityPct: 90, hatchabilityPct: 83 },
  mortality: NATIVE_MORT, mortalityTotalPct: 7.0,
  notes: 'الگوی پایه عمومی مرغ بومی (قابل ویرایش بر اساس عملکرد گله مزرعه)',
};
