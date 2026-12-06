import { getGlobalFormat } from '../../units/useFormat';
import React, { useState } from 'react';
import { OptionIcon } from '../OptionIcon';
import { toFa } from '../../utils/fa';
import { UI_TOKENS } from '../../../shr/ui/uiTokens';

export type KpiTone = 'accent' | 'warn' | 'danger' | 'info' | 'purple';

interface KpiCardProps {
  icon: React.ReactNode;
  label: string;
  value: number | string;
  unit?: string;
  sub?: string;
  color?: KpiTone;
  tone?: KpiTone;
  onClick?: () => void;
  noFormat?: boolean;
  size?: 'md' | 'lg';
  fullValue?: string;
}

export function KpiCard({
  icon, label, value, unit, sub, color, tone, onClick, noFormat, size = 'md', fullValue,
}: KpiCardProps) {
  const [showExact, setShowExact] = useState(false);
  const finalColor: KpiTone = color || tone || 'accent';
  const colors: Record<KpiTone, { bg: string; fg: string; border: string }> = {
    accent: { bg: 'var(--accent-soft)', fg: 'var(--accent)', border: 'var(--accent-border)' },
    warn:   { bg: 'var(--warn-soft)',   fg: 'var(--warn)',   border: 'var(--warn)' },
    danger: { bg: 'var(--danger-soft)', fg: 'var(--danger)', border: 'var(--danger)' },
    info:   { bg: 'var(--info-soft)',   fg: 'var(--info)',   border: 'var(--info)' },
    purple: { bg: 'var(--purple-soft)', fg: 'var(--purple)', border: 'var(--purple)' },
  };
  const c = colors[finalColor] || colors.accent;
  const displayValue = typeof value === 'number'
    ? (noFormat ? getGlobalFormat().code(String(value)) : getGlobalFormat().num(value))
    : String(value);

  if (size === 'lg') {
    return (
      <div style={{
        padding: '16px 10px', background: c.bg,
        border: `1px solid ${c.border}`, borderRadius: 'var(--r-md)',
        display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center',
        gap: 4, textAlign: 'center', minHeight: 118,
      }}>
        <OptionIcon icon={icon} size={UI_TOKENS.icon.kpiCard} style={{ marginBottom: 2 }} />
        <div style={{ fontSize: 'var(--fs-xs)', color: c.fg, fontWeight: 700 }}>{label}</div>
        <div style={{ fontSize: 'var(--fs-lg)', fontWeight: 700, color: 'var(--text)', fontVariantNumeric: 'tabular-nums', lineHeight: 1.15 }}>{displayValue}</div>
        {sub && <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--muted)', lineHeight: 1.3 }}>{sub}</div>}
      </div>
    );
  }

  const hasExact = Boolean(fullValue && fullValue !== displayValue);
  const handleCardClick = () => {
    if (onClick) onClick();
    if (hasExact) setShowExact((v) => !v);
  };

  return (
    <div role="button" tabIndex={0} title={fullValue} onClick={handleCardClick} style={{ position: 'relative',
      background: 'var(--card)', border: '1px solid var(--border)',
      borderRadius: 'var(--r-md)', padding: '10px 8px 11px',
      cursor: onClick || hasExact ? 'pointer' : 'default', minHeight: 92,
      display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center',
      gap: 5, textAlign: 'center', width: '100%', boxSizing: 'border-box',
    }}>
      <div style={{
        width: 30, height: 30, borderRadius: 9, background: c.bg,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 16, lineHeight: 1, flexShrink: 0,
      }}><OptionIcon icon={icon} size={UI_TOKENS.icon.modalOption} /></div>
      <div style={{
        fontSize: 'var(--fs-xs)', color: 'var(--muted)', fontWeight: 600,
        whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '100%',
      }}>{label}</div>
      <div style={{
        whiteSpace: showExact && hasExact ? 'normal' : 'nowrap',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        maxWidth: '100%',
        wordBreak: 'break-word',
      }}>
        <span style={{
          fontSize: showExact && hasExact ? 'var(--fs-xs)' : 'var(--fs-sm)',
          fontWeight: 700,
          color: showExact && hasExact ? c.fg : 'var(--text)',
          fontVariantNumeric: 'tabular-nums',
          lineHeight: showExact && hasExact ? 1.35 : 1.15,
        }}>{showExact && hasExact ? fullValue : displayValue}</span>
        {!(showExact && hasExact) && unit ? <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--muted)', marginRight: 3 }}>{unit}</span> : null}
      </div>
      {sub ? <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--muted)' }}>{sub}</div> : null}
    </div>
  );
}
