import { t } from '../../../../shr/domain/dictionary';
import type { BirdPurpose, BirdStandard, EnvRange, FeedRange, SpaceStandard, EquipmentRatios, IncubationStandard, LitterStandard, MortalityRange } from '../types';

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

function makeOrnamental(
  key: string, nameFa: string, nameEn: string, purposes: readonly BirdPurpose[], primary: BirdPurpose,
  adultMaleG: number, adultFemaleG: number, eggsPerYear: number, eggWeightG: number, notes: string
): BirdStandard {
  const avgW = Math.round((adultMaleG + adultFemaleG) / 2);
  return {
    key, standardTier: 'derived', derivedFromKey: 'golpaygani',
    source: 'استاندارد پرورش پرندگان زینتی و اصیل', publishYear: 2024, region: 'iran',
    birdName: t('chicken'), birdKind: 'chicken', purposes: [...purposes], primaryPurpose: primary,
    nameFa, nameEn, category: 'fancy',
    capabilities: { hasFcr: false, hasEggProduction: true, hasIncubation: true, hasCarcassYield: false },
    biology: { sexualMaturityDay: 180, layingStartDay: 185, peakLayingDay: 240, endOfCycleDay: 730, cullDay: 1095, incubationDays: 21, maleFemaleRatio: 6 },
    env: BASE_CHICKEN_ENV,
    feed: [
      { dayFrom: 1,   dayTo: 42,   feedG: 28,  waterMl: 55,  phaseName: 'استارتر',   proteinPct: 19.0, energyKcal: 2850 },
      { dayFrom: 43,  dayTo: 180,  feedG: 75,  waterMl: 150, phaseName: 'رشد',       proteinPct: 16.0, energyKcal: 2750 },
      { dayFrom: 181, dayTo: 1825, feedG: 115, waterMl: 230, phaseName: 'نگهداری',   proteinPct: 16.0, energyKcal: 2720 },
    ],
    growth: {
      weightByAge: [
        { dayFrom: 1,   dayTo: 42,   weightG: Math.round(avgW * 0.16), adgG: 8,  fcr: 2.6, maleWeightG: Math.round(adultMaleG * 0.17), femaleWeightG: Math.round(adultFemaleG * 0.16) },
        { dayFrom: 43,  dayTo: 120,  weightG: Math.round(avgW * 0.62), adgG: 14, fcr: 3.6, maleWeightG: Math.round(adultMaleG * 0.64), femaleWeightG: Math.round(adultFemaleG * 0.60) },
        { dayFrom: 121, dayTo: 1825, weightG: avgW,                    adgG: 4,  fcr: 4.5, maleWeightG: adultMaleG,                   femaleWeightG: adultFemaleG },
      ],
      finalWeightG: avgW, finalMaleWeightG: adultMaleG, finalFemaleWeightG: adultFemaleG,
    },
    space: { densityMax: 5, feederSpaceCm: 12, drinkerSpaceCm: 3, nestBirdsPerHole: 4 },
    equipment: BASE_CHICKEN_EQ, incubation: BASE_CHICKEN_INC, litter: BASE_LITTER,
    production: { layingStartDay: 185, peakLayingPct: 55, eggsPerYear, eggWeightG, cycleDays: 730, fertilityPct: 85, hatchabilityPct: 78 },
    mortality: [{ dayFrom: 1, dayTo: 1825, maxPct: 6 }], mortalityTotalPct: 6,
    notes,
  };
}

export const LARI         = makeOrnamental('lari',         'لاری',         'Lari',         ['ornamental', 'breeder'], 'ornamental', 4200, 3100, 110, 56, 'الگوی پایه (قابل ویرایش) — نژاد اصیل سنگین‌وزن و قدبلند ایرانی');
export const BRAHMA       = makeOrnamental('brahma',       'برهما',        'Brahma',       ['ornamental'], 'ornamental', 4800, 3600, 140, 58, 'الگوی پایه (قابل ویرایش) — نژاد زینتی غول‌پیکر پرپا');
export const COCHIN       = makeOrnamental('cochin',       'کوشین',        'Cochin',       ['ornamental'], 'ornamental', 4500, 3400, 130, 55, 'الگوی پایه (قابل ویرایش) — نژاد زینتی با پرهای حجیم و پف‌دار');
export const AUSTRALORP   = makeOrnamental('australorp',   'استرالورپ',    'Australorp',   ['ornamental', 'dual', 'layer'], 'ornamental', 3600, 2700, 240, 60, 'الگوی پایه (قابل ویرایش) — دومنظوره سنگین و تخم‌گذار پربازده');
export const ORPINGTON    = makeOrnamental('orpington',    'اورپینگتون',   'Orpington',    ['ornamental', 'dual'], 'ornamental', 4100, 3200, 180, 58, 'الگوی پایه (قابل ویرایش) — دومنظوره سنگین‌وزن و زینتی');
export const SULTAN       = makeOrnamental('sultan',       'سلطان',        'Sultan',       ['ornamental'], 'ornamental', 2400, 1800, 100, 48, 'الگوی پایه (قابل ویرایش) — نژاد زینتی کاکل‌دار و پرپا');
export const SILKIE       = makeOrnamental('silkie',       'ابریشمی',      'Silkie',       ['ornamental'], 'ornamental', 1400, 1100, 110, 42, 'الگوی پایه (قابل ویرایش) — نژاد زینتی با پرهای ابریشمی و پوست تیره');
export const POLISH       = makeOrnamental('polish',       'لهستانی',      'Polish',       ['ornamental'], 'ornamental', 2300, 1800, 140, 48, 'الگوی پایه (قابل ویرایش) — نژاد زینتی با کاکل بزرگ');
export const MINIATURE    = makeOrnamental('miniature',    'مینیاتوری',    'Sebright',     ['ornamental'], 'ornamental', 750,  620,  100, 35, 'الگوی پایه (قابل ویرایش) — نژاد زینتی مینیاتوری جثه کوچک');
export const AYAM_CEMANI  = makeOrnamental('ayam-cemani',  'آیام سمانی',   'Ayam Cemani',  ['ornamental'], 'ornamental', 2300, 1700, 100, 46, 'الگوی پایه (قابل ویرایش) — نژاد تمام‌مشکی خاص');
export const PHOENIX      = makeOrnamental('phoenix',      'فونیکس',       'Phoenix',      ['ornamental'], 'ornamental', 2200, 1700, 120, 46, 'الگوی پایه (قابل ویرایش) — نژاد زینتی دم‌بلند');
