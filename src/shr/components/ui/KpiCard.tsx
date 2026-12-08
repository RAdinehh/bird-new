import { getGlobalFormat } from '../../units/useFormat';
import React, { useEffect, useState } from 'react';
import { OptionIcon } from '../OptionIcon';
import { UI_TOKENS } from '../../../shr/ui/uiTokens';

export type KpiTone = 'accent' | 'warn' | 'danger' | 'info' | 'purple';

export interface KpiGridProps {
  children: React.ReactNode;
  columns?: 2 | 3 | 4;
  className?: string;
  style?: React.CSSProperties;
}

export function KpiGrid({ children, columns = 3, className, style }: KpiGridProps) {
  return (
    <div
      className={className ? `pm-ui-kpi-grid ${className}` : 'pm-ui-kpi-grid'}
      data-cols={columns}
      style={{
        display: 'grid',
        gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
        gap: 'var(--sp-2)',
        ...style,
      }}
    >
      {children}
    </div>
  );
}

export interface KpiCardProps {
  icon: React.ReactNode;
  label: string;
  value: number | string;
  unit?: string;
  sub?: string;
  color?: KpiTone;
  tone?: KpiTone;
  onClick?: () => void;
  noFormat?: boolean;
  size?: 'sm' | 'md' | 'lg';
  fullValue?: string;
  moduleId?: string;
  prefer?: 'svg' | 'emoji';
  /** نوار نسبت مینیاتوری ۲.۵px در لبه پایین کارت (۰ تا ۱۰۰) */
  progress?: number;
  /** برجسته‌سازی کارت شاخص در چیدمان Bento+ */
  featured?: boolean;
}

