import { useMemo } from 'react';
import { KpiCard, KpiGrid } from '../../../shr/components/ui/KpiCard';
import { useFormat } from '../../../shr/units/useFormat';
import { t } from '../../../shr/domain/dictionary';
import type { Item, Movement } from '../store';
import { getWarehouseKpi } from '../analytics';
import { evaluateMetric, toKpiTone } from '../../../shr/ui/uiTokens';

interface Props {
  items: Item[];
  movements: Movement[];
}

export default function WarehouseKpiBar({ items, movements }: Props) {
  const fmt = useFormat();
  const kpi = useMemo(() => getWarehouseKpi(items, movements), [items, movements]);

  const alertsTotal =
    kpi.criticalStockCount +
    kpi.lowStockCount +
    kpi.expiringSoonCount +
    kpi.expiredCount;

  const alertTone = toKpiTone(
    evaluateMetric({
      value: alertsTotal,
      polarity: 'lower-is-better',
      optMax: 0,
      warnHigh: 1,
      critHigh: 3,
      zeroIsNeutral: true,
    }).tone
  );

  return (
    <KpiGrid columns={3}>
      <KpiCard
        size="sm"
        icon="inventory"
        moduleId="whs"
        label="اقلام فعال"
        value={fmt.count(kpi.activeCount)}
        unit={kpi.activeCount > 0 ? t('label_item_count') : undefined}
        tone={kpi.activeCount > 0 ? 'info' : 'neutral'}
      />
      <KpiCard
        size="sm"
        icon="coin_stack_gold"
        moduleId="whs"
        label="ارزش کل انبار"
        value={fmt.money(kpi.totalValue, { compact: true, withUnit: false })}
        fullValue={fmt.money(kpi.totalValue)}
        tone={kpi.totalValue > 0 ? 'accent' : 'neutral'}
      />
      <KpiCard
        size="sm"
        icon="warning"
        moduleId="whs"
        label="هشدارهای فعال"
        value={fmt.count(alertsTotal)}
        unit={alertsTotal > 0 ? t('label_item_count') : undefined}
        tone={alertTone}
      />
    </KpiGrid>
  );
}
