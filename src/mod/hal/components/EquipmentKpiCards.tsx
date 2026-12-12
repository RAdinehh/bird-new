import { KpiCard, KpiGrid } from '../../../shr/components/ui/KpiCard';
import { useFormat } from '../../../shr/units/useFormat';
import { t } from '../../../shr/domain/dictionary';
import { evaluateMetric, toKpiTone } from '../../../shr/ui/uiTokens';
import { resolveMetricTone } from '../../../shr/ui/semanticDomain';

interface Props {
  total: number;
  categories: number;
  totalValue: number;
  needRepair: number;
}

export default function EquipmentKpiCards({ total, categories, totalValue, needRepair }: Props) {
  const fmt = useFormat();

  const repairMetric = evaluateMetric({
    value: needRepair,
    polarity: 'lower-is-better',
    optMax: 0,
    warnHigh: 1,
    critHigh: 3,
    zeroIsNeutral: true,
  });
  const repairTone = toKpiTone(repairMetric.tone);
  const semanticRepairTone = resolveMetricTone({
    actual: needRepair,
    target: 0,
    polarity: 'lower-is-better',
  });
  void semanticRepairTone;

  return (
    <KpiGrid columns={3}>
      <KpiCard
        size="sm"
        icon="wrench"
        moduleId="hal"
        label={t('equipment')}
        value={fmt.count(total)}
        unit={categories > 0 ? `${fmt.count(categories)} ${t('label_item_count')}` : undefined}
        tone={total > 0 ? 'info' : 'neutral'}
      />
      <KpiCard
        size="sm"
        icon="coin_stack_gold"
        moduleId="hal"
        label="ارزش کل"
        value={fmt.money(totalValue, { compact: true, withUnit: false })}
        unit={totalValue > 0 ? t('unit_toman') : undefined}
        fullValue={fmt.money(totalValue)}
        tone={totalValue > 0 ? 'accent' : 'neutral'}
      />
      <KpiCard
        size="sm"
        icon="alert"
        moduleId="hal"
        label="نیاز به سرویس"
        value={fmt.count(needRepair)}
        unit={needRepair > 0 ? t('label_item_count') : undefined}
        tone={repairTone}
      />
    </KpiGrid>
  );
}