export function KpiCard({
  icon, label, value, unit, sub, color, tone, onClick, noFormat,
  size = 'md', fullValue, moduleId, prefer, progress, featured = false,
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

  const clampedProgress = typeof progress === 'number'
    ? Math.max(0, Math.min(100, progress))
    : undefined;

  const hasExact = Boolean(fullValue && fullValue !== displayValue);
  const isInteractive = Boolean(onClick || hasExact);

  useEffect(() => {
    if (!showExact) return;
    const timer = setTimeout(() => setShowExact(false), 2200);
    return () => clearTimeout(timer);
  }, [showExact]);

  const handleCardClick = () => {
    if (onClick) onClick();
    if (hasExact) setShowExact((v) => !v);
  };
  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!isInteractive) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleCardClick();
    } else if (e.key === 'Escape' && showExact) {
      setShowExact(false);
    }
  };

  const exactPopover = showExact && hasExact ? (
    <div
      className="pm-ui-kpi-popover"
      role="status"
      aria-live="polite"
      onClick={(e) => {
        e.stopPropagation();
        setShowExact(false);
      }}
      style={{
        position: 'absolute',
        top: 'calc(100% + 6px)',
        insetInlineEnd: 0,
        transform: 'none',
        zIndex: 30,
        padding: '6px 10px',
        borderRadius: 'var(--r-md)',
        background: 'var(--card-solid)',
        border: '1px solid var(--border)',
        boxShadow: 'var(--elev-2, 0 6px 16px rgba(15, 23, 42, 0.14))',
        color: 'var(--text)',
        fontSize: 'var(--fs-xs)',
        fontWeight: 700,
        fontVariantNumeric: 'tabular-nums',
        whiteSpace: 'nowrap',
        pointerEvents: 'auto',
      }}
    >
      {fullValue}
    </div>
  ) : null;

  if (size === 'sm') {
    return (
      <div
        className="pm-ui-kpi-card pm-ui-kpi-card--sm"
        data-tone={finalColor}
        data-interactive={isInteractive ? 'true' : 'false'}
        data-featured={featured ? 'true' : 'false'}
        data-popover-open={showExact && hasExact ? 'true' : 'false'}
        role={isInteractive ? 'button' : undefined}
        tabIndex={isInteractive ? 0 : undefined}
        aria-expanded={hasExact ? showExact : undefined}
        onClick={isInteractive ? handleCardClick : undefined}
        onKeyDown={isInteractive ? handleKeyDown : undefined}
        onBlur={() => { if (showExact) setShowExact(false); }}
        title={fullValue}
        style={{
          position: 'relative',
          overflow: 'visible',
          zIndex: showExact ? 20 : undefined,
          cursor: isInteractive ? 'pointer' : 'default',
          padding: 'var(--pad-tight)',
          background: 'var(--card-solid)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--r-md)',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: 6,
          minWidth: 0,
          boxSizing: 'border-box',
        }}
      >
        {exactPopover}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
          <span
            className="pm-ui-kpi-icon"
            style={{
              width: 24,
              height: 24,
              borderRadius: 'var(--r-sm)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: c.bg,
              color: c.fg,
              overflow: 'hidden',
              flexShrink: 0,
            }}
          >
            <OptionIcon icon={icon} prefer={prefer} size={UI_TOKENS.icon.inlineHint} moduleId={moduleId} />
          </span>
          <span
            className="pm-ui-kpi-label"
            style={{
              fontSize: 'var(--fs-2xs)',
              opacity: 0.9,
              color: 'var(--muted)',
              fontWeight: 600,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {label}
          </span>
        </div>
        <div
          className="pm-ui-kpi-value"
          data-exact="false"
          style={{
            display: 'flex',
            alignItems: 'baseline',
            gap: 4,
            minWidth: 0,
            overflow: 'hidden',
            whiteSpace: 'nowrap',
          }}
        >
          <span
            className="pm-ui-kpi-num"
            style={{
              fontSize: 'var(--fs-sm)',
              fontWeight: 700,
              color: c.fg,
              fontVariantNumeric: 'tabular-nums',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              lineHeight: 1.2,
            }}
          >
            {displayValue}
          </span>
          {unit ? (
            <span
              className="pm-ui-kpi-unit"
              style={{
                fontSize: 'var(--fs-2xs)',
                color: 'var(--muted)',
                fontWeight: 600,
                flexShrink: 0,
              }}
            >
              {unit}
            </span>
          ) : null}
        </div>
        {sub ? <div className="pm-ui-kpi-sub" style={{ fontSize: 'var(--fs-2xs)', color: 'var(--muted)' }}>{sub}</div> : null}
        {clampedProgress !== undefined && (
          <div className="pm-ui-kpi-progress" aria-hidden="true">
            <div
              className="pm-ui-kpi-progress-fill"
              style={{ width: `${clampedProgress}%`, background: c.fg }}
            />
          </div>
        )}
      </div>
    );
  }

  if (size === 'lg') {
    return (
      <div
        className="pm-ui-kpi-card pm-ui-kpi-card--lg"
        data-tone={finalColor}
        data-featured={featured ? 'true' : 'false'}
        style={{
          position: 'relative',
          overflow: 'visible',
          padding: '16px 10px', background: c.bg,
          border: `1px solid ${c.border}`, borderRadius: 'var(--r-md)',
          display: 'flex', flexDirection: 'column',
          alignItems: 'center', justifyContent: 'center',
          gap: 4, textAlign: 'center', minHeight: 118,
        }}
      >
        <OptionIcon icon={icon} prefer={prefer} size={UI_TOKENS.icon.kpiCard} moduleId={moduleId} style={{ marginBottom: 2 }} />
        <div className="pm-ui-kpi-label" style={{ fontSize: 'var(--fs-xs)', color: c.fg, fontWeight: 700 }}>{label}</div>
        <div className="pm-ui-kpi-value" style={{ fontSize: 'var(--fs-lg)', fontWeight: 700, color: 'var(--text)', fontVariantNumeric: 'tabular-nums', lineHeight: 1.15 }}>
          <span className="pm-ui-kpi-num">{displayValue}</span>
          {unit ? <span className="pm-ui-kpi-unit" style={{ fontSize: 'var(--fs-xs)', color: 'var(--muted)', marginRight: 4 }}>{unit}</span> : null}
        </div>
        {sub && <div className="pm-ui-kpi-sub" style={{ fontSize: 'var(--fs-xs)', color: 'var(--muted)', lineHeight: 1.3 }}>{sub}</div>}
        {clampedProgress !== undefined && (
          <div className="pm-ui-kpi-progress" aria-hidden="true">
            <div
              className="pm-ui-kpi-progress-fill"
              style={{ width: `${clampedProgress}%`, background: c.fg }}
            />
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className="pm-ui-kpi-card pm-ui-kpi-card--md"
      data-tone={finalColor}
      data-interactive={isInteractive ? 'true' : 'false'}
      data-featured={featured ? 'true' : 'false'}
      data-popover-open={showExact && hasExact ? 'true' : 'false'}
      role={isInteractive ? 'button' : undefined}
      tabIndex={isInteractive ? 0 : undefined}
      aria-expanded={hasExact ? showExact : undefined}
      title={fullValue}
      onClick={isInteractive ? handleCardClick : undefined}
      onKeyDown={isInteractive ? handleKeyDown : undefined}
      onBlur={() => { if (showExact) setShowExact(false); }}
      style={{
        position: 'relative',
        overflow: 'visible',
        zIndex: showExact ? 20 : undefined,
        background: 'var(--card)', border: '1px solid var(--border)',
        borderRadius: 'var(--r-md)', padding: '10px 8px 11px',
        cursor: isInteractive ? 'pointer' : 'default', minHeight: 92,
        display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center',
        gap: 5, textAlign: 'center', width: '100%', boxSizing: 'border-box',
      }}
    >
      {exactPopover}
      <div
        className="pm-ui-kpi-icon"
        style={{
          width: 30, height: 30, borderRadius: 9, background: c.bg,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 16, lineHeight: 1, flexShrink: 0,
        }}
      >
        <OptionIcon icon={icon} prefer={prefer} size={UI_TOKENS.icon.modalOption} moduleId={moduleId} />
      </div>
      <div
        className="pm-ui-kpi-label"
        style={{
          fontSize: 'var(--fs-xs)', color: 'var(--muted)', fontWeight: 600,
          whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '100%',
        }}
      >
        {label}
      </div>
      <div
        className="pm-ui-kpi-value"
        data-exact="false"
        style={{
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          maxWidth: '100%',
        }}
      >
        <span className="pm-ui-kpi-num" style={{
          fontSize: 'var(--fs-sm)',
          fontWeight: 700,
          color: 'var(--text)',
          fontVariantNumeric: 'tabular-nums',
          lineHeight: 1.15,
        }}>{displayValue}</span>
        {unit ? <span className="pm-ui-kpi-unit" style={{ fontSize: 'var(--fs-xs)', color: 'var(--muted)', marginRight: 3 }}>{unit}</span> : null}
      </div>
      {sub ? <div className="pm-ui-kpi-sub" style={{ fontSize: 'var(--fs-xs)', color: 'var(--muted)' }}>{sub}</div> : null}
      {clampedProgress !== undefined && (
        <div className="pm-ui-kpi-progress" aria-hidden="true">
          <div
            className="pm-ui-kpi-progress-fill"
            style={{ width: `${clampedProgress}%`, background: c.fg }}
          />
        </div>
      )}
    </div>
  );
}
