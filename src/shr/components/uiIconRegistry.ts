import { getSmartFeedIcon, type AppIconKey } from '../icons/AppIcons';

/** کلیدهای خام مرجع — هرگونه تغییر نام کلید در آینده فقط اینجا اصلاح می‌شود */
export const UI_ICON_MAP = {
  folder: 'folder' as AppIconKey,
  folderOpen: 'folder_open' as AppIconKey,
  storageDisk: 'storage_disk' as AppIconKey,
  attachment: 'attachment' as AppIconKey,
  archiveBox: 'archive_box' as AppIconKey,
  dailyLog: 'daily_log' as AppIconKey,
  compare: 'compare_scale' as AppIconKey,
  climate: 'climate' as AppIconKey,
  alertBell: 'alert_bell' as AppIconKey,
  alertCritical: 'alert_critical' as AppIconKey,
  alertImportant: 'alert_important' as AppIconKey,
  alertInfo: 'alert_info' as AppIconKey,
  humidity: 'humidity' as AppIconKey,
  behavior: 'behavior' as AppIconKey,
  profitTrend: 'profit_trend' as AppIconKey,
  period1d: 'cal_1' as AppIconKey,
  period3d: 'cal_3' as AppIconKey,
  period5d: 'cal_5' as AppIconKey,
  period7d: 'cal_7' as AppIconKey,
  period15d: 'cal_15' as AppIconKey,
  period30d: 'cal_30' as AppIconKey,
  period60d: 'cal_60' as AppIconKey,
  period90d: 'cal_90' as AppIconKey,
  period3m: 'cal_3m' as AppIconKey,
  period6m: 'cal_6m' as AppIconKey,
  exportReport: 'export_report' as AppIconKey,
  exportExcel: 'excel_export' as AppIconKey,
  stats: 'stats' as AppIconKey,
  target: 'target' as AppIconKey,
  trophy: 'trophy' as AppIconKey,
  cash: 'cash' as AppIconKey,
  invoice: 'invoice' as AppIconKey,
  egg: 'egg' as AppIconKey,
  fertileEgg: 'fertile_egg' as AppIconKey,
  hatch: 'hatch' as AppIconKey,
  chick: 'chick' as AppIconKey,
  chicken: 'chicken' as AppIconKey,
  feed: 'feed' as AppIconKey,
  meds: 'meds' as AppIconKey,
  herbal: 'herbal' as AppIconKey,
  equipment: 'equipment' as AppIconKey,
  flock: 'flock' as AppIconKey,
  mortality: 'mortality' as AppIconKey,
  vaccine: 'vaccine' as AppIconKey,
  inventory: 'inventory' as AppIconKey,
  hall: 'hall' as AppIconKey,
  handTools: 'hand_tools' as AppIconKey,
  other: 'other' as AppIconKey,
  manure: 'manure' as AppIconKey,
  note: 'invoice' as AppIconKey,
  sorghum: 'sorghum' as AppIconKey,
  rye: 'rye' as AppIconKey,
  oats: 'oats' as AppIconKey,
  millet: 'millet' as AppIconKey,
  riceGrain: 'rice_grain' as AppIconKey,
  ddgs: 'ddgs' as AppIconKey,
  cottonseedMeal: 'cottonseed_meal' as AppIconKey,
  legumes: 'legumes' as AppIconKey,
  flaxseed: 'flaxseed' as AppIconKey,
  meatBoneMeal: 'meat_bone_meal' as AppIconKey,
  multivitamin: 'multivitamin' as AppIconKey,
  enzymeProbiotic: 'enzyme_probiotic' as AppIconKey,
  phosphorusCalcium: 'phosphorus_calcium' as AppIconKey,
  traceMinerals: 'trace_minerals' as AppIconKey,
  concentrate: 'concentrate' as AppIconKey,
  herbalDistillate: 'herbal_distillate' as AppIconKey,
  herbalOil: 'herbal_oil' as AppIconKey,
  herbalPowder: 'herbal_powder' as AppIconKey,
  herbalExtract: 'herbal_extract' as AppIconKey,
  chickGuard: 'chick_guard' as AppIconKey,
  alarmSystem: 'alarm_system' as AppIconKey,
  eggNest: 'egg_nest' as AppIconKey,
  manureBelt: 'manure_belt' as AppIconKey,
  transportCrate: 'transport_crate' as AppIconKey,
} as const;

