import { t } from '../../../shr/domain/dictionary';
/**
 * FlocksKpiCards — ۳ کارت KPI بالای لیست گله‌ها
 * الگو: FOUNDATION-PATTERNS ب۲۲ (KPI Cards) — متصل به KpiGrid/KpiCard مشترک
 */
import { KpiCard, KpiGrid } from '../../../shr/components/ui/KpiCard';
import { useFormat } from '../../../shr/units/useFormat';
import { resolveSemanticIconKey } from '../../../shr/icons/semanticConcepts';

interface Props {
  totalFlocks: number;
  totalBirds: number;
  totalValue: number;
}

function splitCompactValue(formatted: string): { num: string; unit?: string } {
  const parts = formatted.trim().split(/\s+/);
  if (parts.length <= 1) return { num: formatted.trim() };
  return { num: parts[0], unit: parts.slice(1).join(' ') };
}

export default function FlocksKpiCards({ totalFlocks, totalBirds, totalValue }: Props) {
  const fmt = useFormat();
  if (totalFlocks === 0) return null;

  const compactMoney = splitCompactValue(fmt.money(totalValue, { compact: true, withUnit: false }));

  return (
    <KpiGrid columns={3}>
      <KpiCard
        size="sm"
        icon={resolveSemanticIconKey('flock')}
        prefer="svg"
        moduleId="flk"
        label="کل گله‌ها"
        value={fmt.count(totalFlocks)}
        unit={t('flock')}
        tone="accent"
      />
      <KpiCard
        size="sm"
        icon={resolveSemanticIconKey('bird')}
        prefer="svg"
        moduleId="flk"
        label="کل پرنده‌ها"
        value={fmt.count(totalBirds)}
        unit={t('bird')}
        tone="purple"
      />
      <KpiCard
        size="sm"
        icon={resolveSemanticIconKey('coin_stack_gold')}
        prefer="svg"
        moduleId="flk"
        label="ارزش کل"
        value={compactMoney.num}
        unit={compactMoney.unit}
        fullValue={fmt.money(totalValue)}
        tone="info"
      />
    </KpiGrid>
  );
}
