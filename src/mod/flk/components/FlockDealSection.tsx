import { t } from '../../../shr/domain/dictionary';
import { SectionHeader } from '../../../shr/components/SectionHeader';
import { FormSection } from '../../../shr/components/ui/FormSection';
import { OptionIcon } from '../../../shr/components/OptionIcon';
/**
 * FlockDealSection.tsx — مدل بهره‌برداری (مالکیت، شراکت، امانی، اجاره)
 */
import { useFormat } from '../../../shr/units/useFormat';

import { Field, Grid2, MoneyField, NumField, Select } from '../../../shr/components/ui';
import { toFa, toEn } from '../../../shr/utils/fa';
import { useCtc } from '../../ctc/store';
import { useTra } from '../../tra/store';
import type { F } from '../types-flocks';
import { HELP } from '../../../shr/help/helpTexts';
import DatePicker from '../../../shr/components/DatePicker';
import { FieldHint } from '../../../shr/intelligence';
import { parse as parseJ, addDays, format as formatJ } from 'date-fns-jalali';
import { todayJ } from '../api/flocksCalc';
import SmartSelect from '../../../shr/components/SmartSelect';
import { UI_TOKENS } from '../../../shr/ui/uiTokens';

interface Props {
  form: F;
  setForm: (updater: F | ((prev: F) => F)) => void;
  showError?: (field: string) => string | undefined;
  markTouched?: (field: string) => void;
}

const DEAL_TYPE_LABEL: Record<string, string> = {
  own: 'مالکیت',
  partnership: 'شراکتی',
  consignment: t('deal_consignment'),
  rent: t('deal_rental'),
  barter: 'تهاتر',
};

const DIVIDER = {
  paddingTop: 8,
  fontSize: 'var(--fs-base)',
  fontWeight: 700,
  color: 'var(--text)',
  letterSpacing: '.3px',
  borderTop: '1px dashed var(--border)',
} as const;

const DISABLED_FIELD = {
  height: 38,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'flex-end',
  padding: '0 12px',
  background: 'var(--input-bg)',
  border: '1px solid var(--border)',
  borderRadius: 'var(--r-md)',
  fontSize: 'var(--fs-base)',
  fontWeight: 700,
  color: 'var(--muted)',
} as const;

