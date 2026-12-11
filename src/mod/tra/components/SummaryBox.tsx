import { getDomainSemantic, toCssToneVars } from '../../../shr/ui/uiTokens';
import { useState } from 'react';
import { t } from '../../../shr/domain/dictionary';
import { useFormat } from '../../../shr/units/useFormat';

interface Props {
  kind: 'sale' | 'purchase' | 'deal';
  totalInvoiced: number;
  totalOpen: number;
  settledAmount: number;
  dueSoonAmount: number;
  openCount: number;
}

export default function SummaryBox({ kind, totalInvoiced, totalOpen, settledAmount, dueSoonAmount, openCount }: Props) {
  const fmt = useFormat();
  const [showExact, setShowExact] = useState(false);
  if (totalInvoiced <= 0) return null;
  const isSale = kind === 'sale';
  const isDeal = kind === 'deal';
  const domainTone = getDomainSemantic(isDeal ? 'tra.partnership' : isSale ? 'tra.sale' : 'tra.purchase').tone;
  const toneVars = toCssToneVars(domainTone);
  const accent = toneVars.fg;
  const accentSoft = toneVars.soft;
  const accentBorder = toneVars.border;
  const accentLabel = isDeal ? 'کل سهم شما' : 'کل فاکتور';

  return (
    <div className="pm-ui-summary-box" data-tone={isDeal ? 'info' : isSale ? 'accent' : 'warn'} style={{ padding: '10px 12px', background: accentSoft, border: `1px solid ${accentBorder}`, borderRadius: 'var(--r-md)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
          <span style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: accent }}>{accentLabel}</span>
          <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--muted)', fontWeight: 400 }}>({fmt.count(openCount)} {isDeal ? 'قرارداد' : t('invoice')})</span>
        </div>
        <span style={{ fontSize: 'var(--fs-lg)', fontWeight: 800, color: accent, fontVariantNumeric: 'tabular-nums', display: 'flex', alignItems: 'baseline', gap: 4 }}>
          {fmt.money(totalInvoiced, { withUnit: false })} <span style={{ fontSize: 'var(--fs-sm)', fontWeight: 500, color: 'var(--muted)' }}>{t('unit_toman')}</span>
        </span>
      </div>
      <div role="button" tabIndex={0} onClick={() => setShowExact((v) => !v)} style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8, alignItems: 'center', borderTop: '1px solid rgba(148, 163, 184, 0.4)', paddingTop: 8, cursor: 'pointer' }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: 1, whiteSpace: 'nowrap' }}>
          <span style={{ color: 'var(--muted)', fontSize: 'var(--fs-sm)', fontWeight: 500 }}>باقی‌مانده</span>
          <span style={{ fontWeight: 800, fontVariantNumeric: 'tabular-nums', direction: 'ltr', fontSize: 'var(--fs-md)', color: 'var(--warn)' }}>{fmt.money(totalOpen, { compact: !showExact, withUnit: false })}</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: 1, whiteSpace: 'nowrap' }}>
          <span style={{ color: 'var(--muted)', fontSize: 'var(--fs-sm)', fontWeight: 500 }}>{isDeal ? 'دریافت‌شده' : 'پرداخت‌شده'}</span>
          <span style={{ fontWeight: 800, fontVariantNumeric: 'tabular-nums', direction: 'ltr', fontSize: 'var(--fs-md)', color: 'var(--accent)' }}>{fmt.money(settledAmount, { compact: !showExact, withUnit: false })}</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: 1, whiteSpace: 'nowrap' }}>
          <span style={{ color: 'var(--muted)', fontSize: 'var(--fs-sm)', fontWeight: 500 }}>نزدیک سرسید</span>
          <span style={{ fontWeight: 800, fontVariantNumeric: 'tabular-nums', direction: 'ltr', fontSize: 'var(--fs-md)', color: 'var(--danger)' }}>{fmt.money(dueSoonAmount, { compact: !showExact, withUnit: false })}</span>
        </div>
      </div>
    </div>
  );
}
