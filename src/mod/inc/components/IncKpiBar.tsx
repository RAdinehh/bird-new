import { t } from '../../../shr/domain/dictionary';
import { useMemo } from 'react';
import { KpiCard, KpiGrid } from '../../../shr/components/ui/KpiCard';
import { useFormat } from '../../../shr/units/useFormat';
import { evaluateMetric, toKpiTone } from '../../../shr/ui/uiTokens';
import { useInc, hatchRate } from '../store';

export type IncKpiTab = 'devices' | 'eggs' | 'candlings' | 'hatches';

export default function IncKpiBar({ activeTab = 'devices' }: { activeTab?: IncKpiTab }) {
  const fmt = useFormat();
  const { devices, eggEntries, candlings, hatches } = useInc();

  const stats = useMemo(() => {
    const activeStatuses = new Set(['incubating', 'candled', 'locked']);
    const deviceCount = (devices || []).length;
    const activeDevices = (devices || []).filter(d => d.status === 'active').length;
    const totalCapacity = (devices || []).reduce((sum, d) => sum + (Number(d.capacity) || 0), 0);

    let totalEggs = 0;
    let activeEggs = 0;
    const entryMap = new Map<string, number>();

    for (const e of eggEntries || []) {
      const cnt = Number(e.count || 0);
      if (Number.isFinite(cnt) && cnt > 0) {
        totalEggs += cnt;
        entryMap.set(e.id, cnt);
        if (activeStatuses.has(String(e.status || ''))) {
          activeEggs += cnt;
        }
      }
    }

    const candlingCount = (candlings || []).length;
    const infertileSum = (candlings || []).reduce((s, c) => s + (Number(c.infertile ?? 0) || 0), 0);

    let totalHatched = 0;
    let rateSum = 0;
    let rateCount = 0;
    for (const h of hatches || []) {
      const hatchedNum = Number(h.hatched || 0);
      if (Number.isFinite(hatchedNum) && hatchedNum > 0) totalHatched += hatchedNum;
      const baseEggs = entryMap.get(h.eggEntryId) || 0;
      if (baseEggs > 0 && Number.isFinite(hatchedNum) && hatchedNum >= 0) {
        const pct = hatchRate(hatchedNum, baseEggs);
        if (Number.isFinite(pct) && pct > 0) {
          rateSum += pct;
          rateCount += 1;
        }
      }
    }
    const avgHatchRate = rateCount > 0 ? Math.round((rateSum / rateCount) * 10) / 10 : 0;

    return { deviceCount, activeDevices, totalCapacity, totalEggs, activeEggs, candlingCount, infertileSum, totalHatched, avgHatchRate };
  }, [devices, eggEntries, candlings, hatches]);

  if (activeTab === 'eggs') {
    if ([stats.totalEggs, stats.activeEggs, (eggEntries || []).length].every(v => v <= 0)) return null;
    return (
      <KpiGrid columns={3}>
        <KpiCard size="sm" icon="egg" moduleId="inc" label="کل تخم ورودی" value={fmt.count(stats.totalEggs)} tone={stats.totalEggs > 0 ? 'info' : 'neutral'} />
        <KpiCard size="sm" icon="active" moduleId="inc" label="تخم‌های فعال" value={fmt.count(stats.activeEggs)} tone={stats.activeEggs > 0 ? 'accent' : 'neutral'} />
        <KpiCard size="sm" icon="list" moduleId="inc" label="تعداد ورودی" value={fmt.count((eggEntries || []).length)} tone="neutral" />
      </KpiGrid>
    );
  }

  if (activeTab === 'candlings') {
    if ([stats.candlingCount, stats.infertileSum, stats.activeEggs].every(v => v <= 0)) return null;
    return (
      <KpiGrid columns={3}>
        <KpiCard size="sm" icon="check" moduleId="inc" label="کندلینگ ثبت‌شده" value={fmt.count(stats.candlingCount)} tone={stats.candlingCount > 0 ? 'info' : 'neutral'} />
        <KpiCard size="sm" icon="egg" moduleId="inc" label="بدون نطفه" value={fmt.count(stats.infertileSum)} tone={stats.infertileSum > 0 ? 'warn' : 'neutral'} />
        <KpiCard size="sm" icon="active" moduleId="inc" label="تخم‌های فعال" value={fmt.count(stats.activeEggs)} tone="neutral" />
      </KpiGrid>
    );
  }

  if (activeTab === 'hatches') {
    if ([stats.totalHatched, stats.avgHatchRate, (hatches || []).length].every(v => v <= 0)) return null;
    const rateTone = toKpiTone(
      evaluateMetric({ value: stats.avgHatchRate, polarity: 'higher-is-better', optMin: 80, warnLow: 70, critLow: 55, zeroIsNeutral: true }).tone
    );
    return (
      <KpiGrid columns={3}>
        <KpiCard size="sm" icon="chick" moduleId="inc" label="جوجه هچ‌شده" value={fmt.count(stats.totalHatched)} tone={stats.totalHatched > 0 ? 'accent' : 'neutral'} />
        <KpiCard size="sm" icon="percent" moduleId="inc" label="میانگین هچ" value={stats.avgHatchRate > 0 ? `${fmt.num(stats.avgHatchRate)}٪` : fmt.count(0)} tone={rateTone} />
        <KpiCard size="sm" icon="list" moduleId="inc" label="هچ‌های ثبت‌شده" value={fmt.count((hatches || []).length)} tone="neutral" />
      </KpiGrid>
    );
  }

  if ([stats.deviceCount, stats.totalCapacity, stats.activeDevices].every(v => v <= 0)) return null;
  return (
    <KpiGrid columns={3}>
      <KpiCard size="sm" icon="incubator" moduleId="inc" label="تعداد دستگاه" value={fmt.count(stats.deviceCount)} tone="neutral" />
      <KpiCard size="sm" icon="egg" moduleId="inc" label="ظرفیت کل" value={fmt.count(stats.totalCapacity)} unit={t('egg')} tone={stats.totalCapacity > 0 ? 'info' : 'neutral'} />
      <KpiCard size="sm" icon="active" moduleId="inc" label="دستگاه فعال" value={fmt.count(stats.activeDevices)} tone={stats.activeDevices > 0 ? 'accent' : 'neutral'} />
    </KpiGrid>
  );
}
