import type { BirdStandard, EnvRange, EquipmentRatios, IncubationStandard, LitterStandard } from '../types';

const GOOSE_ENV: EnvRange[] = [
  { dayFrom: 1,  dayTo: 7,    temp: { min: 28, max: 32, target: 30 }, humidity: { min: 60, max: 70, target: 65 }, light: { hours: 22, lux: 25 } },
  { dayFrom: 8,  dayTo: 21,   temp: { min: 21, max: 25, target: 23 }, humidity: { min: 55, max: 65, target: 60 }, light: { hours: 18, lux: 15 } },
  { dayFrom: 22, dayTo: 1825, temp: { min: 14, max: 22, target: 18 }, humidity: { min: 55, max: 70, target: 62 }, light: { hours: 15, lux: 15 } },
];

const GOOSE_INC: IncubationStandard = { totalDays: 30, lockdownDay: 27, setterTemp: 37.5, setterHumidity: 60, hatcherTemp: 37.0, hatcherHumidity: 78, weightLossMinPct: 12, weightLossMaxPct: 14 };

const GOOSE_EQ: EquipmentRatios = {
  feeder: { chainCmPerBird: 15, panBirdsPerUnit: 30, tubeCmPerBird: 12, manualCmPerBird: 15, bucketBirdsPerUnit: 30, chickFeederBirdsPerUnit: 40, chickTrayBirdsPerUnit: 60 },
  drinker: { nippleBirdsPerUnit: 8, cupBirdsPerUnit: 10, troughCmPerBird: 5, manualCmPerBird: 4, fountainBirdsPerUnit: 35 },
  lampWattPerM2: 3, fanM3PerKg: 4.0,
};

const GOOSE_LITTER: LitterStandard = {
  recommended: ['straw', 'wood_shavings'],
  kgPerM2ByMaterial: { wood_shavings: 4.5, rice_hull: 4.5, straw: 7.0, sand: 25.0, sawdust: 5.0, peat: 6.0, paper_roll: 0.3, none: 0 },
  thicknessCm: 8, lifetimeDays: 70, replacementsPerCycle: 1,
};

function makeGoose(
  key: string, tier: 'official' | 'derived', nameFa: string, nameEn: string, category: 'industrial' | 'native' | 'fancy',
  purposes: any[], primary: any, maleW: number, femaleW: number, fcr: number, eggs: number, eggW: number, notes: string
): BirdStandard {
  const avgW = Math.round((maleW + femaleW) / 2);
  return {
    key, standardTier: tier, derivedFromKey: tier === 'derived' ? 'goose-linda' : undefined,
    source: 'استاندارد پرورش غاز و پرندگان آبزی', publishYear: 2024, region: 'iran',
    birdName: 'غاز', birdKind: 'goose', purposes, primaryPurpose: primary,
    nameFa, nameEn, category,
    capabilities: { hasFcr: category !== 'fancy', hasEggProduction: true, hasIncubation: true, hasCarcassYield: category === 'industrial' },
    biology: { sexualMaturityDay: 240, layingStartDay: 260, peakLayingDay: 300, endOfCycleDay: 70, cullDay: 70, incubationDays: 30, maleFemaleRatio: 4 },
    env: GOOSE_ENV,
    feed: [
      { dayFrom: 1,  dayTo: 21,   feedG: 80,  waterMl: 220, phaseName: 'استارتر غاز', proteinPct: 21.0, energyKcal: 2850 },
      { dayFrom: 22, dayTo: 70,   feedG: 260, waterMl: 650, phaseName: 'رشد غاز',    proteinPct: 16.5, energyKcal: 2900 },
      { dayFrom: 71, dayTo: 1825, feedG: 220, waterMl: 550, phaseName: 'نگهداری/تولید', proteinPct: 15.5, energyKcal: 2700 },
    ],
    growth: {
      weightByAge: [
        { dayFrom: 1,  dayTo: 28,   weightG: Math.round(avgW * 0.32), adgG: 65, fcr: 1.85, maleWeightG: Math.round(maleW * 0.33), femaleWeightG: Math.round(femaleW * 0.31) },
        { dayFrom: 29, dayTo: 56,   weightG: Math.round(avgW * 0.72), adgG: 90, fcr: 2.55, maleWeightG: Math.round(maleW * 0.73), femaleWeightG: Math.round(femaleW * 0.71) },
        { dayFrom: 57, dayTo: 9999, weightG: avgW,                    adgG: 55, fcr,       maleWeightG: maleW,                   femaleWeightG: femaleW },
      ],
      finalWeightG: avgW, finalMaleWeightG: maleW, finalFemaleWeightG: femaleW,
    },
    space: { densityMax: 3, feederSpaceCm: 15, drinkerSpaceCm: 5 },
    equipment: GOOSE_EQ, incubation: GOOSE_INC, litter: GOOSE_LITTER,
    production: { layingStartDay: 260, peakLayingPct: 55, eggsPerYear: eggs, eggWeightG: eggW, cycleDays: 365, fertilityPct: 84, hatchabilityPct: 75 },
    mortality: [{ dayFrom: 1, dayTo: 70, maxPct: 4.5 }], mortalityTotalPct: 4.5,
    notes,
  };
}

