import { useMemo } from 'react';
import { KpiCard, KpiGrid } from '../../../shr/components/ui/KpiCard';
import { useFormat } from '../../../shr/units/useFormat';
import { evaluateMetric, toKpiTone } from '../../../shr/ui/uiTokens';
import type { Hall } from '../store';

interface FlockSummary {
  id: string;
  hallId?: string | null;
  status?: string;
  currentCount?: number | null;
}

interface Props {
  halls: Hall[];
  flocks: FlockSummary[];
}

export default function HallsKpiBar({ halls, flocks }: Props) {
  const fmt = useFormat();

  const summary = useMemo(() => {
    const hallCount = halls.length;
    const totalCapacity = halls.reduce((sum, h) => sum + (Number(h.capacity) || 0), 0);
    const hallIds = new Set(halls.map(h => h.id));
    const occupiedBirds = (flocks || [])
      .filter(f => f.status === 'active' && f.hallId && hallIds.has(f.hallId))
      .reduce((sum, f) => sum + (Number(f.currentCount) || 0), 0);

    const occupancyPct =
      totalCapacity > 0 ? Math.min(100, Math.round((occupiedBirds / totalCapacity) * 1000) / 10) : 0;

    return { hallCount, totalCapacity, occupancyPct };
  }, [halls, flocks]);

  

  const capTone = toKpiTone(
    evaluateMetric({
      value: summary.totalCapacity,
      polarity: 'categorical-presence',
      zeroIsNeutral: true,
      favorableTone: 'info',
    }).tone
  );

  const occTone = toKpiTone(
    evaluateMetric({
      value: summary.occupancyPct,
      polarity: 'higher-is-better',
      optMin: 50,
      warnLow: 20,
      critLow: 0,
      zeroIsNeutral: true,
    }).tone
  );

  return (
    <KpiGrid columns={3}>
      <KpiCard
        size="sm"
        icon="hall"
        moduleId="hal"
        label="تعداد سالن‌ها"
        value={fmt.count(summary.hallCount)}
        tone="neutral"
      />
      <KpiCard
        size="sm"
        icon="capacity"
        moduleId="hal"
        label="ظرفیت کل"
        value={fmt.count(summary.totalCapacity)}
        tone={capTone}
      />
      <KpiCard
        size="sm"
        icon="percent"
        moduleId="hal"
        label="درصد اشغال"
        value={summary.occupancyPct > 0 ? `${fmt.num(summary.occupancyPct)}٪` : fmt.count(0)}
        tone={occTone}
      />
    </KpiGrid>
  );
}
