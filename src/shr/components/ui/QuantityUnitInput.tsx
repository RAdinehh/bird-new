import { t } from '../../domain/dictionary';
import { getGlobalFormat } from '../../units/useFormat';
import { NumField } from './Input';
import { Select } from './Select';
import { Field } from './Field';
import { toFa, toEn } from '../../utils/fa';
import { AppIcon } from '../../icons/AppIcons';
import { UI_TOKENS } from '../../ui/uiTokens';

export interface UnitOption {
  value: string;
  label: string;
  factor: number;
}

interface Props {
  value: string | number;
  onChange: (val: string) => void;
  unit: string;
  onUnitChange: (unit: string) => void;
  options: UnitOption[];
  error?: string;
  placeholder?: string;
  onTouch?: () => void;
  label?: string;
  layout?: 'stack' | 'grid';
}

export function QuantityUnitInput({ value, onChange, unit, onUnitChange, options, error, placeholder, onTouch, label, layout = 'stack' }: Props) {
  const currentUnit = options.find(o => o.value === unit);
  const baseUnitOpt = options.find(o => o.factor === 1) || options[0];

  const numStr = String(value);
  const numVal = parseFloat(toEn(numStr));
  const isValidNum = !isNaN(numVal) && numVal > 0;
  const showPreview = isValidNum && currentUnit && currentUnit.factor !== 1 && baseUnitOpt;

  if (layout === 'grid') {
    return (
      <>
        <div style={{ minWidth: 0, gridColumn: options.length === 1 ? 'span 2' : undefined }}>
          <Field label={label || t('label_amount')} error={error} onTouch={onTouch}>
            <NumField
              placeholder={placeholder || '۰'}
              value={value}
              onChange={e => onChange(e.target.value)}
              min={0}
              unit={options.length === 1 ? options[0].label : undefined}
            />
          </Field>
        </div>
        {options.length > 1 && (
          <div style={{ minWidth: 0 }}>
            <Field label={t('label_unit')}>
              <Select value={unit} onChange={e => onUnitChange(e.target.value)}>
                {options.map(o => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </Select>
            </Field>
          </div>
        )}
        {showPreview && (
          <div style={{ gridColumn: '1 / -1', fontSize: 'var(--fs-xs)', color: 'var(--accent)', fontWeight: 600, marginTop: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            <AppIcon name="alert_info" size={UI_TOKENS.icon.inlineHint} aria-hidden="true" style={{ marginLeft: 4 }} />{getGlobalFormat().num(numVal)} {currentUnit?.label} = {getGlobalFormat().num(numVal * (currentUnit?.factor || 1))} {baseUnitOpt?.label}
          </div>
        )}
      </>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, minWidth: 0 }}>
      <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <Field label={label || "مقدار مصرفی"} error={error} onTouch={onTouch}>
            <NumField
              placeholder={placeholder || '۰'}
              value={value}
              onChange={e => onChange(e.target.value)}
              min={0}
            />
          </Field>
        </div>
        {options.length > 1 && (
          <div style={{ flex: 1, minWidth: 0 }}>
            <Field label={t('label_unit')}>
              <Select value={unit} onChange={e => onUnitChange(e.target.value)}>
                {options.map(o => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </Select>
            </Field>
          </div>
        )}
      </div>
      {showPreview && (
        <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--accent)', fontWeight: 600, marginTop: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          <AppIcon name="alert_info" size={UI_TOKENS.icon.inlineHint} aria-hidden="true" style={{ marginLeft: 4 }} />{getGlobalFormat().num(numVal)} {currentUnit?.label} = {getGlobalFormat().num(numVal * (currentUnit?.factor || 1))} {baseUnitOpt?.label}
        </div>
      )}
    </div>
  );
}
