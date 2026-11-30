import type { BirdPurpose, BirdStandard, EnvRange, EquipmentRatios, IncubationStandard, LitterStandard } from '../types';

const PIGEON_ENV: EnvRange[] = [
  { dayFrom: 1,  dayTo: 28,   temp: { min: 22, max: 28, target: 25 }, humidity: { min: 50, max: 65, target: 58 }, light: { hours: 14, lux: 20 } },
  { dayFrom: 29, dayTo: 1825, temp: { min: 14, max: 26, target: 20 }, humidity: { min: 45, max: 65, target: 55 }, light: { hours: 14, lux: 20 } },
];

const PIGEON_INC: IncubationStandard = {
  totalDays: 18,
  lockdownDay: 15,
  setterTemp: 37.5,
  setterHumidity: 55,
  hatcherTemp: 37.2,
  hatcherHumidity: 68,
};

const PIGEON_EQ: EquipmentRatios = {
  feeder: { chainCmPerBird: null, panBirdsPerUnit: 20, tubeCmPerBird: 4, manualCmPerBird: 5, bucketBirdsPerUnit: 20 },
  drinker: { nippleBirdsPerUnit: 12, cupBirdsPerUnit: 15, troughCmPerBird: 2, manualCmPerBird: 2, fountainBirdsPerUnit: 20 },
  lampWattPerM2: 3,
  fanM3PerKg: 3.5,
};

const PIGEON_LITTER: LitterStandard = {
  recommended: ['sand', 'wood_shavings'],
  kgPerM2ByMaterial: { wood_shavings: 2.0, rice_hull: 2.0, straw: 3.0, sand: 15.0, sawdust: 2.0, peat: 2.0, paper_roll: 0.3, none: 0 },
  thicknessCm: 2,
  lifetimeDays: 30,
  replacementsPerCycle: 1,
};

function makePigeon(
  key: string,
  tier: 'official' | 'derived',
  nameFa: string,
  nameEn: string,
  purposes: readonly BirdPurpose[],
  primary: BirdPurpose,
  adultW: number,
  squabW28d: number,
  hasFcr: boolean,
  notes: string,
): BirdStandard {
  return {
    key,
    standardTier: tier,
    derivedFromKey: tier === 'derived' ? 'pigeon-texan' : undefined,
    source: 'استاندارد پرورش کبوتر (گوشتی، مسافتی، پرشی و زینتی)',
    publishYear: 2024,
    region: 'iran',
    birdName: 'کبوتر',
    birdKind: 'pigeon',
    purposes: [...purposes],
    primaryPurpose: primary,
    nameFa,
    nameEn,
    category: primary === 'broiler' ? 'industrial' : 'fancy',
    capabilities: {
      hasFcr,
      hasEggProduction: true,
      hasIncubation: true,
      hasCarcassYield: primary === 'broiler' || purposes.includes('broiler'),
      hasFlightMetrics: primary === 'racing' || primary === 'high_flying',
    },
    biology: {
      sexualMaturityDay: 165,
      layingStartDay: 180,
      peakLayingDay: 240,
      endOfCycleDay: 1825,
      cullDay: 2190,
      incubationDays: 18,
      maleFemaleRatio: 1,
    },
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
    equipment: PIGEON_EQ,
    incubation: PIGEON_INC,
    litter: PIGEON_LITTER,
    production: {
      layingStartDay: 180,
      peakLayingPct: 65,
      eggsPerYear: 16,
      eggWeightG: 20,
      cycleDays: 365,
      fertilityPct: 88,
      hatchabilityPct: 82,
    },
    mortality: [{ dayFrom: 1, dayTo: 1825, maxPct: 5 }],
    mortalityTotalPct: 5,
    notes,
  };
}

