import { createPortal } from 'react-dom';
import React, { useState, useEffect, useLayoutEffect, useRef } from 'react';
import { getGlobalFormat } from '../../units/useFormat';
import { OptionIcon } from '../OptionIcon';
import { UI_TOKENS, toCssToneVars } from '../../../shr/ui/uiTokens';

export type KpiTone = 'accent' | 'warn' | 'danger' | 'info' | 'purple' | 'neutral';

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
          marginTop: 6,
          marginBottom: 10,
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
  allowZeroColor?: boolean;
}


function splitCompactValue(raw: string): { numPart: string; scalePart?: string } {
  const match = raw.match(/^(.*?)\s+(هزار\s+میلیارد|میلیارد|میلیون|[TBM])$/);
  if (!match) return { numPart: raw };
  return { numPart: match[1].trim(), scalePart: match[2].trim() };
}

export interface KpiMoneyParts {
  value: string;
  unit?: string;
  fullValue?: string;
}

/**
 * Canonical money formatter for KpiCard across all modules:
 * - Splits compact scale ("میلیون", "میلیارد", ...) into `unit` (no redundant "تومان")
 * - Always provides `fullValue` for the exact-value popover when compact differs from full
 */
export function formatKpiMoney(
  amount: number,
  fmt: { money: (v: number, opts?: { compact?: boolean; withUnit?: boolean }) => string }
): KpiMoneyParts {
  const safe = Number.isFinite(amount) ? amount : 0;
  const compactStr = fmt.money(safe, { compact: true, withUnit: false });
  const fullStr = fmt.money(safe);
  const { numPart, scalePart } = splitCompactValue(compactStr);
  return {
    value: numPart,
    unit: scalePart,
    fullValue: fullStr !== compactStr ? fullStr : undefined,
  };
}


