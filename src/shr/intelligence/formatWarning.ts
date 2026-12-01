import { t } from '../domain/dictionary';
/**
 * intelligence/formatWarning.ts — پیام‌های استاندارد GOV.UK
 *
 * اصول:
 *   - کوتاه (۳۰–۷۰ کاراکتر)
 *   - دقیق (شامل عدد در صورت امکان)
 *   - مثبت و قابل اقدام
 *   - مقایسه با "میانگین شما" (مالکیت‌دار)
 */
import { getGlobalFormat } from '../units/useFormat';

import type { Warning } from './types';
import { getProfile } from './fieldProfiles';

const FIELD_LABELS: Record<string, string> = {
  'tra.price_chick': 'قیمت جوجه',
  'tra.price_adult': 'قیمت پرنده بالغ',
  'tra.price_egg': 'قیمت تخم',
  'tra.price_fertile_egg': 'قیمت تخم نطفه‌دار',
  'tra.price_feed': 'قیمت دان',
  'tra.price_medicine': 'قیمت دارو',
  'tra.price_equipment': 'قیمت تجهیزات',
  'tra.price_other': 'قیمت سایر',
  'tra.price_broken': 'قیمت تخم شکسته',
  'tra.price_manure': 'قیمت کود',
  'dlg.temperature': 'دمای سالن',
  'dlg.temperatureMin': 'حداقل دما',
  'dlg.temperatureMax': 'حداکثر دما',
  'dlg.humidity': 'رطوبت سالن',
  'dlg.feedDelivered': 'مقدار دان',
  'dlg.feedRemaining': 'دان باقی‌مانده',
  'dlg.waterAmount': 'مقدار آب',
  'dlg.waterFillVolume': 'حجم آب',
  'dlg.waterFillCount': 'تعداد بار آب',
  'dlg.eatingEggs': t('table_egg'),
  'dlg.fertileEggs': t('fertile_egg'),
  'dlg.brokenEggs': t('broken_egg'),
  'dlg.otherEggs': 'سایر تخم‌ها',
  'dlg.deathsCount': 'تعداد تلفات',
  'dlg.dose': 'دوز دارو',
  'dlg.withdrawalDays': 'دوره پرهیز',
  'chickWeight': 'وزن جوجه',
  'flk.weightGram': 'وزن پرنده',
  'flk.initialCount': 'تعداد گله',
  'flk.maleCount': 'تعداد نر',
  'flk.femaleCount': 'تعداد ماده',
  'flk.unknownCount': 'تعداد نامشخص',
  'flk.partnerPercent': 'درصد شریک',
  'flk.rentAmount': 'مبلغ اجاره',
  'flk.rentPayments.amount': 'مبلغ پرداخت',
  'flk.layingStartDay': 'شروع تخم‌گذاری',
  'flk.endOfCycleDay': 'پایان چرخه',
  'flk.purchasePrice': 'قیمت خرید',
  'flk.deliveryCost': t('flock_shipping_cost'),
  'inc.temperature': 'دمای دستگاه',
  'inc.humidity': 'رطوبت دستگاه',
  'inc.count': 'تعداد تخم',
  'inc.hatched': 'تخم هچ‌شده',
  'inc.unhatched': 'تعداد هچ‌نشده',
  'inc.deadInShell': 'تعداد مرده در پوسته',
  'inc.pipped': 'تعداد نوک‌زده',
  'inc.other': 'تعداد سایر (هچ)',
  'inc.avgWeight': 'وزن جوجه',
  'hal.capacity': 'ظرفیت سالن',
  'hal.targetTemp': 'دمای هدف',
  'hal.targetHumidity': 'رطوبت هدف',
  'hal.zoneCapacity': 'ظرفیت بخش',
  'hal.density': 'تراکم',
  'egg.eatingCount': t('table_egg'),
  'egg.fertileCount': t('fertile_egg'),
  'egg.brokenCount': t('broken_egg'),
  'egg.softCount': 'تخم نرم',
  'egg.dirtyCount': t('dirty_egg'),
  'egg.avgWeight': 'وزن تخم',
  'dlg.humidityMin': 'حداقل رطوبت',
  'dlg.humidityMax': 'حداکثر رطوبت',
  'feed.unitPrice': 'قیمت واحد دان',
  'feed.protein': 'پروتئین دان',
  'feed.fat': 'چربی دان',
  'feed.fiber': 'فیبر دان',
  'feed.calcium': 'کلسیم دان',
  'feed.phosphorus': 'فسفر دان',
  'feed.methionine': 'متیونین دان',
  'feed.lysine': 'لیزین دان',
  'feed.sodium': 'سدیم دان',
  'feed.energy': 'انرژی دان',
  'feed.perBirdGramsPerDay': 'مصرف روزانه هر پرنده',
  'feed.bagWeight': 'وزن کیسه',
  'feed.bagCount': 'تعداد کیسه',
  'flk.fcr': 'ضریب تبدیل',
  'flk.adg': 'افزایش وزن روزانه',
  'egg.hatchOfTotal': 'درصد هچ از کل',
  'egg.hatchOfFertile': 'درصد هچ از نطفه‌دار',
  'egg.chickYieldPercent': 'درصد جوجه‌دهی',
  'egg.henDayPercent': 'درصد تخم‌گذاری',
  'whs.qty_kg': 'مقدار (کیلوگرم)',
  'whs.qty_g': 'مقدار (گرم)',
  'whs.qty_L': 'مقدار (لیتر)',
  'whs.qty_ml': 'مقدار (میلی‌لیتر)',
  'whs.qty_pcs': 'مقدار (عدد)',
  'whs.qty_vial': 'مقدار (ویال)',
  'whs.qty_pack': 'مقدار (بسته)',
  'whs.dosePerBird': 'دوز هر پرنده',
  'whs.withdrawalDays': 'دوره پرهیز',
};

