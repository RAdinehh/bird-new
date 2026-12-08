import { t } from '../../../shr/domain/dictionary';
import { FormSection } from '../../../shr/components/ui/FormSection';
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
import { UI_TOKENS } from '../../../shr/ui/uiTokens';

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
      <FormSection icon="date" title="تاریخ‌ها" divided={false}>

      <Grid2>
        <Field
          label={isSourceLinked ? <span>{t('flock_hatch_date')} <OptionIcon icon="ui_privacy_lock" size={UI_TOKENS.icon.inlineHint} moduleId="flk" /></span> : t('flock_hatch_date')}
          hint={isSourceLinked ? 'برای تغییر، فاکتور را ویرایش کنید' : 'خروج جوجه از دستگاه'}
          error={showError('hatchDate')}
          onTouch={() => markTouched('hatchDate')}
        >
          <DatePicker value={form.hatchDate} onChange={v => !isSourceLinked && setForm({ ...form, hatchDate: v })} placeholder={t('label_select_date')} autoToday min={jalaliBounds(18).min} max={jalaliBounds(18).max} warn={checkDateBounds(form.hatchDate, jalaliBounds(18))} disabled={isSourceLinked} />
        </Field>
        <Field
          label={isSourceLinked ? <span>{t('flock_purchase_date')} <OptionIcon icon="ui_privacy_lock" size={UI_TOKENS.icon.inlineHint} moduleId="flk" /></span> : t('flock_purchase_date')}
          hint={isSourceLinked ? 'برای تغییر، فاکتور را ویرایش کنید' : 'روزی که گله رسید'}
          error={showError('purchaseDate')}
          onTouch={() => markTouched('purchaseDate')}
        >
          <DatePicker value={form.purchaseDate} onChange={v => !(isSourceLinked && form.sourceInvoiceId) && setForm({ ...form, purchaseDate: v })} placeholder={t('label_select_date')} autoToday min={jalaliBounds(18).min} max={jalaliBounds(18).max} warn={checkDateBounds(form.purchaseDate, jalaliBounds(18))} disabled={isSourceLinked} />
        </Field>
        
        <Field label="تاریخ شروع" hint="اگه دقیق نمی‌دونی" error={showError('startDate')} onTouch={() => markTouched('startDate')}>
          <DatePicker value={form.startDate} onChange={v => setForm({ ...form, startDate: v })} placeholder={t('label_select_date')} min={jalaliBounds(24).min} max={jalaliBounds(24).max} warn={checkDateBounds(form.startDate, jalaliBounds(24))} />
        </Field>
      </Grid2>

      </FormSection>

      <FormSection icon="cost_ledger" title="هزینه‌ها" divided={false}>
      <Grid2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 0, minWidth: 0 }}>
          <Field label={isSourceLinked ? <span>قیمت هر پرنده <OptionIcon icon="ui_privacy_lock" size={UI_TOKENS.icon.inlineHint} moduleId="flk" /></span> : 'قیمت هر پرنده'} hint={isSourceLinked && form.sourceInvoiceId ? 'برای تغییر، فاکتور را ویرایش کنید' : undefined} error={showError('purchasePrice')} onTouch={() => markTouched('purchasePrice')}>
            <MoneyField placeholder="۰" min={1000} max={5000000} disabled={isSourceLinked} value={form.purchasePrice} onChange={e => !(isSourceLinked && form.sourceInvoiceId) && setForm({ ...form, purchasePrice: e.target.value })} />
          </Field>
          <FieldHint fieldPath="flk.purchasePrice" value={form.purchasePrice} />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 0, minWidth: 0 }}>
          <Field label={isSourceLinked && form.sourceInvoiceId ? <span>{t('flock_shipping_cost')} <OptionIcon icon="ui_privacy_lock" size={UI_TOKENS.icon.inlineHint} moduleId="flk" /></span> : t('flock_shipping_cost')} hint={isSourceLinked ? 'برای تغییر، فاکتور را ویرایش کنید' : undefined} error={showError('deliveryCost')} onTouch={() => markTouched('deliveryCost')}>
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
        <div className="pm-ui-summary-box" style={{ padding: 'var(--pad-comfy)', background: 'var(--accent-soft)', border: '1px solid var(--accent-border)', borderRadius: 'var(--r-md)', display: 'flex', flexDirection: 'column', gap: 6, fontSize: 'var(--fs-sm)' }}>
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
              <span style={{ color: 'var(--accent)', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 4 }}><OptionIcon icon="cash" size={UI_TOKENS.icon.inlineHint} moduleId="flk" /> هر پرنده:</span>
              <span style={{ color: 'var(--accent)', fontWeight: 700 }}>{fmt.money(Math.round(liveCosts.per))}</span>
            </div>
          )}
        </div>
      )}

      </FormSection>

      <FormSection icon="daily_log" title="تنظیمات تکمیلی" divided={false}>
      {vaccineEnabled && (
        <Field
          label="برنامه واکسن"
          hint={form.vaccineScheduleId ? undefined : 'اگه انتخاب کنی، واکسن‌ها خودکار به تقویم اضافه می‌شن'}
          autoFrom={form.vaccineScheduleId ? (() => {
            const sch = getSchedule(form.vaccineScheduleId);
            return sch ? `تقویم • ${sch.items.length} مرحله` : t('calendar_view');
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

      
      <Field label={t('label_notes')}>
        <Textarea placeholder={t('label_description')} value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} />
      </Field>
          </FormSection>
    </>
  );
}
