import type { BirdStandard, EnvRange, EquipmentRatios, IncubationStandard, LitterStandard } from '../types';

const DUCK_ENV: EnvRange[] = [
  { dayFrom: 1,  dayTo: 7,    temp: { min: 29, max: 32, target: 30 }, humidity: { min: 60, max: 70, target: 65 }, light: { hours: 22, lux: 25 } },
  { dayFrom: 8,  dayTo: 21,   temp: { min: 22, max: 26, target: 24 }, humidity: { min: 55, max: 65, target: 60 }, light: { hours: 18, lux: 15 } },
  { dayFrom: 22, dayTo: 1825, temp: { min: 15, max: 22, target: 18 }, humidity: { min: 55, max: 70, target: 62 }, light: { hours: 16, lux: 15 } },
];

const DUCK_INC_28: IncubationStandard = { totalDays: 28, lockdownDay: 25, setterTemp: 37.5, setterHumidity: 58, hatcherTemp: 37.0, hatcherHumidity: 75, weightLossMinPct: 12, weightLossMaxPct: 14 };
const DUCK_INC_35: IncubationStandard = { totalDays: 35, lockdownDay: 32, setterTemp: 37.5, setterHumidity: 60, hatcherTemp: 37.0, hatcherHumidity: 78, weightLossMinPct: 12, weightLossMaxPct: 14 };

const DUCK_EQ: EquipmentRatios = {
  feeder: { chainCmPerBird: 10, panBirdsPerUnit: 45, tubeCmPerBird: 8, manualCmPerBird: 10, bucketBirdsPerUnit: 45, chickFeederBirdsPerUnit: 50, chickTrayBirdsPerUnit: 80 },
  drinker: { nippleBirdsPerUnit: 10, cupBirdsPerUnit: 15, troughCmPerBird: 3.5, manualCmPerBird: 3, fountainBirdsPerUnit: 45 },
  lampWattPerM2: 3, fanM3PerKg: 4.0,
};

const DUCK_LITTER: LitterStandard = {
  recommended: ['straw', 'wood_shavings'],
  kgPerM2ByMaterial: { wood_shavings: 4.0, rice_hull: 4.0, straw: 6.0, sand: 25.0, sawdust: 5.0, peat: 6.0, paper_roll: 0.3, none: 0 },
  thicknessCm: 7, lifetimeDays: 56, replacementsPerCycle: 1,
};

export const DUCK_PEKIN: BirdStandard = {
  key: 'duck-pekin', standardTier: 'official', source: 'Cherry Valley / Grimaud', publishYear: 2024, region: 'international',
  birdName: 'اردک', birdKind: 'duck', purposes: ['broiler', 'dual', 'layer', 'breeder'], primaryPurpose: 'broiler',
  breederStandardKey: 'duck-pekin-breeder', nameFa: 'پکنی', nameEn: 'Pekin Duck', category: 'industrial',
  capabilities: { hasFcr: true, hasEggProduction: true, hasIncubation: true, hasCarcassYield: true },
  biology: { sexualMaturityDay: 165, layingStartDay: 175, peakLayingDay: 220, endOfCycleDay: 49, cullDay: 49, incubationDays: 28, maleFemaleRatio: 5 },
  env: DUCK_ENV,
  feed: [
    { dayFrom: 1,  dayTo: 14,   feedG: 55,  waterMl: 160, phaseName: 'استارتر اردک', proteinPct: 22.0, energyKcal: 2900 },
    { dayFrom: 15, dayTo: 49,   feedG: 185, waterMl: 500, phaseName: 'رشد و پایانی', proteinPct: 17.5, energyKcal: 3050 },
    { dayFrom: 50, dayTo: 1825, feedG: 170, waterMl: 450, phaseName: 'تولید / مولد', proteinPct: 17.0, energyKcal: 2800 },
  ],
  growth: {
    weightByAge: [
      { dayFrom: 1,  dayTo: 14,   weightG: 650,  adgG: 43, fcr: 1.35 },
      { dayFrom: 15, dayTo: 28,   weightG: 1850, adgG: 85, fcr: 1.75 },
      { dayFrom: 29, dayTo: 42,   weightG: 3150, adgG: 93, fcr: 2.15 },
      { dayFrom: 43, dayTo: 9999, weightG: 3650, adgG: 71, fcr: 2.38 },
    ],
    finalWeightG: 3650,
  },
  space: { densityMax: 6, feederSpaceCm: 8, drinkerSpaceCm: 3.5 },
  equipment: DUCK_EQ, incubation: DUCK_INC_28, litter: DUCK_LITTER,
  production: { layingStartDay: 175, peakLayingPct: 86, eggsPerYear: 220, eggWeightG: 82, cycleDays: 365, fertilityPct: 90, hatchabilityPct: 82 },
  mortality: [{ dayFrom: 1, dayTo: 49, maxPct: 3.5 }], mortalityTotalPct: 3.5,
  notes: 'استاندارد رسمی اردک پکنی — رشد سریع ۴۲ تا ۴۹ روزه و تخم‌گذاری مناسب',
};


