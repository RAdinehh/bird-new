import { t } from '../../../shr/domain/dictionary';
import { OptionIcon } from '../../../shr/components/OptionIcon';
import { useState } from 'react';
import { useFlockValue, KIND_LABEL } from '../hooks/useFlockValue';
import QuickPricesModal from '../../../shr/components/QuickPricesModal';
import { formatNumWhileTyping } from '../../../shr/utils/fa';
import { HelpIcon } from '../../../shr/components/ui/HelpIcon';
import { HELP } from '../../../shr/help/helpTexts';
import { RowGrid } from '../../../shr/components/ui';
import { Row } from '../helpers';
import { UI_TOKENS } from '../../../shr/ui/uiTokens';

import type { Flock } from '../store';

interface Props {
  flock: Flock;
}

const fmtInt = (n: number): string => formatNumWhileTyping(String(n)) || '۰';
const fmtDec = (n: number, decimals = 2): string => formatNumWhileTyping(n.toFixed(decimals)) || '۰';

export default function FlockValueSection({ flock }: Props) {
  const [pricesOpen, setPricesOpen] = useState(false);
  const { computeFlockValue } = useFlockValue();
  const result = computeFlockValue({ ...flock, currentCount: flock.currentCount ?? undefined });

  const initialCount = Number(flock.initialCount) || 0;
  const currentCount = Number(flock.currentCount) || 0;

  const rawEvents = 'events' in flock && Array.isArray(flock.events) ? flock.events : [];
  const evDeaths = rawEvents
    .filter((e) => e && typeof e === 'object' && 'type' in e && e.type === 'death')
    .reduce((s, e) => s + (Number('count' in e ? e.count : 0) || 0), 0);

  const deaths = evDeaths > 0 ? evDeaths : Math.max(0, initialCount - currentCount);
  const deathsPct = initialCount > 0 ? (deaths / initialCount) * 100 : 0;
  const showDeaths = deaths > 0 && initialCount > 0;

  const header = (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
      <div
        className="pm-ui-section-label"
        style={{ fontSize: 'var(--fs-base)', color: 'var(--text)', fontWeight: 700, letterSpacing: '.3px', display: 'flex', alignItems: 'center', gap: 2 }}
      >
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
          <span className="pm-ui-section-icon" style={{ display: 'inline-flex' }}><OptionIcon icon="stats" size={UI_TOKENS.icon.sectionHeader} moduleId="flk" /></span> ارزش روز گله
        </span>
        <HelpIcon text={HELP.flk.flockValue} />
      </div>
      <button
        type="button"
        onClick={() => setPricesOpen(true)}
        className="pm-ui-price-edit-btn"
        title="ویرایش قیمت‌ها"
        aria-label="ویرایش قیمت‌ها"
        style={{
          width: 28,
          height: 28,
          background: 'var(--btn-bg)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--r-sm)',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 14,
          color: 'var(--text)',
          fontFamily: 'inherit',
          padding: 0,
        }}
      >
        <OptionIcon icon="tag" size={UI_TOKENS.icon.inlineHint} moduleId="flk" />
      </button>
    </div>
  );

  if (result.value === 0) {
    return (
      <>
        {header}
        <div
          className="pm-ui-value-notice"
          style={{
            padding: 'var(--pad-normal)',
            background: 'var(--input-bg)',
            borderRadius: 'var(--r-sm)',
            textAlign: 'center',
            fontSize: 'var(--fs-sm)',
            color: (result.reason || '').includes(t('status_unknown')) || (result.reason || '').includes(t('breed')) ? 'var(--warn)' : 'var(--muted)',
          }}
        >
          {(result.reason || '').includes(t('status_unknown')) || (result.reason || '').includes(t('breed'))
            ? result.reason
            : result.reason === 'قیمت تعریف نشده'
              ? `قیمت «${KIND_LABEL[result.kind] || t('bird')}» تعریف نشده — روی دکمه ویرایش بزنید`
              : (result.reason || t('status_unknown'))}
        </div>
        <QuickPricesModal
          open={pricesOpen}
          onClose={() => setPricesOpen(false)}
          restrictToKinds={result.kind ? [result.kind] : undefined}
        />
      </>
    );
  }

  return (
    <>
      {header}
      <div className="pm-ui-financial-grid">
      <RowGrid>
        <Row l="وزن تخمینی" v={`${fmtDec(result.weightG! / 1000)} کیلو`} />
        <Row l="قیمت پایه" v={`${fmtInt(result.pricePerKg)} ت/ک`} />
        <Row l="تعداد زنده" v={fmtInt(currentCount)} />
        {showDeaths ? (
          <Row
            l={t('mortality')}
            v={<span style={{ color: 'var(--danger)' }}>{fmtInt(deaths)} ({fmtDec(deathsPct, 1)}٪)</span>}
          />
        ) : (
          <Row l={t('mortality')} v="۰" />
        )}
        <Row l="ارزش بازار" v={`${fmtInt(result.value)} تومان`} accent />
      </RowGrid>
      </div>
      <QuickPricesModal
        open={pricesOpen}
        onClose={() => setPricesOpen(false)}
        restrictToKinds={result.kind ? [result.kind] : undefined}
      />
    </>
  );
}
