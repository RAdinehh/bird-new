import type { BirdStandard, EnvRange, FeedRange, SpaceStandard, EquipmentRatios, IncubationStandard, LitterStandard, MortalityRange } from '../types';

const TURKEY_ENV: EnvRange[] = [
  { dayFrom: 1,  dayTo: 7,    temp: { min: 34, max: 37, target: 35 }, humidity: { min: 60, max: 70, target: 65 }, light: { hours: 23, lux: 40 } },
  { dayFrom: 8,  dayTo: 21,   temp: { min: 28, max: 32, target: 30 }, humidity: { min: 55, max: 65, target: 60 }, light: { hours: 20, lux: 25 } },
  { dayFrom: 22, dayTo: 42,   temp: { min: 22, max: 26, target: 24 }, humidity: { min: 55, max: 65, target: 60 }, light: { hours: 16, lux: 15 } },
  { dayFrom: 43, dayTo: 1825, temp: { min: 16, max: 21, target: 18 }, humidity: { min: 50, max: 65, target: 58 }, light: { hours: 16, lux: 15 } },
];

const TURKEY_INC: IncubationStandard = {
  totalDays: 28, lockdownDay: 25, setterTemp: 37.5, setterHumidity: 55, hatcherTemp: 37.0, hatcherHumidity: 70,
  weightLossMinPct: 11, weightLossMaxPct: 13, turningAngleDeg: 45, co2MaxPct: 0.5, o2MinPct: 20,
};

const TURKEY_EQ: EquipmentRatios = {
  feeder: { chainCmPerBird: 15, panBirdsPerUnit: 35, tubeCmPerBird: 10, manualCmPerBird: 15, bucketBirdsPerUnit: 30, chickFeederBirdsPerUnit: 40, chickTrayBirdsPerUnit: 60 },
  drinker: { nippleBirdsPerUnit: 8, cupBirdsPerUnit: 12, troughCmPerBird: 4, manualCmPerBird: 4, fountainBirdsPerUnit: 40 },
  lampWattPerM2: 4, fanM3PerKg: 4.5,
};

const TURKEY_LITTER: LitterStandard = {
  recommended: ['wood_shavings', 'straw'],
  kgPerM2ByMaterial: { wood_shavings: 4.0, rice_hull: 4.0, straw: 6.0, sand: 25.0, sawdust: 5.0, peat: 6.0, paper_roll: 0.3, none: 0 },
  thicknessCm: 8, lifetimeDays: 140, replacementsPerCycle: 0,
};

const TURKEY_MORT: MortalityRange[] = [{ dayFrom: 1, dayTo: 140, maxPct: 6 }];

export const TURKEY_WHITE: BirdStandard = {
  key: 'turkey-white', standardTier: 'official', source: 'Aviagen Turkeys (B.U.T. 6)', publishYear: 2024, region: 'international',
  birdName: 'بوقلمون', birdKind: 'turkey', purposes: ['broiler'], primaryPurpose: 'broiler',
  breederStandardKey: 'turkey-breeder', nameFa: 'بیوتی ۶', nameEn: 'B.U.T. 6', category: 'industrial',
  capabilities: { hasFcr: true, hasEggProduction: false, hasIncubation: true, hasCarcassYield: true },
  biology: { sexualMaturityDay: 210, layingStartDay: 224, peakLayingDay: 260, endOfCycleDay: 140, cullDay: 140, incubationDays: 28, maleFemaleRatio: 8 },
  env: TURKEY_ENV,
  feed: [
    { dayFrom: 1,  dayTo: 28,  feedG: 65,  waterMl: 140, phaseName: 'استارتر بوقلمون', proteinPct: 28.0, energyKcal: 2850 },
    { dayFrom: 29, dayTo: 70,  feedG: 230, waterMl: 480, phaseName: 'گروئر بوقلمون',   proteinPct: 23.0, energyKcal: 3000 },
    { dayFrom: 71, dayTo: 140, feedG: 440, waterMl: 880, phaseName: 'فینیشر بوقلمون',  proteinPct: 18.0, energyKcal: 3150 },
  ],
  growth: {
    weightByAge: [
      { dayFrom: 1,   dayTo: 28,   weightG: 1120,  adgG: 38,  fcr: 1.35, maleWeightG: 1220,  femaleWeightG: 1020 },
      { dayFrom: 29,  dayTo: 70,   weightG: 5850,  adgG: 112, fcr: 1.85, maleWeightG: 6600,  femaleWeightG: 5100 },
      { dayFrom: 71,  dayTo: 112,  weightG: 12400, adgG: 156, fcr: 2.28, maleWeightG: 14600, femaleWeightG: 10200 },
      { dayFrom: 113, dayTo: 9999, weightG: 17500, adgG: 182, fcr: 2.55, maleWeightG: 21200, femaleWeightG: 13800 },
    ],
    finalWeightG: 17500, finalMaleWeightG: 21200, finalFemaleWeightG: 13800,
  },
  space: { densityMax: 3.5, feederSpaceCm: 12, drinkerSpaceCm: 4 },
  equipment: TURKEY_EQ, incubation: TURKEY_INC, litter: TURKEY_LITTER,
  mortality: TURKEY_MORT, mortalityTotalPct: 6,
  notes: 'استاندارد رسمی بوقلمون سنگین‌وزن گوشتی بیوتی ۶ (B.U.T. 6)',
};

