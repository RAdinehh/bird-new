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

const LAYER_FEED: FeedRange[] = [
  { dayFrom: 1,   dayTo: 21,   feedG: 22,  waterMl: 45,  phaseName: 'استارتر تخم‌گذار', proteinPct: 20.0, energyKcal: 2900, calciumPct: 1.00, availablePhosphorusPct: 0.48 },
  { dayFrom: 22,  dayTo: 70,   feedG: 48,  waterMl: 95,  phaseName: 'رشد پولت',         proteinPct: 17.5, energyKcal: 2800, calciumPct: 0.95, availablePhosphorusPct: 0.44 },
  { dayFrom: 71,  dayTo: 119,  feedG: 72,  waterMl: 145, phaseName: 'توسعه پولت',       proteinPct: 15.5, energyKcal: 2750, calciumPct: 1.00, availablePhosphorusPct: 0.40 },
  { dayFrom: 120, dayTo: 140,  feedG: 90,  waterMl: 180, phaseName: 'پیش‌تخم‌گذاری',    proteinPct: 17.0, energyKcal: 2780, calciumPct: 2.20, availablePhosphorusPct: 0.45 },
  { dayFrom: 141, dayTo: 1825, feedG: 115, waterMl: 230, phaseName: 'تولید تخم',        proteinPct: 17.0, energyKcal: 2750, calciumPct: 3.80, availablePhosphorusPct: 0.40 },
];

const LAYER_MORT: MortalityRange[] = [
  { dayFrom: 1, dayTo: 140, maxPct: 3.0 },
  { dayFrom: 141, dayTo: 1825, maxPct: 5.0 },
];

function makeLayer(key: string, nameFa: string, nameEn: string, source: string, peak: number, eggs: number, eggW: number, adultW: number, fcr: number, notes: string): BirdStandard {
  return {
    key, standardTier: 'official', source, publishYear: 2024, region: 'international',
    birdName: 'مرغ', birdKind: 'chicken', purposes: ['layer'], primaryPurpose: 'layer',
    breederStandardKey: 'hy-line-brown-breeder',
    nameFa, nameEn, category: 'industrial',
    capabilities: { hasFcr: true, hasEggProduction: true, hasIncubation: true, hasCarcassYield: false },
    biology: { sexualMaturityDay: 133, layingStartDay: 140, peakLayingDay: 196, endOfCycleDay: 560, cullDay: 600, incubationDays: 21, maleFemaleRatio: 10 },
    env: BASE_CHICKEN_ENV, feed: LAYER_FEED,
    growth: {
      weightByAge: [
        { dayFrom: 1,   dayTo: 21,   weightG: 195,    adgG: 7.5,  fcr: 1.6 },
        { dayFrom: 22,  dayTo: 70,   weightG: 860,    adgG: 13.5, fcr: 2.6 },
        { dayFrom: 71,  dayTo: 126,  weightG: 1480,   adgG: 11.0, fcr: 3.5 },
        { dayFrom: 127, dayTo: 1825, weightG: adultW, adgG: 2.0,  fcr },
      ],
      finalWeightG: adultW,
    },
    space: { densityMax: 15, feederSpaceCm: 8.75, drinkerSpaceCm: 2.5, cageAreaCm2: 450 },
    equipment: BASE_CHICKEN_EQ, incubation: BASE_CHICKEN_INC, litter: BASE_LITTER,
    production: { layingStartDay: 140, peakLayingPct: peak, eggsPerYear: eggs, eggWeightG: eggW, cycleDays: 560, fertilityPct: 92, hatchabilityPct: 85 },
    mortality: LAYER_MORT, mortalityTotalPct: 7.5,
    targets: { targetFCR: fcr, targetEggProdPct: peak, targetMortalityPct: 7.5, targetWeightG: adultW },
    notes,
  };
}

export const LOHMANN       = makeLayer('lohmann',       'لوهمن',      'Lohmann Brown / LSL', 'Lohmann Breeders', 95.5, 325, 63.5, 1950, 2.05, 'استاندارد رسمی مرغ تخم‌گذار لوهمن — ماندگاری بالای پیک تولید');
export const HY_LINE_W36   = { ...makeLayer('hy-line-w36',   'های‌لاین',   'Hy-Line W-36 / Brown', 'Hy-Line International', 95.0, 322, 63.3, 1850, 1.98, 'استاندارد رسمی مرغ تخم‌گذار های‌لاین — ضریب تبدیل خوراک بهینه'), biology: { ...makeLayer('hy-line-w36',   'های‌لاین',   'Hy-Line W-36 / Brown', 'Hy-Line International', 95.0, 322, 63.3, 1850, 1.98, '').biology, endOfCycleDay: 700, cullDay: 720 }, production: { ...makeLayer('hy-line-w36',   'های‌لاین',   'Hy-Line W-36 / Brown', 'Hy-Line International', 95.0, 322, 63.3, 1850, 1.98, '').production!, eggWeightG: 63.3, cycleDays: 700 } };
export const IRAN_LAYER    = { ...makeLayer('iran-layer',    'های‌لاین',   'Hy-Line Brown (Iran)', 'Hy-Line International', 94.5, 318, 63.3, 1950, 2.08, 'مرغ تخم‌گذار تجاری'), biology: { ...makeLayer('iran-layer',    'های‌لاین',   'Hy-Line Brown (Iran)', 'Hy-Line International', 94.5, 318, 63.3, 1950, 2.08, '').biology, endOfCycleDay: 700, cullDay: 720 }, production: { ...makeLayer('iran-layer',    'های‌لاین',   'Hy-Line Brown (Iran)', 'Hy-Line International', 94.5, 318, 63.3, 1950, 2.08, '').production!, eggWeightG: 63.3, cycleDays: 700 } };
export const BOVANS_BROWN  = makeLayer('bovans-brown',  'بوون',       'Bovans Brown', 'Hendrix Genetics', 95.0, 320, 63.5, 1980, 2.06, 'استاندارد رسمی مرغ تخم‌گذار بوون — وزن تخم‌مرغ مناسب و پوسته مقاوم');
export const LSL           = makeLayer('lsl',           'ال‌اس‌ال',   'Lohmann LSL', 'Lohmann Breeders', 96.0, 330, 62.0, 1720, 1.95, 'استاندارد رسمی تخم‌گذار سفید ال‌اس‌ال — راندمان بالای خوراک به تخم');
export const LEGHORN       = makeLayer('leghorn',       'لگهورن',     'White Leghorn', 'Poultry Standard', 92.0, 305, 60.0, 1750, 2.10, 'استاندارد مرغ تخم‌گذار سفید لگهورن — جثه سبک و مصرف دان پایین');
export const ISA_BROWN     = makeLayer('isa-brown',     'ایزابراون',  'ISA Brown', 'Hendrix Genetics', 95.5, 324, 63.0, 1960, 2.04, 'استاندارد رسمی مرغ تخم‌گذار قهوه‌ای ایزابراون');
