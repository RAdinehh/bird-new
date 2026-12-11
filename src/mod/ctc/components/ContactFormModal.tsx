import { ModalFooter } from '../../../shr/components/ui/ModalFooter';
import { FormSection } from '../../../shr/components/ui/FormSection';
import { t } from '../../../shr/domain/dictionary';
import { DigitField, Field, Grid2, Input, Modal, PhoneField, Select, Textarea, ErrorBox } from '../../../shr/components/ui';
import SmartSelect from '../../../shr/components/SmartSelect';
import { ROLE_LABEL, CUSTOMER_TYPES, SUPPLIER_TYPES, SALARY_TYPES, useCtc, type Role, type Gender } from '../store';
import { toEn } from '../../../shr/utils/fa';
import BankAccountSection from './BankAccountSection';

interface Props {
  open: boolean;
  setOpen: (v: boolean) => void;
  form: any;
  setForm: React.Dispatch<React.SetStateAction<any>>;
  err: string;
  onSave: () => void;
}

export default function ContactFormModal({ open, setOpen, form, setForm, err, onSave }: Props) {
  const { contacts } = useCtc();
  const hasCustomer = form.roles?.includes('customer');
  const hasSupplier = form.roles?.includes('supplier');
  const hasWorker = form.roles?.includes('worker');

  // Placeholderهای استاندارد (بدون کلمه مثلاً)
  const getDynamicPlaceholder = (field: string) => {
    if (field === 'salary') {
      return form.salaryType === 'daily' ? '۲۵۰,۰۰۰ (روزانه)' : '۸,۰۰۰,۰۰۰ (ماهانه)';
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

  // 🆕 فوتر ثابت (Sticky Footer) شامل دکمه‌ها و ارور باکس
  const modalFooter = (
    <div className="flex flex-col gap-3 w-full">
      {err && <ErrorBox>{err}</ErrorBox>}
      <ModalFooter
        actions={[
          { label: t('action_save'), role: 'primary', onClick: onSave },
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
        
        <FormSection icon="contact_user" title="هویت" divided={false}>
        
        {/* ۱. نقش‌ها */}
        <Field label="نقش‌ها" required>
          <SmartSelect
            multiple
            options={(['customer', 'supplier', 'worker'] as Role[]).map(r => ({ value: r, label: ROLE_LABEL[r] }))}
            values={form.roles || []}
            onMultiChange={next => setForm((f: any) => ({ ...f, roles: next }))}
          />
        </Field>

        {/* ۲. مشخصات پایه */}
        <Grid2>
          <Field label={t('label_name')} required>
            <Input placeholder="نام شخص یا شرکت" value={form.name || ''} onChange={e => setForm({...form, name: e.target.value})} />
          </Field>
          
          <Field label="تلفن همراه" required={hasCustomer || hasSupplier}>
            <PhoneField placeholder="۰۹۱۲۳۴۵۶۷۸۹" value={form.phone || ''} onChange={e => setForm({...form, phone: e.target.value})} />
          </Field>
          
          <Field label="تلفن دوم (اختیاری)">
            <PhoneField placeholder="۰۲۱۱۲۳۴۵۶۷۸" value={form.phone2 || ''} onChange={e => setForm({...form, phone2: e.target.value})} />
          </Field>

          <Field label="ایمیل (اختیاری)">
            <Input dir="ltr" type="email" placeholder="example@site.com" value={form.email || ''} onChange={e => setForm({...form, email: e.target.value})} />
          </Field>
          
          <Field label="کد ملی / شناسه ملی">
            <DigitField 
              maxLength={10} 
              placeholder={getDynamicPlaceholder('nationalId')} 
              value={form.nationalId || ''} 
              onChange={(e) => setForm({ ...form, nationalId: e.target.value })} 
            />
          </Field>

          <Field label="شهر">
            <Input placeholder="تهران" value={form.city || ''} onChange={e => setForm({...form, city: e.target.value})} />
          </Field>
          
          {/* جنسیت تمام‌عرض (col-span-2) */}
          <div className="col-span-2">
            <Field label={t('label_gender')}>
               <div className="flex gap-2">
                  {[
                    { v: 'unspecified', label: 'بی‌طرف' },
                    { v: 'male', label: 'مرد' },
                    { v: 'female', label: 'زن' }
                  ].map(opt => (
                      <button 
                        key={opt.v} 
                        type="button" 
                        onClick={() => setForm({...form, gender: opt.v as Gender})} 
                        className={`flex-1 px-3 py-2 text-sm font-semibold rounded-lg border transition-colors ${
                          (form.gender || 'unspecified') === opt.v 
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

        {/* ۳. بخش مشتری/فروشنده */}
        {(hasCustomer || hasSupplier) && (
          <FormSection icon="cash" title="تجاری" divided={false}>
            <Grid2>
              {hasCustomer && (
                <Field label="نوع مشتری">
                  <SmartSelect multiple options={CUSTOMER_TYPES.map(([v, l]) => ({ value: v, label: l, icon: v === 'restaurant' ? 'shop_restaurant' : 'contact_user' }))} values={form.customerTypes || []} onMultiChange={next => setForm((f: any) => ({ ...f, customerTypes: next }))} />
                </Field>
              )}
              {hasSupplier && (
                <Field label="نوع تأمین‌کننده">
                  <SmartSelect multiple options={SUPPLIER_TYPES.map(([v, l]) => ({ value: v, label: l }))} values={form.supplierTypes || []} onMultiChange={next => setForm((f: any) => ({ ...f, supplierTypes: next }))} />
                </Field>
              )}
              {hasCustomer && (
                <Field label="سقف اعتبار" hint="خالی = بدون سقف">
                  <Input mode="number" placeholder="۰" value={form.creditLimit || ''} onChange={e => setForm({...form, creditLimit: parseInt(e.target.value) || null})} unit={t('unit_toman')} />
                </Field>
              )}
              
              <div className={(hasCustomer && hasSupplier) ? 'col-span-2' : ''}>
                <Field label="آدرس">
                  <Textarea placeholder={getDynamicPlaceholder('address')} value={form.address || ''} onChange={e => setForm({...form, address: e.target.value})} />
                </Field>
              </div>
            </Grid2>
          </FormSection>
        )}

        {/* ۴. بخش کارگر */}
        {hasWorker && (
          <FormSection icon="gear_config" title={t('role_worker')} divided={false}>
            <Grid2>
              <Field label="سمت / عنوان شغلی">
                <Input placeholder="کارگر خط تولید" value={form.position || ''} onChange={e => setForm({ ...form, position: e.target.value })} />
              </Field>
              <Field label="تاریخ شروع همکاری">
                <Input placeholder={getDynamicPlaceholder('startDate')} value={form.startDate || ''} onChange={e => setForm({ ...form, startDate: e.target.value })} />
              </Field>
              <Field label="نوع حقوق">
                <SmartSelect value={form.salaryType || 'monthly'} onChange={v => setForm({ ...form, salaryType: v })} options={SALARY_TYPES.map(([value, label]) => ({ value, label }))} />
              </Field>
              <Field label="مبلغ حقوق / دستمزد">
                <Input mode="number" placeholder={getDynamicPlaceholder('salary')} value={form.salaryAmount || ''} onChange={e => setForm({ ...form, salaryAmount: toEn(e.target.value) })} unit={t('unit_toman')} />
              </Field>
            </Grid2>
            <div className="flex items-center gap-2 mt-4">
              <input type="checkbox" id="insurance" checked={form.insurance || false} onChange={e => setForm({...form, insurance: e.target.checked})} className="w-5 h-5 text-green-600 rounded border-gray-300 focus:ring-green-500" />
              <label htmlFor="insurance" className="text-sm font-semibold text-gray-700 cursor-pointer">تحت پوشش بیمه است</label>
            </div>
          </FormSection>
        )}

        {/* ۵. اطلاعات بانکی (تک‌ستونه) */}
        <FormSection icon="bank_building_gold" title={t('bank')} divided={false}>
          <BankAccountSection form={form} setForm={setForm} />
        </FormSection>

        <FormSection icon="daily_log" title={t('label_notes')} divided={false}>

        {/* ۶. یادداشت */}
        <Field label={t('label_notes')}>
          <Textarea placeholder="یادداشت‌های خاص..." value={form.notes || ''} onChange={e => setForm({...form, notes: e.target.value})} />
        </Field>

        </FormSection>

      </div>
    </Modal>
  );
}