export function KpiCard({
  icon, label, value, unit, sub, color, tone, onClick, noFormat,
  size = 'md', fullValue, moduleId, prefer, progress, featured = false, allowZeroColor = false,
}: KpiCardProps) {
  const [showExact, setShowExact] = useState(false);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const rawTone: KpiTone = color || tone || 'accent';
  const isZeroNeutral = typeof value === 'number' && value === 0 && !allowZeroColor;
  const finalColor: KpiTone = isZeroNeutral ? 'neutral' : rawTone;
  const tv = toCssToneVars(finalColor);
  const c = { bg: tv.soft, fg: tv.fg, border: tv.border };
  const displayValue = typeof value === 'number'
    ? (noFormat ? getGlobalFormat().code(String(value)) : getGlobalFormat().num(value))
    : String(value);

  const parsedCompact = !unit && typeof value === 'string'
    ? splitCompactValue(displayValue)
    : { numPart: displayValue, scalePart: undefined };
  const renderedValue = parsedCompact.numPart;
  const effectiveUnit = unit || parsedCompact.scalePart;

  const clampedProgress = typeof progress === 'number'
    ? Math.max(0, Math.min(100, progress))
    : undefined;

  const hasExact = Boolean(fullValue && fullValue !== displayValue);
  const isInteractive = Boolean(onClick || hasExact);

  useLayoutEffect(() => {
    if (!showExact) return;

    const positionNow = () => {
      const el = popoverRef.current;
      const cardEl = cardRef.current;
      if (!el || !cardEl) return;

      const SAFE_MARGIN = 12;
      const GAP = 6;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const cardRect = cardEl.getBoundingClientRect();

      // Match at least card width, measure natural unscaled size
      el.style.minWidth = `${Math.round(cardRect.width)}px`;
      const popWidth = el.offsetWidth;
      const popHeight = el.offsetHeight;

      const nearRightEdge = vw - cardRect.right < 40;
      const nearLeftEdge = cardRect.left < 40;

      let left: number;
      if (nearRightEdge && !nearLeftEdge) {
        left = cardRect.right - popWidth;
      } else if (nearLeftEdge && !nearRightEdge) {
        left = cardRect.left;
      } else {
        left = cardRect.left + (cardRect.width - popWidth) / 2;
      }

      // Clamp strictly within viewport safe margins
      left = Math.max(SAFE_MARGIN, Math.min(left, vw - SAFE_MARGIN - popWidth));

      // Vertical placement (auto-flip if near bottom)
      const spaceBelow = vh - cardRect.bottom - GAP;
      const spaceAbove = cardRect.top - GAP;
      const placeTop = spaceBelow < popHeight + SAFE_MARGIN && spaceAbove > spaceBelow;
      const top = placeTop ? cardRect.top - GAP - popHeight : cardRect.bottom + GAP;

      el.style.left = `${Math.round(left)}px`;
      el.style.top = `${Math.round(Math.max(SAFE_MARGIN, top))}px`;
      el.dataset.placement = placeTop ? 'top' : 'bottom';
      const cardCenterX = cardRect.left + cardRect.width / 2;
      const caretX = Math.max(14, Math.min(popWidth - 14, Math.round(cardCenterX - left)));
      el.style.setProperty('--kpi-caret-x', `${caretX}px`);
    };

    positionNow();
    const closeOnScroll = () => setShowExact(false);
    window.addEventListener('resize', positionNow);
    window.addEventListener('scroll', closeOnScroll, true);
    return () => {
      window.removeEventListener('resize', positionNow);
      window.removeEventListener('scroll', closeOnScroll, true);
    };
  }, [showExact, fullValue]);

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

  const exactPopover = showExact && hasExact && typeof document !== 'undefined'
    ? createPortal(
        <div
          ref={popoverRef}
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            zIndex: 9999,
            pointerEvents: 'auto',
          }}
        >
          <div
            className="pm-ui-kpi-popover"
            role="status"
            aria-live="polite"
            onMouseDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
            onClick={(e) => {
              e.stopPropagation();
              setShowExact(false);
            }}
            style={{
              padding: '5px 11px',
              borderRadius: '8px',
              minWidth: '100%',
              maxWidth: 'min(260px, calc(100vw - 24px))',
              width: 'max-content',
              boxSizing: 'border-box',
              fontSize: '12px',
              fontWeight: 600,
              lineHeight: 1.45,
              fontVariantNumeric: 'tabular-nums',
              whiteSpace: 'normal',
              overflowWrap: 'break-word',
              wordBreak: 'break-word',
              textWrap: 'balance',
              textAlign: 'center',
            }}
          >
            {fullValue}
          </div>
        </div>,
        document.body
      )
    : null;

  if (size === 'sm') {
    return (
      <div
        ref={cardRef}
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
              color: 'var(--text)',
              overflow: 'hidden',
              flexShrink: 0,
            }}
          >
            <OptionIcon icon={icon} prefer={prefer} size={UI_TOKENS.icon.inlineHint} moduleId={moduleId} />
          </span>
          <span
            className="pm-ui-kpi-label" style={{
              fontSize: 'var(--fs-xs)',
              
              color: 'var(--muted)',
              fontWeight: 500,
              overflow: 'hidden',
              overflowWrap: 'anywhere',
              whiteSpace: 'nowrap',
            }}
          >
            {label}
          </span>
        </div>
        <div
          className="pm-ui-kpi-value" data-exact="false" style={{ display: 'flex', alignItems: 'baseline', flexWrap: 'wrap', gap: 3, minWidth: 0 }}
        >
          <span
            className="pm-ui-kpi-num" style={{ fontSize: 'var(--fs-sm)', fontWeight: 600, color: 'var(--text)', fontVariantNumeric: 'tabular-nums', overflowWrap: 'anywhere', lineHeight: 1.25 }}
          >
            {renderedValue}
          </span>
          {effectiveUnit ? (
            <span
              className="pm-ui-kpi-unit" style={{
                fontSize: 'var(--fs-2xs)',
                
                color: 'var(--muted)',
                fontWeight: 500,
                flexShrink: 0,
              }}
            >
              {effectiveUnit}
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
              {exactPopover}
      </div>
    );
  }

  if (size === 'lg') {
    return (
      <div
        ref={cardRef}
        className="pm-ui-kpi-card pm-ui-kpi-card--lg"
        data-tone={finalColor}
        data-featured={featured ? 'true' : 'false'}
        style={{
          position: 'relative',
          overflow: 'visible',
          padding: '8px 6px', background: 'var(--card)',
        border: '1px solid var(--border)', borderRadius: 'var(--r-md)',
          display: 'flex', flexDirection: 'column',
          alignItems: 'center', justifyContent: 'center',
          gap: 4, textAlign: 'center', minHeight: 84,
        }}
      >
        <OptionIcon icon={icon} prefer={prefer} size={UI_TOKENS.icon.kpiCard} moduleId={moduleId} style={{ marginBottom: 2 }} />
        <div className="pm-ui-kpi-label" style={{ fontSize: 'var(--fs-xs)', color: 'var(--muted)', fontWeight: 500 }}>{label}</div>
        <div className="pm-ui-kpi-value" style={{ fontSize: 'var(--fs-base)', fontWeight: 600, color: 'var(--text)', fontVariantNumeric: 'tabular-nums', lineHeight: 1.15 }}>
          <span className="pm-ui-kpi-num">{renderedValue}</span>
          {effectiveUnit ? <span className="pm-ui-kpi-unit" style={{ fontSize: 'var(--fs-xs)', color: 'var(--muted)', marginRight: 4 }}>{effectiveUnit}</span> : null}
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
              {exactPopover}
      </div>
    );
  }

  return (
    <div
      ref={cardRef}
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
        background: 'var(--card)',
        border: '1px solid var(--border)',
        borderRadius: 'var(--r-md)', padding: '8px 6px',
        cursor: isInteractive ? 'pointer' : 'default', minHeight: 78,
        display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center',
        gap: 3, textAlign: 'center', width: '100%', boxSizing: 'border-box',
      }}
    >
      <div
        className="pm-ui-kpi-icon"
        style={{
          width: 36, height: 36, borderRadius: 10, background: finalColor === 'neutral' ? 'var(--input-bg)' : `color-mix(in srgb, ${c.fg} 14%, transparent)`, border: '1px solid var(--border)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 16, lineHeight: 1, flexShrink: 0,
        }}
      >
        <OptionIcon icon={icon} prefer={prefer} size={UI_TOKENS.icon.modalOption} moduleId={moduleId} />
      </div>
      <div
        className="pm-ui-kpi-label" style={{
          fontSize: 'var(--fs-xs)', color: 'var(--muted)', fontWeight: 500,
          overflowWrap: 'anywhere', wordBreak: 'break-word', lineHeight: 1.2, maxWidth: '100%',
        }}
      >
        {label}
      </div>
      <div
        className="pm-ui-kpi-value"
        data-exact="false"
        style={{
          overflowWrap: 'anywhere', wordBreak: 'break-word', lineHeight: 1.2,
          maxWidth: '100%',
        }}
      >
        <span className="pm-ui-kpi-num" style={{
          fontSize: 'var(--fs-base)', fontWeight: 700,
          color: 'var(--text)',
          fontVariantNumeric: 'tabular-nums',
          lineHeight: 1.15,
        }}>{renderedValue}</span>
        {effectiveUnit ? <span className="pm-ui-kpi-unit" style={{ fontSize: 'var(--fs-xs)', color: 'var(--muted)', marginRight: 3 }}>{effectiveUnit}</span> : null}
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
            {exactPopover}
      </div>
  );
}
