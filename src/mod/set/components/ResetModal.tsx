import { t } from '../../../shr/domain/dictionary';
import { OptionIcon } from '../../../shr/components/OptionIcon';
/**
 * ResetModal — مودال پاک کردن همه داده‌ها
 */
import { Btn, BtnRow, Modal } from '../../../shr/components/ui';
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
          <BtnRow>
            <Btn variant="danger" onClick={onConfirm}>بله، پاک کن</Btn>
            <Btn onClick={() => onClose()}>{t('action_cancel')}</Btn>
          </BtnRow>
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
