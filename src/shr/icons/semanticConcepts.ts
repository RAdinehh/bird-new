import { resolveDomainTermIcon } from './domainTermIcons';
import { DISAMBIGUATION_GROUPS } from './canonicalDisambiguation';
export { DISAMBIGUATION_GROUPS };
import { isValidIconKey, normalizeIconKey } from './AppIcons';
import { lookupByTerm } from '../domain/dictionary';
/**
 * semanticConcepts.ts — لایه مفهوم مرکزی و یکپارچه‌سازی اصطلاحات دامنه
 *
 * اصول معماری:
 * - منبع حقیقت واحد برای مفاهیم دامنه، اصطلاحات استاندارد و کلیدهای آیکون
 * - پشتیبانی از کلیدهای قدیمی، مترادف‌ها و سناریوهای نامتعارف (null/undefined/خالی/ناشناخته)
 * - حفظ جملات پویای قالب‌دار (${...}) با تغذیه اصطلاحات یکپارچه از مرجع واحد
 */

export interface SemanticConcept {
  id: string;
  iconKey: string;
  canonicalTerm: string;
  keywords: readonly string[];
  aliases: readonly string[];
}

export const CANONICAL_TERMS = {
  equipment: 'تجهیزات',
  equipmentItem: 'تجهیز',
  feeder: 'دانخوری',
  drinker: 'آبخوری',
  feedAndNutrition: 'دان و خوراک',
  tableEgg: 'تخم خوراکی',
  calcium: 'کلسیم',
  trade: 'معامله',
  trades: 'معاملات',
  growthStages: 'مراحل رشد و سن',
  flock: 'گله',
  hall: 'سالن',
  egg: 'تخم',
  inventory: 'انبار',
  mortality: 'تلفات',
  settings: 'تنظیمات',
} as const;

