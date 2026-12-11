import { evaluateMetric } from '../../shr/ui/metricEngine';
import { t } from '../../shr/domain/dictionary';
import { getGlobalFormat } from '../../shr/units/useFormat';
import { useAlt, type AlertLevel, type AlertCategory } from './store';
import { useWhs, stockWarning, expiryWarning, daysToExpiry } from '../whs/store';
import { useTra, remaining, ageDays, agingBucket } from '../tra/store';
import { useFlk, getAgeDays } from '../flk/store';
import { useBrd } from '../brd/store';
import { useDlg } from '../dlg/store';
import { useEgg, henDayRate } from '../egg/store';
import { useInc, daysToHatch, isHatchWindow } from '../inc/store';
import { calcWeightLossPct, isEstInRange, isCo2InRange, isO2InRange } from '../inc/api/hatchCalc';
import { toFa } from '../../shr/utils/fa';
import { format as formatJ, startOfDay, differenceInCalendarDays as diffCalDays, parse as parseJ} from 'date-fns-jalali';
import { useSet } from '../set/store';
import { getEffectiveEnv } from '../set/standards/resolve';
import { getStandardFor } from '../set/standards/index';
import type { BirdStandard } from '../set/standards/types';
import { today, jalaliDate, todayJalali, type RuleAlert } from './alerts-helpers';
import { detectIncAlerts } from './alerts-inc';
import { detectCycleAlerts } from './alerts-cycle';
import { detectWithdrawalAlerts } from './alerts-withdrawal';
import { daysUntilDue } from '../tra/helpers';
import { agingBucketFromDue, overdueDays } from '../tra/formulas';

