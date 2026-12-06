/**
 * index.tsx — بخش whs
 */
import { useState, useMemo, useEffect } from 'react';
import { t } from '../../shr/domain/dictionary';
import { useCarousel } from '../../shr/hooks/useCarousel';
import { Tabs, useTabCountPulse, type Tab } from '../../shr/components/ui/Tabs';
import ItemsPage from './ItemsPage';
import MovesPage from './MovesPage';
import WarningsPage from './WarningsPage';
import { useWhs, stockWarning, expiryWarning } from './store';

type TabId = 'items' | 'moves' | 'warnings' | 'archived';

export default function Whs() {
  const [tab, setTab] = useState<TabId>('items');
  const { items } = useWhs();

  const warnCount = useMemo(
    () => items.filter((i) => !i.archived && (stockWarning(i) !== 'ok' || expiryWarning(i) !== 'ok')).length,
    [items]
  );
  const archivedCount = useMemo(
    () => items.filter((i) => i.archived).length,
    [items]
  );

  const archivePulsing = useTabCountPulse(archivedCount, 5);

  useEffect(() => {
    if (archivedCount === 0 && tab === 'archived') {
      setTab('items');
    }
  }, [archivedCount, tab]);

  const tabList = useMemo<Tab<TabId>[]>(() => {
    const base: Tab<TabId>[] = [
      { id: 'items', label: 'اقلام' },
      { id: 'moves', label: 'ورود/خروج' },
      { id: 'warnings', label: 'هشدارها', count: warnCount > 0 ? warnCount : undefined, badgeTone: 'danger' },
    ];
    if (archivedCount > 0) {
      base.push({ id: 'archived', label: t('action_archive'), count: archivedCount });
    }
    return base;
  }, [warnCount, archivedCount]);

  const tabIds = useMemo(() => tabList.map((t) => t.id), [tabList]);

  const { containerRef, trackRef, setInstant } = useCarousel(
    tabIds,
    tab,
    (id) => setTab(id as TabId)
  );

  return (
    <div>
      <Tabs
        tabs={tabList}
        activeTab={tab}
        onTabChange={(id) => {
          setInstant();
          setTab(id);
        }}
        newTabBadge={archivePulsing ? 'archived' : null}
      />

      <div
        ref={containerRef}
        style={{
          overflow: 'hidden',
          overflowX: 'hidden',
          width: '100%',
          isolation: 'isolate',
          touchAction: 'pan-y',
        }}
      >
        <div
          ref={trackRef}
          style={{
            display: 'flex',
            direction: 'ltr',
            willChange: 'transform',
            touchAction: 'pan-y',
            width: '100%',
            minWidth: 0,
          }}
        >
          <div key="items" style={{ flex: '0 0 100%', width: '100%', minWidth: 0, maxWidth: '100%', direction: 'rtl', overflow: 'hidden', boxSizing: 'border-box', isolation: 'isolate' }}>
            <ItemsPage active={tab === 'items'} />
          </div>
          <div key="moves" style={{ flex: '0 0 100%', width: '100%', minWidth: 0, maxWidth: '100%', direction: 'rtl', overflow: 'hidden', boxSizing: 'border-box', isolation: 'isolate' }}>
            <MovesPage active={tab === 'moves'} />
          </div>
          <div key="warnings" style={{ flex: '0 0 100%', width: '100%', minWidth: 0, maxWidth: '100%', direction: 'rtl', overflow: 'hidden', boxSizing: 'border-box', isolation: 'isolate' }}>
            <WarningsPage />
          </div>
          {archivedCount > 0 ? (
            <div key="archived" style={{ flex: '0 0 100%', width: '100%', minWidth: 0, maxWidth: '100%', direction: 'rtl', overflow: 'hidden', boxSizing: 'border-box', isolation: 'isolate' }}>
              <ItemsPage active={tab === 'archived'} archiveOnly />
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export { WHS_DOMAIN_ICONS } from './iconCatalog';
export {
  calcDaysOfSupply,
  calcReorderSuggestion,
  getEffectiveExpiry,
  calcDeadStockRisk,
  getWarehouseKpi,
  calcStocktakePriority,
  sortItemsForStocktake,
  analyzeStocktakeVariance,
} from './analytics';
