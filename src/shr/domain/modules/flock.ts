import type { DictionaryEntry } from '../dictionary';

export const FLOCK_DICTIONARY = {
  flock: { label: 'گله', icon: 'flock', aliases: ['گله‌ها'] },
  flocks_group: { label: 'گروه‌های گله', icon: 'flocks_group' },
  bird: { label: 'پرنده', icon: 'bird', aliases: ['پرندگان', 'طیور'] },
  chicken: { label: 'مرغ', icon: 'chicken' },
  chick: { label: 'جوجه یک‌روزه', icon: 'chick', aliases: ['جوجه', 'جوجه‌ها', 'جوجه گوشتی'] },
  adult_bird: { label: 'پرنده بالغ', icon: 'adult_bird', aliases: ['نیمچه', 'مرغ بالغ'] },
  old_rooster: { label: 'خروس', icon: 'old_rooster', aliases: ['خروس گله'] },
  breed: { label: 'نژاد', icon: 'breed', aliases: ['نژادها'] },
  farm_broiler: { label: 'گوشتی', icon: 'farm_broiler', aliases: ['مرغ گوشتی', 'پرورش گوشتی'] },
  farm_layer: { label: 'تخم‌گذار', icon: 'farm_layer', aliases: ['مرغ تخم‌گذار', 'پرورش تخم‌گذار'] },
  farm_breeder: { label: 'مادر', icon: 'farm_breeder', aliases: ['گله مادر', 'مرغ مادر'] },
  farm_mixed: { label: 'ترکیبی', icon: 'farm_mixed', aliases: ['دومنظوره'] },
  growth_stages: { label: 'مراحل رشد و سن', icon: 'stats' },
  hatch: { label: 'هچ', icon: 'hatch', aliases: ['هچری', 'جوجه‌کشی', 'تبدیل به جوجه'] },
  incubator: { label: 'دستگاه جوجه‌کشی', icon: 'incubator', aliases: ['انکوباتور', 'ستر', 'هچر'] },
  candling: { label: 'نطفه‌سنجی', icon: 'candling', aliases: ['کندلینگ'] },
} as const satisfies Record<string, DictionaryEntry>;