export type UiIconCategory =
  | 'compare'
  | 'alert'
  | 'profit'
  | 'period'
  | 'export'
  | 'invoice'
  | 'event'
  | 'inventory'
  | 'analytics'
  | 'finance'
  | 'production'
  | 'contact';

/** آیکون پیش‌فرض هر دسته برای حالتی که زیردسته وجود ندارد یا مشخص نشده است */
const CATEGORY_DEFAULT_ICON: Record<UiIconCategory, AppIconKey> = {
  compare: UI_ICON_MAP.compare,
  alert: UI_ICON_MAP.alertBell,
  profit: UI_ICON_MAP.profitTrend,
  period: UI_ICON_MAP.period6m,
  export: UI_ICON_MAP.exportReport,
  invoice: UI_ICON_MAP.cash,
  event: UI_ICON_MAP.stats,
  inventory: UI_ICON_MAP.inventory,
  analytics: UI_ICON_MAP.stats,
  finance: UI_ICON_MAP.cash,
  production: UI_ICON_MAP.egg,
  contact: UI_ICON_MAP.flock,
};

/** نگاشت زیردسته‌ها به کلیدهای آیکون در هر دسته */
const SUBTYPE_ICON_MAP: Record<UiIconCategory, Record<string, AppIconKey>> = {
  alert: {
    bell: UI_ICON_MAP.alertBell,
    critical: UI_ICON_MAP.alertCritical,
    important: UI_ICON_MAP.alertImportant,
    info: UI_ICON_MAP.alertInfo,
    stock: UI_ICON_MAP.inventory,
    vaccine: UI_ICON_MAP.meds,
    payment: UI_ICON_MAP.cash,
    temp: UI_ICON_MAP.climate,
    humidity: UI_ICON_MAP.humidity,
    ventilation: 'ventilation' as AppIconKey,
    litter: 'litter' as AppIconKey,
    behavior: UI_ICON_MAP.behavior,
    water: 'water' as AppIconKey,
    feed: 'feed' as AppIconKey,
    mortality: UI_ICON_MAP.mortality,
    reproduction: 'egg' as AppIconKey,
    other: UI_ICON_MAP.alertInfo,
  },
  compare: {
    guide: UI_ICON_MAP.compare,
    flocks: UI_ICON_MAP.compare,
    groups: UI_ICON_MAP.compare,
    egg_feed: UI_ICON_MAP.compare,
    egg_rate: UI_ICON_MAP.compare,
    mortality: UI_ICON_MAP.mortality,
    hen_day: UI_ICON_MAP.compare,
    fcr: UI_ICON_MAP.compare,
  },
  profit: {
    trend: UI_ICON_MAP.profitTrend,
    timeline: UI_ICON_MAP.profitTrend,
  },
  period: {
    '1d': UI_ICON_MAP.period1d,
  '3d': UI_ICON_MAP.period3d,
  '5d': UI_ICON_MAP.period5d,
  '7d': UI_ICON_MAP.period7d,
  '15d': UI_ICON_MAP.period15d,
  '30d': UI_ICON_MAP.period30d,
  '60d': UI_ICON_MAP.period60d,
  '90d': UI_ICON_MAP.period90d,
    '3m': UI_ICON_MAP.period3m,
    '6m': UI_ICON_MAP.period6m,
  },
  export: {
    excel: UI_ICON_MAP.exportExcel,
    xlsx: UI_ICON_MAP.exportExcel,
    csv: UI_ICON_MAP.exportReport,
    pdf: UI_ICON_MAP.exportReport,
    report: UI_ICON_MAP.exportReport,
  },
  invoice: {
    egg: UI_ICON_MAP.egg,
    fertile_egg: UI_ICON_MAP.fertileEgg,
    chick: UI_ICON_MAP.chick,
    adult: UI_ICON_MAP.chicken,
    feed: UI_ICON_MAP.feed,
    medicine: UI_ICON_MAP.meds,
    herbal: UI_ICON_MAP.herbal,
    equipment: UI_ICON_MAP.equipment,
    manure: UI_ICON_MAP.manure,
    broken: 'broken_egg' as AppIconKey,
    other: UI_ICON_MAP.other,
  },
  event: {
    vaccine: UI_ICON_MAP.vaccine,
    herbal: UI_ICON_MAP.herbal,
    hatch: UI_ICON_MAP.hatch,
    payment: UI_ICON_MAP.cash,
  },
  inventory: {
    default: UI_ICON_MAP.inventory,
    sorghum: UI_ICON_MAP.sorghum,
    rye: UI_ICON_MAP.rye,
    oats: UI_ICON_MAP.oats,
    millet: UI_ICON_MAP.millet,
    rice_grain: UI_ICON_MAP.riceGrain,
    ddgs: UI_ICON_MAP.ddgs,
    cottonseed_meal: UI_ICON_MAP.cottonseedMeal,
    legumes: UI_ICON_MAP.legumes,
    flaxseed: UI_ICON_MAP.flaxseed,
    meat_bone_meal: UI_ICON_MAP.meatBoneMeal,
    multivitamin: UI_ICON_MAP.multivitamin,
    enzyme_probiotic: UI_ICON_MAP.enzymeProbiotic,
    phosphorus_calcium: UI_ICON_MAP.phosphorusCalcium,
    trace_minerals: UI_ICON_MAP.traceMinerals,
    concentrate: UI_ICON_MAP.concentrate,
    herbal_distillate: UI_ICON_MAP.herbalDistillate,
    herbal_oil: UI_ICON_MAP.herbalOil,
    herbal_powder: UI_ICON_MAP.herbalPowder,
    herbal_extract: UI_ICON_MAP.herbalExtract,
    chick_guard: UI_ICON_MAP.chickGuard,
    alarm_system: UI_ICON_MAP.alarmSystem,
    egg_nest: UI_ICON_MAP.eggNest,
    manure_belt: UI_ICON_MAP.manureBelt,
    transport_crate: UI_ICON_MAP.transportCrate,
  },
  analytics: {
    pareto: 'mortality' as AppIconKey,
    share: UI_ICON_MAP.target,
    egg_feed: 'feed' as AppIconKey,
    hen_day: 'egg' as AppIconKey,
    best_month: UI_ICON_MAP.trophy,
  },
  finance: {
    receivable: UI_ICON_MAP.cash,
    payable: UI_ICON_MAP.invoice,
    cashflow: UI_ICON_MAP.cash,
    sales_vs_purchase: UI_ICON_MAP.cash,
    sales: UI_ICON_MAP.cash,
    purchases: 'purchase' as AppIconKey,
  },
  production: {
    egg: UI_ICON_MAP.egg,
    mortality: UI_ICON_MAP.mortality,
    flock: UI_ICON_MAP.flock,
  },
  contact: {
    info: UI_ICON_MAP.flock,
    address: UI_ICON_MAP.hall,
    customer: UI_ICON_MAP.cash,
    vendor: UI_ICON_MAP.inventory,
    worker: UI_ICON_MAP.handTools,
    note: UI_ICON_MAP.note,
  },
};

/**
 * حل کلید آیکون به صورت سلسله‌مراتبی:
 * ۱) تطبیق category + subType
 * ۲) بازگشت به پیش‌فرض category در صورت نبود یا ناشناس بودن subType
 */

export function resolveCategoryIconKey(category: UiIconCategory, subType?: string): AppIconKey {
  const defaultKey = CATEGORY_DEFAULT_ICON[category];
  if (!subType) return defaultKey;

  const categorySubtypes = SUBTYPE_ICON_MAP[category];
  return categorySubtypes[subType] ?? defaultKey;
}

/** تشخیص هوشمند آیکون هشدار: اولویت با قلم/خوراک موجود در عنوان یا متن، در غیر این صورت دسته‌بندی هشدار */
export function resolveAlertIconKey(alert: {
  title?: string;
  message?: string;
  category?: string;
  level?: string;
}): AppIconKey {
  const fromTitle = getSmartFeedIcon(alert.title, 'unknown');
  if (fromTitle !== 'unknown') return fromTitle;
  const fromMsg = getSmartFeedIcon(alert.message, 'unknown');
  if (fromMsg !== 'unknown') return fromMsg;
  return resolveCategoryIconKey('alert', alert.category || alert.level);
}
