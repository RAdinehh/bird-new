import { SummaryCard, SummaryRow } from '../../../shr/components/ui/SummaryCard';
import { ModalFooter } from '../../../shr/components/ui/ModalFooter';
import { t } from '../../../shr/domain/dictionary';
/**
 * DeferModal — تعویق سرسید (فاکتور/معامله)
 * استاندارد: Zod + useFormErrors (الگوی Reward Early, Punish Late)
 */
import { useMemo } from 'react';
import { Field, Input, Modal } from '../../../shr/components/ui';
import DatePicker from '../../../shr/components/DatePicker';
import { useValidation } from '../../../shr/validation/useValidation';
import { getDeferSchema } from '../../../shr/validation/rules/tra';
import { useFormErrors } from '../../../shr/hooks/useFormErrors';

interface Props {
  deferModal: any;
  onClose: () => void;
  deferDate: string;
  setDeferDate: (v: string) => void;
  deferReason: string;
  setDeferReason: (v: string) => void;
  onConfirm: () => void;
}

export default function DeferModal({ deferModal, onClose, deferDate, setDeferDate, deferReason, setDeferReason, onConfirm }: Props) {
  const schema = useMemo(() => getDeferSchema(deferModal?.oldDate || ''), [deferModal?.oldDate]);
  const { errors: vErrors } = useValidation(schema, { deferDate, deferReason });
  const { showError, markTouched, attemptSave } = useFormErrors(vErrors);

  const handleConfirm = () => {
    attemptSave();
    if (Object.keys(vErrors).length > 0) return;
    onConfirm();
  };

  return (
    <Modal
      open={!!deferModal}
      onClose={() => onClose()}
      title="تعویق سرسید"
      footer={
        <ModalFooter
          actions={[
            { label: t('action_confirm'), role: 'primary', onClick: handleConfirm },
            { label: t('action_cancel'), role: 'secondary', onClick: () => onClose() },
          ]}
        />
      }
    >
      {deferModal ? (
        <>
          <SummaryCard tone="neutral">
            <SummaryRow label="سرسید فعلی" value={deferModal.oldDate || '—'} />
          </SummaryCard>
          
          <Field 
            label="سرسید جدید" 
            required 
            error={showError('deferDate')} 
            onTouch={() => markTouched('deferDate')}
          >
            <DatePicker 
              value={deferDate} 
              onChange={v => setDeferDate(v)} 
              min={deferModal.oldDate} 
              autoToday 
            />
          </Field>
          
          <Field 
            label="دلیل تعویق" required 
            error={showError('deferReason')} 
            onTouch={() => markTouched('deferReason')}
          >
            <Input 
              placeholder={t('label_reason')} 
              value={deferReason} 
              onChange={e => setDeferReason(e.target.value)} 
            />
          </Field>
        </>
      ) : null}
    </Modal>
  );
}
