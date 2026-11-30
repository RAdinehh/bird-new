import type { BirdStandard, EnvRange, EquipmentRatios, IncubationStandard, LitterStandard } from '../types';

const QUAIL_ENV: EnvRange[] = [
  { dayFrom: 1,  dayTo: 7,    temp: { min: 35, max: 38, target: 36 }, humidity: { min: 60, max: 70, target: 65 }, light: { hours: 23, lux: 30 } },
  { dayFrom: 8,  dayTo: 21,   temp: { min: 27, max: 32, target: 29 }, humidity: { min: 55, max: 65, target: 60 }, light: { hours: 20, lux: 20 } },
  { dayFrom: 22, dayTo: 1825, temp: { min: 20, max: 24, target: 22 }, humidity: { min: 50, max: 65, target: 58 }, light: { hours: 16, lux: 20 } },
];

const QUAIL_INC: IncubationStandard = { totalDays: 17, lockdownDay: 14, setterTemp: 37.7, setterHumidity: 55, hatcherTemp: 37.2, hatcherHumidity: 70, weightLossMinPct: 11, weightLossMaxPct: 13 };

const QUAIL_EQ: EquipmentRatios = {
  feeder: { chainCmPerBird: 2.5, panBirdsPerUnit: 120, tubeCmPerBird: 2, manualCmPerBird: 2.5, bucketBirdsPerUnit: 100, chickFeederBirdsPerUnit: 100, chickTrayBirdsPerUnit: 150 },
  drinker: { nippleBirdsPerUnit: 25, cupBirdsPerUnit: 30, troughCmPerBird: 1.2, manualCmPerBird: 1.2, fountainBirdsPerUnit: 100 },
  lampWattPerM2: 4, fanM3PerKg: 5.0,
};

const QUAIL_LITTER: LitterStandard = {
  recommended: ['wood_shavings', 'paper_roll'],
  kgPerM2ByMaterial: { wood_shavings: 2.5, rice_hull: 2.5, straw: 3.0, sand: 15.0, sawdust: 3.0, peat: 3.0, paper_roll: 0.3, none: 0 },
  thicknessCm: 3, lifetimeDays: 42, replacementsPerCycle: 0,
};

export const QUAIL_BROILER: BirdStandard = {
  key: 'quail-broiler', standardTier: 'official', source: 'استاندارد پرورش بلدرچین گوشتی ایران', publishYear: 2024, region: 'iran',
  birdName: 'بلدرچین', birdKind: 'quail', purposes: ['broiler'], primaryPurpose: 'broiler',
  breederStandardKey: 'quail-breeder', nameFa: 'ژاپنی سنگین', nameEn: 'Jumbo Japanese Quail', category: 'industrial',
  capabilities: { hasFcr: true, hasEggProduction: false, hasIncubation: true, hasCarcassYield: false },
  biology: { sexualMaturityDay: 42, layingStartDay: 45, peakLayingDay: 75, endOfCycleDay: 42, cullDay: 45, incubationDays: 17, maleFemaleRatio: 3 },
  env: QUAIL_ENV,
  feed: [
    { dayFrom: 1,  dayTo: 14,   feedG: 10, waterMl: 22, phaseName: 'استارتر بلدرچین', proteinPct: 26.0, energyKcal: 2900 },
    { dayFrom: 15, dayTo: 45,   feedG: 26, waterMl: 55, phaseName: 'رشد و پایانی',   proteinPct: 22.0, energyKcal: 2950 },
    { dayFrom: 46, dayTo: 1825, feedG: 30, waterMl: 65, phaseName: 'تولید تخم',      proteinPct: 20.0, energyKcal: 2800 },
  ],
  growth: {
    weightByAge: [
      { dayFrom: 1,  dayTo: 14,   weightG: 85,  adgG: 5.5, fcr: 1.65 },
      { dayFrom: 15, dayTo: 28,   weightG: 195, adgG: 7.8, fcr: 2.15 },
      { dayFrom: 29, dayTo: 42,   weightG: 295, adgG: 7.1, fcr: 2.65 },
      { dayFrom: 43, dayTo: 9999, weightG: 320, adgG: 3.5, fcr: 2.95 },
    ],
    finalWeightG: 320,
  },
  space: { densityMax: 65, feederSpaceCm: 2.5, drinkerSpaceCm: 1.2 },
  equipment: QUAIL_EQ, incubation: QUAIL_INC, litter: QUAIL_LITTER,
  mortality: [{ dayFrom: 1, dayTo: 42, maxPct: 5 }], mortalityTotalPct: 5,
  notes: 'استاندارد بلدرچین گوشتی ژاپنی سنگین (جامبو) — کشتار در ۴۲ روزگی',
};

