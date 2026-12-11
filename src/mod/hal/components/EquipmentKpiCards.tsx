/**
 * EquipmentKpiCards — ۳ کارت KPI بالای لیست تجهیزات
 * الگو: FOUNDATION-PATTERNS ب۲۲ (KPI Cards)
 */
import { OptionIcon } from '../../../shr/components/OptionIcon';
import { useFormat } from '../../../shr/units/useFormat';

import { toFa } from '../../../shr/utils/fa';
import { resolveSemanticIconKey } from '../../../shr/icons/semanticConcepts';
import { UI_TOKENS } from '../../../shr/ui/uiTokens';

interface Props {
  total: number;
  categories: number;
  totalValue: number;
  needRepair: number;
}

interface KpiCardProps {
  icon: string | React.ReactNode;
  label: string;
  value: string;
  tone: 'accent' | 'warn' | 'danger';
}

function KpiCard({ icon, label, value, tone }: KpiCardProps) {
  const color = `var(--${tone})`;
  const soft = tone === 'accent' ? 'var(--accent-soft)' : tone === 'warn' ? 'var(--warn-soft)' : 'var(--danger-soft)';
  return (
    <div className="pm-ui-kpi-card" data-tone={tone} style={{
      padding: 'var(--pad-tight)',
      background: 'var(--card-solid)',
      border: '1px solid var(--border)',
      borderRadius: 'var(--r-md)',
      display: 'flex',
      flexDirection: 'column',
      gap: 4,
      minWidth: 0,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <span style={{
          width: 24, height: 24,
          borderRadius: 'var(--r-sm)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          background: soft, color,
          overflow: 'hidden',
          flexShrink: 0,
        }}>{typeof icon === 'string' ? <OptionIcon icon={resolveSemanticIconKey(icon)} size={UI_TOKENS.icon.inlineHint} moduleId="hal" /> : icon}</span>
        <span style={{
          fontSize: 'var(--fs-2xs)',
          opacity: 0.9,
          color: 'var(--muted)',
          fontWeight: 600,
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
        }}>{label}</span>
      </div>
      <div style={{
        fontSize: 'var(--fs-sm)',
        fontWeight: 700,
        color,
        fontVariantNumeric: 'tabular-nums',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
      }}>{value}</div>
    </div>
  );
}

export default function EquipmentKpiCards({ total, categories, totalValue, needRepair }: Props) {
  const fmt = useFormat();
  if (total === 0) return null;

  const valueText = totalValue >= 1_000_000_000
    ? `${fmt.money(totalValue)}`
    : totalValue >= 1_000_000
      ? `${fmt.money(totalValue)}`
      : `${fmt.money(totalValue)}`;

  return (
    <div style={{
      display: 'grid',
      gridTemplateColumns: '1fr 1fr 1fr',
      gap: 'var(--sp-2)',
    }}>
      <KpiCard
        icon="equipment"
        label="کل تجهیزات"
        value={`${fmt.count(total)} مورد در ${fmt.count(categories)} دسته`}
        tone="accent"
      />
      <KpiCard
        icon="coin_stack_gold"
        label="ارزش کل"
        value={valueText}
        tone="accent"
      />
      <KpiCard
        icon="equip_service"
        label="نیاز به سرویس"
        value={fmt.count(needRepair)}
        tone={needRepair > 0 ? 'danger' : 'accent'}
      />
    </div>
  );
}
