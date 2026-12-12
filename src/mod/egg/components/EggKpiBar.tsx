import { useMemo } from 'react';
import { KpiCard, KpiGrid } from '../../../shr/components/ui/KpiCard';
import { useFormat } from '../../../shr/units/useFormat';
import { evaluateMetric, toKpiTone } from '../../../shr/ui/uiTokens';
import { healthyCount, type EggProduction } from '../store';

export default function EggKpiBar({ records }: { records: EggProduction[] }) {
  const fmt = useFormat();

  const stats = useMemo(() => {
    const list = records || [];
    let totalEggs = 0;
    let healthyEggs = 0;
    let brokenOrWaste = 0;
    for (const r of list) {
      const h = healthyCount(r);
      const waste = (Number(r.brokenCount) || 0) + (Number(r.softCount) || 0) + (Number(r.dirtyCount) || 0);
      const rowTotal = Number(r.totalCount) || (h + waste);
      healthyEggs += h;
      brokenOrWaste += waste;
      totalEggs += rowTotal;
    }
    return { totalEggs, healthyEggs, brokenOrWaste };
  }, [records]);

  const brokenTone = toKpiTone(
    evaluateMetric({
      value: stats.brokenOrWaste,
      polarity: 'lower-is-better',
      optMax: 0,
      warnHigh: 5,
      critHigh: 20,
      zeroIsNeutral: true,
    }).tone
  );

  return (
    <KpiGrid columns={3}>
      <KpiCard
        size="sm"
        icon="egg"
        moduleId="egg"
        label="کل تخم"
        value={fmt.count(stats.totalEggs)}
        tone={stats.totalEggs > 0 ? 'info' : 'neutral'}
      />
      <KpiCard
        size="sm"
        icon="check"
        moduleId="egg"
        label="تخم سالم"
        value={fmt.count(stats.healthyEggs)}
        tone={stats.healthyEggs > 0 ? 'accent' : 'neutral'}
      />
      <KpiCard
        size="sm"
        icon="alert"
        moduleId="egg"
        label="شکسته/ضایعات"
        value={fmt.count(stats.brokenOrWaste)}
        tone={brokenTone}
      />
    </KpiGrid>
  );
}
