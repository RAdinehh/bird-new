import { resolveCategoryIconKey } from '../../../shr/components/uiIconRegistry';
import { OptionIcon } from '../../../shr/components/OptionIcon';
/**
 * GroupKpiRow.tsx — کارت KPI گروه گله
 * جدا شده از GroupsPage.tsx
 */
import { useFormat } from '../../../shr/units/useFormat';



import type { FlockGroup } from '../store';
import { useGroupKpi } from '../hooks/useGroupKpi';
import { toFa } from '../../../shr/utils/fa';
import { UI_TOKENS } from '../../../shr/ui/uiTokens';
import { AppIcon } from '../../../shr/icons/AppIcons';

export interface GroupKpiRowProps {
  group: FlockGroup;
  onOpen: () => void;
}

export function GroupKpiRow({ group, onOpen }: GroupKpiRowProps) {
  const fmt = useFormat();
  const kpi = useGroupKpi(group.id);
  if (kpi.flockCount === 0) return null;

  const profitTone = kpi.totalProfit > 0 ? 'var(--accent)' : kpi.totalProfit < 0 ? 'var(--danger)' : 'var(--muted)';
  const mortalityTone = kpi.mortalityRate > 5 ? 'var(--danger)' : kpi.mortalityRate > 3 ? 'var(--warn)' : 'var(--accent)';

  return (
    <div
      className="pm-ui-kpi-row"
      onClick={onOpen}
      style={{
        marginTop: 8,
        paddingTop: 8,
        borderTop: '1px dashed var(--border)',
        display: 'flex',
        gap: 14,
        flexWrap: 'wrap',
        fontSize: 11,
        color: 'var(--muted)',
        alignItems: 'center',
        cursor: 'pointer',
      }}
      title="کلیک برای گزارش کامل"
    >
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><OptionIcon icon="flock" prefer="svg" size={UI_TOKENS.icon.sectionHeader} moduleId="flk" /> <b style={{ color: 'var(--text)' }}>{fmt.count(kpi.totalCurrent)}</b></span>
      {(kpi.totalMale > 0 || kpi.totalFemale > 0) && (
        <span title="نر / ماده"><AppIcon name="sex_male" size={UI_TOKENS.icon.inlineHint} style={{ marginLeft: 2 }} />{fmt.count(kpi.totalMale)} / <AppIcon name="sex_female" size={UI_TOKENS.icon.inlineHint} style={{ marginLeft: 2 }} />{fmt.count(kpi.totalFemale)}</span>
      )}
      {kpi.totalDeaths > 0 && (
        <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}><OptionIcon icon={resolveCategoryIconKey('production', 'mortality')} prefer="svg" size={UI_TOKENS.icon.inlineHint} moduleId="flk" /><b style={{ color: mortalityTone }}>{fmt.count(kpi.totalDeaths)}</b> ({fmt.num(kpi.mortalityRate)}٪)</span>
      )}
      {kpi.totalCost > 0 && <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><OptionIcon icon="cash" size={UI_TOKENS.icon.inlineHint} moduleId="flk" /> <b style={{ color: 'var(--text)' }}>{fmt.num(kpi.totalCost / 1_000_000)}M</b></span>}
      {kpi.totalRevenue > 0 && <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><OptionIcon icon="profit_trend" size={UI_TOKENS.icon.inlineHint} moduleId="flk" /> <b style={{ color: profitTone }}>{fmt.num(kpi.totalProfit / 1_000_000)}M</b></span>}
    </div>
  );
}