export const SEMANTIC_CONCEPTS: readonly SemanticConcept[] = [
  {
    id: 'hall_gases',
    iconKey: 'gas_ammonia',
    canonicalTerm: 'گازها و کیفیت هوا',
    keywords: [
      'آمونیاک', 'دی‌اکسید کربن', 'دی اکسید کربن', 'مونوکسید کربن', 'اکسیژن', 'سولفید هیدروژن',
      'فشار استاتیک', 'سرعت باد', 'گرد و غبار', 'کیفیت هوا', 'گاز', 'nh3', 'co2', 'o2', 'h2s',
    ],
    aliases: ['gas_ammonia', 'gas_co2', 'gas_co', 'gas_oxygen', 'gas_h2s', 'static_pressure', 'air_speed', 'dust_level'],
  },
  {
    id: 'bird_flock',
    iconKey: 'flock',
    canonicalTerm: CANONICAL_TERMS.flock,
    keywords: [
      'گله', 'پرنده', 'نژاد', 'مرغ', 'خروس', 'جوجه', 'جوجه یک‌روزه', 'پرنده بالغ',
      'تخم‌گذار', 'گوشتی', 'مادر', 'بومی', 'صنعتی', 'تزئینی', 'بلدرچین', 'بوقلمون',
      'اردک', 'غاز', 'قوغاز', 'کبوتر', 'مرندی', 'جنسیت', 'نر', 'ماده',
    ],
    aliases: ['chicken', 'quail', 'duck', 'turkey', 'goose', 'swan_goose', 'pigeon', 'flock', 'sex_male', 'sex_female', 'sex_mixed'],
  },
  {
    id: 'growth_stages',
    iconKey: 'hatch',
    canonicalTerm: CANONICAL_TERMS.growthStages,
    keywords: [
      'مراحل رشد', 'مرحله رشد', 'استقرار', 'رشد', 'بلوغ', 'سن', 'دوره پرورش',
      'نیمچه', 'نیمچه پیش', 'پولت', 'گروئر', 'استارتر', 'پیش‌تخم', 'پایانی',
    ],
    aliases: ['growth'],
  },
  {
    id: 'hall_environment',
    iconKey: 'hall',
    canonicalTerm: CANONICAL_TERMS.hall,
    keywords: [
      'سالن', 'سالن‌ها', 'بخش', 'مرغداری', 'ظرفیت', 'تراکم', 'دما', 'رطوبت',
      'بستر', 'فضا', 'مساحت', 'طول', 'عرض', 'ارتفاع', 'تهویه', 'گرمایش', 'سرمایش', 'روشنایی',
    ],
    aliases: [
      'zone', 'climate', 'humidity', 'ventilation', 'heating', 'cooling',
      'lighting', 'litter', 'litter_sawdust', 'cage',
    ],
  },
  {
    id: 'equipment_core',
    iconKey: 'equipment',
    canonicalTerm: CANONICAL_TERMS.equipment,
    keywords: [
      'تجهیزات', 'تجهیز', 'دانخوری', 'آبخوری', 'فن', 'لامپ', 'ژنراتور', 'اسپرینکلر',
      'گارانتی', 'سرویس', 'تعمیرات', 'بشقابی', 'زنجیری', 'لوله‌ای', 'سطلی', 'دستی',
      'نیپل', 'کاپ', 'ناودانی', 'آشامیدنی', 'فیلتر آب',
    ],
    aliases: [
      'gear_config', 'hand_tools', 'feeder', 'feeder_chain', 'feeder_tube',
      'feeder_bucket', 'feeder_tray', 'feeder_manual', 'drinker', 'nipple',
      'drinker_fountain', 'drinker_trough', 'drinker_cup', 'drinker_hanging',
      'drinker_capsule', 'generator', 'sprayer', 'water_system', 'water_filter',
      'water_pipe', 'fan_tunnel', 'fan_ceiling', 'air_inlet', 'cooling_pad',
      'jet_heater', 'duct_heater', 'radiant_brooder', 'fogger', 'misting_system',
      'swamp_cooler', 'lamp_led', 'lamp_fluorescent', 'dimmer', 'litter_roll',
      'litter_rice_hull', 'litter_straw', 'litter_sand', 'litter_peat',
      'electrical_panel', 'cable', 'bird_scale', 'feed_scale', 'platform_scale',
      'pressure_washer', 'flame_gun', 'fire_extinguisher', 'smoke_detector',
      'emergency_light', 'first_aid', 'wheelbarrow', 'shovel', 'rake',
      'feed_scoop', 'broom', 'bucket', 'camera', 'chick_guard', 'alarm_system',
      'transport_crate', 'auxiliary', 'power',
    ],
  },
  {
    id: 'egg_incubation',
    iconKey: 'egg',
    canonicalTerm: CANONICAL_TERMS.egg,
    keywords: [
      'تخم', 'تخم‌گذاری', 'تخم خوراکی', 'تخم شکسته', 'شکسته', 'تخم نطفه‌دار',
      'جوجه‌کشی', 'دستگاه', 'هچر', 'ستر', 'کندلینگ', 'هچ', 'کود',
    ],
    aliases: [
      'fertile_egg', 'broken_egg', 'soft_egg', 'dirty_egg', 'rotten_egg',
      'incubator', 'candling', 'egg_tray', 'egg_nest', 'manure', 'manure_belt',
    ],
  },
  {
    id: 'feed_nutrition',
    iconKey: 'feed',
    canonicalTerm: CANONICAL_TERMS.feedAndNutrition,
    keywords: [
      'دان و خوراک', 'دان', 'خوراک', 'جیره', 'ذرت', 'کنجاله', 'کنجاله سویا',
      'سویا', 'گندم', 'کلسیم', 'فسفر', 'پروتئین', 'انرژی', 'لیزین', 'متیونین',
      'پری‌میکس', 'مکمل', 'پودر صدف', 'fcr', 'مصرف',
    ],
    aliases: [
      'calcium_bicarbonate', 'calcium_powder', 'oyster_shell', 'leaf',
      'corn', 'wheat', 'barley', 'bran', 'soybean_meal', 'canola_meal',
      'sunflower_meal', 'sesame_meal', 'fish_meal', 'alfalfa', 'oil',
      'premix', 'amino_acid', 'rock_salt', 'salt',
    ],
  },
  {
    id: 'health_mortality',
    iconKey: 'mortality',
    canonicalTerm: CANONICAL_TERMS.mortality,
    keywords: [
      'تلفات', 'دارو', 'داروی گیاهی', 'واکسن', 'تزریق', 'بیماری', 'درمان',
      'منع مصرف', 'بهداشت', 'ضدعفونی',
    ],
    aliases: [
      'meds', 'herbal', 'vaccine', 'syringe', 'vet_injection',
      'vet_topical', 'vet_eye_drop', 'vet_wing_web', 'vial', 'cause_disease',
    ],
  },
  {
    id: 'inventory_stock',
    iconKey: 'inventory',
    canonicalTerm: CANONICAL_TERMS.inventory,
    keywords: [
      'انبار', 'موجودی', 'کمبود', 'اتمام', 'انقضا', 'واحد', 'وزن', 'حجم',
      'لیتر', 'میلی‌لیتر', 'کیلوگرم', 'گرم', 'درصد', 'عدد', 'راس', 'کالا', 'آب',
    ],
    aliases: [
      'stock', 'stock_low', 'stock_empty', 'expired', 'expiring_soon',
      'weighing', 'scale', 'pcs', 'bag', 'profit_trend',
    ],
  },
  {
    id: 'finance_trade',
    iconKey: 'cash',
    canonicalTerm: CANONICAL_TERMS.trades,
    keywords: [
      'معاملات', 'معامله', 'مالی', 'فاکتور', 'خرید', 'فروش', 'مبلغ', 'قیمت',
      'چک', 'شماره چک', 'سرسید', 'سرسید چک',
      'تسویه', 'بدهی', 'طلب', 'بانک', 'پرداخت', 'تومان',
    ],
    aliases: [
      'invoice', 'bank', 'bank_check', 'payment_promise', 'dollar',
      'bank_melli', 'bank_mellat', 'bank_saderat', 'bank_tejarat', 'bank_sepah',
      'bank_keshavarzi', 'bank_maskan', 'bank_refah', 'bank_postbank',
      'bank_tosee', 'bank_sanatmadan', 'bank_tosee_coop', 'bank_markazi',
      'bank_pasargad', 'bank_saman', 'bank_parsian', 'bank_en', 'bank_ayande',
      'bank_sina', 'bank_day', 'bank_shahr', 'bank_sarmaye', 'bank_gardeshgari',
      'bank_iranzamin', 'bank_karafarin', 'bank_khavarmiane', 'bank_mehreiran',
      'bank_resalat', 'bank_mellal', 'bank_noor', 'bank_caspian', 'bank_ansar',
      'bank_hekmat', 'bank_ghavamin', 'bank_kosar', 'bank_mehreghtesad', 'bank_other',
    ],
  },
  {
    id: 'settings_core',
    iconKey: 'gear_config',
    canonicalTerm: CANONICAL_TERMS.settings,
    keywords: ['تنظیمات', 'استاندارد', 'پشتیبان', 'بازیابی', 'خروجی', 'ورودی', 'چاپ', 'سکوت', 'لاگ'],
    aliases: [
      'ui_feedback_mail', 'ui_update_sync', 'ui_terms_doc', 'ui_privacy_lock',
      'ui_numbers', 'ui_density_compact', 'ui_density_comfortable', 'interval_6h', 'interval_12h', 'interval_24h', 'interval_2d', 'ui_separator', 'sys_storage', 'storage_disk',
    ],
  },
  {
    id: 'config_tab',
    iconKey: 'config_sliders',
    canonicalTerm: 'پیکربندی',
    keywords: ['پیکربندی', 'تنظیم دقیق'],
    aliases: ['tab_config'],
  },
  {
    id: 'guide_book',
    iconKey: 'tab_guide',
    canonicalTerm: 'راهنما',
    keywords: ['راهنما', 'واژه‌نامه'],
    aliases: ['ui_guide_book', 'book_guide'],
  },
  {
    id: 'notifications_center',
    iconKey: 'alert_bell',
    canonicalTerm: 'اعلان و هشدار',
    keywords: ['اعلان', 'هشدار', 'یادآور'],
    aliases: [
      'bell_notify', 'alert_info', 'alert_important', 'alert_critical',
      'alert_warning', 'ui_reminder_bell', 'reminder',
    ],
  },
  {
    id: 'appearance_panel',
    iconKey: 'tab_appearance',
    canonicalTerm: 'ظاهر',
    keywords: ['تم', 'فونت', 'ظاهر'],
    aliases: ['display_palette', 'ui_typography', 'palette'],
  },
  {
    id: 'modules_nav',
    iconKey: 'ui_modules_grid',
    canonicalTerm: 'ماژول‌ها',
    keywords: ['ماژول', 'منو'],
    aliases: ['ui_modules_grid'],
  },
  {
    id: 'contacts_people',
    iconKey: 'contact_user',
    canonicalTerm: 'مخاطبین',
    keywords: ['مخاطب', 'مخاطبین', 'طرف حساب', 'مشتری', 'فروشنده', 'کارگر', 'مالک', 'مدیر'],
    aliases: ['contact_user', 'manager', 'labor', 'user_account'],
  },
  {
    id: 'documents_archive',
    iconKey: 'archive_box_amber',
    canonicalTerm: 'اسناد و آرشیو',
    keywords: ['سند', 'اسناد', 'آرشیو', 'فایل', 'پیوست', 'پوشه'],
    aliases: ['archive_box', 'archive_box_amber', 'folder', 'folder_open', 'attachment'],
  },
  {
    id: 'reports_analytics',
    iconKey: 'price_chart_trend',
    canonicalTerm: 'گزارش و تحلیل',
    keywords: ['گزارش', 'تحلیل', 'آمار', 'نمودار', 'شاخص', 'هدف'],
    aliases: ['stats', 'export_report', 'flock_summary_chart', 'price_chart_trend', 'target'],
  },
  {
    id: 'biosecurity_safety',
    iconKey: 'biohazard_disinfect',
    canonicalTerm: 'امنیت زیستی و ایمنی',
    keywords: ['امنیت زیستی', 'ایمنی', 'ضدعفونی', 'پاکسازی', 'قرنطینه'],
    aliases: ['biosecurity', 'biohazard_disinfect', 'cleaning', 'safety'],
  },
  {
    id: 'water_utilities',
    iconKey: 'water',
    canonicalTerm: 'آب و انرژی',
    keywords: ['آب', 'مصرف آب', 'برق', 'سوخت', 'انرژی'],
    aliases: ['water', 'utilities', 'fuel'],
  },
  {
    id: 'time_calendar',
    iconKey: 'cal_today',
    canonicalTerm: 'زمان',
    keywords: ['تقویم', 'امروز', 'تاریخ', 'زمان', 'ساعت', 'دوره', 'روزانه'],
    aliases: [
      'cal_today', 'cal_7', 'cal_30', 'cal_90', 'cal_all',
      'clock', 'daily', 'daily_log',
    ],
  },
] as const;

