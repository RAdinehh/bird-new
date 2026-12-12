import { evaluateMetric, toKpiTone } from '../../shr/ui/uiTokens';
import { t } from '../../shr/domain/dictionary';
import { OptionIcon } from '../../shr/components/OptionIcon';
/**
 * AnalyticsCards — بخش‌های 2+3+4: سلامت گله، عملکرد تولیدی، مالی این ماه
 */
import { useFormat } from '../../shr/units/useFormat';

import { SectionTitle, KpiCard, formatKpiMoney, MiniStat, MiniEmpty } from './cards';
import { LineChart } from '../../shr/components/Charts';import { UI_TOKENS } from '../../shr/ui/uiTokens';

interface Props {
  survivalRate: number;
  survivalTone: 'accent' | 'warn' | 'danger' | 'info';
  henDay7: number;
  henDayTone: 'accent' | 'warn' | 'danger' | 'info';
  brokenRate7: number;
  brokenTone: 'accent' | 'warn' | 'danger' | 'info';
  cumulativeMortality: number;
  eggTrend: any[];
  trendDays: number;
  setTrendDays: (d: 7 | 30 | 90) => void;
  fcr: number;
  fcrBroiler: number;
  fcrLayer: number;
  waterFeedRatio: number;
  weightMetrics: any;
  costPerEgg: number;
  salesThisMonth: number;
  purchasesThisMonth: number;
  profit: number;
  receivables: number;
  inventoryValue: number;
  momComparison: any;
  nav: (p: string) => void;
}

