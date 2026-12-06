import { useMemo } from 'react';
import { KpiCard } from '../../../shr/components/ui/KpiCard';
import { useFormat } from '../../../shr/units/useFormat';
import type { Item, Movement } from '../store';
import { getWarehouseKpi } from '../analytics';

interface Props {
  items: Item[];
  movements: Movement[];
}

export default function WarehouseKpiBar({ items, movements }: Props) {
  const fmt = useFormat();
  const kpi = useMemo(() => getWarehouseKpi(items, movements), [items, movements]);
  if (kpi.activeCount === 0) return null;

  const alertsTotal =
    kpi.criticalStockCount +
    kpi.lowStockCount +
    kpi.expiringSoonCount +
    kpi.expiredCount;

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
        gap: 'var(--sp-2)',
        marginBottom: 10,
      }}
    >
      <KpiCard
        icon="inventory"
        label="اقلام فعال"
        value={kpi.activeCount}
        tone="accent"
      />
      <KpiCard
        icon="coin_stack_gold"
        label="ارزش کل انبار"
        value={fmt.money(kpi.totalValue, { compact: true, withUnit: false })}
        fullValue={fmt.money(kpi.totalValue)}
        tone="info"
      />
      <KpiCard
        icon="stock_out"
        label="هشدارهای فعال"
        value={alertsTotal}
        tone={alertsTotal > 0 ? 'danger' : 'accent'}
      />
    </div>
  );
}
