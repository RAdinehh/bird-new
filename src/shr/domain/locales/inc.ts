import type { DictionaryEntry } from '../dictionary';

export const INC_LOCALE = {
  hatch: { label: 'هچ', icon: 'hatch', aliases: ['هچری', 'جوجه‌کشی', 'تبدیل به جوجه'] },
  incubator: { label: 'دستگاه جوجه‌کشی', icon: 'incubator', aliases: ['انکوباتور', 'ستر', 'هچر'] },
  candling: { label: 'نطفه‌سنجی', icon: 'candling', aliases: ['کندلینگ'] },
  } as const satisfies Record<string, DictionaryEntry>;