export default function AnalyticsCards({
  survivalRate,
  survivalTone,
  henDay7,
  henDayTone,
  brokenRate7,
  brokenTone,
  cumulativeMortality,
  eggTrend,
  trendDays,
  setTrendDays,
  fcr,
  fcrBroiler,
  fcrLayer,
  waterFeedRatio,
  weightMetrics,
  costPerEgg,
  salesThisMonth,
  purchasesThisMonth,
  profit,
  receivables,
  inventoryValue,
  momComparison,
  nav,
}: Props) {
  const fmt = useFormat();
  const isEmpty = survivalRate === 100 && henDay7 === 0 && brokenRate7 === 0 && eggTrend.length === 0;
  if (isEmpty) {
    return (
      <MiniEmpty
        icon="stats"
        title="داده کافی برای تحلیل نیست"
        hint="با ثبت تولید روزانه و داده‌های گله، تحلیل‌ها فعال می‌شوند"
      />
    );
  }

  return (
    <>
                <SectionTitle icon="meds">سلامت گله</SectionTitle>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 4 }}>
                  <MiniStat
                    label="نرخ زنده‌مانی"
                    value={survivalRate}
                    suffix="٪"
                    color={survivalTone}
                  />
                  <MiniStat
                    label="تخم‌گذاری ۷ روز"
                    value={henDay7}
                    suffix="٪"
                    color={henDayTone}
                  />
                  <MiniStat
                    label={t('broken_egg')}
                    value={brokenRate7}
                    suffix="٪"
                    color={brokenTone}
                  />
                </div>

                {/* ============ ۳. عملکرد تولیدی ============ */}
                <SectionTitle icon="stats">عملکرد تولیدی</SectionTitle>
                <div style={{
                  background: 'var(--card)',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--r-lg)',
                  padding: 'var(--pad-card)'
                }}>
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: 6,
                    gap: 8,
                  }}>
                    <div style={{ fontSize: 'var(--fs-sm)', fontWeight: 700 }}>
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><OptionIcon icon="egg" size={UI_TOKENS.icon.sectionHeader} moduleId="dsh" /><span>روند تخم‌گذاری</span></span>
                    </div>
                    <div style={{ display: 'flex', gap: 3 }}>
                      {([7, 30, 90] as const).map(d => (
                        <button
                  aria-label="تغییر بازه زمانی نمودار"
                          key={d}
                          onClick={() => setTrendDays(d)}
                          style={{
                            padding: '3px 8px',
                            fontSize: 'var(--fs-xs)',
                            background: trendDays === d ? 'var(--accent-soft)' : 'var(--btn-bg)',
                            border: `1px solid ${trendDays === d ? 'var(--accent-border)' : 'var(--border)'}`,
                            borderRadius: 'var(--r-sm)',
                            color: trendDays === d ? 'var(--accent)' : 'var(--muted)',
                            fontWeight: trendDays === d ? 700 : 500,
                            cursor: 'pointer',
                            fontFamily: 'inherit',
                          }}
                        >
                          {fmt.code(d)}
                        </button>
                      ))}
                    </div>
                  </div>
                  <LineChart data={eggTrend} color="var(--accent)" height={120} />
                </div>

                {(fcrBroiler > 0 && fcrLayer > 0) ? (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 4 }}>
                    <MiniStat
                      label="FCR گوشتی"
                      value={fcrBroiler}
                      suffix=""
                      color={(() => { const t = toKpiTone(evaluateMetric({ value: fcrBroiler, polarity: 'lower-is-better', optMax: 1.9, warnHigh: 1.9, critHigh: 2.3 }).tone); return t === 'warn' || t === 'danger' || t === 'info' ? t : 'accent'; })()}
                    />
                    <MiniStat
                      label="FCR تخم"
                      value={fcrLayer}
                      suffix=""
                      color={(() => { const t = toKpiTone(evaluateMetric({ value: fcrLayer, polarity: 'lower-is-better', optMax: 1.9, warnHigh: 1.9, critHigh: 2.3 }).tone); return t === 'warn' || t === 'danger' || t === 'info' ? t : 'accent'; })()}
                    />
                    <MiniStat
                      label="آب/دان"
                      value={waterFeedRatio}
                      suffix=""
                      color={waterFeedRatio === 0 ? 'info' : (() => { const t = toKpiTone(evaluateMetric({ value: waterFeedRatio, polarity: 'target-band', optMin: 1.6, optMax: 2.2, zeroIsNeutral: true, favorableTone: 'accent' }).tone); return t === 'warn' || t === 'danger' || t === 'info' ? t : 'accent'; })()}
                    />
                    <MiniStat
                      label="هزینه/تخم"
                      value={costPerEgg}
                      suffix="ت"
                      color="info"
                      noFormat
                    />
                  </div>
                ) : (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 4 }}>
                    <MiniStat
                      label={fcrBroiler > 0 ? 'FCR گوشتی' : fcrLayer > 0 ? 'FCR تخم' : 'FCR ماه'}
                      value={fcr}
                      suffix=""
                      color={fcr === 0 ? 'info' : (() => { const t = toKpiTone(evaluateMetric({ value: fcr, polarity: 'lower-is-better', optMax: 1.9, warnHigh: 1.9, critHigh: 2.3 }).tone); return t === 'warn' || t === 'danger' || t === 'info' ? t : 'accent'; })()}
                    />
                    <MiniStat
                      label="آب/دان"
                      value={waterFeedRatio}
                      suffix=""
                      color={waterFeedRatio === 0 ? 'info' : (() => { const t = toKpiTone(evaluateMetric({ value: waterFeedRatio, polarity: 'target-band', optMin: 1.6, optMax: 2.2, zeroIsNeutral: true, favorableTone: 'accent' }).tone); return t === 'warn' || t === 'danger' || t === 'info' ? t : 'accent'; })()}
                    />
                    <MiniStat
                      label="هزینه/تخم"
                      value={costPerEgg}
                      suffix="ت"
                      color="info"
                      noFormat
                    />
                  </div>
                )}

                {weightMetrics.hasData && (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 4 }}>
                    <MiniStat
                      label="میانگین وزن"
                      value={weightMetrics.avgWeight}
                      suffix="kg"
                      color="info"
                    />
                    <MiniStat
                      label="ADG"
                      value={weightMetrics.adg}
                      suffix="گرم/روز"
                      color="accent"
                    />
                    <MiniStat
                      label="CV"
                      value={weightMetrics.cv}
                      suffix="٪"
                      color={(() => { const t = toKpiTone(evaluateMetric({ value: weightMetrics.cv, polarity: 'lower-is-better', optMax: 10, warnHigh: 10, critHigh: 15 }).tone); return t === 'warn' || t === 'danger' || t === 'info' ? t : 'accent'; })()}
                    />
                  </div>
                )}

                {/* ============ ۴. مالی ============ */}
                <SectionTitle icon="cash">مالی این ماه</SectionTitle>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 4 }}>
                  <KpiCard
                    icon="monthly_sales"
                    label={<span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>فروش ماه {momComparison.salesChange !== 0 && <OptionIcon icon={momComparison.salesChange > 0 ? 'profit_trend' : 'monthly_loss'} size={UI_TOKENS.icon.inlineHint} moduleId="dsh" />}</span> as any}
                    value={fmt.money(salesThisMonth, { compact: true, withUnit: false })}
          fullValue={fmt.money(salesThisMonth)}
                    unit={`تومان${momComparison.salesChange !== 0 ? ` • ${momComparison.salesChange > 0 ? '+' : ''}${fmt.num(momComparison.salesChange)}٪` : ''}`}
                    color={toKpiTone(evaluateMetric({ value: salesThisMonth, polarity: 'categorical-presence', zeroIsNeutral: true, favorableTone: 'accent' }).tone)}
                    onClick={() => nav('/tra')}
                  />
                  <KpiCard
                    icon="purchase"
                    label="خرید ماه"
                    value={fmt.money(purchasesThisMonth, { compact: true, withUnit: false })}
          fullValue={fmt.money(purchasesThisMonth)}
                    unit={`تومان${momComparison.purchaseChange !== 0 ? ` • ${momComparison.purchaseChange > 0 ? '+' : ''}${fmt.num(momComparison.purchaseChange)}٪` : ''}`}
                    color={toKpiTone(evaluateMetric({ value: purchasesThisMonth, polarity: 'categorical-presence', zeroIsNeutral: true, favorableTone: 'warn' }).tone)}
                    onClick={() => nav('/tra')}
                  />
                  <KpiCard
                    icon={profit >= 0 ? 'profit_trend' : 'monthly_loss'}
                  label={profit >= 0 ? 'سود ماه' : 'زیان ماه'}
                    value={fmt.money(Math.abs(profit), { compact: true, withUnit: false })}
          fullValue={fmt.money(Math.abs(profit))}
                    unit={t('unit_toman')}
                    color={toKpiTone(evaluateMetric({ value: profit, polarity: 'higher-is-better', optMin: 0, zeroIsNeutral: true }).tone)}
                    onClick={() => nav('/rep')}
                  />
                  <KpiCard
                    icon="inventory"
                    label="ارزش انبار"
                    value={fmt.money(inventoryValue, { compact: true, withUnit: false })}
          fullValue={fmt.money(inventoryValue)}
                    unit={t('unit_toman')}
                    color={toKpiTone(evaluateMetric({ value: inventoryValue, polarity: 'categorical-presence', zeroIsNeutral: true, favorableTone: 'info' }).tone)}
                    onClick={() => nav('/whs')}
                  />
                </div>

                {receivables > 0 ? (
                  <div role="button" tabIndex={0}
                    onClick={() => nav('/tra')}
                    style={{
                      padding: 'var(--pad-inner)',
                      background: 'var(--accent-soft)',
                      border: '1px solid var(--accent-border)',
                      borderRadius: 'var(--r-md)',
                      display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                      cursor: 'pointer'
                    }}
                  >
                    <span style={{ fontSize: 'var(--fs-sm)', color: 'var(--accent)', fontWeight: 700 }}>
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><OptionIcon icon="cash" size={UI_TOKENS.icon.inlineHint} moduleId="dsh" /><span>طلب از مشتریان</span></span>
                    </span>
                    <span style={{ fontSize: 'var(--fs-md)', color: 'var(--accent)', fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
                      {fmt.money(receivables)}
                    </span>
                  </div>
                ) : null}
    </>
  );
}