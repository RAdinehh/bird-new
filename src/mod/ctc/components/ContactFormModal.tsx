import { t } from '../../../shr/domain/dictionary';
import { resolveCategoryIconKey } from '../../../shr/components/uiIconRegistry';
/**
 * ContactFormModal — فرم افزودن/ویرایش مخاطب
 */
import { useFormat } from '../../../shr/units/useFormat';

import { Btn, BtnRow, DigitField, Field, Grid2, Input, Modal, PhoneField, Select, Textarea, ErrorBox } from '../../../shr/components/ui';
import SmartSelect from '../../../shr/components/SmartSelect';
import { OptionIcon } from '../../../shr/components/OptionIcon';
import { ROLE_LABEL, CUSTOMER_TYPES, SUPPLIER_TYPES, SALARY_TYPES, BANKS_BY_GROUP, BANKS, isBankCode, findBankByShabaCode, findBankByCardBin, type Role, type Gender, type BankAccount , useCtc} from '../store';
import { toEn , toFa} from '../../../shr/utils/fa';
import { cardValidation, shabaValidation, accountValidation } from '../validators';
import { UI_TOKENS } from '../../../shr/ui/uiTokens';

const GENDER_OPTIONS: { value: Gender; label: string }[] = [
  { value: 'unspecified', label: 'بی‌طرف' },
  { value: 'male', label: 'مرد' },
  { value: 'female', label: 'زن' },
];

interface F {
  id?: string; name: string; phone: string; phone2: string; email: string;
  address: string; city: string; nationalId: string; roles: Role[]; notes: string;
  customerType: string; customerTypes: string[]; trustScore: string; defaultDiscount: string;
  supplierTypes: string[]; position: string; startDate: string; salaryType: string; salaryAmount: string; insurance: boolean;

  creditLimit?: number | null;
  gender?: Gender;
  bankAccount?: BankAccount;
}

interface Props {
  open: boolean;
  setOpen: (v: boolean) => void;
  form: F;
  setForm: React.Dispatch<React.SetStateAction<F>>;
  err: string;
  onSave: () => void;
}

