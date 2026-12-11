import { FormSection } from '../../../shr/components/ui/FormSection';
import { t } from '../../../shr/domain/dictionary';
/**
 * SettlementDetailModal.tsx — نمایش جزئیات تسویه دوره‌ای
 * الگو: FlockHistoryModal (modal با KPI + جزئیات + BtnRow اکشن‌ها)
 * محتوا: از SettlementPrint.tsx (بدون اختراع)
 * مرجع: docs/modules/tra-deals.md
 */
import { useFormat } from '../../../shr/units/useFormat';

import { Btn, BtnRow, Modal, Tag } from '../../../shr/components/ui';
import { Row, SectionTitle } from '../helpers';
import { useCtc } from '../../ctc/store';
import { DEAL_LABEL } from '../store';
import type { Deal, Settlement } from '../types';

interface Props {
  open: boolean;
  settlement: Settlement | null;
  deal: Deal | null;
  onClose: () => void;
  onPrint: () => void;
  onConvert: () => void;
  onUndo: () => void;
  onReopen: () => void;
  onViewInvoice: () => void;
  onDelete?: () => void;
}

export default function SettlementDetailModal({
  open,
  settlement,
  deal,
  onClose,
  onPrint,
  onConvert,
  onUndo,
  onReopen,
  onViewInvoice,
  onDelete,
}: Props) {
  const fmt = useFormat();
  const { contacts } = useCtc();

  if (!settlement || !deal) return null;

  const party = contacts.find(c => c.id === deal.partyId);

  const statusLabel =
    settlement.status === 'draft' ? 'پیش‌نویس'
    : settlement.status === 'confirmed' ? 'تأییدشده'
    : 'فاکتورشده';

  const statusTone: 'amber' | 'info' | 'green' =
    settlement.status === 'draft' ? 'amber'
    : settlement.status === 'confirmed' ? 'info'
    : 'green';

  const balance = (settlement.netPayable || 0) - (settlement.paidAmount || 0);
  const salesSnapshot = settlement.salesSnapshot || [];

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`تسویه دوره‌ای — ${fmt.date(settlement.periodStart)} تا ${fmt.date(settlement.periodEnd)}`}
    >
      {/* KPI بالای modal (الگو: FlockHistoryModal) */}
      <div style={{
        padding: 'var(--sp-3) var(--sp-4)',
        background: 'var(--accent-soft)',
        border: '1px solid var(--accent-border)',
        borderRadius: 'var(--r-md)',
        marginBottom: 12,
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 8,
        fontSize: 13,
      }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <Tag tone={statusTone}>{statusLabel}</Tag>
          <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--accent)', marginTop: 4 }}>
            خالص: {fmt.money(settlement.netPayable || 0)}
          </span>
        </div>
        <div style={{ fontSize: 12, color: 'var(--muted)' }}>
          کمیسیون: {fmt.money(settlement.commission || 0)}
        </div>
      </div>

      {/*  اطلاعات */}
      <FormSection icon="daily_log" title="اطلاعات" divided={false}>
      <Row l="شماره قرارداد" v={deal.dealNumber || '—'} />
      <Row l="نوع معامله" v={DEAL_LABEL[deal.type] || deal.type} />
      <Row l="طرف حساب" v={party?.name || '—'} />
      <Row l={t('label_date_from')} v={fmt.date(settlement.periodStart)} />
      <Row l={t('label_date_to')} v={fmt.date(settlement.periodEnd)} />

      {/*  فروش‌های دوره */}
      </FormSection>
      <FormSection icon="export_report" title={<>فروش‌های دوره ({fmt.count(salesSnapshot.length)})</>} divided={false}>
      {salesSnapshot.length === 0 ? (
        <div style={{ padding: 'var(--sp-4)', textAlign: 'center', color: 'var(--muted)', fontSize: 'var(--fs-sm)' }}>
          فروشی در این دوره ثبت نشده است
        </div>
      ) : (
        salesSnapshot.map(s => {
          const good = (deal.goods || []).find(g => g.id === s.goodId);
          const qty = Number(s.quantity) || 0;
          const price = Number(s.unitPrice) || 0;
          const total = qty * price;
          return (
            <Row
              key={s.id}
              l={`${good?.name || '—'} • ${fmt.num(qty)} × ${fmt.money(price, { withUnit: false })}`}
              v={`${fmt.money(total)}`}
            />
          );
        })
      )}

      {/*  خلاصه مالی */}
      </FormSection>
      <FormSection icon="cash" title="مالی" divided={false}>
      <Row l="فروش کل" v={`${fmt.money(settlement.grossSales || 0)}`} />
      <Row l="کمیسیون" v={`${fmt.money(settlement.commission || 0)}`} />
      <Row l="خالص قابل پرداخت" v={`${fmt.money(settlement.netPayable || 0)}`} />
      <Row l="دریافت‌شده" v={`${fmt.money(settlement.paidAmount || 0)}`} />
      <Row
        l={t('label_remaining')}
        v={
          <span style={{ color: balance > 0 ? 'var(--danger)' : 'var(--accent)' }}>
            {fmt.money(Math.abs(balance))}
          </span>
        }
      />

      {/* اکشن‌ها بر اساس وضعیت */}
      {settlement.status === 'draft' && (
        <>
          <BtnRow>
            <Btn variant="outline" onClick={onPrint}>چاپ</Btn>
            <Btn variant="primary" onClick={onConvert}>تبدیل به فاکتور</Btn>
          </BtnRow>
          {onDelete && (
            <BtnRow>
              <Btn variant="danger" onClick={onDelete}>حذف تسویه</Btn>
            </BtnRow>
          )}
        </>
      )}

      {settlement.status === 'confirmed' && (
        <>
          <BtnRow>
            <Btn variant="outline" onClick={onPrint}>چاپ</Btn>
            <Btn variant="primary" onClick={onConvert}>تبدیل به فاکتور</Btn>
          </BtnRow>
          <BtnRow>
            <Btn variant="outline" onClick={onReopen}>بازگشت به پیش‌نویس</Btn>
          </BtnRow>
        </>
      )}

      {settlement.status === 'invoiced' && (
        <>
          <BtnRow>
            <Btn variant="outline" onClick={onPrint}>چاپ</Btn>
            <Btn variant="outline" onClick={onViewInvoice}>مشاهده فاکتور</Btn>
          </BtnRow>
          <BtnRow>
            <Btn variant="danger" onClick={onUndo}>لغو تبدیل</Btn>
          </BtnRow>
        </>
      )}

      </FormSection>

      <BtnRow>
        <Btn variant="primary" onClick={onClose}>{t('action_close')}</Btn>
      </BtnRow>
    </Modal>
  );
}
