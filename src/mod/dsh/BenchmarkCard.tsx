import { evaluateMetric } from '../../shr/ui/uiTokens';
import { t } from '../../shr/domain/dictionary';
import { resolveCategoryIconKey } from '../../shr/components/uiIconRegistry';
import { OptionIcon } from '../../shr/components/OptionIcon';
import { useFormat, getGlobalFormat } from '../../shr/units/useFormat';
import { useMemo } from 'react';
import { useFlk, getAgeDays } from '../flk/store';
import { useDlg } from '../dlg/store';
import { applyCorrections } from '../dlg/api/applyCorrections';
import { toFa } from '../../shr/utils/fa';
import { resolveSemanticIconKey } from '../../shr/icons/semanticConcepts';
import { UI_TOKENS, toCssToneVars } from '../../shr/ui/uiTokens';

export default function BenchmarkCard() {
  const fmt = useFormat();
  const { flocks } = useFlk();
  const { logs } = useDlg();

  const rows = useMemo(() => {
    return flocks.map(f => {
      const fLogs = logs.filter(l => l.flockId === f.id);
      const totalFeed = fLogs.map(applyCorrections).reduce((a, l) => a + (l.feedConsumed || l.feedDelivered || 0), 0);
      const totalDeaths = fLogs.map(applyCorrections).reduce((a, l) => a + (l.deathsCount || 0), 0);
      const initial = f.initialCount || 0;
      const alive = f.currentCount || initial;
      const mortality = initial > 0 ? (totalDeaths / initial) * 100 : 0;
      const feedPerBird = initial > 0 ? totalFeed / initial : 0;
      const age = getAgeDays(f);
      const status = f.status;
      return { id: f.id, name: f.name, status, age, mortality, feedPerBird, initial };
    }).filter(r => r.initial > 0);
  }, [flocks, logs]);

  if (rows.length < 2) return null;

  const active = rows.filter(r => r.status === 'active');
  const archived = rows.filter(r => r.status !== 'active');

  const avg = (arr: number[]) => arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;
  const activeAvgMort = avg(active.map(r => r.mortality));
  const archAvgMort = avg(archived.map(r => r.mortality));
  const activeAvgFeed = avg(active.map(r => r.feedPerBird));
  const archAvgFeed = avg(archived.map(r => r.feedPerBird));

  const cmpMort = archAvgMort > 0 ? ((activeAvgMort - archAvgMort) / archAvgMort) * 100 : 0;
  const cmpFeed = archAvgFeed > 0 ? ((activeAvgFeed - archAvgFeed) / archAvgFeed) * 100 : 0;

  const Row = ({ icon, label, active, arch, cmp, lowerBetter }: any) => {
    const isNeutral = Math.abs(cmp) < 0.05;
    const good = lowerBetter ? cmp < 0 : cmp > 0;
    const cmpColor = isNeutral ? 'var(--muted)' : toCssToneVars(good ? 'accent' : 'danger').fg;
    return (
      <div style={{ display: 'flex', justifyContent: 'space-between', padding: 'var(--pad-inner)', background: 'var(--input-bg)', borderRadius: 'var(--r-sm)', fontSize: 'var(--fs-sm)' }}>
        <span style={{ flex: 1, display: "inline-flex", alignItems: "center", gap: 6 }}>{icon && <OptionIcon icon={resolveSemanticIconKey(icon)} size={UI_TOKENS.icon.inlineHint} moduleId="dsh" />}<span>{label}</span></span>
        <span style={{ direction: 'ltr', width: 70, textAlign: 'center', fontWeight: 600 }}>{getGlobalFormat().code(active.toFixed(1))}</span>
        <span style={{ direction: 'ltr', width: 70, textAlign: 'center', color: 'var(--muted)' }}>{getGlobalFormat().code(arch.toFixed(1))}</span>
        <span style={{ direction: 'ltr', width: 70, textAlign: 'center', fontWeight: 700, color: cmpColor }}>
          {cmp > 0 ? '+' : ''}{getGlobalFormat().code(cmp.toFixed(0))}٪
        </span>
      </div>
    );
  };

  return (
    <div style={{ padding: 'var(--pad-card)', background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 'var(--r-lg)', display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div style={{ fontSize: 'var(--fs-md)', fontWeight: 700 }}><span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><OptionIcon icon={resolveCategoryIconKey('compare', 'flocks')} size={UI_TOKENS.icon.fieldControl} moduleId="dsh" /><span>Benchmark — مقایسه گله‌ها</span></span></div>
      <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--muted)', lineHeight: 1.7 }}>
        فعال ({getGlobalFormat().count(active.length)}) vs آرشیو ({getGlobalFormat().count(archived.length)})
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0 10px', fontSize: 'var(--fs-base)', color: 'var(--text)', fontWeight: 700, letterSpacing: '.3px' }}>
        <span style={{ flex: 1 }}>متریک</span>
        <span style={{ width: 70, textAlign: 'center' }}>{t('status_active')}</span>
        <span style={{ width: 70, textAlign: 'center' }}>{t('action_archive')}</span>
        <span style={{ width: 70, textAlign: 'center' }}>تغییر</span>
      </div>
      <Row icon="mortality" label="تلفات ٪" active={activeAvgMort} arch={archAvgMort} cmp={cmpMort} lowerBetter />
      <Row icon="feed" label="دان/پرنده (kg)" active={activeAvgFeed} arch={archAvgFeed} cmp={cmpFeed} lowerBetter />
    </div>
  );
}
