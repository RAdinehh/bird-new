import { t } from '../domain/dictionary';
import { useFormat } from '../units/useFormat';
import { toEn } from '../utils/fa';
import { Btn, Field, Input, NumField } from './ui';
import { OptionIcon } from './OptionIcon';
import { UI_TOKENS } from '../ui/uiTokens';
import { HELP } from '../help/helpTexts';

export interface SubUnitItem {
  name: string;
  factor: number;
}

export interface SubUnitEditorProps {
  subUnits: SubUnitItem[];
  onChange: (next: SubUnitItem[]) => void;
  unitLabel: string;
  presets?: readonly SubUnitItem[];
  moduleId?: string;
}

/**
 * SubUnitEditor — کامپوننت مشترک تعریف واحدهای فرعی و ضریب تبدیل
 * بدون hint ایستا زیر کادر؛ توضیحات تخصصی از طریق علامت سؤال مشترک (HELP.whs.item.subUnits)
 */
export default function SubUnitEditor({
  subUnits,
  onChange,
  unitLabel,
  presets = [],
  moduleId = 'whs',
}: SubUnitEditorProps) {
  const fmt = useFormat();
  const existingNames = new Set((subUnits || []).map((s) => String(s.name || '').trim()));
  const availablePresets = presets.filter((p) => !existingNames.has(p.name));

  return (
    <Field label="واحدهای فرعی" help={HELP.whs.item.subUnits}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {availablePresets.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {availablePresets.map((preset) => (
              <button
                key={preset.name}
                type="button"
                onClick={() => onChange([...(subUnits || []), { name: preset.name, factor: preset.factor }])}
                style={{
                  fontSize: 'var(--fs-xs)',
                  padding: '4px 10px',
                  borderRadius: 'var(--r-sm)',
                  border: '1px dashed var(--accent)',
                  background: 'var(--accent-soft)',
                  color: 'var(--accent)',
                  fontWeight: 600,
                  cursor: 'pointer',
                  fontFamily: 'inherit',
                }}
              >
                + {preset.name} ({fmt.num(preset.factor)} {unitLabel})
              </button>
            ))}
          </div>
        )}

        {(subUnits || []).map((su, idx) => (
          <div
            key={idx}
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
              paddingBottom: 8,
              borderBottom: '1px dashed var(--border)',
            }}
          >
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <div style={{ flex: 1 }}>
                <Input
                  placeholder="مثلاً شانه یا کیسه"
                  value={su.name}
                  onChange={(e) => {
                    const next = (subUnits || []).map((s, i) => (i === idx ? { ...s, name: e.target.value } : s));
                    onChange(next);
                  }}
                />
              </div>
              <div style={{ flex: 1 }}>
                <NumField
                  placeholder="معادل"
                  value={String(su.factor || '')}
                  onChange={(e) => {
                    const next = (subUnits || []).map((s, i) =>
                      i === idx ? { ...s, factor: parseFloat(toEn(e.target.value)) || 0 } : s
                    );
                    onChange(next);
                  }}
                  unit={unitLabel}
                  min={0}
                />
              </div>
              <Btn
                variant="danger-outline"
                onClick={() => onChange((subUnits || []).filter((_, i) => i !== idx))}
              >
                ×
              </Btn>
            </div>
            <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--accent)', fontWeight: 600 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <OptionIcon icon="alert_info" size={UI_TOKENS.icon.inlineHint} moduleId={moduleId} /> ۱{' '}
                {su.name || 'واحد فرعی'} = {su.factor || '؟'} {unitLabel}
              </span>
            </div>
          </div>
        ))}

        <Btn onClick={() => onChange([...(subUnits || []), { name: '', factor: 0 }])}>
          + افزودن واحد فرعی
        </Btn>
      </div>
    </Field>
  );
}
