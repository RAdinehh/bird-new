import type { DictionaryEntry } from '../dictionary';

export const CTC_LOCALE = {
  contact_user: { label: 'شخص / طرف حساب', icon: 'contact_user', aliases: ['مشتری', 'تأمین‌کننده', 'افراد'] },
  role_owner: { label: 'مالک', icon: 'user_account' },
  role_manager: { label: 'مدیر', icon: 'manager' },
  role_worker: { label: 'کارگر', icon: 'worker_helmet' },
  pay_monthly: { label: 'ماهانه', icon: 'cal_30' },
  pay_daily: { label: 'روزانه', icon: 'cal_1' },
  } as const satisfies Record<string, DictionaryEntry>;
