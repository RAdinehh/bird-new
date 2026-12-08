import { isValidElement, useEffect, useRef, useState, type ReactNode } from 'react';
import { OptionIcon } from '../OptionIcon';
import type { AppIconKey } from '../../icons/AppIcons';
import { UI_TOKENS } from '../../../shr/ui/uiTokens';
import { AppIcon } from '../../icons/AppIcons';

function extractText(node: ReactNode): string {
  if (node == null || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(extractText).join(' ');
  if (isValidElement<{ children?: ReactNode }>(node)) {
    return extractText(node.props.children);
  }
  return '';
}

function inferRowIcon(l: ReactNode): AppIconKey | null {
  const raw = extractText(l).trim();
  if (!raw) return null;
  if (/تلفات/.test(raw)) return 'mortality';
  if (/تخم\s*شکسته|شکسته/.test(raw)) return 'broken_egg';
  if (/نطفه/.test(raw)) return 'fertile_egg';
  if (/تخم\s*(خوراکی|سالم|کل)/.test(raw)) return 'egg';
  if (/ضرر|زیان/.test(raw)) return 'profit_trend';
  if (/خرید/.test(raw)) return 'invoice';
  if (/تعمیرات|تعمیر/.test(raw)) return 'hand_tools';
  if (/اسقاط/.test(raw)) return 'archive_box';
  if (/فعال/.test(raw)) return 'equipment';
  if (/سایر/.test(raw)) return 'other';
  if (/رطوبت|آب/.test(raw)) return 'water';
  if (/دما/.test(raw)) return 'climate';
  if (/دان|خوراک/.test(raw)) return 'feed';
  return null;
}

const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';

function toEnDigits(input: string): string {
  return input
    .replace(/[۰-۹]/g, (d) => String(FA_DIGITS.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d)))
    .replace(/[٬،]/g, ',')
    .replace(/٫/g, '.');
}

function toFaDigits(input: string): string {
  return input.replace(/[0-9]/g, (d) => FA_DIGITS[Number(d)]).replace(/\./g, '/');
}

interface SmartFormatResult {
  display: ReactNode;
  displayText: string;
  fullText: string | null;
  autoFullWidth: boolean;
}

function formatSmartValue(v: ReactNode): SmartFormatResult {
  if (typeof v !== 'string' && typeof v !== 'number') {
    const txt = extractText(v).trim();
    return { display: v, displayText: txt, fullText: null, autoFullWidth: false };
  }
  const raw = String(v).trim();
  if (!raw) return { display: v, displayText: '', fullText: null, autoFullWidth: false };

  const en = toEnDigits(raw);

  // ۱) شماره کارت (۱۶ رقم) یا شبا (IR + ۲۴ رقم) -> برش از وسط
  if (/^IR\d{22,26}$/i.test(en)) {
    const compact = `${raw.slice(0, 6)} ••• ${raw.slice(-4)}`;
    return { display: compact, displayText: compact, fullText: raw, autoFullWidth: false };
  }
  const digitsOnly = en.replace(/[\s-]/g, '');
  if (/^\d{16}$/.test(digitsOnly)) {
    const faDigits = toFaDigits(digitsOnly);
    const compact = `${faDigits.slice(0, 4)} ••• ${faDigits.slice(-4)}`;
    return { display: compact, displayText: compact, fullText: raw, autoFullWidth: false };
  }

  // ۲) مبالغ میلیونی و میلیاردی: زیر ۱ میلیون کامل می‌ماند
  const moneyMatch = en.match(/^([+-]?\d{1,3}(?:,\d{3})+|[+-]?\d{7,})(?:\.\d+)?\s*(.*)$/);
  if (moneyMatch) {
    const num = Number(moneyMatch[1].replace(/,/g, ''));
    const suffix = (moneyMatch[2] || '').trim();
    const abs = Math.abs(num);
    const isCurrency = !suffix || /تومان|ریال|ت\/ک|ت$/.test(suffix);
    if (isCurrency && Number.isFinite(num) && abs >= 1_000_000) {
      const sign = num < 0 ? '-' : '';
      let compactNum = '';
      if (abs >= 1_000_000_000) {
        const b = Number((abs / 1_000_000_000).toFixed(2));
        compactNum = `${sign}${toFaDigits(String(b))} م‌ت`;
      } else {
        const m = Number((abs / 1_000_000).toFixed(1));
        compactNum = `${sign}${toFaDigits(String(m))} م`;
      }
      return { display: compactNum, displayText: compactNum, fullText: raw, autoFullWidth: false };
    }
  }

  // ۳) تاریخ همراه با ساعت طولانی
  const dateTimeMatch = en.match(/^(\d{4})\/(\d{1,2})\/(\d{1,2})\s+[-–]?\s*\d{1,2}:\d{2}/);
  if (dateTimeMatch) {
    const shortDate = toFaDigits(`${dateTimeMatch[1].slice(2)}/${dateTimeMatch[2]}/${dateTimeMatch[3]}`);
    return { display: shortDate, displayText: shortDate, fullText: raw, autoFullWidth: false };
  }

  // ۴) متن‌های خیلی طولانی -> تمام‌عرض
  if (raw.length > 26) {
    return { display: raw, displayText: raw, fullText: null, autoFullWidth: true };
  }

  return { display: v, displayText: raw, fullText: null, autoFullWidth: false };
}

