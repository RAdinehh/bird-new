import { useEffect } from 'react';
import { useWatch } from 'react-hook-form';
import { z } from 'zod';
import { ModalFooter } from '../../../shr/components/ui/ModalFooter';
import { FormSection } from '../../../shr/components/ui/FormSection';
import { t } from '../../../shr/domain/dictionary';
import { DigitField, Field, Grid2, Input, Modal, PhoneField, Textarea } from '../../../shr/components/ui';
import { useAppForm, FormField, FormErrorSummary, countErrorsInPaths } from '../../../shr/components/form';
import SmartSelect from '../../../shr/components/SmartSelect';
import { ROLE_LABEL, CUSTOMER_TYPES, SUPPLIER_TYPES, SALARY_TYPES, type Role, type Gender } from '../store';
import { cardValidation, shabaValidation, accountValidation } from '../validators';
import { toEn } from '../../../shr/utils/fa';
import BankAccountSection from './BankAccountSection';

const ContactModalSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(1, 'نام را وارد کنید').max(100, 'نام بیش از حد طولانی است'),
  roles: z.array(z.enum(['customer', 'supplier', 'worker'])).min(1, 'حداقل یک نقش انتخاب کنید'),
  phone: z.string().optional().default(''),
  phone2: z.string().optional().default(''),
  email: z.string().optional().default(''),
  nationalId: z.string().optional().default(''),
  city: z.string().optional().default(''),
  gender: z.enum(['unspecified', 'male', 'female']).optional().default('unspecified'),
  customerTypes: z.array(z.string()).optional().default([]),
  supplierTypes: z.array(z.string()).optional().default([]),
  creditLimit: z.union([z.number(), z.string(), z.null()]).optional(),
  address: z.string().optional().default(''),
  position: z.string().optional().default(''),
  startDate: z.string().optional().default(''),
  salaryType: z.string().optional().default('monthly'),
  salaryAmount: z.union([z.string(), z.number()]).optional().default(''),
  insurance: z.boolean().optional().default(false),
  bankAccount: z.object({
    bankName: z.string().optional(),
    cardNumber: z.string().optional(),
    shaba: z.string().optional(),
    accountNumber: z.string().optional(),
  }).optional().nullable(),
  notes: z.string().optional().default(''),
}).superRefine((val, ctx) => {
  const bk = val.bankAccount;
  if (!bk) return;

  const cardCheck = cardValidation(bk.cardNumber || '');
  if (cardCheck.state !== 'empty' && cardCheck.state !== 'valid') {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['bankAccount', 'cardNumber'],
      message: cardCheck.message || 'شماره کارت معتبر نیست',
    });
  }
  const shabaCheck = shabaValidation(bk.shaba || '');
  if (shabaCheck.state !== 'empty' && shabaCheck.state !== 'valid') {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['bankAccount', 'shaba'],
      message: shabaCheck.message || 'شماره شبا معتبر نیست',
    });
  }
  const accCheck = accountValidation(bk.accountNumber || '');
  if (accCheck.state !== 'empty' && accCheck.state !== 'valid') {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['bankAccount', 'accountNumber'],
      message: accCheck.message || 'شماره حساب معتبر نیست',
    });
  }
});

export type ContactModalValues = z.infer<typeof ContactModalSchema>;

interface Props {
  open: boolean;
  setOpen: (v: boolean) => void;
  form: Partial<ContactModalValues>;
  onSave: (data: ContactModalValues) => Promise<string | void> | string | void;
}

