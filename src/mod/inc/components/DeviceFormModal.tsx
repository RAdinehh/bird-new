/**
 * DeviceFormModal — فرم افزودن/ویرایش دستگاه
 */
import { useEffect, useMemo, useRef } from 'react';
import { useWatch } from 'react-hook-form';
import { z } from 'zod';
import { ModalFooter } from '../../../shr/components/ui/ModalFooter';
import { FormSection } from '../../../shr/components/ui/FormSection';
import { Field, Grid2, Input, MoneyField, Modal, NumField } from '../../../shr/components/ui';
import { useAppForm } from '../../../shr/components/form/useAppForm';
import { FormField } from '../../../shr/components/form/FormField';
import { FormErrorSummary } from '../../../shr/components/form/FormErrorSummary';
import { MSG } from '../../../shr/validation/errorMessages';
import { t } from '../../../shr/domain/dictionary';
import { OptionIcon } from '../../../shr/components/OptionIcon';
import { useFormat } from '../../../shr/units/useFormat';
import { toEn } from '../../../shr/utils/fa';
import DatePicker from '../../../shr/components/DatePicker';
import SmartSelect from '../../../shr/components/SmartSelect';
import type { DeviceCapacity, DeviceMode, DeviceStatus } from '../store';
import type { F } from '../types-devices';
import { warrantyInfo } from '../api/warranty';
import CapacityEditor from './CapacityEditor';
import { UI_TOKENS } from '../../../shr/ui/uiTokens';

const numOrNull = (s: string | undefined): number | null => {
  if (!s || !String(s).trim()) return null;
  const n = parseFloat(toEn(String(s)).replace('٫', '.'));
  return Number.isFinite(n) ? n : NaN;
};

const inRangeOrEmpty = (s: string | undefined, min: number, max: number): boolean => {
  const n = numOrNull(s);
  if (n === null) return true;
  return Number.isFinite(n) && n >= min && n <= max;
};

function createDeviceFormSchema(existingDevices: any[], editingId?: string): z.ZodType<F, z.ZodTypeDef, unknown> {
  return z
    .object({
      id: z.string().optional(),
      name: z
        .string()
        .trim()
        .min(1, MSG.required('نام دستگاه'))
        .max(100, MSG.maxLength('نام دستگاه', 100)),
      capacityByBird: z.array(z.custom<DeviceCapacity>()).default([] as DeviceCapacity[]),
      mode: z.custom<DeviceMode>((v) => typeof v === 'string' && v.trim().length > 0, { message: MSG.select('حالت') }),
      status: z.custom<DeviceStatus>((v) => typeof v === 'string' && v.trim().length > 0, { message: MSG.select(t('label_status')) }),
      temp: z.string().optional().default('').refine((v) => inRangeOrEmpty(v, 30, 45), MSG.range('دما محیط', 30, 45)),
      humidity: z.string().optional().default('').refine((v) => inRangeOrEmpty(v, 30, 90), MSG.range('رطوبت فعلی', 30, 90)),
      purchasedAt: z.string().optional().default(''),
      price: z.string().optional().default('').refine((v) => inRangeOrEmpty(v, 0, 1e15), MSG.nonNegativeNumber('قیمت خرید')),
      warranty: z.string().optional().default('').refine((v) => inRangeOrEmpty(v, 0, 120), MSG.range('گارانتی', 0, 120)),
      racks: z.string().optional().default('').refine((v) => inRangeOrEmpty(v, 0, 10000), MSG.nonNegativeNumber('تعداد راگ')),
      trays: z.string().optional().default('').refine((v) => inRangeOrEmpty(v, 0, 100000), MSG.nonNegativeNumber('تعداد سبد')),
      fans: z.string().optional().default('').refine((v) => inRangeOrEmpty(v, 0, 10000), MSG.nonNegativeNumber('تعداد فن')),
      tempSensors: z.string().optional().default('').refine((v) => inRangeOrEmpty(v, 0, 1000), MSG.nonNegativeNumber('سنسور دما')),
      humiditySensors: z.string().optional().default('').refine((v) => inRangeOrEmpty(v, 0, 1000), MSG.nonNegativeNumber('سنسور رطوبت')),
      motorPower: z.string().optional().default('').refine((v) => inRangeOrEmpty(v, 0, 1000000), MSG.nonNegativeNumber('توان موتور')),
      extraCost: z.string().optional().default('').refine((v) => inRangeOrEmpty(v, 0, 1e15), MSG.nonNegativeNumber('هزینه جانبی')),
      notes: z.string().max(1000, MSG.maxLength(t('label_notes'), 1000)).optional().default(''),
      estCurrent: z.string().optional().default('').refine((v) => inRangeOrEmpty(v, 30, 45), MSG.range('EST فعلی', 30, 45)),
      co2Current: z.string().optional().default('').refine((v) => inRangeOrEmpty(v, 0, 5), MSG.range('CO₂ فعلی', 0, 5)),
      o2Current: z.string().optional().default('').refine((v) => inRangeOrEmpty(v, 15, 25), MSG.range('O₂ فعلی', 15, 25)),
      turningCurrent: z.string().optional().default('auto'),
    })
    .superRefine((val, ctx) => {
      const trimmed = val.name.trim().toLowerCase();
      if (!trimmed) return;
      const dup = existingDevices.find((x: any) => {
        if (editingId && x.id === editingId) return false;
        return String(x?.name || '').trim().toLowerCase() === trimmed;
      });
      if (dup) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['name'],
          message: MSG.duplicate('دستگاه', dup.name),
        });
      }
    });
}

