import { OptionIcon } from '../../shr/components/OptionIcon';
import { useFormat } from '../../shr/units/useFormat';
import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { t } from '../../shr/domain/dictionary';
import { useFilterSort, FilterBar, getWhsWarningsConfig } from '../../shr/filter';
import { useWhs, UNIT_LABEL, stockWarning, expiryWarning, daysToExpiry, type Item } from './store';
import { Btn, Empty, PageContainer } from '../../shr/components/ui';
import { StatBox, Dot } from '../../shr/components/ExpandableCard';
import { toFa } from '../../shr/utils/fa';
import { WarningGroup } from './helpers';
import { calcReorderSuggestion, getEffectiveExpiry } from './analytics';
import HelpBanner from '../../shr/components/HelpBanner';
import { UI_TOKENS } from '../../shr/ui/uiTokens';

export default function WarningsPage() {
  const fmt = useFormat();
  const coldTag = (it: Item) => it.storage === 'fridge' ? ' • زنجیره سرد (یخچال)' : it.storage === 'freezer' ? ' • زنجیره سرد (فریزر)' : '';
  const navigate = useNavigate();
  const { items, movements } = useWhs();
  const activeItems = useMemo(() => items.filter((i) => !i.archived), [items]);

  const handleQuickPurchase = (it: Item) => {
    const sug = calcReorderSuggestion(it, movements);
    const qty = sug.suggestedQty > 0 ? sug.suggestedQty : Math.max(1, Math.ceil((it.minStock || 1) - (it.currentStock || 0)));
    navigate(`/tra?tab=purchases&quickBuyItemId=${encodeURIComponent(it.id)}&quickBuyQty=${qty}&_t=${Date.now()}`);
  };

  // ─── فیلتر/مرتب (از config مرکزی) ───
  const config = useMemo(() => getWhsWarningsConfig(), []);
  const { filtered, filters, setFilter, clearFilter, sort, setSort, toggleSort,
          resetAll, hasActiveFilters, total, count } = useFilterSort<Item>({
    items: activeItems,
    filters: config.filterDefs,
    sorts: config.sortDefs,
    persistKey: config.persistKey,
    initialSort: config.initialSort,
  });

  // آیتم‌های هشدار دار (از filtered)
  const lowStock = useMemo(() => filtered.filter(i => stockWarning(i) === 'low'), [filtered]);
  const criticalStock = useMemo(() => filtered.filter(i => stockWarning(i) === 'critical'), [filtered]);
  const expiringSoon = useMemo(() => filtered.filter(i => expiryWarning(i) === 'soon'), [filtered]);
  const expired = useMemo(() => filtered.filter(i => expiryWarning(i) === 'expired'), [filtered]);

  const totalWarnings = lowStock.length + criticalStock.length + expiringSoon.length + expired.length;
  const noRawWarnings = activeItems.filter(i => stockWarning(i) !== 'ok' || expiryWarning(i) !== 'ok').length === 0;

  if (noRawWarnings) {
    return (
      <PageContainer>
      <HelpBanner
        id="whs-warnings-guide"
        icon="stock_low"
        title="راهنمای هشدارهای انبار"
        description="اقلامی که موجودی‌شان به حد هشدار رسیده یا تاریخ انقضایشان نزدیک است اینجا نمایش داده می‌شوند تا پیش از کمبود یا فاسد شدن اقدام کنید."
        tone="info"
      />
        <Empty
          icon={<OptionIcon icon="equip_healthy" size={UI_TOKENS.icon.heroEmpty} moduleId="whs" />}
          title="همه‌چیز مرتب است"
          desc="هیچ هشداری در انبار وجود ندارد."
        />
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      <FilterBar
        filterDefs={config.filterDefs}
        sortDefs={config.sortDefs}
        filterState={filters}
        sortState={sort}
        setFilter={setFilter}
        clearFilter={clearFilter}
        setSort={setSort}
        toggleSort={toggleSort}
        resetAll={resetAll}
        hasActiveFilters={hasActiveFilters}
        total={total}
        count={count}
      />

      {totalWarnings === 0 ? (
        <Empty
          icon={<OptionIcon icon="search_empty" size={UI_TOKENS.icon.heroEmpty} moduleId="whs" />}
          title="نتیجه‌ای پیدا نشد"
          desc="هیچ هشداری با فیلترهای فعلی هم‌خوانی ندارد."
        />
      ) : (
      <>
      <div style={{
        padding: '14px 16px',
        background: 'var(--warn-soft)',
        border: '1px solid var(--warn)',
        borderRadius: 'var(--r-lg)',
      }}>
        <div style={{ fontSize: 'var(--fs-sm)', color: 'var(--warn)', fontWeight: 700, marginBottom: 10 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><OptionIcon icon="alert_important" size={UI_TOKENS.icon.sectionHeader} moduleId="whs" /> {fmt.count(totalWarnings)} هشدار</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', flexWrap: 'wrap', gap: 4 }}>
          <StatBox icon="expired" label="منقضی" value={fmt.count(expired.length)} tone={expired.length > 0 ? 'danger' : 'default'} />
          <Dot />
          <StatBox icon="stock_empty" label="تمام‌شده" value={fmt.count(criticalStock.length)} tone={criticalStock.length > 0 ? 'danger' : 'default'} />
          <Dot />
          <StatBox icon="expiring_soon" label="نزدیک انقضا" value={fmt.count(expiringSoon.length)} tone={expiringSoon.length > 0 ? 'warn' : 'default'} />
          <Dot />
          <StatBox icon="stock_low" label="کم" value={fmt.count(lowStock.length)} tone={lowStock.length > 0 ? 'warn' : 'default'} />
        </div>
      </div>

      {expired.length > 0 ? (
        <WarningGroup
          title="منقضی‌شده"
          icon="expired"
          color="red"
          items={expired}
          renderLine={(it) => {
            const eff = getEffectiveExpiry(it, movements);
            const d = Math.abs(eff.daysLeft ?? daysToExpiry(it.expireDate) ?? 0);
            const batchHint = eff.source === 'batch' && eff.nearestDate ? ` (بچ ${fmt.date(eff.nearestDate)})` : '';
            return `تاریخ انقضا گذشته — ${fmt.day(d)} روز پیش${batchHint}${coldTag(it)}`;
          }}
        />
      ) : null}

      {criticalStock.length > 0 ? (
        <WarningGroup
          title="موجودی تمام‌شده"
          renderAction={(it) => (
            <Btn size="sm" variant="ghost" onClick={() => handleQuickPurchase(it)}>
              + {t('purchase')}
            </Btn>
          )}
          icon="stock_empty"
          color="red"
          items={criticalStock}
          renderLine={(it) => {
            const sug = calcReorderSuggestion(it, movements);
            const extra = sug.suggestedQty > 0 ? ` • پیشنهاد سفارش: ${fmt.num(sug.suggestedQty)} ${UNIT_LABEL[it.unit]}` : '';
            return `موجودی صفر — حداقل ${fmt.num(it.minStock)} ${UNIT_LABEL[it.unit]}${extra}`;
          }}
        />
      ) : null}

      {expiringSoon.length > 0 ? (
        <WarningGroup
          title="نزدیک انقضا"
          icon="expiring_soon"
          color="amber"
          items={expiringSoon}
          renderLine={(it) => {
            const eff = getEffectiveExpiry(it, movements);
            const d = eff.daysLeft ?? daysToExpiry(it.expireDate) ?? 0;
            const batchHint = eff.source === 'batch' && eff.nearestDate ? ` (بچ ${fmt.date(eff.nearestDate)})` : '';
            return `${fmt.day(d)} روز تا انقضا${batchHint}${coldTag(it)}`;
          }}
        />
      ) : null}

      {lowStock.length > 0 ? (
        <WarningGroup
          title="موجودی کم"
          renderAction={(it) => (
            <Btn size="sm" variant="ghost" onClick={() => handleQuickPurchase(it)}>
              + {t('purchase')}
            </Btn>
          )}
          icon="stock_low"
          color="amber"
          items={lowStock}
          renderLine={(it) => {
            const sug = calcReorderSuggestion(it, movements);
            const extra = sug.suggestedQty > 0 ? ` • پیشنهاد سفارش: ${fmt.num(sug.suggestedQty)} ${UNIT_LABEL[it.unit]}` : '';
            return `${fmt.num(it.currentStock)} ${UNIT_LABEL[it.unit]} — حداقل ${fmt.num(it.minStock)}${extra}`;
          }}
        />
      ) : null}
      </>
      )}
    </PageContainer>
  );
}
