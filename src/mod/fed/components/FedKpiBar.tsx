import { useMemo } from 'react';
import { KpiCard, KpiGrid } from '../../../shr/components/ui/KpiCard';
import { useFormat } from '../../../shr/units/useFormat';
import { t } from '../../../shr/domain/dictionary';
import { useFed, type Formula, type Ingredient, type Requirement } from '../store';

export type FedTabId = 'ingredients' | 'requirements' | 'formulas';

export default function FedKpiBar({ activeTab = 'ingredients' }: { activeTab?: FedTabId }) {
  const fmt = useFormat();
  const { ingredients, requirements, formulas } = useFed();

  const ingStats = useMemo(() => {
    const list = (ingredients || []).filter((i: Ingredient) => !i.isHidden);
    const total = list.length;
    const linked = list.filter((i: Ingredient) => Boolean(i.stockItemId)).length;
    const priced = list.map((i: Ingredient) => Number(i.price) || 0).filter((n: number) => n > 0);
    const avgPrice = priced.length > 0 ? Math.round(priced.reduce((a: number, b: number) => a + b, 0) / priced.length) : 0;
    return { total, linked, avgPrice };
  }, [ingredients]);

  const reqStats = useMemo(() => {
    const list = requirements || [];
    const total = list.length;
    const distinctStages = new Set(list.map((r: Requirement) => (r.birdType || '') + ':' + (r.stage || '')).filter(Boolean)).size;
    const avgProtein = total > 0 ? Math.round((list.reduce((s: number, r: Requirement) => s + (Number(r.protein) || 0), 0) / total) * 10) / 10 : 0;
    return { total, distinctStages, avgProtein };
  }, [requirements]);

  const formStats = useMemo(() => {
    const list = formulas || [];
    const total = list.length;
    const active = list.filter((f: Formula) => f.status === 'active').length;
    const withLines = list.filter((f: Formula) => Array.isArray(f.lines) && f.lines.length > 0).length;
    return { total, active, withLines };
  }, [formulas]);

  if (activeTab === 'requirements') {
    if ([reqStats.total, reqStats.distinctStages, reqStats.avgProtein].every(v => v <= 0)) return null;
    return (
      <KpiGrid columns={3}>
        <KpiCard size="sm" icon="list" moduleId="fed" label="تعداد نیاز" value={fmt.count(reqStats.total)} tone="neutral" />
        <KpiCard size="sm" icon="layers" moduleId="fed" label="دوره/گونه" value={fmt.count(reqStats.distinctStages)} tone={reqStats.distinctStages > 0 ? 'info' : 'neutral'} />
        <KpiCard size="sm" icon="percent" moduleId="fed" label="میانگین پروتئین" value={reqStats.avgProtein > 0 ? fmt.num(reqStats.avgProtein) + '٪' : fmt.count(0)} tone={reqStats.avgProtein > 0 ? 'accent' : 'neutral'} />
      </KpiGrid>
    );
  }

  if (activeTab === 'formulas') {
    if ([formStats.total, formStats.active, formStats.withLines].every(v => v <= 0)) return null;
    return (
      <KpiGrid columns={3}>
        <KpiCard size="sm" icon="feed" moduleId="fed" label="کل جیره‌ها" value={fmt.count(formStats.total)} tone="neutral" />
        <KpiCard size="sm" icon="check" moduleId="fed" label="جیره فعال" value={fmt.count(formStats.active)} tone={formStats.active > 0 ? 'accent' : 'neutral'} />
        <KpiCard size="sm" icon="list" moduleId="fed" label="ترکیب‌دار" value={fmt.count(formStats.withLines)} tone={formStats.withLines > 0 ? 'info' : 'neutral'} />
      </KpiGrid>
    );
  }

  if ([ingStats.total, ingStats.linked, ingStats.avgPrice].every(v => v <= 0)) return null;
  return (
    <KpiGrid columns={3}>
      <KpiCard size="sm" icon="feed" moduleId="fed" label="مواد اولیه" value={fmt.count(ingStats.total)} tone="neutral" />
      <KpiCard size="sm" icon="warehouse" moduleId="fed" label="متصل به انبار" value={fmt.count(ingStats.linked)} tone={ingStats.linked > 0 ? 'accent' : 'neutral'} />
      <KpiCard size="sm" icon="coin_stack_gold" moduleId="fed" label="میانگین نرخ" value={fmt.money(ingStats.avgPrice, { compact: true, withUnit: false })} unit={t('unit_toman')} fullValue={fmt.money(ingStats.avgPrice)} tone={ingStats.avgPrice > 0 ? 'info' : 'neutral'} />
    </KpiGrid>
  );
}
