import { useMemo } from 'react';
import { t } from '../../../shr/domain/dictionary';
import { KpiCard, KpiGrid } from '../../../shr/components/ui/KpiCard';
import { useFormat } from '../../../shr/units/useFormat';
import { evaluateMetric, toKpiTone } from '../../../shr/ui/uiTokens';
import type { DailyLog } from '../store';

interface FlockLike {
  id: string;
}

interface Props {
  todaysLogs: DailyLog[];
  activeFlocks: FlockLike[];
  tab?: 'today' | 'history' | 'archive' | 'aggregate';
}

export default function DailyLogsKpiBar({ todaysLogs, activeFlocks, tab = 'today' }: Props) {
  const fmt = useFormat();
  const isHistory = tab === 'history' || tab === 'archive';

  const stats = useMemo(() => {
    const activeIds = new Set(activeFlocks.map(f => f.id));
    const filteredLogs = todaysLogs || [];
    const loggedFlockIds = new Set(
      filteredLogs
        .filter(l => !activeIds.size || activeIds.has(l.flockId))
        .map(l => l.flockId)
    );
    const loggedCount = isHistory ? filteredLogs.length : loggedFlockIds.size;
    const totalActive = activeFlocks.length;
    const deathsSum = filteredLogs.reduce((sum, l) => sum + (Number(l.deathsCount) || 0), 0);
    const feedSum = filteredLogs.reduce((sum, l) => {
      const consumed = Number(l.feedConsumed);
      if (Number.isFinite(consumed) && consumed > 0) return sum + consumed;
      const delivered = Number(l.feedDelivered);
      return sum + (Number.isFinite(delivered) && delivered > 0 ? delivered : 0);
    }, 0);

    return { loggedCount, totalActive, deathsSum, feedSum };
  }, [todaysLogs, activeFlocks, isHistory]);

  const coverageTone =
    stats.loggedCount === 0
      ? 'neutral'
      : !isHistory && stats.totalActive > 0 && stats.loggedCount >= stats.totalActive
        ? 'accent'
        : isHistory
          ? 'info'
          : 'warn';

  const deathsTone = toKpiTone(
    evaluateMetric({
      value: stats.deathsSum,
      polarity: 'lower-is-better',
      optMax: 0,
      warnHigh: isHistory ? 10 : 1,
      critHigh: isHistory ? 50 : 5,
      zeroIsNeutral: true,
    }).tone
  );

  const feedTone = toKpiTone(
    evaluateMetric({
      value: stats.feedSum,
      polarity: 'categorical-presence',
      zeroIsNeutral: true,
      favorableTone: 'info',
    }).tone
  );

  const coverageDisplay =
    !isHistory && stats.totalActive > 0
      ? fmt.count(stats.loggedCount) + ' / ' + fmt.count(stats.totalActive)
      : fmt.count(stats.loggedCount);

  if ([stats.loggedCount, stats.deathsSum, stats.feedSum].every(v => v <= 0)) return null;

  const cleanFeed = Math.round(stats.feedSum * 10) / 10;
  const feedStr = Number.isInteger(cleanFeed) ? String(cleanFeed) : String(cleanFeed).replace(/(\.\d*?[1-9])0+$/, '$1');

  return (
    <KpiGrid columns={3}>
      <KpiCard
        size="sm"
        icon={isHistory ? 'history' : 'cal_today'}
        moduleId="dlg"
        label={isHistory ? 'تعداد ثبت‌ها' : 'ثبت امروز'}
        value={coverageDisplay}
        unit={isHistory ? 'ركورد' : t('flock')}
        tone={coverageTone}
      />
      <KpiCard
        size="sm"
        icon="mortality"
        moduleId="dlg"
        label={isHistory ? 'مجموع تلفات' : 'تلفات امروز'}
        value={fmt.count(stats.deathsSum)}
        unit="قطعه"
        tone={deathsTone}
      />
      <KpiCard
        size="sm"
        icon="feed"
        moduleId="dlg"
        label={isHistory ? 'مجموع دان' : 'دان مصرفی'}
        value={fmt.num(Number(feedStr))}
        unit={t('unit_kg')}
        tone={feedTone}
      />
    </KpiGrid>
  );
}