export function Row({
  l,
  v,
  accent,
  warn,
  autoFrom,
  icon,
  fullWidth,
}: {
  l: ReactNode;
  v: ReactNode;
  accent?: boolean;
  warn?: boolean;
  autoFrom?: string;
  icon?: AppIconKey | false;
  fullWidth?: boolean;
}) {
  const [inspectOpen, setInspectOpen] = useState(false);
  const rowRef = useRef<HTMLDivElement | null>(null);

  const labelText = extractText(l).trim();
  const smart = formatSmartValue(v);
  const isInspectable = Boolean(smart.fullText);
  const isFull = Boolean(fullWidth || smart.autoFullWidth);

  useEffect(() => {
    if (!inspectOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (rowRef.current && !rowRef.current.contains(e.target as Node)) {
        setInspectOpen(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [inspectOpen]);

  const bg = warn ? 'var(--warn-soft)' : accent ? 'var(--accent-soft)' : 'var(--input-bg)';
  const color = warn ? 'var(--warn)' : accent ? 'var(--accent)' : 'var(--muted)';
  const textColor = warn ? 'var(--warn)' : accent ? 'var(--accent)' : 'var(--text)';
  const resolvedIcon = icon === false ? null : (icon ?? inferRowIcon(l));

  return (
    <div
      ref={rowRef}
      className="pm-ui-row"
      data-tone={warn ? 'warn' : accent ? 'accent' : 'default'}
      data-full={isFull ? 'true' : undefined}
      data-inspectable={isInspectable ? 'true' : undefined}
      data-inspect-open={inspectOpen ? 'true' : undefined}
      role={isInspectable ? 'button' : undefined}
      tabIndex={isInspectable ? 0 : undefined}
      onClick={isInspectable ? () => setInspectOpen((prev) => !prev) : undefined}
      onKeyDown={
        isInspectable
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setInspectOpen((prev) => !prev);
              }
            }
          : undefined
      }
      style={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        height: '100%',
        gap: autoFrom ? 'var(--sp-1)' : 0,
        padding: 'var(--pad-tight)',
        background: bg,
        borderRadius: 'var(--r-sm)',
      }}
    >
      <div className="pm-ui-row-inner" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 'var(--fs-sm)', gap: 8, minWidth: 0 }}>
        <span className="pm-ui-row-label" style={{ color, display: 'flex', alignItems: 'center', gap: 'var(--sp-1)', flexShrink: 0, maxWidth: '55%' }}>
          {resolvedIcon && <OptionIcon icon={resolvedIcon} size={UI_TOKENS.icon.inlineHint} />}
          <span>{l}<span className="pm-ui-row-colon">:</span></span>
          {autoFrom && (
            <span style={{ width: 5, height: 5, borderRadius: '50%', background: 'var(--accent)', display: 'inline-block', flexShrink: 0 }} />
          )}
        </span>
        <span className="pm-ui-row-value" style={{ fontWeight: 600, color: textColor, minWidth: 0, wordBreak: 'break-word', textAlign: 'left' }}>
          {smart.display}
        </span>
      </div>
      {autoFrom && (
        <div style={{ fontSize: 'var(--fs-2xs)', color: 'var(--accent)', fontWeight: 600, opacity: 1, textAlign: 'left' }}>
          <><AppIcon name="ui_sparkles" size={UI_TOKENS.icon.inlineHint} aria-hidden="true" style={{ marginLeft: 3 }} />{'از ' + autoFrom}</>
        </div>
      )}
      {isInspectable && inspectOpen && smart.fullText && (
        <div className="pm-ui-row-popover" role="tooltip">
          {smart.fullText}
        </div>
      )}
    </div>
  );
}

export function RowGrid({ children }: { children: ReactNode }) {
  return <div className="pm-ui-row-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--sp-1)' }}>{children}</div>;
}
