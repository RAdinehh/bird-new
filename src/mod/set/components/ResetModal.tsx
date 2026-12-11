import { ModalFooter } from '../../../shr/components/ui/ModalFooter';
import { t } from '../../../shr/domain/dictionary';
import { OptionIcon } from '../../../shr/components/OptionIcon';
/**
 * ResetModal — مودال پاک کردن همه داده‌ها
 */
import { Modal } from '../../../shr/components/ui';
import { UI_TOKENS } from '../../../shr/ui/uiTokens';

interface Props {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export default function ResetModal({ open, onClose, onConfirm }: Props) {
  return (
    <>
      <Modal
        open={open}
        onClose={() => onClose()}
        title="پاک کردن همه‌ی داده‌ها"
        footer={
          <ModalFooter
            actions={[
              { label: 'بله، پاک کن', role: 'danger', onClick: onConfirm },
              { label: t('action_cancel'), role: 'secondary', onClick: () => onClose() },
            ]}
          />
        }
      >
        <div style={{ textAlign: 'center', fontSize: 'var(--fs-md)', lineHeight: 1.9 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><OptionIcon icon="alert_important" size={UI_TOKENS.icon.inlineHint} moduleId="set" /> تمام گله‌ها،</span> سالن‌ها، معاملات، مخاطبین و تنظیمات پاک می‌شوند.
          <br />
          <span style={{ color: 'var(--danger)', fontSize: 'var(--fs-sm)', fontWeight: 700 }}>
            این عمل قابل بازگشت نیست.
          </span>
        </div>
      </Modal>
    </>
  );
}
