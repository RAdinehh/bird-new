import { OptionIcon } from '../../../shr/components/OptionIcon';
/**
 * FlockDetailsSection.tsx — تاریخ‌ها + هزینه‌ها + واکسن + یادداشت
 */
import { useFormat } from '../../../shr/units/useFormat';

import { Field, Grid2, MoneyField, Textarea, Select } from '../../../shr/components/ui';
import DatePicker from '../../../shr/components/DatePicker';
import { toFa } from '../../../shr/utils/fa';
import { jalaliBounds, checkDateBounds } from '../api/flocksCalc';
import { schedulesByType, getSchedule } from '../../cal/vaccineSchedules';
import type { F } from '../types-flocks';
import { FieldHint } from '../../../shr/intelligence';
import SmartSelect from '../../../shr/components/SmartSelect';

interface Props {
  form: F;
  setForm: (updater: F | ((prev: F) => F)) => void;
  showError: (k: string) => string | undefined;
  markTouched: (k: string) => void;
  liveCosts: { bird: number; del: number; oth: number; total: number; per: number };
  vaccineEnabled: boolean;
  /** 🆕 اگه فاکتور/هچ لینک شده، تاریخ‌های منبع قفل می‌شن */
  isSourceLinked?: boolean;
}

const dividerStyle = { paddingTop: 8, fontSize: 'var(--fs-base)', fontWeight: 700, color: 'var(--text)', letterSpacing: '.3px', borderTop: '1px dashed var(--border)' } as const;

