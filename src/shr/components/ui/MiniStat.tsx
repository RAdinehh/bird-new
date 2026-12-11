import { OptionIcon } from '../OptionIcon';
import { getGlobalFormat } from '../../units/useFormat';
import { UI_TOKENS, toCssToneVars, type SemanticTone } from '../../../shr/ui/uiTokens';

type KpiColorKey = 'accent' | 'warn' | 'danger' | 'info' | 'purple' | 'neutral';

interface MiniStatProps {
  label: string;
  icon?: string;
  value: number | string;
  suffix?: string;
  color?: KpiColorKey | string;
  noFormat?: boolean;
  variant?: 'box' | 'plain';
  allowZeroColor?: boolean;
}

const KNOWN_TONES = new Set<SemanticTone>(['accent', 'success', 'warn', 'danger', 'info', 'purple', 'neutral']);

function resolveToneVars(color: KpiColorKey | string, isZeroNeutral: boolean) {
  if (isZeroNeutral) {
    return toCssToneVars('neutral');
  }
  if (color.startsWith('var(')) {
    const match = color.match(/^var(--([a-z]+))$/);
    if (match && KNOWN_TONES.has(match[1] as SemanticTone)) {
      return toCssToneVars(match[1] as SemanticTone);
    }
    return { fg: color, soft: 'var(--input-bg)', border: 'var(--border)' };
  }
  if (KNOWN_TONES.has(color as SemanticTone)) {
    return toCssToneVars(color as SemanticTone);
  }
  return { fg: `var(--${color})`, soft: `var(--${color}-soft, var(--input-bg))`, border: 'var(--border)' };
}

export function MiniStat({
  icon,
  label,
  value,
  suffix = '',
  color = 'accent',
  noFormat,
  variant = 'box',
  allowZeroColor = false,
}: MiniStatProps) {
  const numericZero = typeof value === 'number' && value === 0;
  const tv = resolveToneVars(color, numericZero && !allowZeroColor);

  if (variant === 'plain') {
    const display = typeof value === 'number'
      ? (noFormat ? getGlobalFormat().code(String(value)) : getGlobalFormat().num(value))
      : String(value);
    return (
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--muted)', marginBottom: 2 }}>
          {icon ? (
            <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
              <OptionIcon icon={icon} size={UI_TOKENS.icon.inlineHint} />
              <span>{label}</span>
            </span>
          ) : label}
        </div>
        <div style={{ fontSize: 'var(--fs-md)', fontWeight: 700, color: tv.fg, fontVariantNumeric: 'tabular-nums' }}>
          {display}
        </div>
      </div>
    );
  }

  const display = typeof value === 'number'
    ? (noFormat ? getGlobalFormat().code(String(Math.round(value))) : getGlobalFormat().num(Math.round(value * 100) / 100))
    : String(value);

  return (
    <div
      style={{
        padding: '8px 10px',
        background: 'var(--card)',
        border: '1px solid var(--border)',
        borderRadius: 'var(--r-md)',
        textAlign: 'center',
        minHeight: 60,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 3,
      }}
    >
      <div
        style={{
          fontSize: 11,
          color: 'var(--muted)',
          fontWeight: 600,
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
        }}
      >
        {icon ? (
          <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
            <OptionIcon icon={icon} size={UI_TOKENS.icon.inlineHint} />
            <span>{label}</span>
          </span>
        ) : label}
      </div>
      <div
        style={{
          fontSize: 'clamp(13px, 3.5vw, 16px)',
          fontWeight: 800,
          color: tv.fg,
          fontVariantNumeric: 'tabular-nums',
          lineHeight: 1.15,
          wordBreak: 'break-word',
        }}
      >
        {display}{suffix}
      </div>
    </div>
  );
}
