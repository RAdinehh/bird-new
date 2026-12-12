import { evaluateMetric, toKpiTone } from '../../shr/ui/uiTokens';
import { t } from '../../shr/domain/dictionary';
import { OptionIcon } from '../../shr/components/OptionIcon';
/**
 * TodayCard — بخش «امروز در یک نگاه»: Benchmark گله + 9 KpiCard
 */
import { useFormat } from '../../shr/units/useFormat';

import { KpiCard, SectionTitle, MiniEmpty } from './cards';
import { toFa } from '../../shr/utils/fa';
import { Select } from '../../shr/components/ui/Select';
import { UI_TOKENS, resolveMetricTone, toCssToneVars } from '../../shr/ui/uiTokens';

interface Props {
  benchmarkData: any;
  activeFlocks: any[];
  selectedFlockId: string;
  setSelectedFlockId: (v: string) => void;
  eggsToday: number;
  deathsToday: number;
  feedToday: number;
  tempToday: number;
  feedPerBirdGrams: number;
  waterPerBirdMl: number;
  nav: (path: string) => void;
  brokenToday: number;
  waterToday: number;
  humidToday: number;
}

export default function TodayCard({
  benchmarkData,
  activeFlocks,
  selectedFlockId,
  setSelectedFlockId,
  eggsToday,
  deathsToday,
  feedToday,
  tempToday,
  feedPerBirdGrams,
  waterPerBirdMl,
  nav,
  brokenToday,
  waterToday,
  humidToday,
}: Props) {
  const fmt = useFormat();
  const deathTone = toKpiTone(evaluateMetric({ value: deathsToday, polarity: 'lower-is-better', optMax: 0, warnHigh: 3, critHigh: 4, zeroIsNeutral: true }).tone);
  if (activeFlocks.length === 0) {
    return (
      <>
        <SectionTitle icon="cal_today">امروز در یک نگاه</SectionTitle>
        <MiniEmpty
          icon="flock"
          title="هنوز گله‌ای ثبت نشده"
          hint="برای شروع، از بخش گله‌ها اولین گله خود را اضافه کنید"
        />
      </>
    );
  }

  return (
    <>
                {benchmarkData && benchmarkData.hasData && activeFlocks.length > 0 && (
                  <div style={{
                    background: 'var(--card)',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--r-lg)',
                    padding: 'var(--pad-card)',
                  }}>
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginBottom: 8,
                      gap: 8,
                    }}>
                      <div style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--text)' }}>
                        <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><OptionIcon icon="target" size={UI_TOKENS.icon.sectionHeader} moduleId="dsh" /><span>شاخص عملکرد گله</span></span>
                      </div>
                      {activeFlocks.length > 1 && (
                        <Select
                          value={selectedFlockId}
                          onChange={e => setSelectedFlockId(e.target.value)}
                          style={{
                            padding: '4px 8px',
                            fontSize: 'var(--fs-xs)',
                            background: 'var(--input-bg)',
                            border: '1px solid var(--border)',
                            borderRadius: 'var(--r-sm)',
                            color: 'var(--text)',
                            fontFamily: 'inherit',
                            maxWidth: 140,
                          }}
                        >
                          {activeFlocks.map(f => (
                            <option key={f.id} value={f.id}>{f.name}</option>
                          ))}
                        </Select>
                      )}
                    </div>

                    {benchmarkData.hasData ? (
                      <>
                        <div style={{
                          display: 'grid',
                          gridTemplateColumns: '1fr 1fr',
                          gap: 4,
                          marginBottom: 6,
                        }}>
                          <div style={{
                            padding: 'var(--pad-inner)',
                            background: 'var(--input-bg)',
                            borderRadius: 'var(--r-sm)',
                          }}>
                            <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--muted)', fontWeight: 600 }}>
                              FCR فعلی
                            </div>
                            <div style={{
                              fontSize: 'var(--fs-md)',
                              fontWeight: 700,
                              color: toCssToneVars(resolveMetricTone({ actual: 100 + benchmarkData.fcrDiff, target: 100, polarity: 'lower-is-better' })).fg,
                              fontVariantNumeric: 'tabular-nums',
                            }}>
                              {fmt.num(benchmarkData.fcrActual)}
                            </div>
                          </div>
                          <div style={{
                            padding: 'var(--pad-inner)',
                            background: 'var(--input-bg)',
                            borderRadius: 'var(--r-sm)',
                          }}>
                            <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--muted)', fontWeight: 600 }}>
                              FCR استاندارد
                            </div>
                            <div style={{
                              fontSize: 'var(--fs-md)',
                              fontWeight: 700,
                              color: 'var(--text)',
                              fontVariantNumeric: 'tabular-nums',
                            }}>
                              {fmt.num(benchmarkData.fcrStandard)}
                            </div>
                          </div>
                        </div>

                        <div style={{
                          padding: 'var(--pad-inner)',
                          background: toCssToneVars(resolveMetricTone({ actual: 100 + benchmarkData.fcrDiff, target: 100, polarity: 'lower-is-better' })).soft,
                          border: `1px solid ${toCssToneVars(resolveMetricTone({ actual: 100 + benchmarkData.fcrDiff, target: 100, polarity: 'lower-is-better' })).border}`,
                          borderRadius: 'var(--r-sm)',
                          fontSize: 'var(--fs-xs)',
                          fontWeight: 700,
                          color: toCssToneVars(resolveMetricTone({ actual: 100 + benchmarkData.fcrDiff, target: 100, polarity: 'lower-is-better' })).fg,
                          textAlign: 'center',
                        }}>
                          {benchmarkData.fcrDiff <= 0
                            ? <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><OptionIcon icon="equip_healthy" size={UI_TOKENS.icon.inlineHint} moduleId="dsh" /> بهتر از استاندارد ({fmt.num(Math.abs(benchmarkData.fcrDiff))}٪)</span>
                            : <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><OptionIcon icon="alert_important" size={UI_TOKENS.icon.inlineHint} moduleId="dsh" /> {fmt.num(benchmarkData.fcrDiff)}٪ بالاتر از استاندارد</span>}
                        </div>

                        {benchmarkData.henDay > 0 && (
                          <div style={{
                            marginTop: 6,
                            padding: 'var(--pad-inner)',
                            background: 'var(--input-bg)',
                            borderRadius: 'var(--r-sm)',
                            display: 'flex',
                            justifyContent: 'space-between',
                            fontSize: 'var(--fs-xs)',
                          }}>
                            <span style={{ color: 'var(--muted)' }}>نرخ تخم‌گذاری این گله</span>
                            <span style={{
                              fontWeight: 700,
                              color: toCssToneVars(resolveMetricTone({ actual: benchmarkData.henDay, target: 80, polarity: 'higher-is-better', warnThresholdPct: 25 })).fg,
                            }}>
                              {fmt.num(benchmarkData.henDay)}٪
                            </span>
                          </div>
                        )}
                      </>
                    ) : (
                      <div style={{
                        padding: 'var(--pad-card)',
                        background: 'var(--input-bg)',
                        borderRadius: 'var(--r-sm)',
                        fontSize: 'var(--fs-xs)',
                        color: 'var(--muted)',
                        textAlign: 'center',
                      }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><OptionIcon icon="alert_important" size={UI_TOKENS.icon.inlineHint} moduleId="dsh" /> داده کافی برای Benchmark وجود ندارد</span>
                        <div style={{ marginTop: 4 }}>
                          (نیاز به: ثبت روزانه + تخم‌گذاری + FCR نژاد)
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <SectionTitle icon="cal_today">امروز در یک نگاه</SectionTitle>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 4 }}>
                  <KpiCard
                    icon="egg"
                    label="تخم امروز"
                    value={eggsToday}
                    unit={t('unit_pcs')}
                    color={toKpiTone(evaluateMetric({ value: eggsToday, polarity: 'categorical-presence', zeroIsNeutral: true, favorableTone: 'accent' }).tone)}
                    onClick={() => nav('/egg')}
                  />
                  <KpiCard
                    icon="mortality"
                    label="تلفات امروز"
                    value={deathsToday}
                    unit={t('bird')}
                    color={deathTone}
                    onClick={() => nav('/dlg')}
                  />
                  <KpiCard
                    icon="feed"
                    label="دان امروز"
                    value={feedToday}
                    unit={t('unit_kg')}
                    color={toKpiTone(evaluateMetric({ value: feedToday, polarity: 'categorical-presence', zeroIsNeutral: true, favorableTone: 'warn' }).tone)}
                    onClick={() => nav('/dlg')}
                  />
                  <KpiCard
                    icon="climate"
                    label="دمای سالن"
                    value={tempToday > 0 ? tempToday : '—'}
                    unit={tempToday > 0 ? '°C' : t('not_recorded')}
                    color={tempToday === 0 ? 'neutral' : toKpiTone(evaluateMetric({ value: tempToday, polarity: 'target-band', optMin: 18, optMax: 26, favorableTone: 'info' }).tone)}
                    noFormat
                    onClick={() => nav('/dlg')}
                  />
                  <KpiCard
                    icon="feed"
                    label="دان/پرنده"
                    value={feedPerBirdGrams}
                    unit="گرم در روز"
                    color={feedPerBirdGrams === 0 ? 'neutral' : feedPerBirdGrams <= 150 ? 'accent' : 'warn'}
                    noFormat
                    onClick={() => nav('/dlg')}
                  />
                  <KpiCard
                    icon="water"
                    label="آب/پرنده"
                    value={waterPerBirdMl}
                    unit="میلی‌لیتر در روز"
                    color={waterPerBirdMl === 0 ? 'neutral' : waterPerBirdMl <= 300 ? 'info' : 'warn'}
                    noFormat
                    onClick={() => nav('/dlg')}
                  />
                            <KpiCard
              icon="broken_egg" label={t('broken_egg')}
              value={brokenToday}
              unit={t('unit_pcs')}
              color={brokenToday > 0 ? 'warn' : 'neutral'}
              onClick={() => nav('/egg')}
            />
            <KpiCard
              icon="water"
              label="آب مصرفی"
              value={waterToday}
              unit={t('unit_liter')}
              color={toKpiTone(evaluateMetric({ value: waterToday, polarity: 'categorical-presence', zeroIsNeutral: true, favorableTone: 'info' }).tone)}
              onClick={() => nav('/dlg')}
            />
            <KpiCard
              icon="humidity" label="رطوبت سالن"
              value={humidToday > 0 ? humidToday : '—'}
              unit={humidToday > 0 ? '٪' : t('not_recorded')}
              color={humidToday === 0 ? 'neutral' : toKpiTone(evaluateMetric({ value: humidToday, polarity: 'lower-is-better', optMax: 70, warnHigh: 70, favorableTone: 'info' }).tone)}
              noFormat
              onClick={() => nav('/dlg')}
            />
          </div>
    </>
  );
}