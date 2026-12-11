import { ModalFooter } from '../../../shr/components/ui/ModalFooter';
import { FormSection } from '../../../shr/components/ui/FormSection';
import { t } from '../../../shr/domain/dictionary';
/**
 * MaintenanceModal.tsx — ثبت رکورد تعمیر برای دستگاه
 */
import { Field, Input, Modal, MoneyField, Textarea, ErrorBox } from '../../../shr/components/ui';
import DatePicker from '../../../shr/components/DatePicker';

export interface MaintForm {
  date: string;
  type: string;
  cost: string;
  description: string;
}

export interface MaintenanceModalProps {
  open: boolean;
  form: MaintForm;
  setForm: (f: MaintForm) => void;
  onSave: () => void;
  onClose: () => void;
  err?: string;
}

export default function MaintenanceModal(props: MaintenanceModalProps) {
  const { open, form, setForm, onSave, onClose, err } = props;
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="ثبت تعمیر"
      footer={
        <ModalFooter
          actions={[
            { label: t('action_save'), role: 'primary', onClick: onSave },
            { label: t('action_cancel'), role: 'secondary', onClick: onClose },
          ]}
        />
      }
    >
      {err && <ErrorBox>{err}</ErrorBox>}
      <FormSection icon="gear_config" title="تعمیر" divided={false}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
        <Field label={t('label_date')} required>
          <DatePicker value={form.date} onChange={v => setForm({ ...form, date: v })} autoToday />
        </Field>
        <Field label="نوع تعمیر" required>
          <Input
            placeholder="شرح"
            value={form.type}
            onChange={e => setForm({ ...form, type: e.target.value })}
          />
        </Field>
        <Field label="هزینه">
          <MoneyField
            placeholder="۰"
            value={form.cost}
            onChange={e => setForm({ ...form, cost: e.target.value })}
          />
        </Field>
        <Field label={t('label_description')}>
          <Textarea
            placeholder={t('label_description')}
            value={form.description}
            onChange={e => setForm({ ...form, description: e.target.value })}
          />
        </Field>
      </div>
      </FormSection>
    </Modal>
  );
}