export default function FlockDetailsSection({ form, setForm, showError, markTouched, liveCosts, vaccineEnabled, isSourceLinked }: Props) {
  const fmt = useFormat();
  return (
    <>
      <div style={dividerStyle}><span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><OptionIcon icon="cal_30" size={15} /> تاریخ‌ها</span></div>

      <Grid2>
        <Field
          label={isSourceLinked ? <span>تاریخ هچ <OptionIcon icon="ui_privacy_lock" size={12} /></span> : 'تاریخ هچ'}
          hint={isSourceLinked ? 'برای تغییر، فاکتور را ویرایش کنید' : 'خروج جوجه از دستگاه'}
          error={showError('hatchDate')}
          onTouch={() => markTouched('hatchDate')}
        >
          <DatePicker value={form.hatchDate} onChange={v => !isSourceLinked && setForm({ ...form, hatchDate: v })} placeholder="انتخاب تاریخ" autoToday min={jalaliBounds(18).min} max={jalaliBounds(18).max} warn={checkDateBounds(form.hatchDate, jalaliBounds(18))} disabled={isSourceLinked} />
        </Field>
        <Field
          label={isSourceLinked ? <span>تاریخ خرید <OptionIcon icon="ui_privacy_lock" size={12} /></span> : 'تاریخ خرید'}
          hint={isSourceLinked ? 'برای تغییر، فاکتور را ویرایش کنید' : 'روزی که گله رسید'}
          error={showError('purchaseDate')}
          onTouch={() => markTouched('purchaseDate')}
        >
          <DatePicker value={form.purchaseDate} onChange={v => !(isSourceLinked && form.sourceInvoiceId) && setForm({ ...form, purchaseDate: v })} placeholder="انتخاب تاریخ" autoToday min={jalaliBounds(18).min} max={jalaliBounds(18).max} warn={checkDateBounds(form.purchaseDate, jalaliBounds(18))} disabled={isSourceLinked} />
        </Field>
        
        <Field label="تاریخ شروع" hint="اگه دقیق نمی‌دونی" error={showError('startDate')} onTouch={() => markTouched('startDate')}>
          <DatePicker value={form.startDate} onChange={v => setForm({ ...form, startDate: v })} placeholder="انتخاب تاریخ" min={jalaliBounds(24).min} max={jalaliBounds(24).max} warn={checkDateBounds(form.startDate, jalaliBounds(24))} />
        </Field>
      </Grid2>

      <div style={dividerStyle}><span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><OptionIcon icon="cash" size={15} /> هزینه‌ها</span></div>
      <Grid2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 0, minWidth: 0 }}>
          <Field label={isSourceLinked ? <span>قیمت هر پرنده <OptionIcon icon="ui_privacy_lock" size={12} /></span> : 'قیمت هر پرنده'} hint={isSourceLinked && form.sourceInvoiceId ? 'برای تغییر، فاکتور را ویرایش کنید' : undefined} error={showError('purchasePrice')} onTouch={() => markTouched('purchasePrice')}>
            <MoneyField placeholder="۰" min={1000} max={5000000} disabled={isSourceLinked} value={form.purchasePrice} onChange={e => !(isSourceLinked && form.sourceInvoiceId) && setForm({ ...form, purchasePrice: e.target.value })} />
          </Field>
          <FieldHint fieldPath="flk.purchasePrice" value={form.purchasePrice} />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 0, minWidth: 0 }}>
          <Field label={isSourceLinked && form.sourceInvoiceId ? <span>هزینه حمل <OptionIcon icon="ui_privacy_lock" size={12} /></span> : 'هزینه حمل'} hint={isSourceLinked ? 'برای تغییر، فاکتور را ویرایش کنید' : undefined} error={showError('deliveryCost')} onTouch={() => markTouched('deliveryCost')}>
            <MoneyField placeholder="۰" max={500000000} disabled={isSourceLinked} value={form.deliveryCost} onChange={e => !(isSourceLinked && form.sourceInvoiceId) && setForm({ ...form, deliveryCost: e.target.value })} />
          </Field>
          <FieldHint fieldPath="flk.deliveryCost" value={form.deliveryCost} />
        </div>
      </Grid2>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 0, minWidth: 0 }}>
        <Field label="سایر هزینه‌ها" hint="واکسن اولیه، دارو، تجهیزات همراه" error={showError('otherCosts')} onTouch={() => markTouched('otherCosts')}>
          <MoneyField placeholder="۰" max={500000000} value={form.otherCosts} onChange={e => setForm({ ...form, otherCosts: e.target.value })} />
        </Field>
        <FieldHint fieldPath="flk.otherCosts" value={form.otherCosts} />
      </div>

      {liveCosts.total > 0 && (
        <div style={{ padding: 'var(--pad-comfy)', background: 'var(--accent-soft)', border: '1px solid var(--accent-border)', borderRadius: 'var(--r-md)', display: 'flex', flexDirection: 'column', gap: 6, fontSize: 'var(--fs-sm)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--muted)' }}>
            <span>قیمت پرنده‌ها:</span>
            <span style={{ color: 'var(--text)', fontWeight: 600 }}>{fmt.money(liveCosts.bird)}</span>
          </div>
          {liveCosts.del > 0 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--muted)' }}>
              <span>هزینه حمل:</span>
              <span style={{ color: 'var(--text)', fontWeight: 600 }}>{fmt.money(liveCosts.del)}</span>
            </div>
          )}
          {liveCosts.oth > 0 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--muted)' }}>
              <span>سایر:</span>
              <span style={{ color: 'var(--text)', fontWeight: 600 }}>{fmt.money(liveCosts.oth)}</span>
            </div>
          )}
          <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--accent-border)', paddingTop: 6, marginTop: 2 }}>
            <span style={{ color: 'var(--accent)', fontWeight: 700 }}>جمع کل:</span>
            <span style={{ color: 'var(--accent)', fontWeight: 700 }}>{fmt.money(liveCosts.total)}</span>
          </div>
          {liveCosts.per > 0 && (
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--accent)', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 4 }}><OptionIcon icon="cash" size={14} /> هر پرنده:</span>
              <span style={{ color: 'var(--accent)', fontWeight: 700 }}>{fmt.money(Math.round(liveCosts.per))}</span>
            </div>
          )}
        </div>
      )}

      <div style={dividerStyle}><span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><OptionIcon icon="vet_injection" size={15} /> برنامه واکسن</span></div>
      {vaccineEnabled && (
        <Field
          label="برنامه واکسن"
          hint={form.vaccineScheduleId ? undefined : 'اگه انتخاب کنی، واکسن‌ها خودکار به تقویم اضافه می‌شن'}
          autoFrom={form.vaccineScheduleId ? (() => {
            const sch = getSchedule(form.vaccineScheduleId);
            return sch ? `تقویم • ${sch.items.length} مرحله` : 'تقویم';
          })() : undefined}
        >
          <SmartSelect
            value={form.vaccineScheduleId}
            placeholder="— بدون برنامه —"
            modalTitle="انتخاب برنامه واکسیناسیون"
            options={schedulesByType(form.type as 'layer' | 'broiler' | 'breeder').map((sch) => ({
              value: String(sch.id),
              label: String(sch.label),
              icon: 'vet_injection',
            }))}
            onChange={(val: string) => setForm({ ...form, vaccineScheduleId: val })}
          />
        </Field>
      )}

      <div style={dividerStyle}><span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><OptionIcon icon="daily_log" size={15} /> یادداشت</span></div>
      <Field label="یادداشت">
        <Textarea placeholder="توضیحات" value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} />
      </Field>
    </>
  );
}
