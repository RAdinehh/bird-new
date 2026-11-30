import type { BirdStandard, EnvRange, EquipmentRatios, IncubationStandard, LitterStandard } from '../types';

const PIGEON_ENV: EnvRange[] = [
  { dayFrom: 1,  dayTo: 28,   temp: { min: 22, max: 28, target: 25 }, humidity: { min: 50, max: 65, target: 58 }, light: { hours: 14, lux: 20 } },
  { dayFrom: 29, dayTo: 1825, temp: { min: 14, max: 26, target: 20 }, humidity: { min: 45, max: 65, target: 55 }, light: { hours: 14, lux: 20 } },
];

const PIGEON_INC: IncubationStandard = { totalDays: 18, lockdownDay: 15, setterTemp: 37.5, setterHumidity: 55, hatcherTemp: 37.2, hatcherHumidity: 68 };

const PIGEON_EQ: EquipmentRatios = {
  feeder: { chainCmPerBird: null, panBirdsPerUnit: 20, tubeCmPerBird: 4, manualCmPerBird: 5, bucketBirdsPerUnit: 20 },
  drinker: { nippleBirdsPerUnit: 12, cupBirdsPerUnit: 15, troughCmPerBird: 2, manualCmPerBird: 2, fountainBirdsPerUnit: 20 },
  lampWattPerM2: 3, fanM3PerKg: 3.5,
};

const PIGEON_LITTER: LitterStandard = {
  recommended: ['sand', 'wood_shavings'],
  kgPerM2ByMaterial: { wood_shavings: 2.0, rice_hull: 2.0, straw: 3.0, sand: 15.0, sawdust: 2.0, peat: 2.0, paper_roll: 0.3, none: 0 },
  thicknessCm: 2, lifetimeDays: 30, replacementsPerCycle: 1,
};

function makePigeon(
  key: string, tier: 'official' | 'derived', nameFa: string, nameEn: string,
  purposes: any[], primary: any, adultW: number, squabW28d: number, hasFcr: boolean, notes: string
): BirdStandard {
  return {
    key, standardTier: tier, derivedFromKey: tier === 'derived' ? 'pigeon-texan' : undefined,
    source: 'استاندارد پرورش کبوتر (گوشتی، مسافتی، پرشی و زینتی)', publishYear: 2024, region: 'iran',
    birdName: 'کبوتر', birdKind: 'pigeon', purposes, primaryPurpose: primary,
    nameFa, nameEn, category: primary === 'broiler' ? 'industrial' : 'fancy',
    capabilities: { hasFcr, hasEggProduction: true, hasIncubation: true, hasCarcassYield: primary === 'broiler', hasFlightMetrics: primary === 'racing' || primary === 'high_flying' },
    biology: { sexualMaturityDay: 165, layingStartDay: 180, peakLayingDay: 240, endOfCycleDay: 1825, cullDay: 2190, incubationDays: 18, maleFemaleRatio: 1 },
    env: PIGEON_ENV,
    feed: [
      { dayFrom: 1,  dayTo: 28,   feedG: 35, waterMl: 65, phaseName: 'تغذیه جوجه (چینه‌دان)', proteinPct: 18.0, energyKcal: 2900 },
      { dayFrom: 29, dayTo: 1825, feedG: 45, waterMl: 80, phaseName: 'دان مخلوط بالغین',      proteinPct: 15.0, energyKcal: 2850 },
    ],
    growth: {
      weightByAge: [
        { dayFrom: 1,  dayTo: 14,   weightG: Math.round(squabW28d * 0.55), adgG: Math.round((squabW28d * 0.52) / 14), fcr: 2.2 },
        { dayFrom: 15, dayTo: 28,   weightG: squabW28d,                    adgG: Math.round((squabW28d * 0.45) / 14), fcr: 2.8 },
        { dayFrom: 29, dayTo: 1825, weightG: adultW,                       adgG: 1,                                   fcr: 3.6 },
      ],
      finalWeightG: adultW,
    },
    space: { densityMax: 4, feederSpaceCm: 5, drinkerSpaceCm: 2 },
    equipment: PIGEON_EQ, incubation: PIGEON_INC, litter: PIGEON_LITTER,
    production: { layingStartDay: 180, peakLayingPct: 65, eggsPerYear: 16, eggWeightG: 20, cycleDays: 365, fertilityPct: 88, hatchabilityPct: 82 },
    mortality: [{ dayFrom: 1, dayTo: 1825, maxPct: 5 }], mortalityTotalPct: 5,
    notes,
  };
}

// گوشتی
export const PIGEON_TEXAN        = makePigeon('pigeon-texan',        'official', 'تکسن',         'Texan Pioneer', ['broiler', 'breeder'], 'broiler', 850,  620, true,  'استاندارد کبوتر گوشتی تکسن — تولید جوجه سریع‌الرشد ۲۸ روزه و قابلیت تشخیص جنسیت از رنگ');
export const PIGEON_KING         = makePigeon('pigeon-king',         'official', 'کینگ',         'White King',    ['broiler', 'breeder'], 'broiler', 950,  680, true,  'استاندارد کبوتر گوشتی کینگ — جثه سنگین و سینه پهن');
export const PIGEON_MONDAIN      = makePigeon('pigeon-mondain',      'derived',  'مونداین',      'French Mondain',['broiler', 'breeder'], 'broiler', 1050, 720, true,  'الگوی پایه (قابل ویرایش) — کبوتر گوشتی سنگین‌وزن مونداین');
export const PIGEON_GIANT_HOMER  = makePigeon('pigeon-giant-homer',  'derived',  'هومر غول‌پیکر', 'Giant Homer',   ['broiler', 'breeder'], 'broiler', 880,  630, true,  'الگوی پایه (قابل ویرایش) — کبوتر گوشتی هومر غول‌پیکر');
export const PIGEON_STRASSER     = makePigeon('pigeon-strasser',     'derived',  'استرایزر',     'Strasser',      ['broiler', 'ornamental', 'dual'], 'broiler', 920, 650, true, 'الگوی پایه (قابل ویرایش) — کبوتر دومنظوره گوشتی و زینتی استرایزر');

