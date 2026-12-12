/**
 * DiscardFormModal — فرم ثبت دور ریخت تخم
 */
import { useEffect, useMemo, useRef } from 'react';
import { z } from 'zod';
import { ModalFooter } from '../../../shr/components/ui/ModalFooter';
import { FormSection } from '../../../shr/components/ui/FormSection';
import { Grid2, Modal, NumField, Textarea } from '../../../shr/components/ui';
import { useAppForm } from '../../../shr/components/form/useAppForm';
import { FormField } from '../../../shr/components/form/FormField';
import { FormErrorSummary } from '../../../shr/components/form/FormErrorSummary';
import { MSG } from '../../../shr/validation/errorMessages';
import { t } from '../../../shr/domain/dictionary';
import { toEn } from '../../../shr/utils/fa';
import DatePicker from '../../../shr/components/DatePicker';
import SmartSelect from '../../../shr/components/SmartSelect';
import type { EggDiscardType, EggDiscardReason } from '../store';

export interface DiscardFormData {
  date: string;
  type: EggDiscardType;
  count: string;
  reason: EggDiscardReason;
  notes: string;
}

const TYPE_LABELS: Record<EggDiscardType, string> = {
  broken: 'شکسته',
  soft: 'نرم',
  dirty: 'کثیف',
};

const REASON_LABELS: Record<EggDiscardReason, string> = {
  rotten: 'فاسد شده',
  broken_handling: 'شکستن در جابجایی',
  expired: 'تاریخ گذشته',
  contaminated: 'آلوده',
  other: t('label_other'),
};

function createDiscardSchema() {
  return z.object({
    date: z.string().trim().min(1, MSG.select(t('label_date'))),
    type: z.enum(['broken', 'soft', 'dirty']),
    count: z
      .string()
      .refine((v) => {
        const n = parseInt(toEn(v || ''), 10);
        return !Number.isNaN(n) && n > 0;
      }, MSG.positiveNumber(t('unit_count'))),
    reason: z.enum(['rotten', 'broken_handling', 'expired', 'contaminated', 'other']),
    notes: z.string().max(500, MSG.maxLength(t('label_notes'), 500)).default(''),
  });
}

interface Props {
  open: boolean;
  onClose: () => void;
  initialData: DiscardFormData;
  onSave: (data: DiscardFormData) => string | void;
}

export default function DiscardFormModal({ open, onClose, initialData, onSave }: Props) {
  const schema = useMemo(() => createDiscardSchema(), []);

  const methods = useAppForm<DiscardFormData>({
    schema,
    defaultValues: initialData,
    liveValidateFields: ['count', 'date'],
  });

  const {
    control,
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

  const onSubmit = handleSubmit((data) => {
    clearBusinessError();
    const businessErr = onSave(data);
    if (businessErr) {
      setBusinessError(businessErr);
    }
  });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="ثبت دور ریخت تخم"
      footer={
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, width: '100%' }}>
          <FormErrorSummary errors={errors} isSubmitted={isSubmitted} />
          <ModalFooter
            actions={[
              { label: t('action_save'), role: 'primary', onClick: onSubmit, disabled: isSaveDisabled(false) },
              { label: t('action_cancel'), role: 'secondary', onClick: onClose },
            ]}
          />
        </div>
      }
    >
      <FormSection icon="egg" title="دورریخت" divided={false}>
        <Grid2>
          <FormField
            control={control}
            name="date"
            label={t('label_date')}
            required
            render={(field) => (
              <DatePicker
                value={field.value}
                onChange={(v) => {
                  clearBusinessError();
                  field.onChange(v);
                }}
                autoToday
              />
            )}
          />
          <FormField
            control={control}
            name="type"
            label={t('label_type')}
            required
            render={(field) => (
              <SmartSelect
                value={field.value}
                modalTitle="نوع تخم"
                options={[
                  { value: 'broken', label: TYPE_LABELS.broken, icon: 'broken_egg' },
                  { value: 'soft', label: TYPE_LABELS.soft, icon: 'soft_egg' },
                  { value: 'dirty', label: TYPE_LABELS.dirty, icon: 'dirty_egg' },
                ]}
                onChange={(v) => field.onChange(v as EggDiscardType)}
              />
            )}
          />
        </Grid2>

        <Grid2>
          <FormField
            control={control}
            name="count"
            label={t('unit_count')}
            required
            render={(field) => (
              <NumField
                placeholder="۰"
                value={field.value}
                onChange={(e) => {
                  clearBusinessError();
                  field.onChange(e.target.value);
                }}
                unit={t('unit_pcs')}
                min={0}
                integer
              />
            )}
          />
          <FormField
            control={control}
            name="reason"
            label="دلیل"
            required
            render={(field) => (
              <SmartSelect
                value={field.value}
                modalTitle="دلیل دور ریخت"
                options={[
                  { value: 'rotten', label: REASON_LABELS.rotten, icon: 'rotten_egg' },
                  { value: 'broken_handling', label: REASON_LABELS.broken_handling, icon: 'broken_egg' },
                  { value: 'expired', label: REASON_LABELS.expired, icon: 'expired' },
                  { value: 'contaminated', label: REASON_LABELS.contaminated, icon: 'cause_disease' },
                  { value: 'other', label: REASON_LABELS.other, icon: 'other' },
                ]}
                onChange={(v) => field.onChange(v as EggDiscardReason)}
              />
            )}
          />
        </Grid2>
      </FormSection>

      <FormField
        control={control}
        name="notes"
        label={t('label_notes')}
        render={(field) => (
          <Textarea
            rows={2}
            placeholder={t('label_description')}
            value={field.value}
            onChange={(e) => field.onChange(e.target.value)}
          />
        )}
      />
    </Modal>
  );
}
