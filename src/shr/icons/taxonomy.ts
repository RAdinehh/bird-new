import type { AppIconKey } from './AppIcons';

export interface DomainConceptToken {
  readonly icon: AppIconKey;
  readonly canonicalLabel: string;
  readonly aliases: readonly string[];
  readonly stemKeywords: readonly string[];
}

const STOP_WORDS = new Set([
  'و', 'یا', 'با', 'در', 'از', 'به', 'برای', 'تا', 'بر', 'روی',
  'کل', 'همه', 'اطلاعات', 'راهنمای', 'راهنما', 'مدیریت', 'ثبت',
  'انتخاب', 'نمایش', 'وضعیت', 'نوع', 'لیست', 'جدول', 'بخش',
]);

/**
 * نرمال‌ساز صرفی و نوشتاری فارسی:
 * - یکسان‌سازی ک/ک، ی/ی، آ/ا، ۀ/ه و حذف نیم‌فاصله و فاصله‌های اضافه
 * - حذف پسوندهای جمع و اضافه (ها، های، ات، ان، ی) و حروف ربط (و، یا، با، در، از، برای)
 */
export function normalizePersianTerm(raw: string): string {
  const unified = raw
    .replace(/[\u200c\u200d\u064B-\u065F\u0670]/g, ' ')
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/[أإآ]/g, 'ا')
    .replace(/[ۀة]/g, 'ه')
    .replace(/[()\[\]{}:،؛.\-_/\\|«»"'؟!]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!unified) return '';

  const tokens = unified
    .split(' ')
    .map((tok) => {
      let w = tok;
      if (w.length > 3 && w.endsWith('های')) w = w.slice(0, -3);
      else if (w.length > 3 && w.endsWith('ها')) w = w.slice(0, -2);
      else if (w.length > 4 && (w.endsWith('ات') || w.endsWith('ان'))) w = w.slice(0, -2);
      if (w.length > 3 && w.endsWith('ی')) w = w.slice(0, -1);
      return w;
    })
    .filter((w) => w && !STOP_WORDS.has(w));

  return tokens.join(' ');
}

/**
 * واژگان کنترل‌شده و جامع دامنه (Controlled Vocabulary & Semantic Inheritance)
 * هر مفهوم دارای:
 * 1. icon: کلید استاندارد SVG/WebP
 * 2. aliases: عبارات دقیق و هم‌خانواده‌های رایج در ماژول‌ها
 * 3. stemKeywords: ریشه‌های نرمال‌شده برای تشخیص خودکار عبارات جدید در آینده
 */
export const DOMAIN_TAXONOMY = {
  // === ۱. گله، پرنده و نژاد ===
  flock: {
    icon: 'flock',
    canonicalLabel: 'گله',
    aliases: ['گله', 'گله‌ها', 'گله‌های فعال', 'مدیریت گله‌ها', 'گله اصلی', 'گله مبدأ', 'از گله موجود', 'گله و پرندگان'],
    stemKeywords: ['گله'],
  },
  flock_group: {
    icon: 'flocks_group',
    canonicalLabel: 'گروه گله',
    aliases: ['گروه‌های گله', 'گله‌های گروه', 'هم‌دوره'],
    stemKeywords: ['گروه گله', 'هم دوره'],
  },
  bird: {
    icon: 'bird',
    canonicalLabel: 'پرنده',
    aliases: ['پرنده', 'پرنده‌ها', 'پرندگان', 'راس'],
    stemKeywords: ['پرنده', 'پرندگ', 'راس'],
  },
  chick: {
    icon: 'chick',
    canonicalLabel: 'جوجه',
    aliases: ['جوجه', 'جوجه‌ها', 'جوجه یک‌روزه', 'جوجه سه‌روزه', 'اطلاعات جوجه یک‌روزه', 'آغازین (Starter)'],
    stemKeywords: ['جوجه', 'اغازین'],
  },
  adult_bird: {
    icon: 'adult_bird',
    canonicalLabel: 'پرنده بالغ',
    aliases: ['پرنده بالغ', 'اطلاعات پرنده بالغ', 'مرغ بالغ'],
    stemKeywords: ['پرنده بالغ', 'مرغ بالغ'],
  },
  breed: {
    icon: 'breed',
    canonicalLabel: 'نژاد',
    aliases: ['نژاد', 'نژادها', 'تعداد نژاد', 'پرنده و نژاد', 'راهنمای نژادها'],
    stemKeywords: ['نژاد'],
  },

  // === ۲. تخم و جوجه‌کشی ===
  egg: {
    icon: 'egg',
    canonicalLabel: 'تخم',
    aliases: ['تخم', 'تخم‌ها', 'تخم‌مرغ', 'تخم خوراکی', 'تخم‌مرغ خوراکی', 'تخم کل', 'کل تخم', 'تخم امروز', 'تولید', 'نرخ تخم‌گذاری'],
    stemKeywords: ['تخم', 'تخم مرغ', 'تخم گذار'],
  },
  fertile_egg: {
    icon: 'fertile_egg',
    canonicalLabel: 'تخم نطفه‌دار',
    aliases: ['تخم نطفه‌دار', 'نطفه‌دار', 'باروری', 'باروری ٪'],
    stemKeywords: ['نطفه دار', 'بارور'],
  },
  broken_egg: {
    icon: 'broken_egg',
    canonicalLabel: 'تخم شکسته',
    aliases: ['تخم شکسته', 'شکسته', 'اطلاعات تخم شکسته'],
    stemKeywords: ['تخم شکسته', 'شکسته'],
  },
  hatch_process: {
    icon: 'hatch',
    canonicalLabel: 'جوجه‌کشی',
    aliases: ['جوجه‌کشی', 'هچ', 'تخم و جوجه‌کشی', 'تاریخ هچ', 'از هچری', 'هچ در ۳ روز آینده'],
    stemKeywords: ['جوجه کش', 'هچ'],
  },
  incubator_device: {
    icon: 'incubator',
    canonicalLabel: 'دستگاه جوجه‌کشی',
    aliases: ['دستگاه جوجه‌کشی', 'همه دستگاه‌ها', 'انکوباسیون', 'راهنمای دستگاه‌های جوجه‌کشی'],
    stemKeywords: ['دستگاه جوجه کش', 'انکوباسیون'],
  },
  setter_params: {
    icon: 'mode_setter',
    canonicalLabel: 'پارامترهای جوجه‌کشی',
    aliases: ['پارامترهای جوجه‌کشی', 'ستر'],
    stemKeywords: ['پارامتر جوجه کش', 'ستر'],
  },
  candling: {
    icon: 'candling',
    canonicalLabel: 'نطفه‌سنجی',
    aliases: ['نطفه‌سنجی', 'کندلینگ', 'راهنمای کندلینگ'],
    stemKeywords: ['نطفه سنج', 'کندلینگ'],
  },

  // === ۳. سالن، تجهیزات و وضعیت‌های فنی ===
  hall: {
    icon: 'hall',
    canonicalLabel: 'سالن',
    aliases: ['سالن', 'سالن‌ها', 'مزرعه', 'مکان', 'راهنمای سالن‌ها', 'سالن و تجهیزات'],
    stemKeywords: ['سالن', 'مزرعه'],
  },
  zone: {
    icon: 'zone',
    canonicalLabel: 'بخش / زون',
    aliases: ['بخش', 'بخش / زون', 'زون', 'محل نصب'],
    stemKeywords: ['زون'],
  },
  hall_empty: {
    icon: 'hall_empty',
    canonicalLabel: 'خالی',
    aliases: ['خالی', 'سالن خالی'],
    stemKeywords: ['خال'],
  },
  hall_sanitizing: {
    icon: 'hall_sanitizing',
    canonicalLabel: 'ضدعفونی',
    aliases: ['ضدعفونی', 'در حال ضدعفونی'],
    stemKeywords: ['ضدعفون'],
  },
  equipment: {
    icon: 'equipment',
    canonicalLabel: 'تجهیزات',
    aliases: ['تجهیز', 'تجهیزات', 'کل تجهیزات', 'تجهیز دائمی', 'مشخصات تجهیزات', 'تجهیزی ثبت نشده'],
    stemKeywords: ['تجهیز'],
  },
  equip_repair: {
    icon: 'equip_repair',
    canonicalLabel: 'تعمیر',
    aliases: ['تعمیر', 'در تعمیر', 'در حال تعمیر', 'تعمیرات'],
    stemKeywords: ['تعمیر'],
  },
  equip_broken: {
    icon: 'equip_broken',
    canonicalLabel: 'خراب',
    aliases: ['خراب', 'تجهیز خراب', 'اسقاط'],
    stemKeywords: ['خراب', 'اسقاط'],
  },
  equip_service: {
    icon: 'equip_service',
    canonicalLabel: 'نیاز به سرویس',
    aliases: ['نیاز به سرویس', 'سرویس دوره‌ای'],
    stemKeywords: ['سرویس'],
  },
  ventilation: {
    icon: 'ventilation',
    canonicalLabel: 'تهویه',
    aliases: ['تهویه', 'نوع تهویه', 'فن', 'تأسیسات'],
    stemKeywords: ['تهویه', 'فن'],
  },
  heating: {
    icon: 'heating',
    canonicalLabel: 'گرمایش',
    aliases: ['گرمایش', 'هیتر'],
    stemKeywords: ['گرمایش', 'هیتر'],
  },
  cooling: {
    icon: 'cooling',
    canonicalLabel: 'سرمایش',
    aliases: ['سرمایش', 'کولر'],
    stemKeywords: ['سرمایش', 'کولر'],
  },
  cold_storage: {
    icon: 'cooling_snow',
    canonicalLabel: 'سردخانه / یخچال',
    aliases: ['یخچال (۲-۸°)', 'فریزر', 'سردخانه'],
    stemKeywords: ['یخچال', 'فریزر', 'سردخانه'],
  },
  lighting: {
    icon: 'lighting',
    canonicalLabel: 'روشنایی',
    aliases: ['روشنایی', 'لامپ', 'برنامه نوری'],
    stemKeywords: ['روشنا', 'لامپ', 'نور'],
  },
  power_supply: {
    icon: 'power',
    canonicalLabel: 'برق',
    aliases: ['برق', 'برق اضطراری', 'انرژی'],
    stemKeywords: ['برق', 'انرژ'],
  },

  // === ۴. دان، آب و انبار ===
  feed: {
    icon: 'feed',
    canonicalLabel: 'دان و خوراک',
    aliases: ['دان', 'دان و خوراک', 'خوراک و جیره', 'جیره', 'جیره‌نویسی', 'دان مصرفی', 'دان امروز', 'اطلاعات دان', 'مواد اولیه جیره'],
    stemKeywords: ['دان', 'خوراک', 'جیره'],
  },
  water: {
    icon: 'water',
    canonicalLabel: 'آب',
    aliases: ['آب', 'آب مصرفی', 'آب/پرنده', 'آشامیدنی'],
    stemKeywords: ['اب', 'اشامیدن'],
  },
  inventory: {
    icon: 'inventory',
    canonicalLabel: 'انبار و موجودی',
    aliases: ['انبار', 'موجودی', 'ارزش انبار', 'خروج از انبار', 'ورود به انبار', 'مصرفی', 'مصرفی / عمومی'],
    stemKeywords: ['انبار', 'موجود'],
  },
  stock_low: {
    icon: 'stock_low',
    canonicalLabel: 'موجودی کم',
    aliases: ['موجودی کم', 'کم', 'قلم زیر حد موجودی'],
    stemKeywords: ['موجود کم'],
  },
  stock_empty: {
    icon: 'stock_empty',
    canonicalLabel: 'تمام‌شده',
    aliases: ['تمام‌شده', 'موجودی تمام‌شده'],
    stemKeywords: ['تمام شده'],
  },
  expired: {
    icon: 'expired',
    canonicalLabel: 'منقضی',
    aliases: ['منقضی', 'منقضی‌شده'],
    stemKeywords: ['منقض'],
  },
  expiring_soon: {
    icon: 'expiring_soon',
    canonicalLabel: 'نزدیک انقضا',
    aliases: ['نزدیک انقضا', 'قلم نزدیک انقضا'],
    stemKeywords: ['انقضا'],
  },

  // === ۵. سلامت، دارو و تلفات ===
  meds: {
    icon: 'meds',
    canonicalLabel: 'سلامت و دارو',
    aliases: ['سلامت', 'سلامت گله', 'دارو', 'دارو و درمان', 'اطلاعات دارو و واکسن', 'بیماری', 'دوره پرهیز دارو'],
    stemKeywords: ['سلامت', 'دارو', 'بیمار', 'پرهیز'],
  },
  vet_injection: {
    icon: 'vet_injection',
    canonicalLabel: 'واکسن و تزریق',
    aliases: ['واکسن', 'برنامه واکسن', 'تزریق', 'تزریقی', 'واکسن / تزریقی'],
    stemKeywords: ['واکسن', 'تزریق'],
  },
  herbal: {
    icon: 'herbal',
    canonicalLabel: 'داروی گیاهی',
    aliases: ['داروی گیاهی', 'گیاه دارویی', 'داروی سنتی (گیاهی)'],
    stemKeywords: ['گیاه'],
  },
  mortality: {
    icon: 'mortality',
    canonicalLabel: 'تلفات',
    aliases: ['تلفات', 'تلفات امروز', 'تلفات ٪', 'تلفات مجاز', 'نرخ تلفات'],
    stemKeywords: ['تلفات'],
  },

  // === ۶. مالی، خرید، فروش و اسناد تجاری ===
  finance_general: {
    icon: 'cash',
    canonicalLabel: 'مالی',
    aliases: ['مالی', 'مالی این ماه', 'مالی و وضعیت', 'مبلغ', 'مبلغ / وجه', 'قیمت', 'قیمت واحد', 'ارزش کل'],
    stemKeywords: ['مال', 'مبلغ', 'قیمت', 'ارزش'],
  },
  cost_ledger: {
    icon: 'cost_ledger',
    canonicalLabel: 'هزینه‌ها',
    aliases: ['هزینه‌ها', 'هزینه', 'دفتر هزینه‌ها'],
    stemKeywords: ['هزینه'],
  },
  purchase: {
    icon: 'purchase',
    canonicalLabel: 'خرید',
    aliases: ['خرید', 'خریداری', 'خرید ماه', 'فاکتور خرید'],
    stemKeywords: ['خرید'],
  },
  sales: {
    icon: 'profit_trend',
    canonicalLabel: 'فروش',
    aliases: ['فروش', 'فروش ماه', 'ثبت فروش', 'روند روزانه'],
    stemKeywords: ['فروش'],
  },
  invoice: {
    icon: 'invoice',
    canonicalLabel: 'فاکتور',
    aliases: ['فاکتور', 'فاکتور فروش'],
    stemKeywords: ['فاکتور'],
  },
  pay_check: {
    icon: 'pay_check',
    canonicalLabel: 'چک',
    aliases: ['چک', 'دریافت چک', 'شماره چک', 'چک‌های در جریان'],
    stemKeywords: ['چک'],
  },
  pay_cash: {
    icon: 'pay_cash',
    canonicalLabel: 'نقدی',
    aliases: ['نقدی', 'دریافت نقدی', 'پرداخت'],
    stemKeywords: ['نقد', 'پرداخت'],
  },
  pay_card: {
    icon: 'pay_card',
    canonicalLabel: 'کارت‌خوان / واریز',
    aliases: ['کارت‌خوان / واریز', 'پرداخت‌های اجاره', 'دریافت کارت'],
    stemKeywords: ['کارت', 'واریز'],
  },

  // === ۷. زمان، تقویم و یادآور ===
  calendar_date: {
    icon: 'date',
    canonicalLabel: 'تقویم و تاریخ',
    aliases: ['تقویم', 'تقویم‌ها', 'تاریخ', 'تاریخ‌ها', 'انتخاب تاریخ', 'از تاریخ', 'تا تاریخ', 'تاریخ خرید'],
    stemKeywords: ['تقویم', 'تاریخ'],
  },
  period_seasonal: {
    icon: 'cal_3m',
    canonicalLabel: 'فصلی / سه‌ماهه',
    aliases: ['فصلی', 'سه‌ماهه', 'دوره فصلی'],
    stemKeywords: ['فصل', 'سه ماهه'],
  },
  period_monthly: {
    icon: 'cal_30',
    canonicalLabel: 'ماهانه / ۳۰ روزه',
    aliases: ['ماهانه', '۳۰ روز اخیر', 'دوره ماهانه'],
    stemKeywords: ['ماهانه', '۳۰ روز'],
  },
  period_weekly: {
    icon: 'cal_7',
    canonicalLabel: 'هفتگی / ۷ روزه',
    aliases: ['هفتگی', '۷ روز اخیر'],
    stemKeywords: ['هفتگ', '۷ روز'],
  },
  today_daily: {
    icon: 'cal_today',
    canonicalLabel: 'امروز',
    aliases: ['امروز', 'امروز در یک نگاه', 'روز', 'روز مانده'],
    stemKeywords: ['امروز'],
  },
  reminder: {
    icon: 'reminder',
    canonicalLabel: 'یادآور',
    aliases: ['یادآور', 'یادآوری', 'یادآور سرسید', 'سررسیدهای نزدیک'],
    stemKeywords: ['یاداور', 'سررسید'],
  },
  quiet_hours: {
    icon: 'moon_night',
    canonicalLabel: 'ساعات سکوت',
    aliases: ['ساعات سکوت', 'حالت شب'],
    stemKeywords: ['ساعت سکوت', 'حالت شب'],
  },

  // === ۸. توزین، گزارش، مخاطبین، بایگانی و راهنما ===
  scale_device: {
    icon: 'scale',
    canonicalLabel: 'ترازو',
    aliases: ['ترازو', 'ترازوی پرنده'],
    stemKeywords: ['ترازو'],
  },
  weighing_action: {
    icon: 'weighing',
    canonicalLabel: 'توزین و وزن',
    aliases: ['توزین', 'وزن', 'وزن بلوغ', 'وزن‌کشی تخم', 'واحدهای اندازه‌گیری', 'واحدها و اندازه‌گیری'],
    stemKeywords: ['توزین', 'وزن', 'اندازه گیر'],
  },
  flock_summary: {
    icon: 'flock_summary_chart',
    canonicalLabel: 'خلاصه ۳۰ روز اخیر',
    aliases: ['خلاصه ۳۰ روز اخیر', 'نمودار خلاصه گله'],
    stemKeywords: ['خلاصه ۳۰ روز'],
  },
  stats_report: {
    icon: 'stats',
    canonicalLabel: 'گزارش و آمار',
    aliases: ['گزارش‌ها', 'گزارش و تحلیل', 'تحلیل', 'عملکرد تولیدی', 'داشبورد'],
    stemKeywords: ['گزارش', 'تحلیل', 'امار', 'داشبورد'],
  },
  contact_user: {
    icon: 'contact_user',
    canonicalLabel: 'مخاطب',
    aliases: ['مخاطب', 'مخاطبین', 'شخص / طرف حساب', 'مالک', 'فروشنده', 'خریدار'],
    stemKeywords: ['مخاطب', 'طرف حساب', 'مالک', 'فروشنده', 'خریدار'],
  },
  archive_box: {
    icon: 'archive_box',
    canonicalLabel: 'آرشیو',
    aliases: ['آرشیو', 'راهنمای آرشیو گله‌ها'],
    stemKeywords: ['ارشیو'],
  },
  folder_docs: {
    icon: 'folder',
    canonicalLabel: 'اسناد و فایل‌ها',
    aliases: ['اسناد', 'فایل‌ها', 'راهنمای اسناد و فایل‌ها'],
    stemKeywords: ['اسناد', 'فایل'],
  },
  standards_guide: {
    icon: 'ui_guide_book',
    canonicalLabel: 'استانداردها و راهنما',
    aliases: ['استانداردها', 'راهنما و آموزش', 'راهنمای کاربری', 'مقدمه'],
    stemKeywords: ['استاندارد', 'اموزش'],
  },
  tag_identity: {
    icon: 'tag',
    canonicalLabel: 'شناسه و هویت',
    aliases: ['شناسه نژاد', 'هویت', 'شماره'],
    stemKeywords: ['شناسه', 'هویت'],
  },
} as const satisfies Record<string, DomainConceptToken>;

export type DomainTermKey = keyof typeof DOMAIN_TAXONOMY;

/**
 * واژگان ذاتاً چندمعنایی که بر اساس بستر (Context) آیکون متفاوت می‌گیرند.
 */
export const POLYSEMOUS_TERMS: Readonly<Record<string, readonly AppIconKey[]>> = {
  'دستی': ['feeder_manual', 'drinker_manual'],
  'حجم': ['storage_disk', 'water'],
  'خوراکی': ['egg', 'meds'],
  'مخلوط': ['sex_mixed', 'other'],
  'منابع': ['ui_guide_book', 'inventory'],
};

const EXACT_LOOKUP = new Map<string, AppIconKey>();
const NORMALIZED_LOOKUP = new Map<string, AppIconKey>();
const STEM_RULES: Array<{ stem: string; icon: AppIconKey }> = [];

for (const token of Object.values(DOMAIN_TAXONOMY)) {
  EXACT_LOOKUP.set(token.canonicalLabel, token.icon);
  const normCanon = normalizePersianTerm(token.canonicalLabel);
  if (normCanon) NORMALIZED_LOOKUP.set(normCanon, token.icon);

  for (const alias of token.aliases) {
    EXACT_LOOKUP.set(alias, token.icon);
    const normAlias = normalizePersianTerm(alias);
    if (normAlias) NORMALIZED_LOOKUP.set(normAlias, token.icon);
  }
  for (const stem of token.stemKeywords) {
    STEM_RULES.push({ stem, icon: token.icon });
  }
}
// Longest stems match first to prevent short stem collisions (e.g. 'تخم شکسته' before 'تخم')
STEM_RULES.sort((a, b) => b.stem.length - a.stem.length);

/**
 * بازیابی هوشمند آیکون برای هر عبارت فارسی (فعلی یا جدید در آینده):
 * 1. تطبیق دقیق (Exact Match)
 * 2. تطبیق پس از نرمال‌سازی صرفی (جمع/مفرد، نیم‌فاصله، حروف ربط)
 * 3. تطبیق بر اساس ریشه‌های دامنه (Stem Inheritance برای عبارات مرکب جدید مثل «جوجه‌های سه‌روزه»)
 */
export function resolveTermIcon(label: string): AppIconKey | undefined {
  const clean = label.trim().replace(/\s+/g, ' ');
  if (!clean) return undefined;

  const exact = EXACT_LOOKUP.get(clean);
  if (exact) return exact;

  const norm = normalizePersianTerm(clean);
  if (!norm) return undefined;

  const normMatch = NORMALIZED_LOOKUP.get(norm);
  if (normMatch) return normMatch;

  for (const rule of STEM_RULES) {
    const words = norm.split(' ');
    const stemWords = rule.stem.split(' ');
    const isExactWordMatch = stemWords.length === 1
      ? words.includes(rule.stem)
      : (norm === rule.stem || norm.startsWith(rule.stem + ' ') || norm.includes(' ' + rule.stem + ' ') || norm.endsWith(' ' + rule.stem));
    if (isExactWordMatch) {
      return rule.icon;
    }
  }
  return undefined;
}
