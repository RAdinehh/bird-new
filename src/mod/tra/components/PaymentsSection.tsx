import { t } from '../../../shr/domain/dictionary';
import { OptionIcon } from '../../../shr/components/OptionIcon';
import { useFormat } from '../../../shr/units/useFormat';
import { scrollToFocusId } from '../../../shr/utils/scrollToFocusId';
import React, { useState, useEffect } from 'react';
import { toEn } from '../../../shr/utils/fa';
import {
  Btn, BtnRow, Field, Grid2, Grid3, Input, Modal, MoneyField, NumField,
  SectionTitle, Select, Textarea, ErrorBox,
} from '../../../shr/components/ui';
import DatePicker from '../../../shr/components/DatePicker';
import SmartSelect from '../../../shr/components/SmartSelect';
import ItemDetailsForm from '../../../shr/components/ItemDetailsForm';
import { type CheckStatus } from '../store';
import { generateInstallments, type Payment } from '../store';
import type { F } from '../types-invoice';
import { getTodayJalali } from '../calc';
import { HELP } from '../../../shr/help/helpTexts';
import { toastMsg } from '../../../cor/store/toast';
import { AppIcon } from '../../../shr/icons/AppIcons';
import { UI_TOKENS } from '../../../shr/ui/uiTokens';

interface Props {
  form: F;
  setForm: React.Dispatch<React.SetStateAction<F>>;
  total: number;
  paid: number;
  rem: number;
  expandedPaymentId: string | null;
  setExpandedPaymentId: (v: string | null) => void;
  addPayment: () => void;
  updatePayment: (id: string, patch: Partial<Payment>) => void;
  removePayment: (id: string) => void;
  showError?: (field: string) => string | undefined;
  markTouched?: (field: string) => void;
}

const PAYMENT_KIND_META: Record<string, { emoji: string; label: string }> = {
  regular: { emoji:'', label:'پرداخت عادی'},
  refund: { emoji:'', label:'عودت وجه'},
};

const PAYMENT_METHOD_META: Record<string, { emoji: string; label: string }> = {
  cash: { emoji:'', label: t('pay_cash') },
  card: { emoji:'', label:'کارت'},
  check: { emoji:'', label: t('pay_check') },
};

function formatPaymentMethod(method?: string): string {
  const m = PAYMENT_METHOD_META[method || 'cash'] || PAYMENT_METHOD_META.cash;
  return `${m.emoji} ${m.label}`;
}