const TERM_REPLACEMENTS: readonly [string, string][] = [
  ['تخم خوراکی', CANONICAL_TERMS.tableEgg],
];

const ALIAS_TO_ICON_KEY = new Map<string, string>();
for (const concept of SEMANTIC_CONCEPTS) {
  ALIAS_TO_ICON_KEY.set(concept.id.toLowerCase(), concept.iconKey);
  ALIAS_TO_ICON_KEY.set(concept.iconKey.toLowerCase(), concept.iconKey);
  for (const alias of concept.aliases) {
    const k = alias.toLowerCase();
    if (!ALIAS_TO_ICON_KEY.has(k)) {
      ALIAS_TO_ICON_KEY.set(k, concept.iconKey);
    }
  }
}

export function canonicalizeTerm(text?: string | null): string {
  if (!text) return '';
  let out = text.trim();
  for (const [from, to] of TERM_REPLACEMENTS) {
    if (out.includes(from)) {
      out = out.split(from).join(to);
    }
  }
  return out;
}


export const EXTRA_ICON_MAP: Record<string, string> = {
  '🔍': 'ui_search',
  '🔒': 'ui_privacy_lock',
  '🔐': 'ui_privacy_lock',
  '🔑': 'ui_key',
  '🔁': 'ui_update_sync',
  '💼': 'ui_briefcase',
  '👋': 'ui_wave',
  '✨': 'ui_sparkles',
  '📄': 'ui_terms_doc',
  '🧬': 'breed',
  '🌾': 'grain',
  '🏭': 'hall',
  '🦚': 'chicken',
  '🐔': 'chicken',
  '🐓': 'chicken',
  '🐣': 'hatch',
  '🐥': 'chick',
  '🐤': 'chick',
  '🦆': 'duck',
  '🦃': 'turkey',
  '🐦': 'quail',
  '🦢': 'goose',
  '🥩': 'meat',
  '🍗': 'meat',
  '🥚': 'egg',
  '🌱': 'fertile_egg',
  '💔': 'broken_egg',
  '📋': 'daily_log',
  '🔔': 'alert_bell',
  '👥': 'contact_user',
  '👤': 'contact_user',
  '📁': 'folder',
  '🔧': 'equipment',
  '📊': 'stats',
  '📈': 'profit_trend',
  '📉': 'stats',
  '🥧': 'stats',
  '⚖️': 'weighing',
  '🏆': 'trophy',
  '📆': 'calendar',
  '📅': 'calendar',
  '🗓️': 'calendar',
  '🗓': 'calendar',
  '🌟': 'target',
  '🔀': 'other',
  '🏠': 'hall',
  'deal_partnership': 'handshake_deal_green',
  '📦': 'inventory',
  '🔄': 'ui_update_sync',
  '💉': 'vet_injection',
  '➕': 'other',
  '💰': 'cash',
  '⏳': 'clock',
  '✅': 'status_active',
  '❌': 'action_close',
  '⚠️': 'alert_warning',
  '🚨': 'alert_critical',
  '🤖': 'gear_config',
};