export const DUCK_UKRAINIAN: BirdStandard = {
  ...DUCK_PEKIN,
  key: 'duck-ukrainian', standardTier: 'derived', derivedFromKey: 'duck-pekin', source: 'استاندارد پرورش اردک ایران',
  nameFa: 'اوکراینی', nameEn: 'Ukrainian Duck', purposes: ['dual', 'broiler', 'layer', 'breeder'], primaryPurpose: 'dual',
  growth: {
    weightByAge: [
      { dayFrom: 1,  dayTo: 28,   weightG: 1450, adgG: 50, fcr: 1.95 },
      { dayFrom: 29, dayTo: 56,   weightG: 2950, adgG: 53, fcr: 2.55 },
      { dayFrom: 57, dayTo: 9999, weightG: 3300, adgG: 35, fcr: 2.85 },
    ],
    finalWeightG: 3300,
  },
  production: { layingStartDay: 170, peakLayingPct: 80, eggsPerYear: 190, eggWeightG: 78, cycleDays: 365, fertilityPct: 88, hatchabilityPct: 80 },
  notes: 'الگوی پایه (قابل ویرایش) — اردک اوکراینی مقاوم و دومنظوره',
};

export const DUCK_INDIAN_RUNNER: BirdStandard = {
  ...DUCK_PEKIN,
  key: 'duck-indian-runner', standardTier: 'derived', derivedFromKey: 'duck-pekin', source: 'استاندارد اردک تخم‌گذار',
  nameFa: 'ایندین رانر', nameEn: 'Indian Runner', purposes: ['layer', 'breeder', 'dual'], primaryPurpose: 'layer',
  growth: {
    weightByAge: [
      { dayFrom: 1,  dayTo: 42,   weightG: 1350, adgG: 31, fcr: 2.3 },
      { dayFrom: 43, dayTo: 9999, weightG: 1850, adgG: 12, fcr: 3.1 },
    ],
    finalWeightG: 1850,
  },
  production: { layingStartDay: 155, peakLayingPct: 90, eggsPerYear: 270, eggWeightG: 72, cycleDays: 420, fertilityPct: 90, hatchabilityPct: 82 },
  notes: 'الگوی پایه (قابل ویرایش) — اردک تخم‌گذار ایندین رانر با تولید بسیار بالا',
};

export const DUCK_MANDARIN: BirdStandard = {
  ...DUCK_PEKIN,
  key: 'duck-mandarin', standardTier: 'derived', derivedFromKey: 'duck-pekin', category: 'fancy',
  nameFa: 'ماندارین', nameEn: 'Mandarin Duck', purposes: ['ornamental', 'breeder'], primaryPurpose: 'ornamental',
  capabilities: { hasFcr: false, hasEggProduction: true, hasIncubation: true, hasCarcassYield: false },
  growth: { weightByAge: [{ dayFrom: 1, dayTo: 9999, weightG: 620, adgG: 8, fcr: 3.5 }], finalWeightG: 620 },
  production: { layingStartDay: 300, peakLayingPct: 40, eggsPerYear: 24, eggWeightG: 42, cycleDays: 365, fertilityPct: 82, hatchabilityPct: 75 },
  notes: 'الگوی پایه (قابل ویرایش) — اردک زینتی ماندارین',
};

