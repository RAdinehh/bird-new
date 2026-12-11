import { FormSection } from '../../../shr/components/ui/FormSection';
import { t } from '../../../shr/domain/dictionary';
import { OptionIcon } from '../../../shr/components/OptionIcon';
/**
 * FlockCreateModal.tsx — ساخت گله‌ی جدید از نتیجه‌ی هچ
 */
import { useFormat } from '../../../shr/units/useFormat';

import { Btn, BtnRow, Field, Grid2, Input, Modal, Select, ErrorBox } from '../../../shr/components/ui';
import { toFa } from '../../../shr/utils/fa';
import SmartSelect from '../../../shr/components/SmartSelect';
import { UI_TOKENS } from '../../../shr/ui/uiTokens';
import { AppIcon } from '../../../shr/icons/AppIcons';

export interface FlockForm {
  name: string;
  type: string;
  hallId: string;
  zoneId: string;
  // 🆕 editable overrides (پیش‌فرض از هچ/تخم)
  maleCount?: string;
  femaleCount?: string;
  unknownCount?: string;
  unitPrice?: string;
  shippingCost?: string;
  layingStartDay?: string;
}

/** 🆕 داده‌های منبع (هچ + تخم) */
export interface FlockSourceData {
  maleCount?: number | null;
  femaleCount?: number | null;
  unknownCount?: number | null;
  unitPrice?: number | null;
  shippingCost?: number | null;
  layingStartDay?: number | null;
  eggCount?: number | null;
}

export interface FlockCreateModalProps {
  open: boolean;
  count: number;
  form: FlockForm;
  setForm: (f: FlockForm) => void;
  halls: { id: string; name: string }[];
  zones: { id: string; name: string; hallId: string }[];
  /** 🆕 داده‌های منبع برای نمایش + محاسبه */
  sourceData?: FlockSourceData;
  onCreate: () => void;
  onClose: () => void;
  err?: string;
}

