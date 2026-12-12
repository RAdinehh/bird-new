/**
 * MaintenanceModal.tsx — ثبت رکورد تعمیر برای دستگاه
 */
import { useEffect, useMemo, useRef } from 'react';
import { z } from 'zod';
import { ModalFooter } from '../../../shr/components/ui/ModalFooter';
import { FormSection } from '../../../shr/components/ui/FormSection';
import { Grid2, Input, Modal, MoneyField, Textarea } from '../../../shr/components/ui';
import { useAppForm } from '../../../shr/components/form/useAppForm';
import { FormField } from '../../../shr/components/form/FormField';
import { FormErrorSummary } from '../../../shr/components/form/FormErrorSummary';
import { MSG } from '../../../shr/validation/errorMessages';
import { t } from '../../../shr/domain/dictionary';
import DatePicker from '../../../shr/components/DatePicker';

export interface MaintForm {
  date: string;
  type: string;
  cost: string;
  description: string;
}

function createMaintenanceSchema() {
  return z.object({
    date: z.string().trim().min(1, MSG.required(t('label_date'))),
    type: z.string().trim().min(1, MSG.required('نوع تعمیر')).max(120, MSG.maxLength('نوع تعمیر', 120)),
    cost: z.string().optional().default(''),
    description: z.string().max(600, MSG.maxLength(t('label_description'), 600)).optional().default(''),
  });
}

export interface MaintenanceModalProps {
  open: boolean;
  initialData: MaintForm;
  onSave: (data: MaintForm) => void;
  onClose: () => void;
}

export default function MaintenanceModal({ open, initialData, onSave, onClose }: MaintenanceModalProps) {
  const schema = useMemo(() => createMaintenanceSchema(), []);
  const methods = useAppForm<MaintForm>({
    schema,
    defaultValues: initialData,
    liveValidateFields: ['date', 'type'],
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
    onSave(data);
  });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="ثبت تعمیر"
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
      <FormSection icon="gear_config" title="تعمیر" divided={false}>
        <Grid2>
          <FormField
            control={control}
            name="date"
            label={t('label_date')}
            required
            render={(field) => (
              <DatePicker value={field.value} onChange={(v) => field.onChange(v)} autoToday />
            )}
          />
          <FormField
            control={control}
            name="type"
            label="نوع تعمیر"
            required
            render={(field) => (
              <Input
                placeholder="شرح"
                value={field.value}
                onChange={(e) => field.onChange(e.target.value)}
              />
            )}
          />
        </Grid2>
        <Grid2>
          <FormField
            control={control}
            name="cost"
            label="هزینه"
            render={(field) => (
              <MoneyField placeholder="۰" value={field.value} onChange={(e) => field.onChange(e.target.value)} />
            )}
          />
          <FormField
            control={control}
            name="description"
            label={t('label_description')}
            render={(field) => (
              <Textarea
                rows={2}
                placeholder={t('label_description')}
                value={field.value}
                onChange={(e) => field.onChange(e.target.value)}
              />
            )}
          />
        </Grid2>
      </FormSection>
    </Modal>
  );
}
