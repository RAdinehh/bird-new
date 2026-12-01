import type { DictionaryEntry } from '../dictionary';

export const CTC_LOCALE = {
  contact_user: { label: 'شخص / طرف حساب', icon: 'contact_user', aliases: ['مشتری', 'تأمین‌کننده', 'افراد'] },
  } as const satisfies Record<string, DictionaryEntry>;
