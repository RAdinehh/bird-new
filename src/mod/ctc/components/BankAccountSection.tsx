import { t } from '../../../shr/domain/dictionary';
import { Field, Input } from '../../../shr/components/ui';
import SmartSelect from '../../../shr/components/SmartSelect';
import { BANKS_BY_GROUP, isBankCode } from '../store';
import { toEn } from '../../../shr/utils/fa';

export default function BankAccountSection({ form, setForm }: { form: any, setForm: any }) {
  return (
    <div className="border-t border-dashed pt-4 mt-2">
      <div className="text-sm font-bold mb-3 text-gray-700 flex items-center gap-2">
        <span>اطلاعات بانکی (اختیاری)</span>
      </div>
      
      {/* 🆕 استفاده از تک‌ستونه (flex flex-col) به جای دو ستونه (Grid2) */}
      <div className="flex flex-col gap-3">
        <Field label={t('bank')}>
          <SmartSelect
            value={form.bankAccount?.bank || ''}
            onChange={v => {
              setForm((f: any) => ({ ...f, bankAccount: { ...f.bankAccount, bank: isBankCode(v) ? v : undefined } }));
            }}
            options={[
              ...BANKS_BY_GROUP.gov.map(b => ({ value: b.key, label: b.label, group: 'gov' })),
              ...BANKS_BY_GROUP.private.map(b => ({ value: b.key, label: b.label, group: 'private' })),
            ]}
            groupLabels={{ gov: 'دولتی', private: 'خصوصی' }}
            placeholder="انتخاب بانک"
          />
        </Field>
        
        <Field label="شماره شبا (IR)">
          <Input 
            dir="ltr" 
            placeholder="IR000000000000000000000000" 
            value={form.bankAccount?.shaba || ''} 
            onChange={e => {
              const v = toEn(e.target.value).toUpperCase().replace(/[^IR0-9]/g, '').slice(0, 26);
              setForm((f: any) => ({ ...f, bankAccount: { ...f.bankAccount, shaba: v } }));
            }} 
          />
        </Field>
        
        <Field label="شماره کارت" hint="با وارد کردن کارت، بانک خودکار تشخیص داده می‌شود">
          <Input 
            dir="ltr" 
            placeholder="XXXX-XXXX-XXXX-XXXX" 
            maxLength={19}
            value={form.bankAccount?.cardNumber || ''} 
            onChange={e => {
              const v = toEn(e.target.value).replace(/\D/g, '').slice(0, 16);
              setForm((f: any) => ({ ...f, bankAccount: { ...f.bankAccount, cardNumber: v } }));
            }} 
          />
        </Field>
        
        <Field label="نام صاحب حساب">
          <Input 
            placeholder="نام کامل صاحب حساب" 
            value={form.bankAccount?.accountHolder || ''} 
            onChange={e => setForm((f: any) => ({ ...f, bankAccount: { ...f.bankAccount, accountHolder: e.target.value } }))} 
          />
        </Field>
      </div>
    </div>
  );
}
