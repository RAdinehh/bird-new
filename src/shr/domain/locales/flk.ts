import type { DictionaryEntry } from '../dictionary';

export const FLK_LOCALE = {
  flock: { label: 'گله', icon: 'flock', aliases: ['گله‌ها'] },
  flocks_group: { label: 'گروه‌های گله', icon: 'flocks_group' },
  bird: { label: 'پرنده', icon: 'bird', aliases: ['پرندگان', 'طیور'] },
  chicken: { label: 'مرغ', icon: 'chicken' },
  chick: { label: 'جوجه یک‌روزه', icon: 'chick', aliases: ['جوجه', 'جوجه‌ها', 'جوجه گوشتی'] },
  adult_bird: { label: 'پرنده بالغ', icon: 'adult_bird', aliases: ['نیمچه', 'مرغ بالغ'] },
  old_rooster: { label: 'خروس', icon: 'old_rooster', aliases: ['خروس گله'] },
  farm_broiler: { label: 'گوشتی', icon: 'farm_broiler', aliases: ['مرغ گوشتی', 'پرورش گوشتی'] },
  farm_layer: { label: 'تخم‌گذار', icon: 'farm_layer', aliases: ['مرغ تخم‌گذار', 'پرورش تخم‌گذار'] },
  farm_breeder: { label: 'مادر', icon: 'farm_breeder', aliases: ['گله مادر', 'مرغ مادر'] },
  farm_mixed: { label: 'ترکیبی', icon: 'farm_mixed', aliases: ['دومنظوره'] },
  growth_stages: { label: 'مراحل رشد و سن', icon: 'stats' },
  mortality: { label: 'تلفات', icon: 'mortality', aliases: ['مرگ‌ومیر'] },
  sex_female: { label: 'ماده', icon: 'sex_female' , aliases: ['زن'] },
  sex_male: { label: 'نر', icon: 'sex_male' , aliases: ['مرد'] },
  flock_hatch_date: { label: 'تاریخ هچ', icon: 'hatch' },
  flock_purchase_date: { label: 'تاریخ خرید', icon: 'date' },
  flock_shipping_cost: { label: 'هزینه حمل', icon: 'transport' },
  flock_source: { label: 'گله مبدأ', icon: 'flock' },
  } as const satisfies Record<string, DictionaryEntry>;