const FALLBACK_FA: Record<string, string> = {
  quantity: t('label_amount'), count: t('unit_count'), amount: t('label_amount'), total: 'مجموع',
  unitPrice: t('label_unit_price'), price: t('label_price'), value: t('label_amount'),
  weight: 'وزن', volume: 'حجم', capacity: t('hall_capacity'),
  date: t('label_date'), dueDate: 'مهلت', notes: t('label_notes'),
  discount: 'تخفیف', totalPrice: 'مبلغ کل',
  minStock: 'حداقل موجودی', currentStock: 'موجودی',
};

function getLabel(fieldPath: string): string {
  if (FIELD_LABELS[fieldPath]) return FIELD_LABELS[fieldPath];
  const parts = fieldPath.split('.');
  const last = parts[parts.length - 1];
  if (last.startsWith('price_')) {
    const cat = last.slice(6);
    return FIELD_LABELS[`tra.price_${cat}`] ?? cat;
  }
  return FALLBACK_FA[last] ?? last;
}

function toFaDigit(s: string): string {
  return s.replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[+d]);
}

function fmtNum(n: number): string {
  if (!Number.isFinite(n)) return '—';
  const rounded = Math.round(n * 100) / 100;
  try {
    return getGlobalFormat().num(rounded);
  } catch {
    return toFaDigit(String(rounded));
  }
}

function fmtMult(n: number): string {
  if (!Number.isFinite(n)) return '—';
  const rounded = n >= 10 ? Math.round(n) : Math.round(n * 10) / 10;
  const str = Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
  return toFaDigit(str);
}

function crossFieldLabel(rule?: string): string {
  switch (rule) {
    case 'lte_current':      return 'موجودی گله';
    case 'lte_female':       return 'تعداد مرغ ماده';
    case 'lte_initial':      return 'تعداد اولیه گله';
    case 'lte_initial_sum':  return 'تعداد کل گله';
    case 'lte_egg_count':    return 'تعداد تخم ورودی';
    case 'lte_hall':         return 'ظرفیت سالن';
    case 'lte_rent':         return 'مبلغ کل اجاره';
    default:                 return 'حد منطقی';
  }
}

export function formatWarningDetail(w: Warning): string {
  const parts: string[] = [`مقدار: ${fmtNum(w.value)}`];
  if (w.expected !== undefined) parts.push(`مرجع: ${fmtNum(w.expected)}`);
  const profile = getProfile(w.field);
  if (profile) {
    if (typeof profile.hardMin === 'number') parts.push(`حداقل: ${fmtNum(profile.hardMin)}`);
    if (typeof profile.hardMax === 'number') parts.push(`سقف: ${fmtNum(profile.hardMax)}`);
  }
  return parts.join(' · ');
}

