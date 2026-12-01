import { t } from '../../shr/domain/dictionary';
import { create } from 'zustand';

export type DialogType = 'alert' | 'success' | 'error' | 'confirm' | 'danger' | 'info';

export interface DialogConfig {
  type: DialogType;
  title: string;
  message?: string;
  confirmText?: string;
  cancelText?: string;
  onConfirm?: (inputValue?: string) => void;
  onCancel?: () => void;
  /** اگه تنظیم شه، input وسط دیالوگ نشون داده می‌شه */
  input?: {
    label?: string;
    placeholder?: string;
    defaultValue?: string;
    required?: boolean;
    multiline?: boolean;
    rows?: number;
  };
}

interface DialogState {
  open: boolean;
  config: DialogConfig | null;
  show: (cfg: DialogConfig) => void;
  close: () => void;
}

export const useDialog = create<DialogState>((set) => ({
  open: false,
  config: null,
  show: (cfg) => set({ open: true, config: cfg }),
  close: () => set({ open: false })
}));

/* ============ توابع کمکی ============ */

export function showAlert(message: string, title = '') {
  useDialog.getState().show({ type: 'alert', title, message, confirmText: t('action_confirm') });
}

export function showSuccess(message: string, title = 'انجام شد') {
  useDialog.getState().show({ type: 'success', title, message, confirmText: 'عالی' });
}

export function showError(message: string, title = 'خطا') {
  useDialog.getState().show({ type: 'error', title, message, confirmText: 'متوجه شدم' });
}

export function showInfo(message: string, title = 'اطلاع') {
  useDialog.getState().show({ type: 'info', title, message, confirmText: 'باشه' });
}

export function showConfirm(
  title: string,
  message: string,
  onConfirm: () => void,
  options?: { danger?: boolean; confirmText?: string; cancelText?: string }
) {
  useDialog.getState().show({
    type: options?.danger ? 'danger' : 'confirm',
    title,
    message,
    confirmText: options?.confirmText || (options?.danger ? 'حذف کن' : t('action_confirm')),
    cancelText: options?.cancelText || t('action_cancel'),
    onConfirm
  });
}


/** نسخه‌ی Promise از prompt — برای گرفتن ورودی متنی وسط صفحه */
export function showPromptAsync(
  title: string,
  message: string,
  options: {
    label?: string;
    placeholder?: string;
    defaultValue?: string;
    required?: boolean;
    multiline?: boolean;
    rows?: number;
    danger?: boolean;
    confirmText?: string;
    cancelText?: string;
  } = {}
): Promise<string | null> {
  return new Promise((resolve) => {
    useDialog.getState().show({
      type: options.danger ? 'danger' : 'confirm',
      title,
      message,
      confirmText: options.confirmText || (options.danger ? 'حذف کن' : t('action_confirm')),
      cancelText: options.cancelText || t('action_cancel'),
      input: {
        label: options.label,
        placeholder: options.placeholder,
        defaultValue: options.defaultValue,
        required: options.required,
        multiline: options.multiline,
        rows: options.rows,
      },
      onConfirm: (val) => resolve(val ?? ''),
      onCancel: () => resolve(null),
    });
  });
}

/** نسخه‌ی Promise از showConfirm — برای async/await */
export function showConfirmAsync(
  title: string,
  message: string,
  options?: { danger?: boolean; confirmText?: string; cancelText?: string }
): Promise<boolean> {
  return new Promise((resolve) => {
    useDialog.getState().show({
      type: options?.danger ? 'danger' : 'confirm',
      title,
      message,
      confirmText: options?.confirmText || (options?.danger ? 'حذف کن' : t('action_confirm')),
      cancelText: options?.cancelText || t('action_cancel'),
      onConfirm: () => resolve(true),
      onCancel: () => resolve(false)
    });
  });
}