export function resolveSemanticIconKey(input?: string | null): string {
  if (input && typeof input === 'string') {
    const trimmed = input.trim();
    if (trimmed && isValidIconKey(trimmed)) return normalizeIconKey(trimmed);
    const taxMatch = resolveTermIcon(trimmed);
    if (taxMatch) return taxMatch;
  }
  if (!input) return 'unknown';
  const cleaned = canonicalizeTerm(input);
  if (!cleaned) return 'unknown';
  const bareEmoji = cleaned.replace(/\uFE0F/g, '');
  if (EXTRA_ICON_MAP[cleaned]) return EXTRA_ICON_MAP[cleaned];
  if (EXTRA_ICON_MAP[bareEmoji]) return EXTRA_ICON_MAP[bareEmoji];

  const lower = cleaned.toLowerCase();
  if (ALIAS_TO_ICON_KEY.has(lower)) {
    return ALIAS_TO_ICON_KEY.get(lower)!;
  }

  for (const concept of SEMANTIC_CONCEPTS) {
    if (concept.keywords.includes(cleaned)) {
      return concept.iconKey;
    }
  }

  const words = cleaned.split(/\s+/);
  for (const concept of SEMANTIC_CONCEPTS) {
    for (const kw of concept.keywords) {
      if (kw.length <= 2 ? words.includes(kw) : cleaned.includes(kw)) {
        return concept.iconKey;
      }
    }
  }

  return cleaned;
}