export default function ContactFormModal({ open, setOpen, form, setForm, err, onSave }: Props) {
  const fmt = useFormat();
  const { contacts } = useCtc();
  const toggleRole = (r: Role) => setForm(f => ({ ...f, roles: f.roles.includes(r) ? f.roles.filter(x => x !== r) : [...f.roles, r] }));

  return (
      <Modal open={open} onClose={() => setOpen(false)} title={form.id ? 'ویرایش مخاطب' : 'افزودن مخاطب'}
          footer={<BtnRow><Btn variant="primary" onClick={onSave}>{t('action_save')}</Btn><Btn onClick={() => setOpen(false)}>{t('action_cancel')}</Btn></BtnRow>}>
          <Field label="نقش‌ها" required hint="یک شخص می‌تواند چند نقش داشته باشد">
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {(['customer', 'supplier', 'worker'] as Role[]).map(r => (
                <button key={r} onClick={() => toggleRole(r)} style={{
                  padding: '6px 12px', fontSize: 'var(--fs-sm)',
                  background: form.roles.includes(r) ? 'var(--accent-soft)' : 'var(--btn-bg)',
                  border: `1px solid ${form.roles.includes(r) ? 'var(--accent-border)' : 'var(--border)'}`,
                  borderRadius: 'var(--r-sm)', color: form.roles.includes(r) ? 'var(--accent)' : 'var(--muted)',
                  fontWeight: form.roles.includes(r) ? 600 : 500, cursor: 'pointer', fontFamily: 'inherit'
                }}>{ROLE_LABEL[r]}</button>
              ))}
            </div>
          </Field>

          {form.roles.includes('customer') && (
            <Field label="نوع مشتری" hint="می‌تواند چند مورد باشد">
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {CUSTOMER_TYPES.map(([v, l]) => (
                  <button key={v} type="button"
                    onClick={() => {
                      setForm(f => ({
                        ...f,
                        customerTypes: f.customerTypes.includes(v)
                          ? f.customerTypes.filter(x => x !== v)
                          : [...f.customerTypes, v]
                      }));
                    }}
                    style={{
                      padding: '6px 12px', fontSize: 'var(--fs-sm)',
                      background: form.customerTypes.includes(v) ? 'var(--accent-soft)' : 'var(--btn-bg)',
                      border: `1px solid ${form.customerTypes.includes(v) ? 'var(--accent-border)' : 'var(--border)'}`,
                      borderRadius: 'var(--r-sm)',
                      color: form.customerTypes.includes(v) ? 'var(--accent)' : 'var(--muted)',
                      fontWeight: form.customerTypes.includes(v) ? 600 : 500,
                      cursor: 'pointer', fontFamily: 'inherit'
                    }}>
                    {l}</button>
                ))}
              </div>
            </Field>
          )}
          {form.roles.includes('supplier') && (
            <Field label="نوع تأمین‌کننده" hint="می‌تواند چند مورد باشد">
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {SUPPLIER_TYPES.map(([v, l]) => {
                  const active = (form.supplierTypes || []).includes(v);
                  return (
                    <button key={v} type="button"
                      onClick={() => {
                        setForm(f => ({
                          ...f,
                          supplierTypes: active
                            ? (f.supplierTypes || []).filter(x => x !== v)
                            : [...(f.supplierTypes || []), v]
                        }));
                      }}
                      style={{
                        padding: '6px 12px', fontSize: 'var(--fs-sm)',
                        background: active ? 'var(--accent-soft)' : 'var(--btn-bg)',
                        border: `1px solid ${active ? 'var(--accent-border)' : 'var(--border)'}`,
                        borderRadius: 'var(--r-sm)',
                        color: active ? 'var(--accent)' : 'var(--muted)',
                        fontWeight: active ? 600 : 500,
                        cursor: 'pointer', fontFamily: 'inherit'
                      }}>
                      {l}</button>
                  );
                })}
              </div>
            </Field>
          )}
          {form.roles.includes('worker') && (
            <>
              <Grid2>
                <Field label="سمت / عنوان شغلی">
                  <Input placeholder="سمت" value={form.position || ''} onChange={e => setForm({ ...form, position: e.target.value })} />
                </Field>
                <Field label="تاریخ شروع همکاری">
                  <Input placeholder="مثلاً ۱۴۰۴/۰۱/۰۱" value={form.startDate || ''} onChange={e => setForm({ ...form, startDate: e.target.value })} />
                </Field>
              </Grid2>
              <Grid2>
                <Field label="نوع حقوق">
                  <SmartSelect
                    value={form.salaryType || 'monthly'}
                    onChange={v => setForm({ ...form, salaryType: v })}
                    options={SALARY_TYPES.map(([value, label]) => ({ value, label }))}
                  />
                </Field>
                <Field label="مبلغ حقوق / دستمزد">
                  <Input
                    mode="number"
                    placeholder="۰"
                    value={form.salaryAmount || ''}
                    onChange={e => {
                      const cleaned = toEn(String(e.target.value)).replace(/[^0-9.]/g, '');
                      setForm({ ...form, salaryAmount: cleaned });
                    }}
                    unit={t('unit_toman')}
                  />
                </Field>
              </Grid2>
              <Field label="بیمه">
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 'var(--fs-sm)', color: 'var(--text)' }}>
                  <input
                    type="checkbox"
                    checked={Boolean(form.insurance)}
                    onChange={e => setForm({ ...form, insurance: e.target.checked })}
                  />
                  <span>تحت پوشش بیمه است</span>
                </label>
              </Field>
            </>
          )}
          <Grid2>
            <Field label={t('label_name')} required><Input placeholder={t('label_name')} value={form.name} onChange={e => setForm({...form, name: e.target.value})} /></Field>
            <Field label="تلفن"><PhoneField placeholder="۰۹..." value={form.phone} onChange={e => setForm({...form, phone: e.target.value.replace(/[^0-9+۰-۹]/g, '')})} /></Field>
            {(form.roles || []).includes('customer') && (
              <Field label="سقف اعتبار" hint="خالی = بدون سقف">
                <Input
                  mode="number"
                  placeholder="۰"
                  value={form.creditLimit != null && form.creditLimit > 0 ? String(form.creditLimit) : ''}
                  onChange={e => {
                    // 🆕 حذف همه کاراکترهای غیرعددی (شامل ٬ U+066C که formatNumWhileTyping اضافه می‌کند)
                    const cleaned = String(e.target.value).replace(/[۰-۹]/g, d => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))).replace(/[^\d]/g, '');
                    const v = parseInt(cleaned, 10) || 0;
                    setForm({ ...form, creditLimit: v > 0 ? v : null });
                  }}
                  unit={t('unit_toman')}
                />
              
                {form.id && (() => {
                  const _c = contacts.find(c => c.id === form.id);
                  const _debt = Math.max(0, -(_c?.creditBalance || 0));
                  const _credit = Math.max(0, (_c?.creditBalance || 0));
                  const _limit = form.creditLimit || 0;
                  if (_debt === 0 && _credit === 0 && _limit === 0) return null;
                  return (
                    <div style={{ marginTop: 6, fontSize: 'var(--fs-xs)', color: 'var(--muted)', display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                      {_debt > 0 && (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><OptionIcon icon="stats" size={UI_TOKENS.icon.inlineHint} /> بدهی فعلی: <b style={{ color: 'var(--danger)' }}>{fmt.money(_debt)}</b></span>
                      )}
                      {_credit > 0 && (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><OptionIcon icon="cash" size={UI_TOKENS.icon.inlineHint} /> پیش‌پرداخت: <b style={{ color: 'var(--accent)' }}>{fmt.money(_credit)}</b></span>
                      )}
                      {_limit > 0 && (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><OptionIcon icon="alert_info" size={UI_TOKENS.icon.inlineHint} /> فضای باقی‌مانده: <b style={{ color: 'var(--accent)' }}>{fmt.money(Math.max(0, _limit - _debt))}</b></span>
                      )}
                    </div>
                  );
                })()}</Field>
            )}
          </Grid2>
          <Grid2>
            <Field label="کد ملی">
              <DigitField
                maxLength={10}
                placeholder="کد ملی"
                value={(form.nationalId || '').replace(/[^0-9۰-۹]/g, '').slice(0, 10)}
                onChange={(e) => setForm({ ...form, nationalId: e.target.value.replace(/[^0-9۰-۹]/g, '').slice(0, 10) })}
              />
            </Field>
            <Field label="آدرس"><Input placeholder="آدرس" value={form.address} onChange={e => setForm({...form, address: e.target.value})} /></Field>
          </Grid2>

          <Field label={t('label_gender')} hint="برای پیام‌های محترمانه (یادآوری، صورت‌حساب)">
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {GENDER_OPTIONS.map(opt => {
                const active = (form.gender || 'unspecified') === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setForm({ ...form, gender: opt.value })}
                    style={{
                      padding: '6px 12px', fontSize: 'var(--fs-sm)',
                      background: active ? 'var(--accent-soft)' : 'var(--btn-bg)',
                      border: `1px solid ${active ? 'var(--accent-border)' : 'var(--border)'}`,
                      borderRadius: 'var(--r-sm)',
                      color: active ? 'var(--accent)' : 'var(--muted)',
                      fontWeight: active ? 600 : 500,
                      cursor: 'pointer', fontFamily: 'inherit',
                    }}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </Field>

          <div style={{ paddingTop: 8, marginTop: 4, borderTop: '1px dashed var(--border)', fontSize: 'var(--fs-base)', fontWeight: 700, color: 'var(--text)', letterSpacing: '.3px' }}><span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><OptionIcon icon={form.bankAccount?.bank ? `bank_${form.bankAccount.bank}` : 'cash'} size={UI_TOKENS.icon.fieldControl} />اطلاعات بانکی (اختیاری)</span></div>

          <Grid2>
            <Field label={t('bank')} hint={(() => {
              const card = form.bankAccount?.cardNumber || '';
              if (card.length < 4) return undefined;
              const det = findBankByCardBin(card);
              const current = form.bankAccount?.bank;

              if (det.bank) {
                const bank = BANKS.find(b => b.key === det.bank);
                if (current && current !== det.bank) {
                  const selected = BANKS.find(b => b.key === current);
                  return `انتخاب شما: ${selected?.label || current}`;
                }
                return`تشخیص از کارت: ${bank?.label || det.bank}`;
              }
              if (det.possibleBanks && det.possibleBanks.length > 0) {
                const names = det.possibleBanks.map(b => BANKS.find(x => x.key === b)?.shortLabel || b).join(' / ');
                return `ممکن: ${names}`;
              }
              return undefined;
            })()}>
              <SmartSelect
                value={form.bankAccount?.bank || ''}
                onChange={v => {
                  if (v === '') {
                    setForm(f => ({ ...f, bankAccount: { ...f.bankAccount, bank: undefined } }));
                  } else if (isBankCode(v)) {
                    setForm(f => ({ ...f, bankAccount: { ...f.bankAccount, bank: v } }));
                  }
                }}
                options={[
                  ...BANKS_BY_GROUP.gov.map(b => ({
                    value: b.key,
                    label: b.label,
                    subtitle: `کد شبا: ${b.code}`,
                    group: 'gov',
                    icon: b.icon,
                  })),
                  ...BANKS_BY_GROUP.private.map(b => ({
                    value: b.key,
                    label: b.label,
                    subtitle: `کد شبا: ${b.code}`,
                    group: 'private',
                    icon: b.icon,
                  })),
                  ...BANKS_BY_GROUP.other.map(b => ({
                    value: b.key,
                    label: b.label,
                    group: 'other',
                    icon: b.icon,
                  })),
                ]}
                groupLabels={{ gov: 'دولتی', private: 'خصوصی', other: t('label_other') }}
                groupIcons={{ gov: 'hall', private: 'cash', other: 'other' }}
                placeholder={t('label_select_placeholder')}
                modalTitle="انتخاب بانک"
              />
            </Field>
            <Field label="نام صاحب حساب" hint="اگر با نام مخاطب فرق دارد">
              <Input
                placeholder="..."
                value={form.bankAccount?.accountHolder || ''}
                onChange={e => setForm(f => ({ ...f, bankAccount: { ...f.bankAccount, accountHolder: e.target.value } }))}
              />
            </Field>
          </Grid2>

          <Grid2>
            <Field label="شماره حساب" hint={(() => {
              const v = accountValidation(form.bankAccount?.accountNumber || '');
              if (v.state === 'invalid') return v.message;
              if (v.state === 'partial') return v.message;
              return undefined;
            })()}>
              <Input
                dir="ltr"
                inputMode="tel"
                maxLength={20}
                placeholder={t('label_number')}
                value={form.bankAccount?.accountNumber || ''}
                onChange={e => {
                  const v = toEn(e.target.value).replace(/\D/g, '').slice(0, 20);
                  setForm(f => ({ ...f, bankAccount: { ...f.bankAccount, accountNumber: v } }));
                }}
              />
            </Field>
            <Field label="شماره کارت" hint={(() => {
              const card = form.bankAccount?.cardNumber || '';
              const v = cardValidation(card);
              if (v.state === 'invalid') return v.message;
              if (v.state === 'partial') return v.message;
              if (v.state ==='valid') return'شماره کارت معتبر است';
              return '۱۶ رقم';
            })()}>
              <Input
                dir="ltr"
                inputMode="tel"
                maxLength={16}
                placeholder={t('label_number')}
                value={form.bankAccount?.cardNumber || ''}
                onChange={e => {
                  const v = toEn(e.target.value).replace(/\D/g, '').slice(0, 16);
                  const det = findBankByCardBin(v);
                  setForm(f => ({
                    ...f,
                    bankAccount: {
                      ...f.bankAccount,
                      cardNumber: v,
                      bank: det.bank || f.bankAccount?.bank,
                    },
                  }));
                }}
              />
            </Field>
          </Grid2>

          <Field
            label="شماره شبا"
            hint={(() => {
              const v = shabaValidation(form.bankAccount?.shaba || '');
              if (v.state === 'invalid') return v.message;
              if (v.state === 'partial') return v.message;
              if (v.state ==='valid') return'شماره شبا معتبر است (MOD-97)';
              return 'IR + ۲۴ رقم — با ورود، بانک خودکار تشخیص داده می‌شود';
            })()}
          >
            <Input
              dir="ltr"
              maxLength={26}
              placeholder="شبا"
              value={form.bankAccount?.shaba || ''}
              onChange={e => {
                const raw = toEn(e.target.value).toUpperCase();
                const v = raw.replace(/[^IR0-9]/g, '').slice(0, 26);
                const digits = v.replace(/\D/g, '');
                let detectedBank = form.bankAccount?.bank;
                if (digits.length >= 5) {
                  const bankCode = digits.slice(2, 5);
                  const found = findBankByShabaCode(bankCode);
                  if (found) detectedBank = found.key;
                }
                setForm(f => ({ ...f, bankAccount: { ...f.bankAccount, shaba: v, bank: detectedBank } }));
              }}
            />
          </Field>

          <Field label={<span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><OptionIcon icon={resolveCategoryIconKey('contact', 'note')} size={UI_TOKENS.icon.inlineHint} />{t('label_notes')}</span> as any}>
            <Textarea placeholder={t('label_description')} value={form.notes} onChange={e => setForm({...form, notes: e.target.value})} />
          </Field>
          <ErrorBox>{err}</ErrorBox>
        </Modal>
  );
}