export const GOOSE_EMDEN      = makeGoose('goose-emden',      'official', 'امبدن',      'Embden Goose',     'industrial', ['broiler'], 'broiler', 10000, 8500, 2.85, 40, 170, 'استاندارد غاز سنگین‌وزن سفید امبدن (گوشتی)');
export const GOOSE_TOULOUSE   = makeGoose('goose-toulouse',   'official', 'تولوز',      'Toulouse Goose',   'industrial', ['broiler'], 'broiler', 11000, 9000, 2.95, 38, 175, 'استاندارد غاز بسیار سنگین خاکستری تولوز (گوشتی)');
export const GOOSE_LINDA      = makeGoose('goose-linda',      'official', 'لیندا',      'Linda Goose',      'industrial', ['dual', 'broiler', 'layer', 'breeder'], 'dual', 8500, 7200, 2.75, 65, 160, 'استاندارد غاز سفید لیندا — رشد سریع و تخم‌گذاری بالا (دومنظوره)');
export const GOOSE_UKRAINIAN  = makeGoose('goose-ukrainian',  'derived',  'اوکراینی',   'Ukrainian Goose',  'industrial', ['dual', 'broiler', 'layer', 'breeder'], 'dual', 6800, 5800, 2.90, 55, 155, 'الگوی پایه (قابل ویرایش) — غاز مقاوم اوکراینی (دومنظوره)');
export const GOOSE_NATIVE     = makeGoose('goose-native',     'derived',  'بومی',       'Native Goose',     'native',     ['dual', 'broiler', 'layer', 'breeder'], 'dual', 5500, 4600, 3.10, 45, 145, 'الگوی پایه (قابل ویرایش) — غاز بومی ایران (مقاوم به چرا و اقلیم)');
export const GOOSE_SEBASTOPOL = makeGoose('goose-sebastopol', 'derived',  'سباستوپول',  'Sebastopol Goose', 'fancy',      ['ornamental'], 'ornamental', 6000, 5200, 3.40, 32, 140, 'الگوی پایه (قابل ویرایش) — غاز زینتی سفید پرمجعد سباستوپول');
export const GOOSE_CANADA     = makeGoose('goose-canada',     'derived',  'کانادایی',   'Canada Goose',     'fancy',      ['ornamental'], 'ornamental', 5200, 4400, 3.30, 12, 135, 'الگوی پایه (قابل ویرایش) — غاز زینتی کانادایی');
export const GOOSE_EGYPTIAN   = makeGoose('goose-egyptian',   'derived',  'مصری',       'Egyptian Goose',   'fancy',      ['ornamental'], 'ornamental', 2400, 2000, 3.20, 16, 95,  'الگوی پایه (قابل ویرایش) — غاز زینتی مصری');