// مسافتی
export const PIGEON_HOMING       = makePigeon('pigeon-homing',       'derived',  'پلاکی',        'Racing Homer',  ['racing'], 'racing', 460, 380, false, 'الگوی پایه (قابل ویرایش) — کبوتر مسافتی پلاکی');
export const PIGEON_JAN_AARDEN   = makePigeon('pigeon-jan-aarden',   'derived',  'جان اردن',     'Jan Aarden',    ['racing'], 'racing', 450, 370, false, 'الگوی پایه (قابل ویرایش) — کبوتر مسافتی مسافت بلند جان اردن');
export const PIGEON_WANROY       = makePigeon('pigeon-wanroy',       'derived',  'وان روی',      'Van Wanroy',    ['racing'], 'racing', 455, 375, false, 'الگوی پایه (قابل ویرایش) — کبوتر مسافتی وان روی');
export const PIGEON_MULLER       = makePigeon('pigeon-muller',       'derived',  'مولر',         'Muller',        ['racing'], 'racing', 460, 380, false, 'الگوی پایه (قابل ویرایش) — کبوتر مسافتی مولر');

// پرشی
export const PIGEON_TEHRANI      = makePigeon('pigeon-tehrani',      'derived',  'تهرانی',       'Tehrani Highflyer',  ['high_flying'], 'high_flying', 360, 300, false, 'الگوی پایه (قابل ویرایش) — کبوتر پرشی اصیل تهرانی');
export const PIGEON_KASHANI      = makePigeon('pigeon-kashani',      'derived',  'کاشانی',       'Kashani Highflyer',  ['high_flying'], 'high_flying', 355, 295, false, 'الگوی پایه (قابل ویرایش) — کبوتر پرشی کاشانی');
export const PIGEON_QAZVINI      = makePigeon('pigeon-qazvini',      'derived',  'قزوینی',       'Qazvini Highflyer',  ['high_flying'], 'high_flying', 365, 305, false, 'الگوی پایه (قابل ویرایش) — کبوتر پرشی قزوینی');
export const PIGEON_SHEMIRANI    = makePigeon('pigeon-shemirani',    'derived',  'شمرونی',       'Shemirani Highflyer',['high_flying'], 'high_flying', 360, 300, false, 'الگوی پایه (قابل ویرایش) — کبوتر پرشی شمرونی');
export const PIGEON_NATIVE       = makePigeon('pigeon-native',       'derived',  'بومی',         'Native Pigeon',      ['high_flying', 'racing', 'dual'], 'high_flying', 370, 310, false, 'الگوی پایه (قابل ویرایش) — کبوتر بومی ایران');

// زینتی
export const PIGEON_TOUGHI       = makePigeon('pigeon-toughi',       'derived',  'طوقی',         'Toughi',        ['ornamental'], 'ornamental', 400, 330, false, 'الگوی پایه (قابل ویرایش) — کبوتر زینتی طوقی');
export const PIGEON_FANTAIL      = makePigeon('pigeon-fantail',      'derived',  'دم‌چتری',      'Fantail',       ['ornamental'], 'ornamental', 420, 340, false, 'الگوی پایه (قابل ویرایش) — کبوتر زینتی دم‌چتری');
export const PIGEON_BOKHARA      = makePigeon('pigeon-bokhara',      'derived',  'بخارا',        'Bokhara Trumpeter', ['ornamental'], 'ornamental', 520, 410, false, 'الگوی پایه (قابل ویرایش) — کبوتر زینتی بخارا');
export const PIGEON_YEKAT        = makePigeon('pigeon-yekat',        'derived',  'یه‌کت',        'Yekat',         ['ornamental'], 'ornamental', 390, 320, false, 'الگوی پایه (قابل ویرایش) — کبوتر زینتی یه‌کت');
export const PIGEON_SINEH        = makePigeon('pigeon-sineh',        'derived',  'سینه',         'Sineh',         ['ornamental'], 'ornamental', 400, 330, false, 'الگوی پایه (قابل ویرایش) — کبوتر زینتی سینه');
export const PIGEON_KALEDOMSABZ  = makePigeon('pigeon-kaledomsabz',  'derived',  'کله‌دم‌سبز',   'Kaledomsabz',   ['ornamental'], 'ornamental', 410, 335, false, 'الگوی پایه (قابل ویرایش) — کبوتر زینتی کله‌دم‌سبز');
export const PIGEON_CHAP         = makePigeon('pigeon-chap',         'derived',  'چپ',           'Chap',          ['ornamental'], 'ornamental', 400, 330, false, 'الگوی پایه (قابل ویرایش) — کبوتر زینتی چپ');
export const PIGEON_LAHORE       = makePigeon('pigeon-lahore',       'derived',  'لاهور',        'Lahore',        ['ornamental'], 'ornamental', 650, 490, false, 'الگوی پایه (قابل ویرایش) — کبوتر زینتی لاهور');
