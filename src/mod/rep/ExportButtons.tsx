import { t } from '../../shr/domain/dictionary';
import { resolveCategoryIconKey } from '../../shr/components/uiIconRegistry';
import { OptionIcon } from '../../shr/components/OptionIcon';
import { getGlobalFormat } from '../../shr/units/useFormat';
import { Btn } from '../../shr/components/ui';
import { exportTableToCSV, printHTML, printTemplate } from '../../shr/utils/export';
import { useTra, remaining, paidSum, invoiceStatus, STATUS_LABEL } from '../tra/store';
import { useEgg, healthyCount } from '../egg/store';
import { useFlk, getAgeDays } from '../flk/store';
import { useCtc } from '../ctc/store';
import { useBrd } from '../brd/store';
import { useDlg } from '../dlg/store';
import { toFa } from '../../shr/utils/fa';
import { applyCorrections } from '../dlg/api/applyCorrections';
import { UI_TOKENS } from '../../shr/ui/uiTokens';

export default function ExportButtons() {
  const { invoices } = useTra();
  const { productions } = useEgg();
  const { flocks } = useFlk();
  const { contacts } = useCtc();
  const { birds } = useBrd();
  const { logs } = useDlg();

  // ============ Excel: فاکتورهای فروش ============
  const exportSales = () => {
    const headers = [t('label_number'), t('label_date'), 'مشتری', t('label_category'), 'قیمت نهایی', 'پرداخت‌شده', t('label_remaining'), t('label_status')];
    const rows = invoices
      .filter(i => i.type === 'sale')
      .sort((a, b) => b.date.localeCompare(a.date))
      .map(i => {
        const cus = contacts.find(c => c.id === i.partyId);
        const st = invoiceStatus(i);
        return [
          i.number,
          i.date,
          cus?.name || '—',
          i.category,
          i.total,
          paidSum(i.payments || []),
          remaining(i),
          STATUS_LABEL[st]
        ];
      });
    exportTableToCSV('گزارش-فروش', headers, rows);
  };

  // ============ Excel: فاکتورهای خرید ============
  const exportPurchases = () => {
    const headers = [t('label_number'), t('label_date'), t('seller'), t('label_category'), 'قیمت نهایی', 'پرداخت‌شده', t('label_remaining'), t('label_status')];
    const rows = invoices
      .filter(i => i.type === 'purchase')
      .sort((a, b) => b.date.localeCompare(a.date))
      .map(i => {
        const sup = contacts.find(c => c.id === i.partyId);
        const st = invoiceStatus(i);
        return [
          i.number,
          i.date,
          sup?.name || '—',
          i.category,
          i.total,
          paidSum(i.payments || []),
          remaining(i),
          STATUS_LABEL[st]
        ];
      });
    exportTableToCSV('گزارش-خرید', headers, rows);
  };

  // ============ Excel: تخم‌گذاری ============
  const exportEggs = () => {
    const headers = [t('label_date'), t('flock'), t('status_healthy'), 'شکسته', 'نرم', 'کثیف', 'جمع', 'وزن میانگین'];
    const rows = productions
      .sort((a, b) => b.date.localeCompare(a.date))
      .map(p => {
        const f = flocks.find(x => x.id === p.flockId);
        return [
          p.date,
          f?.name || '—',
          healthyCount(p),
          p.brokenCount,
          p.softCount,
          p.dirtyCount,
          (p.totalCount || 0) + (p.brokenCount || 0) + (p.softCount || 0) + (p.dirtyCount || 0),
          p.avgWeight || ''
        ];
      });
    exportTableToCSV('گزارش-تخم‌گذاری', headers, rows);
  };

  // ============ Excel: گله‌ها ============
  const exportFlocks = () => {
    const headers = [t('label_name'), t('label_type'), t('bird'), t('breed'), t('hall'), 'تعداد اولیه', 'تعداد فعلی', 'سن (روز)', 'تاریخ شروع'];
    const rows = flocks.map(f => {
      const b = birds.find(x => x.id === f.birdId);
      return [
        f.name,
        f.type === 'layer' ? t('farm_layer') : f.type === 'broiler' ? t('farm_broiler') : t('farm_breeder'),
        b?.name || '—',
        '—',
        '—',
        f.initialCount || 0,
        f.currentCount || 0,
        getAgeDays(f),
        f.startDate
      ];
    });
    exportTableToCSV('گزارش-گله‌ها', headers, rows);
  };

  // ============ Excel: مخاطبین ============
  const exportContacts = () => {
    const headers = [t('label_name'), 'تلفن', 'شهر', 'نقش‌ها'];
    const rows = contacts.map(c => [
      c.name,
      c.phone,
      c.city,
      c.roles.map(r => r === 'customer' ? 'مشتری' : r === 'supplier' ? t('seller') : t('role_worker')).join('، ')
    ]);
    exportTableToCSV('گزارش-مخاطبین', headers, rows);
  };

  // ============ Excel: ثبت روزانه ============
  const exportDailyLogs = () => {
    const headers = [t('label_date'), t('flock'), 'دما', 'رطوبت', 'دان (kg)', 'آب (L)', t('mortality')];
    const rows = logs
      .sort((a, b) => b.date.localeCompare(a.date))
      .map(l => {
        const f = flocks.find(x => x.id === l.flockId);
        const deaths = (l.deaths || []).reduce((a, x) => a + (x.count || 0), 0);
        const _eff = applyCorrections(l);
        return [_eff.date, f?.name || '—', _eff.temperature || '', _eff.humidity || '', _eff.feedConsumed ?? _eff.feedDelivered ?? '', _eff.waterAmount || '', (_eff.deaths || []).reduce((a, d) => a + (d.count || 0), 0)];
      });
    exportTableToCSV('گزارش-ثبت-روزانه', headers, rows);
  };

  // ============ PDF گزارش کلی ============
  const exportSummaryPDF = () => {
    const totalSales = invoices.filter(i => i.type === 'sale').reduce((a, i) => a + i.total, 0);
    const totalPurchases = invoices.filter(i => i.type === 'purchase').reduce((a, i) => a + i.total, 0);
    const totalEggs = productions.reduce((a, p) => a + healthyCount(p), 0);
    const totalFlocks = flocks.filter(f => f.status === 'active').length;
    const totalBirds = flocks.filter(f => f.status === 'active').reduce((a, f) => a + (f.currentCount || f.initialCount || 0), 0);

    const body = `
      <div class="header">
        <div>
          <h1>گزارش کلی مرغداری</h1>
          <div class="farm-info">تاریخ گزارش: ${getGlobalFormat().code(new Date().toLocaleDateString('fa-IR'))}</div>
        </div>
      </div>

      <h2 style={{ display: 'flex', alignItems: 'center', gap: 6 }}><OptionIcon icon="export_report" size={UI_TOKENS.icon.fieldControl} /> خلاصه‌ی مالی</h2>
      <table>
        <tr><td>فروش کل</td><td style="text-align: left;">${getGlobalFormat().money(totalSales)}</td></tr>
        <tr><td>خرید کل</td><td style="text-align: left;">${getGlobalFormat().money(totalPurchases)}</td></tr>
        <tr class="total-row"><td>سود کل</td><td style="text-align: left;">${getGlobalFormat().money(totalSales - totalPurchases)}</td></tr>
      </table>

      <h2 style={{ display: 'flex', alignItems: 'center', gap: 6 }}><OptionIcon icon="chicken" size={UI_TOKENS.icon.fieldControl} /> وضعیت گله</h2>
      <table>
        <tr><td>تعداد گله فعال</td><td style="text-align: left;">${getGlobalFormat().count(totalFlocks)}</td></tr>
        <tr><td>جمع پرنده</td><td style="text-align: left;">${getGlobalFormat().count(totalBirds)}</td></tr>
      </table>

      <h2 style={{ display: 'flex', alignItems: 'center', gap: 6 }}><OptionIcon icon="egg" size={UI_TOKENS.icon.fieldControl} /> تولید</h2>
      <table>
        <tr><td>جمع تخم‌گذاری</td><td style="text-align: left;">${getGlobalFormat().count(totalEggs)} عدد</td></tr>
      </table>

      <div class="footer">
        این گزارش از نرم‌افزار مدیریت مرغداری تولید شده است
      </div>
    `;
    printHTML(printTemplate('گزارش کلی', body));
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-3)' }}>
      <div style={{
        background: 'var(--card)',
        border: '1px solid var(--border)',
        borderRadius: 'var(--r-lg)',
        padding: 'var(--sp-4)',
        display: 'flex', flexDirection: 'column', gap: 'var(--sp-3)'
      }}>
        <div style={{ fontSize: 'var(--fs-base)', fontWeight: 700, color: 'var(--text)' }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><OptionIcon icon={resolveCategoryIconKey('export', 'excel')} size={UI_TOKENS.icon.sectionHeader} moduleId="rep" /><span>خروجی Excel (CSV)</span></span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
          <Btn size="sm" onClick={exportSales}><span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><OptionIcon icon={resolveCategoryIconKey('finance', 'sales')} size={UI_TOKENS.icon.inlineHint} moduleId="rep" /><span>{t('sale')}</span></span></Btn>
          <Btn size="sm" onClick={exportPurchases}><span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><OptionIcon icon={resolveCategoryIconKey('finance', 'purchases')} size={UI_TOKENS.icon.inlineHint} moduleId="rep" /><span>{t('purchase')}</span></span></Btn>
          <Btn size="sm" onClick={exportEggs}><span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><OptionIcon icon={resolveCategoryIconKey('production', 'egg')} size={UI_TOKENS.icon.inlineHint} moduleId="rep" /><span>تخم‌گذاری</span></span></Btn>
          <Btn size="sm" onClick={exportFlocks}><span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><OptionIcon icon={resolveCategoryIconKey('production', 'flock')} size={UI_TOKENS.icon.inlineHint} moduleId="rep" /><span>گله‌ها</span></span></Btn>
          <Btn size="sm" onClick={exportContacts}><span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><OptionIcon icon="contact_user" size={UI_TOKENS.icon.inlineHint} moduleId="rep" /><span>مخاطبین</span></span></Btn>
          <Btn size="sm" onClick={exportDailyLogs}><span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><OptionIcon icon="daily_log" size={UI_TOKENS.icon.inlineHint} moduleId="rep" /><span>{t('action_daily_log')}</span></span></Btn>
        </div>
        <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--muted)', lineHeight: 1.7 }}>
          فایل‌های CSV در Excel و Google Sheets باز می‌شوند
        </div>
      </div>

      <div style={{
        background: 'var(--card)',
        border: '1px solid var(--border)',
        borderRadius: 'var(--r-lg)',
        padding: 'var(--sp-4)',
        display: 'flex', flexDirection: 'column', gap: 'var(--sp-3)'
      }}>
        <div style={{ fontSize: 'var(--fs-base)', fontWeight: 700, color: 'var(--text)' }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><OptionIcon icon={resolveCategoryIconKey('export', 'pdf')} size={UI_TOKENS.icon.fieldControl} moduleId="rep" /><span>خروجی PDF</span></span>
        </div>
        <Btn variant="primary" full onClick={exportSummaryPDF}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><OptionIcon icon={resolveCategoryIconKey('export', 'pdf')} size={UI_TOKENS.icon.fieldControl} moduleId="rep" /><span>گزارش کلی PDF</span></span>
        </Btn>
        <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--muted)', lineHeight: 1.7 }}>
          در پنجره‌ی چاپ، «ذخیره به PDF» را انتخاب کنید
        </div>
      </div>
    </div>
  );
}