/**
 * واژه‌نامه قطعی و یکتای واژه‌های فارسی به کلید مرجع ایموجی
 * تضمین می‌کند یک واژه/مفهوم در کل نرم‌افزار همیشه دقیقاً یک ایموجی واحد بگیرد.
 */
export const EXACT_TERM_ICON_MAP: Record<string, string> = {
  'امروز': 'cal_today',
  'روزانه': 'cal_1',
  'هفتگی': 'cal_7',
  '۱ روز': 'cal_1',
  '۱ روزه': 'cal_1',
  'یک روزه': 'cal_1',
  '۳ روز': 'cal_3',
  '۳ روزه': 'cal_3',
  'سه روزه': 'cal_3',
  '۵ روز': 'cal_5',
  '۵ روزه': 'cal_5',
  'پنج روزه': 'cal_5',
  '۷ روز': 'cal_7',
  '۷ روزه': 'cal_7',
  '۱۵ روز': 'cal_15',
  'دوهفتگی': 'cal_15',
  'ماهانه': 'cal_30',
  '۳۰ روز': 'cal_30',
  '۳۰ روزه': 'cal_30',
  '۶۰ روز': 'cal_60',
  '۶۰ روزه': 'cal_60',
  'فصلی': 'cal_3m',
  'فصل': 'cal_3m',
  '۹۰ روز': 'cal_90',
  '۳ ماهه': 'cal_3m',
  '۶ ماهه': 'cal_6m',
  'سالانه': 'cal_all',
  'کل دوره': 'cal_all',
  'همه تاریخ‌ها': 'cal_all',
  'تاریخ': 'date',
  'تاریخ‌ها': 'date',
  'تخم‌گذار': 'farm_layer',
  'گوشتی': 'farm_broiler',
  'مادر': 'farm_breeder',
  'زینتی': 'ornamental',
  'تزئینی': 'ornamental',
  'نژادی': 'breed',
  'نژاد': 'breed',
  'هم‌دوره': 'flock',
  'مزرعه': 'hall',
  'سالن': 'hall',
  'بخش': 'hall_zones',
  'بخش‌ها': 'hall_zones',
  'بخش سالن': 'hall_zones',
  'مالک': 'user_account',
  'مالکیت': 'deal_own',
  'شراکتی': 'deal_partnership',
  'امانی': 'deal_consignment',
  'تهاتری': 'deal_barter',
  'اجاره‌ای': 'deal_rental',
  'هوشمند': 'gear_config',
  'سفارشی': 'folder',
  'سایر': 'other',
};

export function resolveTermIcon(label?: string, explicitIcon?: string): string | undefined {
  if (label) {
    const dictMatch = lookupByTerm(label);
    if (dictMatch && dictMatch.icon !== 'unknown') return dictMatch.icon;
    const domainMatch = resolveDomainTermIcon(label);
    if (domainMatch) return domainMatch;
    const clean = label.trim().replace(/[‌\u200c]/g, '‌');
    if (EXACT_TERM_ICON_MAP[clean]) return EXACT_TERM_ICON_MAP[clean];
  }
  return explicitIcon;
}

