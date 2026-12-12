import { useMemo } from 'react';
import { KpiCard, KpiGrid } from '../../../shr/components/ui/KpiCard';
import { useFormat } from '../../../shr/units/useFormat';
import { t } from '../../../shr/domain/dictionary';
import { evaluateMetric, toKpiTone } from '../../../shr/ui/uiTokens';
import { useTra, type Invoice, type Deal } from '../store';
import { calcInvoiceTotal, computeDealBalance, isDealOpen, remaining } from '../calc';

export type TraKpiTab = 'purchases' | 'sales' | 'deals' | 'receivables';

function getInvoiceAmount(inv: Invoice): number {
  const total = Number(inv.total ?? 0);
  if (Number.isFinite(total) && total > 0) return total;
  if (Array.isArray(inv.items) && inv.items.length > 0) {
    return calcInvoiceTotal(inv.items);
  }
  return 0;
}

function formatCleanNumber(fmt: ReturnType<typeof useFormat>, raw: number, decimals = 2): string {
  const factor = Math.pow(10, decimals);
  const rounded = Math.round(raw * factor) / factor;
  const cleaned = Number.isInteger(rounded) ? String(rounded) : String(rounded).replace(/(\.\d*?[1-9])0+$/, '$1').replace(/\.0+$/, '');
  return fmt.num(Number(cleaned));
}

function formatMoneyPersian(fmt: ReturnType<typeof useFormat>, amount: number): { value: string; unit?: string; fullValue: string } {
  const safe = Number.isFinite(amount) ? Math.max(0, amount) : 0;
  const fullValue = fmt.money(safe);
  if (safe === 0) {
    return { value: fmt.count(0), unit: undefined, fullValue };
  }
  if (safe >= 1000000000) {
    return { value: formatCleanNumber(fmt, safe / 1000000000, 2), unit: 'میلیارد', fullValue };
  }
  if (safe >= 1000000) {
    return { value: formatCleanNumber(fmt, safe / 1000000, 2), unit: 'میلیون', fullValue };
  }
  return {
    value: fmt.money(safe, { compact: true, withUnit: false }),
    unit: t('unit_toman'),
    fullValue,
  };
}