export const DUCK_NATIVE: BirdStandard = {
  ...DUCK_UKRAINIAN,
  key: 'duck-native', standardTier: 'derived', derivedFromKey: 'duck-ukrainian', category: 'native', nameFa: 'بومی', nameEn: 'Native Duck', purposes: ['dual', 'layer', 'broiler', 'breeder'], primaryPurpose: 'dual',
  growth: {
    weightByAge: [
      { dayFrom: 1,  dayTo: 28,   weightG: 1150, adgG: 39, fcr: 2.1 },
      { dayFrom: 29, dayTo: 63,   weightG: 2450, adgG: 37, fcr: 2.8 },
      { dayFrom: 64, dayTo: 9999, weightG: 2800, adgG: 25, fcr: 3.2 },
    ],
    finalWeightG: 2800,
  },
  production: { layingStartDay: 175, peakLayingPct: 75, eggsPerYear: 170, eggWeightG: 74, cycleDays: 365, fertilityPct: 88, hatchabilityPct: 80 },
  notes: 'الگوی پایه (قابل ویرایش) — اردک بومی ایران (شمال و سراسر کشور)',
};

export const DUCK_MUSCOVY: BirdStandard = {
  key: 'duck-muscovy', standardTier: 'official', source: 'Cherry Valley / Grimaud', publishYear: 2024, region: 'international',
  birdName: 'اردک', birdKind: 'duck', purposes: ['broiler', 'dual', 'layer', 'breeder'], primaryPurpose: 'broiler',
  breederStandardKey: 'duck-pekin-breeder', nameFa: 'مسکووی', nameEn: 'Muscovy Duck', category: 'industrial',
  capabilities: { hasFcr: true, hasEggProduction: true, hasIncubation: true, hasCarcassYield: true },
  biology: { sexualMaturityDay: 165, layingStartDay: 175, peakLayingDay: 220, endOfCycleDay: 49, cullDay: 49, incubationDays: 35, maleFemaleRatio: 5 },
  env: DUCK_ENV,
  feed: [
    { dayFrom: 1,  dayTo: 14,   feedG: 55,  waterMl: 160, phaseName: 'استارتر اردک', proteinPct: 22.0, energyKcal: 2900 },
    { dayFrom: 15, dayTo: 49,   feedG: 185, waterMl: 500, phaseName: 'رشد و پایانی', proteinPct: 17.5, energyKcal: 3050 },
    { dayFrom: 50, dayTo: 1825, feedG: 170, waterMl: 450, phaseName: 'تولید / مولد', proteinPct: 17.0, energyKcal: 2800 },
  ],
  growth: {
    weightByAge: [
      { dayFrom: 1,  dayTo: 14,   weightG: 650,  adgG: 43, fcr: 1.35 },
      { dayFrom: 15, dayTo: 28,   weightG: 1850, adgG: 85, fcr: 1.75 },
      { dayFrom: 29, dayTo: 42,   weightG: 3150, adgG: 93, fcr: 2.15 },
      { dayFrom: 43, dayTo: 9999, weightG: 3650, adgG: 71, fcr: 2.38 },
    ],
    finalWeightG: 3650,
  },
  space: { densityMax: 6, feederSpaceCm: 8, drinkerSpaceCm: 3.5 },
  equipment: DUCK_EQ, incubation: DUCK_INC_28, litter: DUCK_LITTER,
  production: { layingStartDay: 175, peakLayingPct: 86, eggsPerYear: 220, eggWeightG: 82, cycleDays: 365, fertilityPct: 90, hatchabilityPct: 82 },
  mortality: [{ dayFrom: 1, dayTo: 49, maxPct: 3.5 }], mortalityTotalPct: 3.5,
  notes: 'استاندارد رسمی اردک مسکووی — رشد سریع ۴۲ تا ۴۹ روزه و تخم‌گذاری مناسب',
};