// گوشتی و چندمنظوره
export const PIGEON_TEXAN       = makePigeon('pigeon-texan',       'official', 'تکسن',     'Texan Pioneer',  ['broiler', 'breeder', 'dual'],              'broiler', 850,  620, true,  'الگوی کبوتر گوشتی تکسن — برداشت متداول جوجه حدود ۲۸ روزگی با امکان نگهداری به عنوان مولد؛ FCR وابسته به روش محاسبه (جوجه یا کل لانه)');
export const PIGEON_KING        = makePigeon('pigeon-king',        'official', 'کینگ',     'White King',     ['broiler', 'breeder', 'dual'],              'broiler', 950,  680, true,  'الگوی کبوتر گوشتی کینگ — جثه سنگین، سینه پهن و قابلیت نگهداری به عنوان مولد؛ قابل تعدیل بر اساس جیره و مدیریت گله');
export const PIGEON_MONDAIN     = makePigeon('pigeon-mondain',     'derived',  'مونداین',  'French Mondain', ['broiler', 'breeder', 'ornamental', 'dual'], 'broiler', 1050, 720, true,  'الگوی قابل ویرایش کبوتر مونداین — امکان برداشت گوشتی یا تبدیل به مولد/جوجه‌گیر و عرضه زینتی؛ سن ۲۸ روز صرفاً شاخص مرجع است');
export const PIGEON_GIANT_HOMER = makePigeon('pigeon-giant-homer', 'derived',  'هامر',      'Giant Homer',    ['broiler', 'breeder', 'dual'],              'broiler', 880,  630, true,  'الگوی قابل ویرایش کبوتر هامر — مناسب کاربری گوشتی و مولد با قابلیت تنظیم داده‌ها متناسب با مزرعه');
export const PIGEON_STRASSER    = makePigeon('pigeon-strasser',    'derived',  'استرایزر', 'Strasser',       ['broiler', 'breeder', 'ornamental', 'dual'], 'broiler', 920,  650, true,  'الگوی قابل ویرایش کبوتر استرایزر — چندمنظوره (تولید جوجه/مولد، تخم/جوجه، فروش زینتی یا گوشتی بر اساس نیاز گله)');

// مسافتی
export const PIGEON_HOMING      = makePigeon('pigeon-homing',      'derived',  'پلاکی',     'Racing Homer',   ['racing', 'breeder'],                       'racing',  460,  380, false, 'الگوی پایه (قابل ویرایش) — کبوتر مسافتی پلاکی');
export const PIGEON_JAN_AARDEN  = makePigeon('pigeon-jan-aarden',  'derived',  'جان اردن', 'Jan Aarden',     ['racing', 'breeder'],                       'racing',  450,  370, false, 'الگوی پایه (قابل ویرایش) — کبوتر مسافتی مسافت بلند جان اردن');
export const PIGEON_WANROY      = makePigeon('pigeon-wanroy',      'derived',  'وان روی',  'Van Wanroy',     ['racing', 'breeder'],                       'racing',  455,  375, false, 'الگوی پایه (قابل ویرایش) — کبوتر مسافتی وان روی');
export const PIGEON_MULLER      = makePigeon('pigeon-muller',      'derived',  'مولر',     'Muller',         ['racing', 'breeder'],                       'racing',  460,  380, false, 'الگوی پایه (قابل ویرایش) — کبوتر مسافتی مولر');

// پرشی و بومی
export const PIGEON_TEHRANI     = makePigeon('pigeon-tehrani',     'derived',  'تهرانی',   'Tehrani Highflyer',['high_flying', 'breeder', 'dual'],          'high_flying', 360, 300, false, 'الگوی پایه (قابل ویرایش) — کبوتر پرشی اصیل تهرانی');
export const PIGEON_SHEMIRANI   = makePigeon('pigeon-shemirani',   'derived',  'شمرونی',   'Shemirani Highflyer',['high_flying', 'breeder', 'dual'],        'high_flying', 360, 300, false, 'الگوی پایه (قابل ویرایش) — کبوتر پرشی شمرونی');
export const PIGEON_NATIVE      = makePigeon('pigeon-native',      'derived',  'بومی',     'Native Pigeon',  ['high_flying', 'racing', 'breeder', 'dual'], 'high_flying', 370, 310, false, 'الگوی پایه (قابل ویرایش) — کبوتر بومی ایران با قابلیت بهره‌برداری چندمنظوره');

// زینتی
export const PIGEON_TOUGHI      = makePigeon('pigeon-toughi',      'derived',  'طوقی',     'Toughi',         ['ornamental', 'breeder'],                   'ornamental', 400, 330, false, 'الگوی پایه (قابل ویرایش) — کبوتر زینتی طوقی');
export const PIGEON_FANTAIL     = makePigeon('pigeon-fantail',     'derived',  'دم‌چتری',  'Fantail',        ['ornamental', 'breeder'],                   'ornamental', 420, 340, false, 'الگوی پایه (قابل ویرایش) — کبوتر زینتی دم‌چتری');
export const PIGEON_YEKAT       = makePigeon('pigeon-yekat',       'derived',  'یه‌کت',    'Yekat',          ['ornamental', 'breeder'],                   'ornamental', 390, 320, false, 'الگوی پایه (قابل ویرایش) — کبوتر زینتی یه‌کت');
export const PIGEON_KALEDOMSABZ = makePigeon('pigeon-kaledomsabz', 'derived',  'کله‌دم‌سبز','Kaledomsabz',    ['ornamental', 'breeder'],                   'ornamental', 410, 335, false, 'الگوی پایه (قابل ویرایش) — کبوتر زینتی کله‌دم‌سبز');
