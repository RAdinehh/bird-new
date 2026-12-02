import { SectionHeader } from '../../../../../shr/components/SectionHeader';
/**
 * HealthSection.tsx — گروه ۵: سلامت
 *
 * شامل: تلفات + اهداف + نقاط کلیدی
 */
import SettingsGroup from '../../../SettingsGroup';
import { MortalityEditor, TargetsEditor, MilestonesEditor } from '../editors';
import type { SectionProps } from './types';
import { isChanged } from './types';
import { useFormat } from '../../../../../shr/units/useFormat';
import OverridableField from './OverridableField';
import { HELP } from '../../../../../shr/help/helpTexts';

export default function HealthSection({ std, def, updateBird, overrides, setOverride, clearOverride }: SectionProps) {
  const fmt = useFormat();
  const mortChanged = isChanged(std.mortality, def.mortality) || std.mortalityTotalPct !== def.mortalityTotalPct;
  const targetsChanged = isChanged(std.targets, def.targets);
  const milestonesChanged = isChanged(std.keyMilestones, def.keyMilestones);
  const changed = mortChanged || targetsChanged || milestonesChanged;

  const subtitle = changed
    ? 'تغییر یافته'
    : `${fmt.int(std.mortality.length)} مرحله • کل ${fmt.num(std.mortalityTotalPct)}٪`;

  const onOver = (path: string) => (v: any) => setOverride?.(path, v);
  const onReset = (path: string) => () => clearOverride?.(path);

  return (
    <SettingsGroup
      icon="vet_stethoscope"
      title="سلامت"
      help={HELP.set.standards.health}
      subtitle={subtitle}
      exclusiveGroup="std-sections"
      persist={false}
      tone="danger"
    >
      {/* تلفات */}
      <div style={{ marginBottom: 12 }}>
        <SectionHeader icon="mortality" title="تلفات مجاز" />
        <MortalityEditor
          mortality={std.mortality}
          onChange={(mortality: any) => updateBird({ mortality })}
        />
        <div style={{ marginTop: 10 }}>
          <OverridableField
            label="تلفات کل چرخه"
            value={std.mortalityTotalPct}
            defaultValue={def.mortalityTotalPct}
            unit="٪"
            type="number"
            min={0} max={100}
            decimals={1}
            onOverride={onOver('mortalityTotalPct')}
            onClear={onReset('mortalityTotalPct')}
          />
        </div>
      </div>

      {/* اهداف عملکردی */}
      <div style={{ marginBottom: 12, paddingTop: 12, borderTop: '1px dashed var(--border)' }}>
        <SectionHeader icon="target" title="اهداف عملکردی" />
        <TargetsEditor std={std} def={def} updateBird={updateBird} />
      </div>

      {/* نقاط کلیدی */}
      <div style={{ paddingTop: 12, borderTop: '1px dashed var(--border)' }}>
        <SectionHeader icon="lightbulb_idea_gold" title="نقاط کلیدی" />
        <MilestonesEditor std={std} def={def} updateBird={updateBird} />
      </div>
    </SettingsGroup>
  );
}