/** تشخیص همه‌ی هشدارهای خودکار */
export function detectAllAlerts(): RuleAlert[] {
  const alerts: RuleAlert[] = [];
  const _s = useSet.getState() as { features?: { vaccine?: boolean; medicine?: boolean; withdrawal?: boolean }; customStandards?: Record<string, BirdStandard> };
  const vaccineEnabled = _s.features?.vaccine !== false;
  const medicineEnabled = _s.features?.medicine !== false;

  // ============ ۱. انبار ============
  const whsItems = useWhs.getState().items;
  whsItems.forEach(item => {
    const sw = stockWarning(item);
    const stockEval = typeof item.minStock === "number" && item.minStock > 0
      ? evaluateMetric({ value: Number(item.currentStock ?? 0), polarity: "higher-is-better", optMin: item.minStock, warnLow: item.minStock * 0.5, critLow: 0 })
      : null;
    if (sw === 'critical' || stockEval?.status === 'critical') {
      alerts.push({
        level: 'critical',
        category: 'stock',
        title: 'موجودی تمام شد: ' + item.name,
        message: 'موجودی این قلم به صفر رسیده. برای تهیه اقدام کنید.',
        source: 'whs',
        sourceId: item.id + ':stock-critical',
        date: today(), notes: ''
      });
    } else if (sw === 'low' || stockEval?.status === 'warn') {
      alerts.push({
        level: 'important',
        category: 'stock',
        title: 'موجودی کم: ' + item.name,
        message: 'موجودی: ' + getGlobalFormat().num(item.currentStock) + ' — حداقل: ' + getGlobalFormat().num(item.minStock),
        source: 'whs',
        sourceId: item.id + ':stock-low',
        date: today(), notes: ''
      });
    }

    // انقضا — بر اساس دسته
    const cat = item.category;
    const isVaccine = cat === 'vaccine';
    const isMedicine = cat === 'medicine' || cat === 'herbal';
    if (isVaccine && !vaccineEnabled) return;
    if (isMedicine && !medicineEnabled) return;

    const ew = expiryWarning(item);
    const days = daysToExpiry(item.expireDate);
    const expiryEval = days !== null
      ? evaluateMetric({ value: days, polarity: "higher-is-better", optMin: 30, warnLow: 1, critLow: 0 })
      : null;
    const alertCat: AlertCategory = isVaccine ? 'vaccine' : isMedicine ? 'other' : 'stock';
    if (ew === 'expired' || expiryEval?.status === 'critical') {
      alerts.push({
        level: 'critical',
        category: alertCat,
        title: 'انقضا: ' + item.name,
        message: 'تاریخ انقضا گذشته است. از مصرف خودداری کنید.',
        source: 'whs',
        sourceId: item.id + ':expired',
        date: today(), notes: ''
      });
    } else if ((ew === 'soon' || expiryEval?.status === 'warn') && days !== null) {
      alerts.push({
        level: 'important',
        category: alertCat,
        title: 'نزدیک انقضا: ' + item.name,
        message: getGlobalFormat().num(days) + ' روز تا انقضا',
        source: 'whs',
        sourceId: item.id + ':expiring-soon',
        date: today(), notes: ''
      });
    }

    // ─── تجهیزات: گارانتی نزدیک پایان ───
    if (cat === 'equipment') {
      const eq = item;
      if (eq.warrantyUntil) {
        const wDays = daysToExpiry(eq.warrantyUntil);
        if (wDays !== null && wDays >= 0 && wDays <= 7) {
          alerts.push({
            level: 'important',
            category: 'other',
            title: 'گارانتی نزدیک پایان: ' + item.name,
            message: getGlobalFormat().num(wDays) + ' روز تا پایان گارانتی — قبل از اتمام، بررسی کنید.',
            source: 'whs',
            sourceId: item.id + ':warranty-ending',
            date: today(), notes: ''
          });
        }
      }
      // ─── تجهیز خراب (بحرانی) ───
      if (eq.equipmentStatus === 'broken') {
        alerts.push({
          level: 'critical',
          category: 'other',
          title: 'تجهیز خراب: ' + item.name,
          message: 'این تجهیز خراب است — هرچه سریع‌تر بررسی کنید.',
          source: 'whs',
          sourceId: item.id + ':equip-broken',
          date: today(), notes: ''
        });
      }
      // ─── تجهیز در حال تعمیر (شامل هر دو مقدار) ───
      if (eq.equipmentStatus === 'repair' || eq.equipmentStatus === 'repairing') {
        alerts.push({
          level: 'important',
          category: 'other',
          title: 'تجهیز در تعمیر: ' + item.name,
          message: 'این تجهیز در حال تعمیر است — پیگیری کنید.',
          source: 'whs',
          sourceId: item.id + ':equip-repair',
          date: today(), notes: ''
        });
      }
      // ─── نیاز به سرویس ───
      if (eq.equipmentStatus === 'maintenance') {
        alerts.push({
          level: 'important',
          category: 'other',
          title: 'نیاز به سرویس: ' + item.name,
          message: 'این تجهیز نیاز به سرویس دارد.',
          source: 'whs',
          sourceId: item.id + ':equip-maintenance',
          date: today(), notes: ''
        });
      }
    }
  });

  // ============ ۲. معاملات ============
  const invoices = useTra.getState().invoices;
  invoices.forEach(inv => {
    const rem = remaining(inv);
    if (rem <= 0) return;

    const days = overdueDays(inv);
    const bucket = agingBucketFromDue(inv);

    // 🆕 هشدارهای پیشگیرانه (مستقل از نوع فاکتور)
    const _todayJ = todayJalali();
    
    // ۱. یادآوری امروز
    if (inv.nextReminderAt === _todayJ) {
      alerts.push({
        level: 'important',
        category: 'payment',
        title: 'یادآور پیگیری',
        message: t('invoice') + (inv.number || '—') + ' — امروز موعد یادآوری است',
        source: 'tra',
        sourceId: inv.id + ':reminder-today',
        date: today(), notes: ''
      });
    }

    // ۲. قول پرداخت رد شده
    const _latestPromise = inv.reminderLog?.slice().reverse().find(r => r.promisedDate);
    if (_latestPromise && _latestPromise.promisedDate && _latestPromise.promisedDate < _todayJ) {
      alerts.push({
        level: 'critical',
        category: 'payment',
        title: 'قول پرداخت رد شده',
        message: t('invoice') + (inv.number || '—') + ' — طرف حساب به قول خود عمل نکرده',
        source: 'tra',
        sourceId: inv.id + ':promise-broken',
        date: today(), notes: ''
      });
    }

    // ۳. تعویق مکرر
    if (inv.deferrals && inv.deferrals.length > 3) {
      alerts.push({
        level: 'important',
        category: 'payment',
        title: 'تعویق مکرر',
        message: t('invoice') + (inv.number || '—') + ' — ' + getGlobalFormat().num(inv.deferrals.length) + ' بار تعویق شده است',
        source: 'tra',
        sourceId: inv.id + ':frequent-deferrals',
        date: today(), notes: ''
      });
    }

    // ۴. چک برگشتی
    const _bouncedChecks = (inv.payments || []).filter(p => p.method === 'check' && p.status === 'bounced');
    if (_bouncedChecks.length > 0) {
      alerts.push({
        level: 'critical',
        category: 'payment',
        title: 'چک برگشتی',
        message: t('invoice') + (inv.number || '—') + ' — ' + getGlobalFormat().num(_bouncedChecks.length) + ' چک برگشتی',
        source: 'tra',
        sourceId: inv.id + ':bounced-check',
        date: today(), notes: ''
      });
    }

    if (inv.type === 'sale') {
      // طلب از مشتری
      if (bucket === '61-90' || bucket === '91-180' || bucket === '181-365' || bucket === '+365') {
        alerts.push({
          level: 'critical',
          category: 'payment',
          title: 'طلب معوق ' + getGlobalFormat().num(days) + ' روزه',
          message: t('invoice') + (inv.number || '—') + ' — مانده ' + getGlobalFormat().money(rem) + ' ت',
          source: 'tra',
          sourceId: inv.id + ':overdue-receivable',
          date: today(), notes: ''
        });
      } else if (bucket === '31-60') {
        alerts.push({
          level: 'important',
          category: 'payment',
          title: 'طلب ' + getGlobalFormat().num(days) + ' روزه',
          message: 'مانده ' + getGlobalFormat().money(rem) + ' ت از ' + (inv.number || '—'),
          source: 'tra',
          sourceId: inv.id + ':receivable',
          date: today(), notes: ''
        });
      }
    } else if (inv.type === 'purchase') {
      // بدهی به فروشنده
      if (bucket === '61-90' || bucket === '91-180' || bucket === '181-365' || bucket === '+365') {
        alerts.push({
          level: 'critical',
          category: 'payment',
          title: 'بدهی معوق ' + getGlobalFormat().num(days) + ' روزه',
          message: t('invoice') + (inv.number || '—') + ' — مانده ' + getGlobalFormat().money(rem) + ' ت',
          source: 'tra',
          sourceId: inv.id + ':overdue-payable',
          date: today(), notes: ''
        });
      } else if (bucket === '31-60') {
        alerts.push({
          level: 'important',
          category: 'payment',
          title: 'بدهی ' + getGlobalFormat().num(days) + ' روزه',
          message: 'مانده ' + getGlobalFormat().money(rem) + ' ت',
          source: 'tra',
          sourceId: inv.id + ':payable',
          date: today(), notes: ''
        });
      }
    }
  });

  // ============ ۳. گله ============
  const flocks = useFlk.getState().flocks.filter(f => f.status === 'active' && !f.paused);
  const birds = useBrd.getState().birds;
  flocks.forEach(flock => {
    const age = getAgeDays(flock);

    // ── هشدار چرخه زندگی (بر اساس cycleDays پرنده یا endOfCycleDay گله) ──
    const bird = birds.find(b => b.id === flock.birdId);
    const cycleDays =
      (flock.endOfCycleDay && flock.endOfCycleDay > 0) ? flock.endOfCycleDay :
      null;

    if (cycleDays && cycleDays > 0) {
      const progress = (age / cycleDays) * 100;

      // ≥ ۹۵٪ — پایان نزدیک (critical)
      if (progress >= 95 && progress < 100) {
        alerts.push({
          level: 'critical',
          category: 'other',
          title: 'پایان چرخه: ' + flock.name,
          message: 'سن: ' + getGlobalFormat().num(age) + ' از ' + getGlobalFormat().num(cycleDays) + ' روز (' + getGlobalFormat().count(Math.round(progress)) + '٪) — آماده‌ی جایگزینی فوری',
          source: 'flk',
          sourceId: flock.id + ':end-cycle-95',
          date: today(), notes: ''
        });
      }
      // ≥ ۸۰٪ — نزدیک پایان (important)
      else if (progress >= 80 && progress < 95) {
        alerts.push({
          level: 'important',
          category: 'other',
          title: 'نزدیک پایان چرخه: ' + flock.name,
          message: 'سن: ' + getGlobalFormat().num(age) + ' از ' + getGlobalFormat().num(cycleDays) + ' روز (' + getGlobalFormat().count(Math.round(progress)) + '٪) — برنامه‌ی جایگزینی',
          source: 'flk',
          sourceId: flock.id + ':end-cycle-80',
          date: today(), notes: ''
        });
      }
      // ≥ ۱۰۰٪ — گذشته از چرخه (info)
      else if (progress >= 100) {
        alerts.push({
          level: 'info',
          category: 'other',
          title: 'پایان چرخه: ' + flock.name,
          message: 'سن: ' + getGlobalFormat().num(age) + ' روز (از ' + getGlobalFormat().num(cycleDays) + ' روز گذشته)',
          source: 'flk',
          sourceId: flock.id + ':cycle-over',
          date: today(), notes: ''
        });
      }
    }

    // ── گله مادر — سن اوج (۳۵-۴۵ هفته) ──
    if (flock.type === 'breeder' && age >= 245 && age <= 315) {
      alerts.push({
        level: 'info',
        category: 'reproduction',
        title: 'گله مادر — آماده‌ی جوجه‌کشی: ' + flock.name,
        message: 'سن: ' + getGlobalFormat().num(age) + ' روز — نطفه‌داری در اوج',
        source: 'flk',
        sourceId: flock.id + ':breeder-optimal',
        date: today(), notes: ''
      });
    }
  });

  // ============ ۴. ثبت روزانه — تلفات و دما ============
  const logs = useDlg.getState().logs;
  const todayStr = todayJalali();
  const recentLogs = logs.filter(l => {
    // ۳ روز اخیر
    const d = jalaliDate(l.date);
    if (!d) return false;
    const diff = diffCalDays(startOfDay(new Date()), d);
    return diff >= 0 && diff <= 3;
  });

  recentLogs.forEach(log => {
    const deaths = (log.deaths || []).reduce((a, x) => a + (x.count || 0), 0);
    const flock = flocks.find(f => f.id === log.flockId);
    const flockCount = flock ? (flock.currentCount || flock.initialCount || 0) : 0;
    const mortality = flockCount > 0 ? (deaths / flockCount) * 1000 : 0;

    // تلفات بالا
    // 🆕 حداکثر تلفات از standards بر اساس سن
    const birdForMort = birds.find(b => b.id === flock?.birdId);
    const customStandardsForMort = _s.customStandards || {};
    const flockAgeForMort = flock ? getAgeDays(flock) : 0;
    let maxMortalityPerThousand = 5;  // fallback
    try {
      const stdForMort = getEffectiveEnv(birdForMort?.name, flockAgeForMort, null, { customStandards: customStandardsForMort });
      // target از standards نیومده، از mortality جداگانه بخونیم
      const stdFull = getStandardFor(birdForMort?.name, { customStandards: customStandardsForMort });
      if (stdFull?.mortality && Array.isArray(stdFull.mortality)) {
        const range = stdFull.mortality.find((m) => flockAgeForMort >= m.dayFrom && flockAgeForMort <= m.dayTo);
        if (range?.maxPct) maxMortalityPerThousand = range.maxPct * 10;
      }
    } catch { /* silent */ }

    if (mortality > maxMortalityPerThousand) {
      alerts.push({
        level: 'critical',
        category: 'mortality',
        title: 'تلفات بالا در ' + (flock?.name || t('flock')),
        message: getGlobalFormat().num(deaths) + ' مورد در ' + getGlobalFormat().date(log.date) + ' (' + getGlobalFormat().num(mortality) + ' در هزار، حداکثر ' + getGlobalFormat().num(maxMortalityPerThousand) + ')',
        source: 'dlg',
        sourceId: log.id + ':high-mortality',
        date: log.date, notes: ''
      });
    } else if (mortality > maxMortalityPerThousand * 0.4) {
      alerts.push({
        level: 'important',
        category: 'mortality',
        title: 'افزایش تلفات',
        message: getGlobalFormat().num(deaths) + ' مورد در ' + getGlobalFormat().date(log.date),
        source: 'dlg',
        sourceId: log.id + ':mortality',
        date: log.date, notes: ''
      });
    }

    // دما غیرعادی
    if (log.temperature !== null && log.temperature !== undefined) {
      // 🆕 هدف از standards بر اساس سن گله
      const bird = birds.find(b => b.id === flock?.birdId);
      const customStandards = _s.customStandards || {};
      const flockAge = flock ? getAgeDays(flock) : 0;
      let target: number | null = null;
      try {
        const std = getEffectiveEnv(bird?.name, flockAge, null, { customStandards });
        target = std.temp?.target ?? null;
      } catch { /* silent */ }

      // ۱. بحرانی — از thresholds
      // 🆕 محدوده بحرانی از env[سن]
      const stdEnv = target !== null ? getEffectiveEnv(bird?.name, flockAge, null, { customStandards }) : null;
      const criticalLow = stdEnv?.temp?.min ?? 18;
      const criticalHigh = stdEnv?.temp?.max ?? 32;

      if (log.temperature < criticalLow || log.temperature > criticalHigh) {
        alerts.push({
          level: 'critical',
          category: 'temp',
          title: 'دمای بحرانی: ' + getGlobalFormat().num(log.temperature) + '°C',
          message: 'در ' + (flock?.name || t('flock')) + ' — محدوده: ' + getGlobalFormat().num(criticalLow) + '-' + getGlobalFormat().num(criticalHigh) + '°C — تاریخ ' + getGlobalFormat().date(log.date),
          source: 'dlg',
          sourceId: log.id + ':temp-critical',
          date: log.date, notes: ''
        });
      }
      // داخل محدوده استاندارد → OK (هیچ هشداری)
    }

    // ═══ C3d — رطوبت غیرعادی ═══
    if (log.humidity !== null && log.humidity !== undefined) {
      const bird = birds.find(b => b.id === flock?.birdId);
      const customStandards = _s.customStandards || {};
      const flockAge = flock ? getAgeDays(flock) : 0;
      try {
        const stdEnv = getEffectiveEnv(bird?.name, flockAge, null, { customStandards });
        const humMin = stdEnv?.humidity?.min ?? 40;
        const humMax = stdEnv?.humidity?.max ?? 70;
        if (log.humidity < humMin || log.humidity > humMax) {
          alerts.push({
            level: 'important',
            category: 'humidity',
            title: 'رطوبت خارج بازه: ' + getGlobalFormat().num(log.humidity) + '٪',
            message: 'در ' + (flock?.name || t('flock')) + ' — محدوده: ' + getGlobalFormat().num(humMin) + '-' + getGlobalFormat().num(humMax) + '٪ — تاریخ ' + getGlobalFormat().date(log.date),
            source: 'dlg',
            sourceId: log.id + ':humidity',
            date: log.date, notes: ''
          });
        }
      } catch { /* silent */ }
    }

    // ═══ C3d — تهویه ضعیف ═══
    if (log.ventilation === 'low') {
      alerts.push({
        level: 'important',
        category: 'ventilation',
        title: 'تهویه ضعیف',
        message: 'در ' + (flock?.name || t('flock')) + ' — بررسی فن‌ها و دریچه‌ها — تاریخ ' + getGlobalFormat().date(log.date),
        source: 'dlg',
        sourceId: log.id + ':ventilation-low',
        date: log.date, notes: ''
      });
    }

    // ═══ C3d — بستر ═══
    if (log.litter === 'wet') {
      alerts.push({
        level: 'important',
        category: 'litter',
        title: 'بستر مرطوب',
        message: 'در ' + (flock?.name || t('flock')) + ' — خطر آمونیاک و بیماری — تاریخ ' + getGlobalFormat().date(log.date),
        source: 'dlg',
        sourceId: log.id + ':litter-wet',
        date: log.date, notes: ''
      });
    } else if (log.litter === 'clumped') {
      alerts.push({
        level: 'info',
        category: 'litter',
        title: 'بستر کلوخه',
        message: 'در ' + (flock?.name || t('flock')) + ' — نیاز به زیر و رو کردن — تاریخ ' + getGlobalFormat().date(log.date),
        source: 'dlg',
        sourceId: log.id + ':litter-clumped',
        date: log.date, notes: ''
      });
    }

    // ═══ C3d — رفتار غیرعادی ═══
    if (log.behavior === 'lethargic') {
      alerts.push({
        level: 'important',
        category: 'behavior',
        title: 'پرنده‌های بی‌حال',
        message: 'در ' + (flock?.name || t('flock')) + ' — احتمال بیماری — تاریخ ' + getGlobalFormat().date(log.date),
        source: 'dlg',
        sourceId: log.id + ':behavior-lethargic',
        date: log.date, notes: ''
      });
    }

    // ═══ C3e — سرفه (بیماری تنفسی) ═══
    if (log.sound === 'cough') {
      alerts.push({
        level: 'important',
        category: 'behavior',
        title: 'سرفه — بیماری تنفسی محتمل',
        message: 'در ' + (flock?.name || t('flock')) + ' — بررسی فوری — تاریخ ' + getGlobalFormat().date(log.date),
        source: 'dlg',
        sourceId: log.id + ':sound-cough',
        date: log.date, notes: ''
      });
    }

    // ═══ C3e — عطسه (بیماری تنفسی) ═══
    if (log.sound === 'sneeze') {
      alerts.push({
        level: 'important',
        category: 'behavior',
        title: 'عطسه — بیماری تنفسی محتمل',
        message: 'در ' + (flock?.name || t('flock')) + ' — تاریخ ' + getGlobalFormat().date(log.date),
        source: 'dlg',
        sourceId: log.id + ':sound-sneeze',
        date: log.date, notes: ''
      });
    }

    // ═══ C3e — توزیع گوشه‌گیر ═══
    if (log.distribution === 'cornered') {
      alerts.push({
        level: 'important',
        category: 'behavior',
        title: 'توزیع گوشه‌گیر',
        message: 'در ' + (flock?.name || t('flock')) + ' — احتمال سرما یا استرس — تاریخ ' + getGlobalFormat().date(log.date),
        source: 'dlg',
        sourceId: log.id + ':distribution-cornered',
        date: log.date, notes: ''
      });
    }

    // ═══ C3e — نسبت آب/دان غیرعادی ═══
    if (log.waterAmount && log.waterAmount > 0) {
      const effectiveFeed = (log.feedConsumed && log.feedConsumed > 0) ? log.feedConsumed : (log.feedDelivered || 0);
      if (effectiveFeed > 0) {
        const ratio = log.waterAmount / effectiveFeed;
        if (ratio > 2.5) {
          alerts.push({
            level: 'important',
            category: 'water',
            title: 'نسبت آب/دان بالا: ' + getGlobalFormat().num(ratio),
            message: 'در ' + (flock?.name || t('flock')) + ' — احتمال بیماری یا گرما — تاریخ ' + getGlobalFormat().date(log.date),
            source: 'dlg',
            sourceId: log.id + ':water-ratio-high',
            date: log.date, notes: ''
          });
        } else if (ratio < 1.2) {
          alerts.push({
            level: 'info',
            category: 'water',
            title: 'نسبت آب/دان پایین: ' + getGlobalFormat().num(ratio),
            message: 'در ' + (flock?.name || t('flock')) + ' — بررسی آبخوری — تاریخ ' + getGlobalFormat().date(log.date),
            source: 'dlg',
            sourceId: log.id + ':water-ratio-low',
            date: log.date, notes: ''
          });
        }
      }
    }

    // ═══ C3e — دان داده شد ولی مصرف محاسبه نشد ═══
    if ((!log.feedConsumed || log.feedConsumed === 0) && log.feedDelivered && log.feedDelivered > 0) {
      alerts.push({
        level: 'info',
        category: 'feed',
        title: 'دان مصرف محاسبه نشد',
        message: 'در ' + (flock?.name || t('flock')) + ' — ' + getGlobalFormat().num(log.feedDelivered) + ' kg داده شد ولی مصرف صفر — تاریخ ' + getGlobalFormat().date(log.date),
        source: 'dlg',
        sourceId: log.id + ':feed-no-consumed',
        date: log.date, notes: ''
      });
    }
  });

  // ============ ۵. تخم‌گذاری ============
  const productions = useEgg.getState().productions;
  const recentProd = productions.filter(p => {
    const d = jalaliDate(p.date);
    if (!d) return false;
    const diff = diffCalDays(startOfDay(new Date()), d);
    return diff >= 0 && diff <= 7;
  });

  recentProd.forEach(p => {
    const flock = flocks.find(f => f.id === p.flockId);
    const flockCount = flock ? (flock.currentCount || flock.initialCount || 0) : 0;
    const rate = henDayRate(p, flockCount);

    if (rate > 0 && rate < 50 && flockCount > 100) {
      alerts.push({
        level: 'important',
        category: 'reproduction',
        title: 'افت تخم‌گذاری در ' + (flock?.name || t('flock')),
        message: 'نرخ: ' + getGlobalFormat().num(rate) + '٪ در ' + getGlobalFormat().date(p.date),
        source: 'egg',
        sourceId: p.id + ':low-rate',
        date: p.date, notes: ''
      });
    }
  });

  detectIncAlerts(alerts);
  detectCycleAlerts(alerts);
  if (_s.features?.withdrawal) detectWithdrawalAlerts(alerts);

  // اطمینان از وجود notes
  alerts.forEach(a => { if (a.notes === undefined) a.notes = ''; });

  return alerts;
}

/** اجرای تشخیص + به‌روزرسانی store */
export function runRules(): number {
  const detected = detectAllAlerts();
  const { findOrCreate } = useAlt.getState();

  detected.forEach(a => findOrCreate(a));

  return detected.length;
}