export const QUAIL_LAYER: BirdStandard = {
  ...QUAIL_BROILER,
  key: 'quail-layer', nameFa: 'ژاپنی تخم‌گذار', nameEn: 'Japanese Layer Quail',
  purposes: ['layer'], primaryPurpose: 'layer',
  growth: {
    weightByAge: [
      { dayFrom: 1,  dayTo: 21,   weightG: 115, adgG: 5.0, fcr: 2.0 },
      { dayFrom: 22, dayTo: 45,   weightG: 185, adgG: 2.9, fcr: 2.7 },
      { dayFrom: 46, dayTo: 9999, weightG: 205, adgG: 0.5, fcr: 3.1 },
    ],
    finalWeightG: 205,
  },
  production: { layingStartDay: 45, peakLayingPct: 90, eggsPerYear: 290, eggWeightG: 12, cycleDays: 365, fertilityPct: 88, hatchabilityPct: 80 },
  notes: 'استاندارد بلدرچین تخم‌گذار ژاپنی — شروع تخم‌گذاری در ۴۵ روزگی',
};

export const QUAIL_ENGLISH_WHITE: BirdStandard = { ...QUAIL_LAYER, key: 'quail-english-white', standardTier: 'derived', derivedFromKey: 'quail-layer', nameFa: 'سفید انگلیسی', nameEn: 'English White Quail' };
export const QUAIL_MANCHURIAN: BirdStandard = { ...QUAIL_LAYER, key: 'quail-manchurian', standardTier: 'derived', derivedFromKey: 'quail-layer', nameFa: 'طلایی منچوری', nameEn: 'Manchurian Golden Quail' };
export const QUAIL_BREEDER: BirdStandard = { ...QUAIL_LAYER, key: 'quail-breeder', nameFa: 'ژاپنی', nameEn: 'Japanese Breeder Quail', purposes: ['breeder', 'dual'], primaryPurpose: 'breeder' };
export const QUAIL_NATIVE: BirdStandard = { ...QUAIL_LAYER, key: 'quail-native', standardTier: 'derived', derivedFromKey: 'quail-layer', category: 'native', nameFa: 'بومی', nameEn: 'Native Quail', purposes: ['dual', 'broiler', 'layer', 'breeder'], primaryPurpose: 'dual' };
export const QUAIL_BOBWHITE: BirdStandard = { ...QUAIL_LAYER, key: 'quail-bobwhite', standardTier: 'derived', derivedFromKey: 'quail-layer', category: 'fancy', nameFa: 'باب‌وایت', nameEn: 'Bobwhite Quail', purposes: ['ornamental'], primaryPurpose: 'ornamental', capabilities: { hasFcr: false, hasEggProduction: true, hasIncubation: true, hasCarcassYield: false }, incubation: { ...QUAIL_INC, totalDays: 23, lockdownDay: 20 } };
export const QUAIL_CALIFORNIA: BirdStandard = { ...QUAIL_BOBWHITE, key: 'quail-california', nameFa: 'کالیفرنیایی', nameEn: 'California Quail' };