export default function FlockDealSection({ form, setForm, showError, markTouched }: Props) {
  const fmt = useFormat();
  const rawContacts = useCtc((s: { contacts: Array<{ id: string; name: string; roles?: string[] }> }) => s.contacts) || [];
  const contacts = rawContacts.filter(c => (c.roles || []).includes('customer') || (c.roles || []).includes('supplier'));
  const deals = useTra((s: { deals: Array<{ id: string; type: string; date: string }> }) => s.deals) || [];

  const partnerShare = parseInt(toEn(form.partnerShare || '')) || 0;
  const rentAmountNum = parseFloat(toEn(form.rentAmount).replace('٫', '.').replace(/[,٬]/g, '')) || 0;
  const rentPaidTotal = (form.rentPayments || []).reduce((a, p) => a + (Number(p.amount) || 0), 0);
  
  const calcDays = (() => {
    if (!form.rentStartDate || !form.rentEndDate) return 0;
    try {
      const s = parseJ(toEn(form.rentStartDate), 'yyyy/MM/dd', new Date());
      const e = parseJ(toEn(form.rentEndDate), 'yyyy/MM/dd', new Date());
      if (!isNaN(s.getTime()) && !isNaN(e.getTime())) {
        return Math.max(0, Math.floor((e.getTime() - s.getTime()) / 86400000));
      }
    } catch {}
    return 0;
  })();

  const totalRentAmount = (() => {
    if (form.rentPeriod === 'total') return rentAmountNum;
    if (!calcDays) return rentAmountNum;
    if (form.rentPeriod === 'season') return rentAmountNum * Math.max(1, Math.ceil(calcDays / 90));
    return rentAmountNum * Math.max(1, Math.ceil(calcDays / 30));
  })();

  const rentOutstanding = totalRentAmount - rentPaidTotal;

  // 🆕 سقف داینامیک پرداخت‌ها
  const maxPayments = (() => {
    let days = 0;
    if (form.rentStartDate && form.rentEndDate) {
      try {
        const s = parseJ(toEn(form.rentStartDate), 'yyyy/MM/dd', new Date());
        const e = parseJ(toEn(form.rentEndDate), 'yyyy/MM/dd', new Date());
        if (!isNaN(s.getTime()) && !isNaN(e.getTime())) {
          days = Math.max(0, Math.floor((e.getTime() - s.getTime()) / 86400000));
        }
      } catch {}
    }
    if (!days) return form.rentPeriod === 'total' ? 10 : 20;
    if (form.rentPeriod === 'total') return 10;
    if (form.rentPeriod === 'season') return Math.min(60, Math.max(8, Math.ceil(days / 90) * 3 + 2));
    return Math.min(60, Math.max(12, Math.ceil(days / 30) * 2 + 2));
  })();
  const paymentCount = (form.rentPayments || []).length;
  const canAddPayment = paymentCount < maxPayments;
  const nearLimit = paymentCount >= Math.floor(maxPayments * 0.8);
  const cycleEnd = (() => {
    try {
      if (!form.hatchDate || !form.endOfCycleDay) return '';
      const hatch = parseJ(toEn(form.hatchDate), 'yyyy/MM/dd', new Date());
      if (isNaN(hatch.getTime())) return '';
      const days = parseInt(toEn(form.endOfCycleDay)) || 0;
      if (days <= 0) return '';
      return formatJ(addDays(hatch, days), 'yyyy/MM/dd');
    } catch { return ''; }
  })();
  const rentEndWarn = !!(cycleEnd && form.rentEndDate && form.rentEndDate > cycleEnd);
  const myShare = Math.max(0, 100 - partnerShare);

  const relevantDeals = deals.filter((d) => {
    if (form.dealType === 'partnership') return d.type === 'partnership';
    if (form.dealType === 'consignment') return d.type === 'consignment';
    if (form.dealType === 'barter') return d.type === 'barter';
    if (form.dealType === 'conditional') return d.type === 'conditional';
    return false;
  });

  return (
    <FormSection icon="deal_partnership" title="مدل بهره‌برداری" divided={false}>

      <Field label="نوع مالکیت" help={HELP.flk.ownership.type}>
        <SmartSelect
          value={form.dealType || 'own'}
          modalTitle="انتخاب نوع مالکیت"
          options={[
            { value: 'own', label: 'مالکیت', icon: 'deal_own' },
            { value: 'partnership', label: 'شراکتی', icon: 'deal_partnership' },
            { value: 'consignment', label: t('deal_consignment'), icon: 'deal_consignment' },
            { value: 'barter', label: t('deal_barter'), icon: 'deal_barter' },
            { value: 'rent', label: t('deal_rental'), icon: 'deal_rental' },
          ]}
          onChange={(newType: string) => {
            const patch: any = { dealType: newType };
            if (newType === 'rent' && !form.rentStartDate && form.startDate) {
              patch.rentStartDate = form.startDate;
            }
            setForm({ ...form, ...patch });
          }}
        />
      </Field>

      {form.dealType === 'partnership' && (
        <>
          <Field label="شریک" error={showError?.('partnerId')} onTouch={() => markTouched?.('partnerId')} required help={HELP.flk.ownership.partner}>
            <SmartSelect
              value={form.partnerId || ''}
              placeholder={t('label_select_placeholder')}
              modalTitle="انتخاب شریک"
              options={contacts.map((c) => ({ value: String(c.id), label: String(c.name), icon: 'contact_user' }))}
              onChange={(val: string) => setForm({ ...form, partnerId: val })}
            />
          </Field>
          <Grid2>
            <Field label="سهم شریک" error={showError?.('partnerShare')} onTouch={() => markTouched?.('partnerShare')} help={HELP.flk.ownership.partnerShare}>
              <NumField value={form.partnerShare || ''} onChange={e => setForm({ ...form, partnerShare: e.target.value })} unit="٪" min={0} max={100} />
            </Field>
            <Field label="سهم من" hint="خودکار">
              <div style={DISABLED_FIELD}>{fmt.count(myShare)}٪</div>
            </Field>
          </Grid2>
        </>
      )}

      {form.dealType === 'consignment' && (
        <Field label="امانت‌دهنده" error={showError?.('consignorId')} onTouch={() => markTouched?.('consignorId')} required help={HELP.flk.ownership.consignor}>
          <SmartSelect
              value={form.consignorId || ''}
              placeholder={t('label_select_placeholder')}
              modalTitle="انتخاب امانت‌دهنده"
              options={contacts.map((c) => ({ value: String(c.id), label: String(c.name), icon: 'contact_user' }))}
              onChange={(val: string) => setForm({ ...form, consignorId: val })}
            />
        </Field>
      )}

      {form.dealType === 'barter' && (
        <>
          <Grid2>
            <Field label="طرف تهاتر" error={showError?.('barterPartyId')} onTouch={() => markTouched?.('barterPartyId')} required>
              <SmartSelect
              value={form.barterPartyId || ''}
              placeholder={t('label_select_placeholder')}
              modalTitle="انتخاب طرف تهاتر"
              options={contacts.map((c) => ({ value: String(c.id), label: String(c.name), icon: 'contact_user' }))}
              onChange={(val: string) => setForm({ ...form, barterPartyId: val })}
            />
            </Field>
            <Field label="مبلغ تهاتر" error={showError?.('barterValue')} onTouch={() => markTouched?.('barterValue')}>
              <MoneyField placeholder="مبلغ معادل" value={form.barterValue || ''} onChange={e => setForm({ ...form, barterValue: e.target.value })} />
            </Field>
          </Grid2>
          <Field label="شرح تهاتر">
            <input type="text" value={form.barterDescription || ''} onChange={e => setForm({ ...form, barterDescription: e.target.value })} placeholder="شرح کالای تهاتری" style={{ width: '100%', height: 38, padding: '0 12px', background: 'var(--input-bg)', border: '1px solid var(--border)', borderRadius: 'var(--r-md)', fontSize: 'var(--fs-base)', fontFamily: 'inherit', textAlign: 'right', boxSizing: 'border-box' }} />
          </Field>
          <Grid2>
            <Field label="شروع تهاتر" error={showError?.('barterStartDate')} onTouch={() => markTouched?.('barterStartDate')}>
              <DatePicker value={form.barterStartDate || ''} onChange={v => setForm({ ...form, barterStartDate: v })} placeholder={t('label_date_from')} autoToday />
            </Field>
            <Field label="پایان تهاتر" error={showError?.('barterEndDate') || (form.barterStartDate && form.barterEndDate && form.barterStartDate >= form.barterEndDate ? 'باید بعد از شروع باشد' : undefined)} onTouch={() => markTouched?.('barterEndDate')}>
              <DatePicker value={form.barterEndDate || ''} onChange={v => setForm({ ...form, barterEndDate: v })} placeholder={t('label_date_to')} min={form.barterStartDate} />
            </Field>
          </Grid2>
        </>
      )}

      {form.dealType === 'rent' && (
        <>
          <Grid2>
            <Field label="اجاره‌دهنده" error={showError?.('lessorId')} onTouch={() => markTouched?.('lessorId')} required help={HELP.flk.ownership.lessor}>
              <SmartSelect
              value={form.lessorId || ''}
              placeholder={t('label_select_placeholder')}
              modalTitle="انتخاب موجر"
              options={contacts.map((c) => ({ value: String(c.id), label: String(c.name), icon: 'contact_user' }))}
              onChange={(val: string) => setForm({ ...form, lessorId: val })}
            />
            </Field>
            <Field label="مبلغ اجاره" required help={HELP.flk.ownership.rentAmount} error={showError?.('rentAmount')} onTouch={() => markTouched?.('rentAmount')}>
              <MoneyField placeholder={form.rentPeriod === 'total' ? 'مبلغ کل دوره' : 'مبلغ هر دوره'} value={form.rentAmount || ''} onChange={e => setForm({ ...form, rentAmount: e.target.value })} />
              {rentAmountNum > 0 && !showError?.('rentAmount') && <FieldHint fieldPath="flk.rentAmount" value={rentAmountNum} />}
            </Field>
          </Grid2>
          {rentAmountNum > 0 && form.rentPeriod !== 'total' && calcDays > 0 && (
            <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--muted)', marginTop: 4, paddingRight: 2 }}>
              مبلغ کل دوره ({fmt.count(Math.max(1, Math.ceil(calcDays / (form.rentPeriod === 'season' ? 90 : 30))))} {form.rentPeriod === 'season' ? 'فصل' : t('label_month')}): {fmt.money(totalRentAmount)}
            </div>
          )}
          <Grid2>
            <Field label="دوره" error={showError?.('rentPeriod')} onTouch={() => markTouched?.('rentPeriod')} help={HELP.flk.ownership.rentPeriod}>
              <SmartSelect
                value={form.rentPeriod || 'monthly'}
                modalTitle="انتخاب دوره اجاره"
                options={[
                  { value: 'monthly', label: t('pay_monthly'), icon: 'cal_30' },
                  { value: 'season', label: 'فصلی', icon: 'cal_3m' },
                  { value: 'total', label: 'کل دوره', icon: 'cal_all' },
                ]}
                onChange={(v: string) => setForm({ ...form, rentPeriod: v })}
              />
            </Field>
            <Field label="شروع اجاره" error={showError?.('rentStartDate')} onTouch={() => markTouched?.('rentStartDate')} required help={HELP.flk.ownership.rentStartDate}>
              <DatePicker placeholder={t('label_date_from')} value={form.rentStartDate || ''} onChange={v => setForm({ ...form, rentStartDate: v })} autoToday />
            </Field>
          </Grid2>
          {form.rentPeriod === 'total' && (
            <Field label="پایان قرارداد" required help={HELP.flk.ownership.rentEndDate} error={showError?.('rentEndDate') || (form.rentStartDate && form.rentEndDate && form.rentStartDate >= form.rentEndDate ? 'باید بعد از شروع باشد' : undefined)} onTouch={() => markTouched?.('rentEndDate')}>
              <DatePicker placeholder={t('label_date_to')} value={form.rentEndDate || ''} onChange={v => setForm({ ...form, rentEndDate: v })} min={form.rentStartDate} />
              {rentEndWarn && (
                <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--warn)', paddingRight: 2, marginTop: 4 }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><OptionIcon icon="alert_important" size={UI_TOKENS.icon.inlineHint} moduleId="flk" /> پایان اجاره بعد از پایان چرخه گله</span> ({cycleEnd}) — مطمئن شو قرارداد رو تمدید می‌کنی
                </div>
              )}
            </Field>
          )}

          <SectionHeader icon="pay_card" title="پرداخت‌های اجاره" />
          {(form.rentPayments || []).length === 0 ? (
            <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--muted)', textAlign: 'center', padding: '6px 0' }}>
              هنوز پرداختی ثبت نشده
            </div>
          ) : (
            (form.rentPayments || []).map((p, idx) => (
              <div key={p.id} style={{ display: 'flex', gap: 6, alignItems: 'flex-start' }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <DatePicker value={p.date} min={form.rentStartDate || undefined} max={form.rentEndDate || undefined} onChange={v => {
                    const updated = (form.rentPayments || []).map((x, i) => i === idx ? { ...x, date: v } : x);
                    setForm({ ...form, rentPayments: updated });
                  }} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <MoneyField placeholder="مبلغ پرداخت" value={p.amount > 0 ? fmt.raw.digits(String(p.amount), fmt.units.numberFormat) : ''} onChange={e => {
                    const raw = parseFloat(toEn(e.target.value).replace('٫','.')) || 0;
                    const updated = (form.rentPayments || []).map((x, i) => i === idx ? { ...x, amount: raw } : x);
                    setForm({ ...form, rentPayments: updated });
                  }} />
                  {p.amount > 0 && totalRentAmount > 0 && (
                    <FieldHint fieldPath="flk.rentPayments.amount" value={p.amount} context={{ rentAmount: totalRentAmount }} />
                  )}
                </div>
                <button type="button" onClick={() => {
                  const updated = (form.rentPayments || []).filter((_, i) => i !== idx);
                  setForm({ ...form, rentPayments: updated });
                }} style={{ background:'var(--danger-soft)', border:'1px solid var(--danger)', color:'var(--danger)', cursor:'pointer', borderRadius:'var(--r-sm)', width: 32, height: 38, padding: 0, fontFamily:'inherit', fontWeight: 700, flexShrink: 0 }}>×</button>
              </div>
            ))
          )}
          {rentAmountNum > 0 && (canAddPayment ? (
            <button type="button" onClick={() => {
              const newP = { id: crypto.randomUUID(), date: todayJ(), amount: 0, notes: '' };
              setForm({ ...form, rentPayments: [...(form.rentPayments || []), newP] });
            }} style={{ width: '100%', height: 38, background: 'transparent', border: '1px solid var(--border)', borderRadius: 'var(--r-md)', color: 'var(--text)', fontFamily: 'inherit', fontSize: 'var(--fs-sm)', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
              + افزودن پرداخت {nearLimit && <span style={{ color: 'var(--warn)', fontSize: 'var(--fs-xs)' }}>({paymentCount}/{maxPayments})</span>}
            </button>
          ) : (
            <div style={{ width: '100%', height: 38, background: 'var(--bg)', border: '1px dashed var(--border)', borderRadius: 'var(--r-md)', color: 'var(--muted)', fontFamily: 'inherit', fontSize: 'var(--fs-sm)', fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><OptionIcon icon="ui_privacy_lock" size={UI_TOKENS.icon.inlineHint} moduleId="flk" /> حداکثر {maxPayments} {t('payment')}</span>
            </div>
          ))}
          {nearLimit && canAddPayment && (
            <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--warn)', textAlign: 'center' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><OptionIcon icon="alert_important" size={UI_TOKENS.icon.inlineHint} moduleId="flk" /> {paymentCount} از {maxPayments} {t('payment')}</span> — نزدیک به حداکثر
            </div>
          )}
          {(form.rentPayments || []).length > 0 && (
            <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--muted)', textAlign: 'center', marginTop: 8 }}>
              جمع پرداخت‌ها: {fmt.money(rentPaidTotal)}
              {totalRentAmount > 0 && (
                rentPaidTotal === totalRentAmount ? ' · تسویه شده' :
                rentPaidTotal > totalRentAmount ? ' · مازاد: ' + fmt.money(rentPaidTotal - totalRentAmount) :
                ' · باقیمانده: ' + fmt.money(totalRentAmount - rentPaidTotal)
              )}
              {rentPaidTotal > totalRentAmount && (
                <SectionHeader icon="alert_important" title="مجموع پرداخت‌ها از مبلغ کل اجاره بیشتر است!" />
              )}
              {showError && showError('rentPayments') && (
                <div style={{ marginTop: 6, color: 'var(--danger)', fontWeight: 600 }}><span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><OptionIcon icon="alert_important" size={UI_TOKENS.icon.inlineHint} moduleId="flk" /> {showError('rentPayments')}</span></div>
              )}
            </div>
          )}
        </>
      )}

      {relevantDeals.length > 0 && (
        <Field label="قرارداد مرتبط" hint="قرارداد مالی موجود در tra">
          <SmartSelect
            value={form.dealId || ''}
            placeholder="— بدون لینک —"
            modalTitle="انتخاب قرارداد"
            options={relevantDeals.map((d) => ({
              value: String(d.id),
              label: `#${String(d.id).slice(0, 6)} · ${d.date || ''}`,
            }))}
            onChange={(val: string) => setForm({ ...form, dealId: val })}
          />
        </Field>
      )}
    </FormSection>
  );
}
