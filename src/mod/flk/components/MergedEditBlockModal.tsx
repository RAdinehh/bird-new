import { ModalFooter } from '../../../shr/components/ui/ModalFooter';
import { t } from '../../../shr/domain/dictionary';
import { OptionIcon } from '../../../shr/components/OptionIcon';
/**
 * MergedEditBlockModal — راهنمای ویرایش گله ادغام‌شده
 * طبق استاندارد SAP: «راهنمایی به جای مسدود کردن»
 */
import { Modal } from '../../../shr/components/ui';
import { UI_TOKENS } from '../../../shr/ui/uiTokens';

interface Props {
  open: boolean;
  onClose: () => void;
  onUnmerge: () => void;
  flockName: string;
}

export default function MergedEditBlockModal({ open, onClose, onUnmerge, flockName }: Props) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="گله ادغام‌شده"
      size="sm"
      center
      footer={
        <ModalFooter
          actions={[
            { label: 'بازگردانی گله', role: 'primary', onClick: () => { onClose(); onUnmerge(); } },
            { label: 'انصراف', role: 'secondary', onClick: onClose },
          ]}
        />
      }
    >
      <div style={{ padding: 'var(--pad-normal)', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: 16 }}>
        <OptionIcon icon="alert_important" size={UI_TOKENS.icon.galleryCard} moduleId="flk" />
        <div style={{ fontSize: 'var(--fs-sm)', lineHeight: 1.8, color: 'var(--text)' }}>
          {t('flock')} <b>«{flockName}»</b> از ادغام چند گله دیگر ساخته شده است و داده‌های آن با گله اصلی یکی شده است.
          <br /><br />
          برای ویرایش، ابتدا باید گله‌هایی که در آن ادغام شده‌اند را از این گله جدا (بازگردانی) کنید.
        </div>
      </div>
    </Modal>
  );
}