export interface DeviceFormModalProps {
  open: boolean;
  onClose: () => void;
  initialData: F;
  devices: any[];
  birds: any[];
  onSave: (data: F) => void;
}

export default function DeviceFormModal({
  open,
  onClose,
  initialData,
  devices,
  birds,
  onSave,
}: DeviceFormModalProps) {
  const fmt = useFormat();
  const schema = useMemo<z.ZodType<F, z.ZodTypeDef, unknown>>(
    () => createDeviceFormSchema(devices, initialData.id),
    [devices, initialData.id],
  );

  const methods = useAppForm<F>({
    schema,
    defaultValues: initialData,
    liveValidateFields: ['name', 'temp', 'humidity', 'estCurrent', 'co2Current', 'o2Current', 'warranty'],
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

  const wasOpenRef = useRef(false);
  useEffect(() => {
    if (open && !wasOpenRef.current) {
      methods.reset(initialData);
    }
    wasOpenRef.current = open;
  }, [open, initialData, methods]);

  const watched = useWatch({ control });
  const warrantyForm = warrantyInfo(
    watched.purchasedAt || '',
    parseInt(toEn(watched.warranty || ''), 10) || null,
  );

  const onSubmit = handleSubmit((data) => {
    clearBusinessError();
    onSave(data);
  });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initialData.id ? 'ویرایش دستگاه' : 'افزودن دستگاه'}
      footer={
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, width: '100%' }}>
          <FormErrorSummary errors={errors} isSubmitted={isSubmitted} />
          <ModalFooter
            actions={[
              { label: t('action_save'), role: 'primary', onClick: onSubmit, disabled: isSaveDisabled(Boolean(initialData.id)) },
              { label: t('action_cancel'), role: 'secondary', onClick: onClose },
            ]}
          />
        </div>
      }
    >
      <FormSection icon="daily_log" title="هویت" divided={false}>
        <FormField
          control={control}
          name="name"
          label="نام دستگاه"
          required
          render={(field) => (
            <Input
              placeholder={t('label_name')}
              value={field.value}
              onChange={(e) => {
                clearBusinessError();
                field.onChange(e.target.value);
              }}
            />
          )}
        />
        <Grid2>
          <FormField
            control={control}
            name="mode"
            label="حالت"
            required
            render={(field) => (
              <SmartSelect
                value={field.value}
                modalTitle="حالت دستگاه"
                options={[
                  { value: 'setter', label: 'ستر', subtitle: 'دوره انکوباسیون و چرخش', icon: 'mode_setter' },
                  { value: 'hatcher', label: 'هچر', subtitle: 'دوره قفل و خروج جوجه', icon: 'mode_hatcher' },
                  { value: 'setter+hatcher', label: 'ستر + هچر', subtitle: 'ترکیبی (کل دوره)', icon: 'mode_combo' },
                ]}
                onChange={(v) => field.onChange(v as DeviceMode)}
              />
            )}
          />
          <FormField
            control={control}
            name="status"
            label={t('label_status')}
            required
            render={(field) => (
              <SmartSelect
                value={field.value}
                modalTitle="وضعیت دستگاه"
                options={[
                  { value: 'active', label: t('status_active'), icon: 'status_active' },
                  { value: 'idle', label: t('status_inactive'), icon: 'status_inactive' },
                  { value: 'maintenance', label: 'در حال تعمیر', icon: 'equip_repairing' },
                  { value: 'broken', label: 'خراب', icon: 'equip_broken' },
                ]}
                onChange={(v) => field.onChange(v as DeviceStatus)}
              />
            )}
          />
        </Grid2>
      </FormSection>

      <FormSection icon="export_report" title={t('hall_capacity')} divided={false}>
        <CapacityEditor
          birds={birds}
          capacityByBird={(Array.isArray(watched.capacityByBird) ? watched.capacityByBird : []) as DeviceCapacity[]}
          onChange={(next: any) => setValue('capacityByBird', next, { shouldDirty: true })}
        />
      </FormSection>

      <FormSection icon="gear_config" title="فنی" divided={false}>
        <Grid2>
          <FormField
            control={control}
            name="racks"
            label="تعداد راگ"
            hint="قفسه"
            render={(field) => (
              <NumField placeholder="۰" value={field.value} onChange={(e) => field.onChange(e.target.value)} unit={t('unit_pcs')} min={0} />
            )}
          />
          <FormField
            control={control}
            name="trays"
            label="تعداد سبد"
            hint="Tray"
            render={(field) => (
              <NumField placeholder="۰" value={field.value} onChange={(e) => field.onChange(e.target.value)} unit={t('unit_pcs')} min={0} />
            )}
          />
        </Grid2>
        <Grid2>
          <FormField
            control={control}
            name="fans"
            label="تعداد فن"
            render={(field) => (
              <NumField placeholder="۰" value={field.value} onChange={(e) => field.onChange(e.target.value)} unit={t('unit_pcs')} min={0} />
            )}
          />
          <FormField
            control={control}
            name="motorPower"
            label="توان موتور"
            render={(field) => (
              <NumField placeholder="۰" value={field.value} onChange={(e) => field.onChange(e.target.value)} unit="W" min={0} />
            )}
          />
        </Grid2>
        <Grid2>
          <FormField
            control={control}
            name="tempSensors"
            label="سنسور دما"
            render={(field) => (
              <NumField placeholder="۰" value={field.value} onChange={(e) => field.onChange(e.target.value)} unit={t('unit_pcs')} min={0} />
            )}
          />
          <FormField
            control={control}
            name="humiditySensors"
            label="سنسور رطوبت"
            render={(field) => (
              <NumField placeholder="۰" value={field.value} onChange={(e) => field.onChange(e.target.value)} unit={t('unit_pcs')} min={0} />
            )}
          />
        </Grid2>
      </FormSection>

      <FormSection icon="climate" title="پایش" divided={false}>
        <Grid2>
          <FormField
            control={control}
            name="estCurrent"
            label="EST فعلی"
            hint="دمای پوسته تخم"
            render={(field) => (
              <NumField placeholder="۰" value={field.value} onChange={(e) => field.onChange(e.target.value)} unit="°C" min={30} max={45} />
            )}
          />
          <FormField
            control={control}
            name="co2Current"
            label="CO₂ فعلی"
            render={(field) => (
              <NumField placeholder="۰" value={field.value} onChange={(e) => field.onChange(e.target.value)} unit="٪" min={0} max={5} />
            )}
          />
        </Grid2>
        <Grid2>
          <FormField
            control={control}
            name="o2Current"
            label="O₂ فعلی"
            render={(field) => (
              <NumField placeholder="۰" value={field.value} onChange={(e) => field.onChange(e.target.value)} unit="٪" min={15} max={25} />
            )}
          />
          <FormField
            control={control}
            name="temp"
            label="دما محیط"
            intelPath="inc.temperature"
            render={(field) => (
              <NumField placeholder="۰" value={field.value} onChange={(e) => field.onChange(e.target.value)} unit="°C" min={30} max={45} />
            )}
          />
        </Grid2>
        <Grid2>
          <FormField
            control={control}
            name="turningCurrent"
            label="وضعیت چرخش"
            render={(field) => (
              <SmartSelect
                value={field.value}
                modalTitle="وضعیت چرخش"
                options={[
                  { value: 'auto', label: 'خودکار', icon: 'turn_auto' },
                  { value: 'on', label: 'روشن', icon: 'turn_on' },
                  { value: 'off', label: 'قطع', icon: 'turn_off' },
                ]}
                onChange={(v) => field.onChange(v)}
              />
            )}
          />
          <FormField
            control={control}
            name="humidity"
            label="رطوبت فعلی"
            render={(field) => (
              <NumField placeholder="۰" value={field.value} onChange={(e) => field.onChange(e.target.value)} unit="٪" min={30} max={90} />
            )}
          />
        </Grid2>
      </FormSection>

      <FormSection icon="cash" title="مالی" divided={false}>
        <Grid2>
          <FormField
            control={control}
            name="price"
            label="قیمت خرید"
            render={(field) => (
              <MoneyField placeholder="۰" value={field.value} onChange={(e) => field.onChange(e.target.value)} />
            )}
          />
          <FormField
            control={control}
            name="purchasedAt"
            label={t('flock_purchase_date')}
            render={(field) => (
              <DatePicker value={field.value} onChange={(v) => field.onChange(v)} autoToday />
            )}
          />
        </Grid2>
        <Grid2>
          <FormField
            control={control}
            name="warranty"
            label="گارانتی (ماه)"
            render={(field) => (
              <NumField placeholder="۰" value={field.value} onChange={(e) => field.onChange(e.target.value)} unit={t('label_month')} min={0} max={120} />
            )}
          />
          <FormField
            control={control}
            name="extraCost"
            label="هزینه جانبی"
            hint="نصب، حمل"
            render={(field) => (
              <MoneyField placeholder="۰" value={field.value} onChange={(e) => field.onChange(e.target.value)} />
            )}
          />
        </Grid2>
        {warrantyForm && (
          <div style={{ padding: 'var(--pad-normal)', background: warrantyForm.expired ? 'var(--danger-soft)' : 'var(--accent-soft)', border: '1px solid ' + (warrantyForm.expired ? 'var(--danger)' : 'var(--accent-border)'), borderRadius: 'var(--r-md)', fontSize: 'var(--fs-sm)', color: warrantyForm.expired ? 'var(--danger)' : 'var(--accent)', fontWeight: 700, textAlign: 'center' }}>
            {warrantyForm.expired ? (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <OptionIcon icon="alert_important" size={UI_TOKENS.icon.inlineHint} moduleId="inc" /> اتمام گارانتی شده —
              </span>
            ) : (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <OptionIcon icon="equip_healthy" size={UI_TOKENS.icon.inlineHint} moduleId="inc" /> گارانتی تا —
              </span>
            )}{' '}
            {fmt.date(warrantyForm.end)}
          </div>
        )}
      </FormSection>

      <FormSection icon="daily_log" title={t('label_notes')} divided={false}>
        <FormField
          control={control}
          name="notes"
          label={t('label_notes')}
          render={(field) => (
            <Input placeholder={t('label_description')} value={field.value} onChange={(e) => field.onChange(e.target.value)} />
          )}
        />
      </FormSection>
    </Modal>
  );
}