export default function ContactFormModal({ open, setOpen, form, onSave }: Props) {
  const methods = useAppForm<ContactModalValues>({
    schema: ContactModalSchema,
    defaultValues: form,
  });

  const {
    control,
    setValue,
    handleSubmit,
    setBusinessError,
    clearBusinessError,
    isSaveDisabled,
    formState: { errors, isSubmitted },
  } = methods;

  useEffect(() => {
    if (open) {
      methods.reset(form);
    }
  }, [open, form, methods]);

  const watchedRoles = useWatch({ control, name: 'roles' }) || [];
  const watchedSalaryType = useWatch({ control, name: 'salaryType' }) || 'monthly';
  const watchedGender = useWatch({ control, name: 'gender' }) || 'unspecified';
  const watchedInsurance = useWatch({ control, name: 'insurance' }) || false;
  const watchedBankAccount = useWatch({ control, name: 'bankAccount' });

  const hasCustomer = watchedRoles.includes('customer');
  const hasSupplier = watchedRoles.includes('supplier');
  const hasWorker = watchedRoles.includes('worker');

  const getDynamicPlaceholder = (field: string) => {
    if (field === 'salary') {
      return watchedSalaryType === 'daily' ? '۲۵۰,۰۰۰ (روزانه)' : '۸,۰۰۰,۰۰۰ (ماهانه)';
    }
    if (field === 'address') {
      if (hasSupplier) return 'تهران، جاده مخصوص...';
      if (hasCustomer) return 'کرج، عظیمیه، پلاک ۱۲';
      return 'آدرس دقیق';
    }
    if (field === 'nationalId') return '۱۰ رقم بدون خط تیره';
    if (field === 'startDate') return '۱۴۰۴/۰۱/۰۱';
    return '';
  };

  const onSubmit = handleSubmit(async (data) => {
    clearBusinessError();
    const businessErr = await onSave(data);
    if (typeof businessErr === 'string' && businessErr) {
      setBusinessError(businessErr);
    }
  });

  const bankErrs = errors.bankAccount as Record<string, { message?: string }> | undefined;
  const bankFirstErr = bankErrs?.cardNumber?.message || bankErrs?.shaba?.message || bankErrs?.accountNumber?.message;

  const modalFooter = (
    <div className="flex flex-col gap-3 w-full">
      <FormErrorSummary errors={errors} isSubmitted={isSubmitted} />
      <ModalFooter
        actions={[
          {
            label: t('action_save'),
            role: 'primary',
            onClick: onSubmit,
            disabled: isSaveDisabled(Boolean(form.id)),
          },
          { label: t('action_cancel'), role: 'secondary', onClick: () => setOpen(false) },
        ]}
      />
    </div>
  );

  return (
    <Modal
      open={open}
      onClose={() => setOpen(false)}
      title={form.id ? 'ویرایش مخاطب' : 'افزودن مخاطب'}
      size="lg"
      footer={modalFooter}
    >
      <div className="flex flex-col gap-4 p-4">

        <FormSection
          icon="contact_user"
          title="هویت"
          divided={false}
          errorCount={countErrorsInPaths(errors, ['roles', 'name', 'phone', 'nationalId'])}
        >
          <FormField
            control={control}
            name="roles"
            label="نقش‌ها"
            required
            render={(field, { error }) => (
              <SmartSelect
                multiple
                error={error}
                options={(['customer', 'supplier', 'worker'] as Role[]).map(r => ({ value: r, label: ROLE_LABEL[r] }))}
                values={field.value || []}
                onMultiChange={(next) => field.onChange(next)}
              />
            )}
          />

          <Grid2>
            <FormField
              control={control}
              name="name"
              label={t('label_name')}
              required
              render={(field, { error }) => (
                <Input
                  placeholder="نام شخص یا شرکت"
                  value={field.value || ''}
                  error={error}
                  onChange={e => field.onChange(e.target.value)}
                />
              )}
            />

            <FormField
              control={control}
              name="phone"
              label="تلفن همراه"
              render={(field, { error }) => (
                <PhoneField
                  placeholder="۰۹۱۲۳۴۵۶۷۸۹"
                  value={field.value || ''}
                  error={error}
                  onChange={e => field.onChange(e.target.value)}
                />
              )}
            />

            <FormField
              control={control}
              name="phone2"
              label="تلفن دوم"
              render={(field) => (
                <PhoneField
                  placeholder="۰۲۱۱۲۳۴۵۶۷۸"
                  value={field.value || ''}
                  onChange={e => field.onChange(e.target.value)}
                />
              )}
            />

            <FormField
              control={control}
              name="email"
              label="ایمیل"
              render={(field) => (
                <Input
                  dir="ltr"
                  type="email"
                  placeholder="example@site.com"
                  value={field.value || ''}
                  onChange={e => field.onChange(e.target.value)}
                />
              )}
            />

            <FormField
              control={control}
              name="nationalId"
              label="کد ملی / شناسه ملی"
              render={(field) => (
                <DigitField
                  maxLength={10}
                  placeholder={getDynamicPlaceholder('nationalId')}
                  value={field.value || ''}
                  onChange={e => field.onChange(e.target.value)}
                />
              )}
            />

            <FormField
              control={control}
              name="city"
              label="شهر"
              render={(field) => (
                <Input
                  placeholder="تهران"
                  value={field.value || ''}
                  onChange={e => field.onChange(e.target.value)}
                />
              )}
            />

            <div className="col-span-2">
              <Field label={t('label_gender')}>
                <div className="flex gap-2">
                  {[
                    { v: 'unspecified', label: 'بی‌طرف' },
                    { v: 'male', label: 'مرد' },
                    { v: 'female', label: 'زن' },
                  ].map(opt => (
                    <button
                      key={opt.v}
                      type="button"
                      onClick={() => setValue('gender', opt.v as Gender, { shouldDirty: true })}
                      className={`flex-1 px-3 py-2 text-sm font-semibold rounded-lg border transition-colors ${
                        watchedGender === opt.v
                          ? 'bg-green-50 border-green-500 text-green-700'
                          : 'bg-gray-50 border-gray-200 text-gray-600 hover:bg-gray-100'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </Field>
            </div>
          </Grid2>
        </FormSection>

        {(hasCustomer || hasSupplier) && (
          <FormSection icon="cash" title="تجاری" divided={false}>
            <Grid2>
              {hasCustomer && (
                <FormField
                  control={control}
                  name="customerTypes"
                  label="نوع مشتری"
                  render={(field) => (
                    <SmartSelect
                      multiple
                      options={CUSTOMER_TYPES.map(([v, l]) => ({
                        value: v,
                        label: l,
                        icon: v === 'restaurant' ? 'shop_restaurant' : 'contact_user',
                      }))}
                      values={field.value || []}
                      onMultiChange={next => field.onChange(next)}
                    />
                  )}
                />
              )}
              {hasSupplier && (
                <FormField
                  control={control}
                  name="supplierTypes"
                  label="نوع تأمین‌کننده"
                  render={(field) => (
                    <SmartSelect
                      multiple
                      options={SUPPLIER_TYPES.map(([v, l]) => ({ value: v, label: l }))}
                      values={field.value || []}
                      onMultiChange={next => field.onChange(next)}
                    />
                  )}
                />
              )}
              {hasCustomer && (
                <FormField
                  control={control}
                  name="creditLimit"
                  label="سقف اعتبار"
                  hint="خالی = بدون سقف"
                  render={(field) => (
                    <Input
                      mode="number"
                      placeholder="۰"
                      value={field.value != null ? String(field.value) : ''}
                      onChange={e => field.onChange(parseInt(e.target.value, 10) || null)}
                      unit={t('unit_toman')}
                    />
                  )}
                />
              )}

              <div className={(hasCustomer && hasSupplier) ? 'col-span-2' : ''}>
                <FormField
                  control={control}
                  name="address"
                  label="آدرس"
                  render={(field) => (
                    <Textarea
                      placeholder={getDynamicPlaceholder('address')}
                      value={field.value || ''}
                      onChange={e => field.onChange(e.target.value)}
                    />
                  )}
                />
              </div>
            </Grid2>
          </FormSection>
        )}

        {hasWorker && (
          <FormSection icon="gear_config" title={t('role_worker')} divided={false}>
            <Grid2>
              <FormField
                control={control}
                name="position"
                label="سمت / عنوان شغلی"
                render={(field) => (
                  <Input
                    placeholder="کارگر خط تولید"
                    value={field.value || ''}
                    onChange={e => field.onChange(e.target.value)}
                  />
                )}
              />
              <FormField
                control={control}
                name="startDate"
                label="تاریخ شروع همکاری"
                render={(field) => (
                  <Input
                    placeholder={getDynamicPlaceholder('startDate')}
                    value={field.value || ''}
                    onChange={e => field.onChange(e.target.value)}
                  />
                )}
              />
              <FormField
                control={control}
                name="salaryType"
                label="نوع حقوق"
                render={(field) => (
                  <SmartSelect
                    value={field.value || 'monthly'}
                    onChange={v => field.onChange(v)}
                    options={SALARY_TYPES.map(([value, label]) => ({ value, label }))}
                  />
                )}
              />
              <FormField
                control={control}
                name="salaryAmount"
                label="مبلغ حقوق / دستمزد"
                render={(field) => (
                  <Input
                    mode="number"
                    placeholder={getDynamicPlaceholder('salary')}
                    value={field.value != null ? String(field.value) : ''}
                    onChange={e => field.onChange(toEn(e.target.value))}
                    unit={t('unit_toman')}
                  />
                )}
              />
            </Grid2>
            <div className="flex items-center gap-2 mt-4">
              <input
                type="checkbox"
                id="insurance"
                checked={watchedInsurance}
                onChange={e => setValue('insurance', e.target.checked, { shouldDirty: true })}
                className="w-5 h-5 text-green-600 rounded border-gray-300 focus:ring-green-500"
              />
              <label htmlFor="insurance" className="text-sm font-semibold text-gray-700 cursor-pointer">
                تحت پوشش بیمه است
              </label>
            </div>
          </FormSection>
        )}

        <FormSection
          icon="bank_building_gold"
          title={t('bank')}
          divided={false}
          errorCount={countErrorsInPaths(errors, ['bankAccount'])}
        >
          <BankAccountSection
            form={{ ...methods.getValues(), bankAccount: watchedBankAccount }}
            setForm={(updater: unknown) => {
              const cur = methods.getValues();
              const next = typeof updater === 'function'
                ? (updater as (prev: ContactModalValues) => ContactModalValues)(cur)
                : (updater as ContactModalValues);
              setValue('bankAccount', next.bankAccount, { shouldDirty: true, shouldValidate: true });
            }}
          />
          {bankFirstErr && (
            <div role="alert" style={{ fontSize: 'var(--fs-xs)', color: 'var(--danger)', fontWeight: 600 }}>
              {bankFirstErr}
            </div>
          )}
        </FormSection>

        <FormSection icon="daily_log" title={t('label_notes')} divided={false}>
          <FormField
            control={control}
            name="notes"
            label={t('label_notes')}
            render={(field) => (
              <Textarea
                placeholder="یادداشت‌های خاص..."
                value={field.value || ''}
                onChange={e => field.onChange(e.target.value)}
              />
            )}
          />
        </FormSection>

      </div>
    </Modal>
  );
}