export default function FlockCreateModal(props: FlockCreateModalProps) {
  const fmt = useFormat();
  const { open, count, form, setForm, halls, zones, sourceData, onCreate, onClose, err } = props;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="ساخت گله جدید"
      footer={
        <BtnRow>
          <Btn variant="primary" onClick={onCreate}>ساخت گله</Btn>
          <Btn onClick={onClose}>{t('action_cancel')}</Btn>
        </BtnRow>
      }
    >
      {err && <ErrorBox>{err}</ErrorBox>}
      <FormSection icon="flock" title={t('flock')} divided={false}>
        <Field label="نام گله" required>
        <Input
          placeholder={t('label_name')}
          value={form.name}
          onChange={e => setForm({ ...form, name: e.target.value })}
        />
      </Field>
      <Grid2>
        <Field label={t('label_type')} required>
          <SmartSelect
            value={form.type}
            modalTitle="انتخاب نوع گله"
            options={[
              { value: 'layer', label: t('farm_layer'), icon: 'egg' },
              { value: 'broiler', label: t('farm_broiler'), icon: 'farm_broiler' },
              { value: 'breeder', label: t('farm_breeder'), icon: 'chicken' },
            ]}
            onChange={v => setForm({ ...form, type: v })}
          />
        </Field>
        <Field label={t('unit_count')}>
          <Input placeholder="۰" value={String(count || 0)} readOnly dir="ltr" unit={t('bird')} />
        </Field>
      </Grid2>
      <Grid2>
        <Field label={t('hall')}>
          <SmartSelect
            value={form.hallId}
            placeholder="— انتخاب سالن —"
            modalTitle="انتخاب سالن"
            options={halls.map(h => ({ value: h.id, label: h.name, icon: 'hall' }))}
            onChange={v => setForm({ ...form, hallId: v, zoneId: '' })}
          />
        </Field>
        <Field label={t('hall_section')}>
          <SmartSelect
            value={form.zoneId}
            disabled={!form.hallId}
            placeholder="— انتخاب بخش —"
            modalTitle="انتخاب بخش"
            options={zones.filter(z => !form.hallId || z.hallId === form.hallId).map(z => ({ value: z.id, label: z.name, icon: 'hall_zones' }))}
            onChange={v => setForm({ ...form, zoneId: v })}
          />
        </Field>
      </Grid2>

      </FormSection>

      {sourceData && (sourceData.maleCount || sourceData.femaleCount || sourceData.unknownCount) ? (
        <FormSection icon="scale" title={t('label_gender')} divided={false}>
          <div style={{ padding: 8, background: 'var(--accent-soft)', borderRadius: 'var(--r-md)', fontSize: 'var(--fs-xs)', color: 'var(--accent)', fontWeight: 600, marginTop: 4, marginBottom: 6 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><OptionIcon icon="alert_info" size={UI_TOKENS.icon.inlineHint} moduleId="inc" /> جنسیت از نتیجه هچ</span> — در صورت نیاز اصلاح کنید
          </div>
          <Grid2>
            <Field label={t('sex_male')}>
              <Input type="text" inputMode="numeric" placeholder="۰" value={form.maleCount ?? ''} onChange={e => setForm({ ...form, maleCount: e.target.value })} />
            </Field>
            <Field label={t('sex_female')}>
              <Input type="text" inputMode="numeric" placeholder="۰" value={form.femaleCount ?? ''} onChange={e => setForm({ ...form, femaleCount: e.target.value })} />
            </Field>
          </Grid2>
          <Field label={t('status_unknown')} hint="پرنده‌هایی که جنسیتشان معلوم نیست">
            <Input type="text" inputMode="numeric" placeholder="۰" value={form.unknownCount ?? ''} onChange={e => setForm({ ...form, unknownCount: e.target.value })} />
          </Field>
        </FormSection>
      ) : null}

      {sourceData && sourceData.unitPrice ? (
        <FormSection icon="cash" title="هزینه‌ها" divided={false}>
          <div style={{ padding: 8, background: 'var(--warn-soft)', borderRadius: 'var(--r-md)', fontSize: 'var(--fs-xs)', color: 'var(--warn)', fontWeight: 600, marginTop: 4, marginBottom: 6 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><OptionIcon icon="purchase" size={UI_TOKENS.icon.inlineHint} moduleId="inc" /> هزینه‌های تخم خریداری‌شده</span>
          </div>
          <Grid2>
            <Field label="قیمت هر تخم">
              <Input type="text" inputMode="numeric" dir="ltr" placeholder="۰" value={form.unitPrice ?? ''} onChange={e => setForm({ ...form, unitPrice: e.target.value })} />
            </Field>
            <Field label={t('flock_shipping_cost')}>
              <Input type="text" inputMode="numeric" dir="ltr" placeholder="۰" value={form.shippingCost ?? ''} onChange={e => setForm({ ...form, shippingCost: e.target.value })} />
            </Field>
          </Grid2>
          {(() => {
            const eggCount = sourceData.eggCount || 0;
            const hatched = count || 0;
            const uPrice = parseFloat(form.unitPrice || '0') || 0;
            const shipCost = parseFloat(form.shippingCost || '0') || 0;
            const totalCost = uPrice * eggCount + shipCost;
            const perChick = hatched > 0 ? Math.round(totalCost / hatched) : 0;
            return (
              <div style={{ padding: 10, background: 'var(--input-bg)', borderRadius: 'var(--r-md)', fontSize: 'var(--fs-xs)', color: 'var(--muted)', lineHeight: 1.8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}><OptionIcon icon="export_report" size={UI_TOKENS.icon.inlineHint} moduleId="inc" /> محاسبه: ({fmt.count(eggCount)} تخم × {fmt.money(uPrice)}) + {fmt.money(shipCost)} حمل</div>
                <div style={{ color: 'var(--accent)', fontWeight: 700, marginTop: 4 }}>
                   میانگین قیمت هر جوجه: {fmt.money(perChick, { withUnit: false })} {t('unit_toman')}
                </div>
              </div>
            );
          })()}
        </FormSection>
      ) : null}

      {sourceData && sourceData.layingStartDay ? (
        <FormSection icon="egg" title="تخم‌گذاری" divided={false}>
          <Field label="سن تخم‌گذاری (روز)" hint="از استاندارد نژاد — قابل ویرایش">
          <Input type="text" inputMode="numeric" placeholder="۰" value={form.layingStartDay ?? ''} onChange={e => setForm({ ...form, layingStartDay: e.target.value })} />
        </Field>
        </FormSection>
      ) : null}
    </Modal>
  );
}