export const TURKEY_BRONZE: BirdStandard = {
  ...TURKEY_WHITE,
  key: 'turkey-bronze', standardTier: 'derived', derivedFromKey: 'turkey-white',
  source: 'استاندارد پرورش بوقلمون برنز', nameFa: 'برنز', nameEn: 'Bronze Turkey',
  purposes: ['broiler', 'breeder', 'dual'], primaryPurpose: 'broiler',
  growth: {
    weightByAge: [
      { dayFrom: 1,   dayTo: 28,   weightG: 850,   adgG: 28,  fcr: 1.6, maleWeightG: 950,   femaleWeightG: 750 },
      { dayFrom: 29,  dayTo: 84,   weightG: 4800,  adgG: 70,  fcr: 2.4, maleWeightG: 5600,  femaleWeightG: 4000 },
      { dayFrom: 85,  dayTo: 150,  weightG: 10500, adgG: 86,  fcr: 3.1, maleWeightG: 13000, femaleWeightG: 8000 },
      { dayFrom: 151, dayTo: 9999, weightG: 12000, adgG: 40,  fcr: 3.5, maleWeightG: 15000, femaleWeightG: 9000 },
    ],
    finalWeightG: 12000, finalMaleWeightG: 15000, finalFemaleWeightG: 9000,
  },
  production: { layingStartDay: 220, peakLayingPct: 60, eggsPerYear: 110, eggWeightG: 82, cycleDays: 365, fertilityPct: 86, hatchabilityPct: 76 },
  notes: 'الگوی پایه (قابل ویرایش) — بوقلمون برنز دومنظوره (گوشتی و مولد)',
};

export const TURKEY_BOURBON: BirdStandard = {
  ...TURKEY_BRONZE,
  key: 'turkey-bourbon', nameFa: 'بوربون قرمز', nameEn: 'Bourbon Red',
  growth: {
    weightByAge: [
      { dayFrom: 1,   dayTo: 28,   weightG: 780,  adgG: 26, fcr: 1.7, maleWeightG: 860,   femaleWeightG: 700 },
      { dayFrom: 29,  dayTo: 84,   weightG: 4300, adgG: 63, fcr: 2.5, maleWeightG: 5000,  femaleWeightG: 3600 },
      { dayFrom: 85,  dayTo: 9999, weightG: 9500, adgG: 75, fcr: 3.3, maleWeightG: 11800, femaleWeightG: 7200 },
    ],
    finalWeightG: 9500, finalMaleWeightG: 11800, finalFemaleWeightG: 7200,
  },
  notes: 'الگوی پایه (قابل ویرایش) — بوقلمون بوربون قرمز (گوشتی و مولد)',
};

export const TURKEY_OCELLATED: BirdStandard = {
  ...TURKEY_BRONZE,
  key: 'turkey-ocellated', nameFa: 'خال‌چشمی', nameEn: 'Ocellated Turkey', category: 'fancy',
  purposes: ['ornamental'], primaryPurpose: 'ornamental',
  capabilities: { hasFcr: false, hasEggProduction: true, hasIncubation: true, hasCarcassYield: false },
  growth: {
    weightByAge: [{ dayFrom: 1, dayTo: 9999, weightG: 4200, adgG: 20, fcr: 3.8, maleWeightG: 5000, femaleWeightG: 3400 }],
    finalWeightG: 4200, finalMaleWeightG: 5000, finalFemaleWeightG: 3400,
  },
  notes: 'الگوی پایه (قابل ویرایش) — بوقلمون زینتی خال‌چشمی',
};

export const TURKEY_NATIVE: BirdStandard = {
  ...TURKEY_BRONZE,
  key: 'turkey-native', category: 'native', nameFa: 'بومی', nameEn: 'Native Turkey',
  growth: {
    weightByAge: [
      { dayFrom: 1,   dayTo: 28,   weightG: 650,  adgG: 21, fcr: 1.9, maleWeightG: 720,  femaleWeightG: 580 },
      { dayFrom: 29,  dayTo: 90,   weightG: 3600, adgG: 47, fcr: 2.8, maleWeightG: 4200, femaleWeightG: 3000 },
      { dayFrom: 91,  dayTo: 9999, weightG: 7500, adgG: 55, fcr: 3.6, maleWeightG: 9200, femaleWeightG: 5800 },
    ],
    finalWeightG: 7500, finalMaleWeightG: 9200, finalFemaleWeightG: 5800,
  },
  notes: 'الگوی پایه (قابل ویرایش) — بوقلمون بومی ایران (گوشتی و مولد)',
};

export const TURKEY_BREEDER: BirdStandard = {
  ...TURKEY_BRONZE,
  key: 'turkey-breeder', nameFa: 'مولد بوقلمون', nameEn: 'Turkey Breeder',
  purposes: ['breeder'], primaryPurpose: 'breeder',
  production: { layingStartDay: 224, peakLayingPct: 68, eggsPerYear: 125, eggWeightG: 85, cycleDays: 365, fertilityPct: 88, hatchabilityPct: 78 },
  notes: 'الگوی پایه گله مادر بوقلمون',
};