export function formatWarning(w: Warning): string {
  const { value, expected, signals, field } = w;
  const label = getLabel(field);
  const profile = getProfile(field);
  const kind = profile?.kind ?? 'count';

  // ═══ ۱. سقف و کف سخت ═══
  if (signals.some(s => s.type === 'hard_min')) {
    const minVal = typeof profile?.hardMin === 'number' ? ` (${fmtNum(profile.hardMin)})` : '';
    return `${label} از حداقل مجاز${minVal} کمتر است`;
  }
  if (signals.some(s => s.type === 'hard_max')) {
    const maxVal = typeof profile?.hardMax === 'number' ? ` (${fmtNum(profile.hardMax)})` : '';
    return `${label} از سقف مجاز${maxVal} بیشتر است`;
  }

  // ═══ ۲. بیش از موجودی/ظرفیت ═══
  if (signals.some(s => s.type === 'cross_absolute') && expected !== undefined) {
    return `${label} از ${crossFieldLabel(profile?.crossFieldRule)} (${fmtNum(expected)}) بیشتر است`;
  }

  // ═══ ۳. الگوی نامعمول (pattern) ═══
  if (signals.some(s => s.type === 'pattern')) {
    return `${label} با الگوی همیشگی شما تفاوت دارد`;
  }

  // ═══ ۴. مقایسه با expected (ratio) ═══
  if (expected !== undefined && expected > 0) {
    if (kind === 'temperature') {
      const diff = Math.round(value - expected);
      return diff > 0
        ? `${label} ${fmtNum(diff)} درجه از هدف (${fmtNum(expected)}) بالاتر است`
        : `${label} ${fmtNum(-diff)} درجه از هدف (${fmtNum(expected)}) پایین‌تر است`;
    }
    if (kind === 'humidity') {
      const diff = Math.round(value - expected);
      return diff > 0
        ? `${label} ${fmtNum(diff)}٪ از هدف (${fmtNum(expected)}٪) بالاتر است`
        : `${label} ${fmtNum(-diff)}٪ از هدف (${fmtNum(expected)}٪) پایین‌تر است`;
    }
    if (kind === 'weight') {
      const pct = Math.round(Math.abs(1 - value / expected) * 100);
      return value > expected
        ? `${label} ${fmtNum(pct)}٪ بیشتر از استاندارد نژاد است`
        : `${label} ${fmtNum(pct)}٪ کمتر از استاندارد نژاد است`;
    }
    // 🆕 تشخیص منبع برای متن دقیق (استاندارد نژاد / تاریخچه / cross-field / ...)
    const sourceLabel = w.expectedLabel
      ?? (w.expectedSource === 'context' ? 'مقدار مرجع'
        : w.expectedSource === 'cross_field' ? crossFieldLabel(profile?.crossFieldRule)
        : w.expectedSource === 'pattern' ? 'الگوی همیشگی شما'
        : 'میانگین قبلی شما');
    
    const ratio = value / expected;
    if (ratio >= 1) {
      if (ratio >= 1.5) return `${label} ${fmtMult(ratio)} برابر ${sourceLabel} است`;
      return `${label} ${fmtNum(Math.round((ratio - 1) * 100))}٪ بیشتر از ${sourceLabel} است`;
    }
    const pctDown = Math.round((1 - ratio) * 100);
    return `${label} ${fmtNum(pctDown)}٪ کمتر از ${sourceLabel} است`;
  }

  // ═══ ۵. محدوده زیستی ═══
  if (signals.some(s => s.type === 'biological') && profile?.biologicalRange) {
    return `${label} خارج از محدوده طبیعی است`;
  }

  // ═══ ۶. Z-Score ═══
  if (signals.some(s => s.type === 'zscore')) {
    return `این مقدار با ثبت‌های قبلی شما تفاوت چشمگیری دارد`;
  }

  // ═══ ۷. IQR ═══
  if (signals.some(s => s.type === 'iqr')) {
    return `این مقدار خارج از محدوده معمول شماست`;
  }

  // ═══ ۸. Fallback ═══
  return `${label} نیاز به بررسی دارد`;
}
