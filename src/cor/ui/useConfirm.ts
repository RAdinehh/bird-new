import { t } from '../../shr/domain/dictionary';
import { showConfirmAsync } from '../store/dialog';

export function useConfirm() {
  const confirmDelete = async (what: string = 'این مورد'): Promise<boolean> => {
    return await showConfirmAsync(t('action_confirm_delete'), what + ' حذف شود؟', { danger: true });
  };
  return { confirmDelete };
}