export default function TraKpiBar({ activeTab = 'purchases' }: { activeTab?: TraKpiTab }) {
  const fmt = useFormat();
  const { invoices, deals } = useTra();

  const data = useMemo(() => {
    const activeInvoices = invoices || [];
    const activeDeals = deals || [];

    const purchaseInvoices = activeInvoices.filter(i => i.type === 'purchase');
    const saleInvoices = activeInvoices.filter(i => i.type === 'sale');

    const purchaseSum = purchaseInvoices.reduce((s, i) => s + getInvoiceAmount(i), 0);
    const purchaseOpen = purchaseInvoices.reduce((s, i) => s + Math.max(0, Number(remaining(i)) || 0), 0);

    const saleSum = saleInvoices.reduce((s, i) => s + getInvoiceAmount(i), 0);
    const saleOpen = saleInvoices.reduce((s, i) => s + Math.max(0, Number(remaining(i)) || 0), 0);

    const dealCount = activeDeals.length;
    const openDealsCount = activeDeals.filter((d: Deal) => isDealOpen(d, activeInvoices)).length;
    const dealValueSum = activeDeals.reduce((s, d) => {
      const bal = computeDealBalance(d);
      const val = Number(bal.totalSales ?? 0);
      return s + (Number.isFinite(val) && val > 0 ? val : 0);
    }, 0);

    const openInvoices = activeInvoices.filter(i => (Number(remaining(i)) || 0) > 0);
    const totalReceivable = openInvoices.reduce((s, i) => s + Math.max(0, Number(remaining(i)) || 0), 0);
    const maxReceivable = openInvoices.reduce((m, i) => Math.max(m, Math.max(0, Number(remaining(i)) || 0)), 0);

    return {
      purchaseCount: purchaseInvoices.length,
      purchaseSum,
      purchaseOpen,
      saleCount: saleInvoices.length,
      saleSum,
      saleOpen,
      dealCount,
      openDealsCount,
      dealValueSum,
      openInvoicesCount: openInvoices.length,
      totalReceivable,
      maxReceivable,
    };
  }, [invoices, deals]);

  if (activeTab === 'sales') {
    if ([data.saleSum, data.saleCount, data.saleOpen].every(v => v <= 0)) return null;
    const m1 = formatMoneyPersian(fmt, data.saleSum);
    const m3 = formatMoneyPersian(fmt, data.saleOpen);
    const saleTone = toKpiTone(
      evaluateMetric({ value: data.saleSum, polarity: 'categorical-presence', zeroIsNeutral: true, favorableTone: 'accent' }).tone
    );
    const openTone = toKpiTone(
      evaluateMetric({ value: data.saleOpen, polarity: 'lower-is-better', optMax: 0, warnHigh: 1, critHigh: 50_000_000, zeroIsNeutral: true }).tone
    );

    return (
      <KpiGrid columns={3}>
        <KpiCard size="sm" icon="sale" moduleId="tra" label="جمع فروش" value={m1.value} unit={m1.unit} fullValue={m1.fullValue} tone={saleTone} />
        <KpiCard size="sm" icon="invoice" moduleId="tra" label="تعداد فروش" value={fmt.count(data.saleCount)} unit={t('label_item_count')} tone="neutral" />
        <KpiCard size="sm" icon="receivable" moduleId="tra" label="دریافتنی باز" value={m3.value} unit={m3.unit} fullValue={m3.fullValue} tone={openTone} />
      </KpiGrid>
    );
  }

  if (activeTab === 'deals') {
    if ([data.dealCount, data.openDealsCount, data.dealValueSum].every(v => v <= 0)) return null;
    const m3 = formatMoneyPersian(fmt, data.dealValueSum);
    const valTone = toKpiTone(
      evaluateMetric({ value: data.dealValueSum, polarity: 'categorical-presence', zeroIsNeutral: true, favorableTone: 'info' }).tone
    );

    return (
      <KpiGrid columns={3}>
        <KpiCard size="sm" icon="deal" moduleId="tra" label="معاملات خاص" value={fmt.count(data.dealCount)} tone="neutral" />
        <KpiCard size="sm" icon="active" moduleId="tra" label="معاملات باز" value={fmt.count(data.openDealsCount)} tone={data.openDealsCount > 0 ? 'warn' : 'neutral'} />
        <KpiCard size="sm" icon="coin_stack_gold" moduleId="tra" label="ارزش معاملات" value={m3.value} unit={m3.unit} fullValue={m3.fullValue} tone={valTone} />
      </KpiGrid>
    );
  }

  if (activeTab === 'receivables') {
    if ([data.totalReceivable, data.openInvoicesCount, data.maxReceivable].every(v => v <= 0)) return null;
    const m1 = formatMoneyPersian(fmt, data.totalReceivable);
    const m3 = formatMoneyPersian(fmt, data.maxReceivable);
    const recTone = toKpiTone(
      evaluateMetric({ value: data.totalReceivable, polarity: 'lower-is-better', optMax: 0, warnHigh: 1, critHigh: 50_000_000, zeroIsNeutral: true }).tone
    );

    return (
      <KpiGrid columns={3}>
        <KpiCard size="sm" icon="receivable" moduleId="tra" label="مطالبات باز" value={m1.value} unit={m1.unit} fullValue={m1.fullValue} tone={recTone} />
        <KpiCard size="sm" icon="invoice" moduleId="tra" label="فاکتورهای باز" value={fmt.count(data.openInvoicesCount)} unit={t('label_item_count')} tone={data.openInvoicesCount > 0 ? 'warn' : 'neutral'} />
        <KpiCard size="sm" icon="alert" moduleId="tra" label="بیشترین مانده" value={m3.value} unit={m3.unit} fullValue={m3.fullValue} tone={recTone} />
      </KpiGrid>
    );
  }

  if ([data.purchaseSum, data.purchaseCount, data.purchaseOpen].every(v => v <= 0)) return null;
  const m1 = formatMoneyPersian(fmt, data.purchaseSum);
  const m3 = formatMoneyPersian(fmt, data.purchaseOpen);
  const purchaseTone = toKpiTone(
    evaluateMetric({ value: data.purchaseSum, polarity: 'categorical-presence', zeroIsNeutral: true, favorableTone: 'warn' }).tone
  );
  const payTone = toKpiTone(
    evaluateMetric({ value: data.purchaseOpen, polarity: 'lower-is-better', optMax: 0, warnHigh: 1, critHigh: 50_000_000, zeroIsNeutral: true }).tone
  );

  return (
    <KpiGrid columns={3}>
      <KpiCard size="sm" icon="purchase" moduleId="tra" label="جمع خرید" value={m1.value} unit={m1.unit} fullValue={m1.fullValue} tone={purchaseTone} />
      <KpiCard size="sm" icon="invoice" moduleId="tra" label="تعداد خرید" value={fmt.count(data.purchaseCount)} unit={t('label_item_count')} tone="neutral" />
      <KpiCard size="sm" icon="payable" moduleId="tra" label="پرداختنی باز" value={m3.value} unit={m3.unit} fullValue={m3.fullValue} tone={payTone} />
    </KpiGrid>
  );
}