export default function PaymentsSection({
  form, setForm, total, paid, rem,
  expandedPaymentId, setExpandedPaymentId,
  addPayment, updatePayment, removePayment,
  showError, markTouched,
}: Props) {
  const fmt = useFormat();
  const prevPaymentsLenRef = React.useRef(form.payments.length);
  React.useEffect(() => {
    if (form.payments.length > prevPaymentsLenRef.current && form.payments.length > 0) {
      const lastPay = form.payments[form.payments.length - 1];
      if (lastPay?.id) scrollToFocusId(`tra-payment-${lastPay.id}`);
    }
    prevPaymentsLenRef.current = form.payments.length;
  }, [form.payments]);
  return (
    <>
<SectionTitle><span style={{ display: 'inline-flex', alignItems: 'center', marginLeft: 4 }}><OptionIcon icon="pay_card" size={UI_TOKENS.icon.sectionHeader} moduleId="tra" /></span> پرداخت و تسویه</SectionTitle>
      <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--muted)', marginTop: 'var(--sp-1)', marginBottom: 'var(--sp-2)', paddingRight: 4, lineHeight: 1.4 }}>نحوه تسویه و ثبت پرداخت‌ها</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-3)', marginBottom: 'var(--sp-4)' }}>

            {/* خلاصه مالی */}
            {total > 0 && (
              <div style={{ padding: 'var(--sp-2) 0', borderBottom: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: 4 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--fs-sm)' }}>
                  <span style={{ color: 'var(--muted)' }}>جمع کل فاکتور:</span>
                  <span style={{ fontWeight: 700 }}>{fmt.money(total, { withUnit: false })} {t('unit_toman')}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--fs-sm)' }}>
                  <span style={{ color: 'var(--muted)' }}>پرداخت‌شده:</span>
                  <span style={{ fontWeight: 700, color: 'var(--accent)' }}>{fmt.money(paid, { withUnit: false })} {t('unit_toman')}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--fs-sm)' }}>
                  <span style={{ color: 'var(--muted)' }}>مانده نهایی:</span>
                  {rem > 0.5 ? (
                    <span style={{ fontWeight: 700, color: 'var(--warn)' }}>{fmt.money(rem, { withUnit: false })} {t('unit_toman')}</span>
                  ) : (
                    <span style={{ fontWeight: 700, color: 'var(--accent)', display: 'inline-flex', alignItems: 'center', gap: 4 }}><OptionIcon icon="equip_healthy" size={UI_TOKENS.icon.inlineHint} moduleId="tra" /> تسویه شده</span>
                  )}
                </div>
              </div>
            )}

            {/* کادر شرایط پرداخت */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-2)' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-3)' }}>

              {form.isPreorder && (
                <Grid2>
                  <Field label="نوع پیش‌پرداخت" help={HELP.tra.payment.advanceType}>
                    <Select modalTitle="نوع پیش‌پرداخت" value={form.advanceType} onChange={e => setForm(f => ({ ...f, advanceType: e.target.value as 'percent' | 'amount'}))}>
                      <option value="percent">درصد (٪)</option>
                      <option value="amount">مبلغ (ت)</option>
                    </Select>
                  </Field>
                  <Field label="پیش‌پرداخت" help="مبلغی که در همان لحظه خرید پرداخت می‌شود. این مبلغ از کل فاکتور کسر شده و باقی‌مانده بین اقساط تقسیم می‌شود">
                    <NumField placeholder="۰" value={form.advanceValue} onChange={e => setForm(f => ({ ...f, advanceValue: e.target.value}))} unit={form.advanceType === 'percent' ? '٪' : t('unit_toman')} min={0} />
                  </Field>
                </Grid2>
              )}

              <Grid2>
                <Field label="نوع تسویه" help={HELP.tra.payment.paymentTerms}>
                  <Select modalTitle="نوع تسویه" value={form.paymentTerms} onChange={e => setForm(f => ({ ...f, paymentTerms: e.target.value as any}))}>
                    <option value="cash">{formatPaymentMethod('cash')}</option>
                    <option value="installment">{t('payment_promise')}</option>
                    <option value="custom">توافقی</option>
                  </Select>
                </Field>
                {form.paymentTerms !== 'cash' && form.paymentTerms !== 'custom' && (
                  <Field label="سرسید (خودکار)">
                    <Input placeholder="خودکار محاسبه می‌شود" readOnly value={fmt.date(form.dueDate)} style={{ textAlign: 'right' }} />
                  </Field>
                )}
                {form.paymentTerms === 'custom' && (
                  <Field label="تاریخ سرسید" required help="آخرین مهلت پرداخت فاکتور. اگر حالت «قسطی» را انتخاب کرده باشید، این تاریخ به‌صورت خودکار محاسبه می‌شود. در حالت «توافقی»، می‌توانید تاریخ را به‌صورت دستی وارد کنید">
                    <DatePicker value={form.customDueDate} onChange={v => setForm(f => ({ ...f, customDueDate: v, dueDate: v}))}  autoToday />
                  </Field>
                )}
              </Grid2>

              

              {form.paymentTerms !== 'cash' && (
                <>
                  <div style={{ fontWeight: 700, fontSize: 'var(--fs-sm)', color: 'var(--muted)', marginTop: 4 }}>
                    <><AppIcon name="discount_tag_orange" size={UI_TOKENS.icon.inlineHint} style={{ marginLeft: 4 }} />تخفیف نقدی (اختیاری)</>
                  </div>
                  <Grid2>
                    <Field label="تخفیف نقدی (٪)" hint="پرداخت زودتر" help="اگر مشتری مبلغ فاکتور را زودتر از موعد سررسید پرداخت کند، این درصد از مبلغ کل کسر می‌شود (برای نمونه ۲٪ تخفیف برای پرداخت تا ۱۰ روز).">
                      <NumField placeholder="۰" value={form.cashDiscountPct || ''} onChange={e => setForm(f => ({ ...f, cashDiscountPct: e.target.value}))} unit="٪" min={0} max={100} />
                    </Field>
                    <Field label="مهلت (روز)" hint="از تاریخ فاکتور" help="مدت زمانی که مشتری فرصت دارد با استفاده از تخفیف نقدی پرداخت کند. اگر پرداخت بعد از این مهلت انجام شود، تخفیف اعمال نمی‌شود">
                      <NumField placeholder="۰" value={form.cashDiscountDays || ''} onChange={e => setForm(f => ({ ...f, cashDiscountDays: e.target.value}))} unit={t('unit_day')} min={0} />
                    </Field>
                  </Grid2>
                  {form.cashDiscountPct && form.cashDiscountDays && total > 0 && (
                    <div style={{ padding: 'var(--pad-tight)', background: 'var(--accent-soft)', borderRadius: 'var(--r-sm)', fontSize: 'var(--fs-xs)', color: 'var(--accent)', textAlign: 'center', fontWeight: 600 }}>
                      <AppIcon name="coin_stack_gold" size={UI_TOKENS.icon.inlineHint} style={{ marginLeft: 4 }} />تا {fmt.code(form.cashDiscountDays)} روز: تخفیف {fmt.code(form.cashDiscountPct)}٪ (≈ {fmt.money(Math.round(total * parseFloat(toEn(form.cashDiscountPct)) / 100), { withUnit: false })} تومان)
                    </div>
                  )}
                </>
              )}

              {form.paymentTerms === 'installment' && (
                <Grid2>
                  <Field label="تعداد اقساط" required help="تعداد دفعاتی که مبلغ باقی‌مانده پرداخت می‌شود (برای نمونه با عدد ۴، مبلغ به ۴ قسط تقسیم می‌شود).">
                    <NumField placeholder="۰" value={form.installmentCount} onChange={e => {
                    const newVal = e.target.value;
                    const cnt = parseInt(toEn(newVal)) || 0;
                    const gap = parseInt(toEn(form.installmentGapDays)) || 30;
                    const rawAdv = form.isPreorder
    ? (form.advanceType === 'percent'
        ? Math.round(total * ((parseFloat(toEn(form.advanceValue).replace('٫','.')) || 0) / 100))
        : (parseFloat(toEn(form.advanceValue).replace('٫','.')) || 0))
    : 0;
  const advanceAmt = Math.min(total, Math.max(0, rawAdv));
                    const newInst = cnt > 0 ? generateInstallments(total, cnt, gap, form.date, advanceAmt) : [];
                    setForm(f => ({ ...f, installmentCount: newVal, installments: newInst}));
                  }} unit="قسط" min={0} />
                  </Field>
                  <Field label="فاصله" required help="فاصله زمانی بین هر قسط به روز (برای نمونه ۳۰ روز برای پرداخت ماهانه). تاریخ قسط‌ها به صورت خودکار محاسبه می‌شود.">
                    <NumField placeholder="۰" value={form.installmentGapDays} onChange={e => {
                    const newVal = e.target.value;
                    const cnt = parseInt(toEn(form.installmentCount)) || 0;
                    const gap = parseInt(toEn(newVal)) || 30;
                    const rawAdv = form.isPreorder
    ? (form.advanceType === 'percent'
        ? Math.round(total * ((parseFloat(toEn(form.advanceValue).replace('٫','.')) || 0) / 100))
        : (parseFloat(toEn(form.advanceValue).replace('٫','.')) || 0))
    : 0;
  const advanceAmt = Math.min(total, Math.max(0, rawAdv));
                    const newInst = cnt > 0 ? generateInstallments(total, cnt, gap, form.date, advanceAmt) : [];
                    setForm(f => ({ ...f, installmentGapDays: newVal, installments: newInst}));
                  }} unit={t('unit_day')} min={0} />
                  </Field>
                </Grid2>
              )}

              {form.paymentTerms === 'installment' && (() => {
                const toEnLocal = (s: string) => s.replace(/[۰-۹]/g, (d: string) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)));
                const cnt = parseInt(toEnLocal(form.installmentCount)) || 0;
                const gap = parseInt(toEnLocal(form.installmentGapDays)) || 30;
                const totalBase = total;
                const rawAdvLocal = form.isPreorder
                  ? (form.advanceType === 'percent'
                      ? Math.round(totalBase * ((parseFloat(toEnLocal(form.advanceValue).replace('٫','.')) || 0) / 100))
                      : (parseFloat(toEnLocal(form.advanceValue).replace('٫','.')) || 0))
                  : 0;
                const advanceAmt = Math.min(totalBase, Math.max(0, rawAdvLocal));
                const generated = generateInstallments(totalBase, cnt, gap, form.date, advanceAmt);
                // detect stale form.installments (total/count/gap changed)
                const savedInst = form.installments || [];
                const savedSum = savedInst.reduce((a: number, x: any) => a + (x.amount || 0), 0);
                const expectedSum = Math.max(0, totalBase - advanceAmt);
                const isDateBeforeInvoice = !!(form.date && savedInst[0]?.dueDate && savedInst[0].dueDate < form.date);
          const isStale = savedInst.length !== cnt || Math.abs(savedSum - expectedSum) > 100 || isDateBeforeInvoice;
                const preview = isStale ? generated : savedInst;
                if (preview.length === 0) return null;
                return (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginTop: 4 }}>
                    <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--muted)', marginBottom: 4 }}><OptionIcon icon="date" size={UI_TOKENS.icon.inlineHint} moduleId="tra" /> پیش‌نمایش اقساط</div>
                    {preview.map((inst, idx) => (
                      <div key={inst.id} style={{ display: 'flex', justifyContent: 'space-between', padding: 'var(--pad-tight)', background: 'var(--bg)', borderRadius: 'var(--r-sm)', fontSize: 'var(--fs-xs)', color: 'var(--text)' }}>
                        <span>قسط {inst.number}</span>
                        <div style={{ flex: 1, maxWidth: 170 }}>
                        <DatePicker value={inst.dueDate} onChange={(v) => {
                          const base = preview;
                          if (idx > 0 && v <= base[idx - 1].dueDate) {
                            toastMsg.error('تاریخ باید بعد از قسط قبلی باشد');
                            return;
                          }
                          if (idx < base.length - 1 && v >= base[idx + 1].dueDate) {
                            toastMsg.error('تاریخ باید قبل از قسط بعدی باشد');
                            return;
                          }
                          const updated = base.map((x: any, i: number) => i === idx ? { ...x, dueDate: v } : x);
                          setForm(f => ({ ...f, installments: updated }));
                        }} compact />
                      </div>
                        <span style={{ fontWeight: 700 }}>{fmt.money(inst.amount, { withUnit: false })} {t('unit_toman')}</span>
                      </div>
                    ))}
                  </div>
                );
              })()}
            </div></div>

            {/* پرداخت‌های ثبت‌شده */}
            {form.payments.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-2)' }}>
                <div style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--text)' }}>
                  پرداخت‌های ثبت‌شده
                </div>
                {form.payments.map((p, idx) => {
                  const isExpanded = expandedPaymentId === p.id;
                  const methodLabel = formatPaymentMethod(p.method);
                  return (
                    <div key={p.id}
                    data-focus-id={`tra-payment-${p.id}`} style={{ padding: 'var(--pad-normal)', background: 'var(--card-solid)', border: `1px solid ${isExpanded ? 'var(--accent)' : 'var(--border)'}`, borderRadius: 'var(--r-md)', marginBottom: 8 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', cursor: isExpanded ? 'default' : 'pointer' }} onClick={() => setExpandedPaymentId(isExpanded ? null : p.id)}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                          <span style={{ fontSize: 'var(--fs-base)', fontWeight: 800, color: 'var(--text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {t('payment')} {fmt.count(idx + 1)} — {methodLabel}
                          </span>
                          <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--muted)' }}>
                            {fmt.date(p.date)}{p.checkNo ? ' • چک ' + fmt.code(p.checkNo) : ''}{p.bank ? ' • ' + p.bank : ''}
                          </span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-2)' }}>
                          <span style={{ fontSize: 'var(--fs-base)', fontWeight: 800, color: p.amount > 0 ? 'var(--accent)' : 'var(--muted)' }}>{p.amount > 0 ? fmt.money(p.amount, { withUnit: false }) + t('unit_toman') : '—'}</span>
                          <button type="button"onClick={(e) =>{ e.stopPropagation(); removePayment(p.id); }} style={{ background:'var(--danger-soft)', border:'1px solid var(--danger)', color:'var(--danger)', cursor:'pointer', borderRadius:'var(--r-sm)', width: 28, height: 28, display:'flex', alignItems:'center', justifyContent:'center', fontSize: 12, padding: 0, flexShrink: 0, fontFamily:'inherit', fontWeight: 700 }}>×</button>
                        </div>
                      </div>
                      {isExpanded && (
                        <div style={{ marginTop: 'var(--sp-2)', display: 'flex', flexDirection: 'column', gap: 'var(--sp-3)' }}>
                          <Grid2>
                            <Field label="نوع پرداخت" help={HELP.tra.payment.type}>
                              <Select modalTitle="نوع پرداخت" value={p.type || 'regular'} onChange={e => updatePayment(p.id, { type: e.target.value as 'regular' | 'refund' })}>
                                <option value="regular">{PAYMENT_KIND_META.regular.label}</option>
                                
                                
                                <option value="refund">{PAYMENT_KIND_META.refund.label}</option>
                              </Select>
                            </Field>
                            <Field label="روش پرداخت" help={HELP.tra.payment.method}>
                              <Select modalTitle="روش پرداخت" value={p.method} onChange={e => updatePayment(p.id, { method: e.target.value as 'cash' | 'card' | 'check' })}>
                                <option value="cash">{formatPaymentMethod('cash')}</option>
                                <option value="card">{formatPaymentMethod('card')}</option>
                                <option value="check">{formatPaymentMethod('check')}</option>
                              </Select>
                            </Field>
                          </Grid2>
                          <Grid2>
                            <Field label="تاریخ پرداخت" error={showError?.('payments.' + idx + '.date')} onTouch={() => markTouched?.('payments.' + idx + '.date')}>
                              <DatePicker value={p.date} onChange={v => updatePayment(p.id, { date: v })} min={toEn(form.date)} autoToday />
                            </Field>
                            <Field label={t('amount_money')} error={showError?.('payments.' + idx + '.amount')} onTouch={() => markTouched?.('payments.' + idx + '.amount')}>
                              <MoneyField showWords={false} placeholder="۰" value={p.amount > 0 ? fmt.code(String(p.amount)) : ''} onChange={e => { const raw = parseFloat(toEn(e.target.value).replace('٫','.')) || 0; const val = (p.type !== 'refund' && rem > 0) ? Math.min(raw, rem) : raw; updatePayment(p.id, { amount: val }); }} />
                              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', marginTop: 4, padding: '0 4px', gap: 4 }}>
                                <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--muted)' }}>{rem > 0 && p.type !== 'refund' ? `باقی‌مانده: ${fmt.money(rem, { withUnit: false })} تومان` : ''}</span>
                                {rem > 0 && p.type !== 'refund' && (<button type="button" onClick={() => updatePayment(p.id, { amount: (p.amount || 0) + rem })} style={{ background: 'none', border: 'none', color: 'var(--accent)', fontSize: 'var(--fs-xs)', fontWeight: 800, cursor: 'pointer', fontFamily: 'inherit', textDecoration: 'underline', whiteSpace: 'nowrap' }}>تسویه کل</button>)}
                              </div>
                            </Field>
                          </Grid2>
                          {p.method === 'check' && (
                            <>
                              <Grid2>
                                <Field label={t('check_number')} error={showError?.('payments.' + idx + '.checkNo')} onTouch={() => markTouched?.('payments.' + idx + '.checkNo')}><Input placeholder={t('label_number')} value={p.checkNo} onChange={e => updatePayment(p.id, { checkNo: e.target.value })} dir="ltr" /></Field>
                                <Field label={t('bank')} error={showError?.('payments.' + idx + '.bank')} onTouch={() => markTouched?.('payments.' + idx + '.bank')}><Input placeholder={t('bank')} value={p.bank} onChange={e => updatePayment(p.id, { bank: e.target.value })} /></Field>
                              </Grid2>
                              <Grid2>
                                <Field label="سرسید" error={showError?.('payments.' + idx + '.dueDate')} onTouch={() => markTouched?.('payments.' + idx + '.dueDate')}><DatePicker value={p.dueDate} onChange={v => updatePayment(p.id, { dueDate: v })}  autoToday /></Field>
                                <Field label="وضعیت چک" help={HELP.tra.payment.checkStatus}>
                                  <Select modalTitle="وضعیت چک" value={p.status || 'pending'} onChange={e => { const newStatus = e.target.value as CheckStatus; const patch: Partial<Payment> = { status: newStatus }; if (newStatus === 'bounced') { patch.bouncedDate = getTodayJalali(); patch.clearedDate = ''; } else if (newStatus === 'cleared') { patch.clearedDate = getTodayJalali(); patch.bouncedDate = ''; } else { patch.bouncedDate = ''; patch.clearedDate = ''; } updatePayment(p.id, patch); }}>
                                    <option value="pending">{t('check_in_progress')}</option>
                                    <option value="cleared">{t('check_cleared')}</option>
                                    <option value="bounced">{t('check_bounced')}</option>
                                  </Select>
                                </Field>
                              </Grid2>
                              {p.status === 'cleared' && (<Field label="تاریخ نقد شدن"><DatePicker value={p.clearedDate || ''} onChange={v => updatePayment(p.id, { clearedDate: v })}  autoToday /></Field>)}
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* دکمه افزودن پرداخت */}
            <Btn full variant="outline" onClick={addPayment} style={{ marginTop: 4 }}>
              + {form.payments.length === 0 ? 'افزودن اولین پرداخت' : 'افزودن پرداخت دیگر'}
            </Btn>

          </div>
    </>
  );
}
