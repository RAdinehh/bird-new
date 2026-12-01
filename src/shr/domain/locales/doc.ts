import type { DictionaryEntry } from '../dictionary';

export const DOC_LOCALE = {
  document_file: { label: 'سند / فایل', icon: 'export_doc', aliases: ['مدارک'] },
  } as const satisfies Record<string, DictionaryEntry>;
