import { FormSection } from '../../../shr/components/ui/FormSection';
import { t } from '../../../shr/domain/dictionary';
/**
 * DealPayModal.tsx v2 — ثبت پرداخت/دریافت برای یک معامله
 * استاندارد Odoo/SAP: quick amounts + partial hint + check details
 */
import { useFormat } from '../../../shr/units/useFormat';

import { useState, useEffect, useMemo } from 'react';
import { Modal, Btn, BtnRow, Field, Grid2, MoneyField, Select, Textarea } from '../../../shr/components/ui';
import DatePicker from '../../../shr/components/DatePicker';
import { toEn } from '../../../shr/utils/fa';
import { getTodayJalali, computeDealBalance } from '../calc';
import { toastMsg } from '../../../cor/store/toast';
import { getDealPaymentFormSchema } from '../../../shr/validation/rules/tra';
import { useValidation } from '../../../shr/validation/useValidation';
import { useFormErrors } from '../../../shr/hooks/useFormErrors';
import { FieldHint, recordHistory } from '../../../shr/intelligence';
import { useTra } from '../store';
import type { Deal, DealPayment } from '../types';

interface Props {
  open: boolean;
  onClose: () => void;
  deal: Deal | null;
}

export default function DealPayModal({ open, onClose, deal }: Props) {
  const fmt = useFormat();
  const { deals, updateDeal, addPartyPayment } = useTra();
  const liveDeal = deal ? deals.find(d => d.id === deal.id) : null;
  const effectiveDeal = liveDeal || deal;
  const [date, setDate] = useState(getTodayJalali());
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState<'cash' | 'card' | 'check'>('cash');
  const [direction, setDirection] = useState<'in' | 'out'>('in');
  const [notes, setNotes] = useState('');
  const [checkNo, setCheckNo] = useState('');
  const [bank, setBank] = useState('');
  const [checkDue, setCheckDue] = useState('');

  const bal = useMemo(() => (effectiveDeal ? Math.abs(computeDealBalance(effectiveDeal).balance) : 0), [effectiveDeal]);

  useEffect(() => {
    if (!effectiveDeal || !open) return;
    const balance = computeDealBalance(effectiveDeal).balance;
    setAmount(String(Math.abs(balance)));
    setDirection(balance >= 0 ? 'in' : 'out');
    setDate(getTodayJalali());
    setMethod('cash');
    setNotes('');
    setCheckNo('');
    setBank('');
    setCheckDue('');
  }, [effectiveDeal, open]);

  const entered = parseFloat(toEn(amount)) || 0;
  const remaining = bal - entered;
  const quickSet = (pct: number) => setAmount(String(Math.round(bal * pct)));

  const schema = useMemo(() => getDealPaymentFormSchema(bal), [bal]);
  const { errors: vErrors } = useValidation(schema, {
    date,
    amount: entered,
    direction,
    method,
    notes: notes.trim(),
    checkNo: checkNo.trim(),
    bank: bank.trim(),
    dueDate: checkDue,
  });
  const { showError, markTouched, attemptSave, reset: resetErrors } = useFormErrors(vErrors);

  useEffect(() => {
    if (open) resetErrors();
  }, [open, resetErrors]);

  const handleSave = () => {
    if (!effectiveDeal) return;
    attemptSave();
    if (Object.keys(vErrors).length > 0) return;
    try {
      // ۱. ساخت PartyPayment (برای computePartyCredit + Statement + audit)
      let ppId: string | undefined;
      if (entered > 0) {
        ppId = addPartyPayment({
          partyId: effectiveDeal.partyId,
          date,
          amount: entered,
          method,
          type: 'regular',
          checkNo: method === 'check' ? checkNo.trim() : '',
          bank: method === 'check' ? bank.trim() : '',
          dueDate: method === 'check' ? checkDue : '',
          notes: notes.trim() || `پرداخت معامله ${effectiveDeal.dealNumber || ''}`,
          status: method === 'check' ? 'pending' : undefined,
        } as any);
      }

      // ۲. ساخت DealPayment (متصل به PartyPayment)
      const newPayment: DealPayment = {
        id: crypto.randomUUID(),
        date,
        amount: entered,
        direction,
        method,
        notes: notes.trim() || undefined,
        checkNo: method === 'check' ? checkNo.trim() : undefined,
        bank: method === 'check' ? bank.trim() : undefined,
        dueDate: method === 'check' ? checkDue : undefined,
        status: method === 'check' ? 'pending' : undefined,
        partyPaymentId: ppId,
      };
      updateDeal(effectiveDeal.id, { payments: [...(effectiveDeal.payments || []), newPayment] });
      if (entered > 0) recordHistory('tra.deal.payment', entered, {});
      toastMsg.saved();
      onClose();
    } catch (e) {
      console.error('[DealPay]', e);
      toastMsg.error('خطا در ثبت پرداخت');
    }
  };

  if (!effectiveDeal) return null;

  const isIn = direction === 'in';
  const title = isIn ? 'ثبت دریافت' : 'ثبت پرداخت';

  return (
    <Modal open={open} onClose={onClose} title={title} size="md">
      <div style={{
        padding: 'var(--pad-normal)',
        background: 'var(--input-bg)',
        borderRadius: 'var(--r-sm)',
        marginBottom: 'var(--sp-3)',
        fontSize: 'var(--fs-sm)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
      }}>
        <span style={{ color: 'var(--muted)' }}>بدهی فعلی</span>
        <b style={{ fontVariantNumeric: 'tabular-nums' }}>{fmt.money(bal)}</b>
      </div>

      <FormSection icon="cash" title={t('payment')} divided={false}>

        <Grid2>
        <Field label={t('label_date')} required error={showError('date')} onTouch={() => markTouched('date')}>
          <DatePicker value={date} onChange={setDate} />
        </Field>
        <Field label={t('amount_money')} required error={showError('amount')} onTouch={() => markTouched('amount')}>
          <MoneyField value={amount} onChange={(e) => setAmount(e.target.value)} />
        </Field>
      </Grid2>

      {entered > 0 && <FieldHint fieldPath="tra.deal.payment" value={entered} />}

      <div style={{ display: 'flex', gap: 4, marginTop: 6, marginBottom: 8, flexWrap: 'wrap' }}>
        {[25, 50, 75, 100].map(pct => (
          <button
            key={pct}
            type="button"
            onClick={() => quickSet(pct / 100)}
            style={{
              flex: 1,
              minWidth: 56,
              padding: '6px 4px',
              fontSize: 'var(--fs-xs)',
              background: 'var(--input-bg)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--r-sm)',
              color: 'var(--text)',
              cursor: 'pointer',
              fontFamily: 'inherit',
            }}
          >
            {pct === 100 ? 'کل' : `${fmt.num(pct)}٪`}
          </button>
        ))}
      </div>

      {entered > 0 && entered < bal && (
        <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--warn)', marginBottom: 8 }}>
          ↳ باقی‌مانده: <b>{fmt.money(remaining)}</b>
        </div>
      )}
      {entered > bal && bal > 0 && (
        <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--danger)', marginBottom: 8 }}>
          مبلغ وارد شده بیشتر از بدهی است
        </div>
      )}
      {entered === bal && bal > 0 && (
        <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--accent)', marginBottom: 8 }}>
           این پرداخت کل بدهی را تسویه می‌کند
        </div>
      )}

      <Grid2>
        <Field label="جهت">
          <Select modalTitle="جهت" value={direction} onChange={e => setDirection(e.target.value as 'in' | 'out')}>
            <option value="in">دریافت از طرف</option>
            <option value="out">پرداخت به طرف</option>
          </Select>
        </Field>
        <Field label="روش">
          <Select modalTitle="روش" value={method} onChange={e => setMethod(e.target.value as 'cash' | 'card' | 'check')}>
            <option value="cash">{t('pay_cash')}</option>
            <option value="card">کارت</option>
            <option value="check">{t('pay_check')}</option>
          </Select>
        </Field>
      </Grid2>

      </FormSection>

      {method === 'check' && (
        <FormSection icon="credit_card_blue" title={t('pay_check')} divided={false}>
          <Grid2>
            <Field label={t('check_number')} required error={showError('checkNo')} onTouch={() => markTouched('checkNo')}>
              <input
                value={checkNo}
                onChange={e => setCheckNo(e.target.value)}
                placeholder={t('label_number')}
                style={{
                  width: '100%',
                  padding: 'var(--pad-normal)',
                  background: 'var(--input-bg)',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--r-sm)',
                  fontSize: 'var(--fs-sm)',
                  fontFamily: 'inherit',
                  boxSizing: 'border-box',
                }}
              />
            </Field>
            <Field label={t('bank')}>
              <input
                value={bank}
                onChange={e => setBank(e.target.value)}
                placeholder={t('bank')}
                style={{
                  width: '100%',
                  padding: 'var(--pad-normal)',
                  background: 'var(--input-bg)',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--r-sm)',
                  fontSize: 'var(--fs-sm)',
                  fontFamily: 'inherit',
                  boxSizing: 'border-box',
                }}
              />
            </Field>
          </Grid2>
          <Field label="سرسید چک">
            <DatePicker value={checkDue} onChange={setCheckDue} />
          </Field>
        </FormSection>
      )}

      <FormSection icon="daily_log" title={t('label_description')} divided={false}>

        <Field label={t('label_description')}>
        <Textarea placeholder={t('label_description')} value={notes} onChange={e => setNotes(e.target.value)} />
      </Field>

      </FormSection>

      <BtnRow>
        <Btn variant="outline" onClick={onClose}>انصراف</Btn>
        <Btn variant="primary" onClick={handleSave}>ثبت</Btn>
      </BtnRow>
    </Modal>
  );
}
