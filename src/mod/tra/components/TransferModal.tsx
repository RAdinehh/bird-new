import { ModalFooter } from '../../../shr/components/ui/ModalFooter';
import { t } from '../../../shr/domain/dictionary';
/**
 * TransferModal — تغییر وضعیت workflow فاکتور
 */
import { Field, Modal, Textarea } from '../../../shr/components/ui';
import DatePicker from '../../../shr/components/DatePicker';
import { WORKFLOW_LABEL, type WorkflowStatus } from '../store';

export interface TransferModalProps {
  transferModal: { id: string; to: WorkflowStatus } | null;
  transferNote: string;
  transferDate: string;
  setTransferNote: (v: string) => void;
  setTransferDate: (v: string) => void;
  dateError?: string;
  onClose: () => void;
  onConfirm: () => void;
}

export default function TransferModal(props: TransferModalProps) {
  const { transferModal, transferNote, transferDate, setTransferNote, setTransferDate, dateError, onClose, onConfirm } = props;

  return (
    <Modal
      open={!!transferModal}
      onClose={onClose}
      title={transferModal ? `تغییر به ${WORKFLOW_LABEL[transferModal.to]}` : ''}
      footer={
        <ModalFooter
          actions={[
            { label: t('action_confirm'), role: 'primary', onClick: onConfirm },
            { label: t('action_cancel'), role: 'secondary', onClick: onClose },
          ]}
        />
      }
    >
      {transferModal && (
        <>
          <Field label={t('label_date')} error={dateError}><DatePicker value={transferDate} onChange={v => setTransferDate(v)} autoToday /></Field>
          {(transferModal.to === 'received' || transferModal.to === 'paid') && (
            <Field label={t('label_notes')}>
              <Textarea placeholder={t('label_description')} value={transferNote} onChange={e => setTransferNote(e.target.value)} />
            </Field>
          )}
        </>
      )}
    </Modal>
  );
}
