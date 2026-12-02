import type { AppIconKey } from './AppIcons';
export type ConceptId =
  | 'flock'
  | 'egg'
  | 'feed'
  | 'hatchery'
  | 'bird_breed'
  | 'broiler'
  | 'breeder'
  | 'mixed'
  | 'hall'
  | 'water'
  | 'mortality'
  | 'weight'
  | 'temperature'
  | 'humidity'
  | 'equipment'
  | 'medication'
  | 'vaccine'
  | 'invoice'
  | 'payment'
  | 'customer'
  | 'zone'
  | 'owner'
  | 'manager'
  | 'worker'
  | 'security';

export interface ConceptDefinition {
  id: ConceptId;
  weight: number;
  fa: readonly string[];
  en: readonly string[];
  icon: AppIconKey;
  emoji: string;
}

export const CONCEPT_REGISTRY: Record<ConceptId, ConceptDefinition> = {
  flock: {
    id: 'flock',
    weight: 70,
    fa: ['گله', 'گله پرنده', 'دسته پرنده', 'پرنده', 'موجودی گله'],
    en: ['flock', 'flocks', 'bird', 'birds'],
    icon: 'flock',
    emoji: '🐔',
  },
  egg: {
    id: 'egg',
    weight: 75,
    fa: ['تخم', 'تخم مرغ', 'تخم نطفه دار', 'نطفه', 'تولید تخم', 'تخم گذار', 'تخم‌گذار'],
    en: ['egg', 'eggs', 'layer', 'fertile egg'],
    icon: 'egg',
    emoji: '🥚',
  },
  feed: {
    id: 'feed',
    weight: 80,
    fa: ['دان', 'جیره', 'خوراک', 'دانخوری', 'دان خوری', 'ذرت', 'سویا', 'کنجاله', 'گندم', 'کنسانتره'],
    en: ['feed', 'ration', 'corn', 'soy', 'wheat', 'meal'],
    icon: 'feed',
    emoji: '🌾',
  },
  hatchery: {
    id: 'hatchery',
    weight: 85,
    fa: ['جوجه کشی', 'جوجه کش', 'هچ', 'هچر', 'ستر', 'دستگاه جوجه کشی', 'کندلینگ'],
    en: ['hatchery', 'hatch', 'incubator', 'candling'],
    icon: 'hatch',
    emoji: '🐣',
  },
  bird_breed: {
    id: 'bird_breed',
    weight: 75,
    fa: ['نژاد', 'نژاد پرنده', 'سویه', 'گونه'],
    en: ['breed', 'strain', 'species'],
    icon: 'breed',
    emoji: '🐔',
  },
  broiler: {
    id: 'broiler',
    weight: 82,
    fa: ['گوشتی', 'مرغ گوشتی', 'پرورش گوشتی', 'جوجه گوشتی'],
    en: ['broiler', 'broilers'],
    icon: 'farm_broiler',
    emoji: '🥩',
  },
  breeder: {
    id: 'breeder',
    weight: 82,
    fa: ['مادر', 'گله مادر', 'مرغ مادر'],
    en: ['breeder', 'breeders'],
    icon: 'farm_breeder',
    emoji: '🐓',
  },
  mixed: {
    id: 'mixed',
    weight: 65,
    fa: ['مخلوط', 'ترکیبی'],
    en: ['mixed'],
    icon: 'farm_mixed',
    emoji: '🔀',
  },
  hall: {
    id: 'hall',
    weight: 60,
    fa: ['سالن', 'مرغداری', 'اطلاعات مرغداری', 'پروانه', 'مزرعه', 'انبار'],
    en: ['hall', 'farm', 'barn', 'house', 'warehouse'],
    icon: 'hall',
    emoji: '🏠',
  },
  water: {
    id: 'water',
    weight: 75,
    fa: ['آب', 'اب', 'آبخوری', 'ابخوری', 'آب خوری', 'اب خوری', 'مصرف آب', 'مصرف اب', 'مخزن آب', 'مخزن اب'],
    en: ['water', 'drinker'],
    icon: 'water',
    emoji: '💧',
  },
  mortality: {
    id: 'mortality',
    weight: 95,
    fa: ['تلفات', 'تلفات روزانه', 'مرگ و میر', 'مرگ', 'تلف شده', 'لاشه'],
    en: ['mortality', 'death', 'losses'],
    icon: 'mortality',
    emoji: '⚠️',
  },
  weight: {
    id: 'weight',
    weight: 75,
    fa: ['وزن', 'وزن کشی', 'وزنکشی', 'میانگین وزن', 'همگنی', 'رشد'],
    en: ['weight', 'weighing', 'scale', 'growth'],
    icon: 'scale',
    emoji: '⚖️',
  },
  temperature: {
    id: 'temperature',
    weight: 78,
    fa: ['دما', 'گرما', 'سرما', 'تهویه', 'دمای سالن'],
    en: ['temperature', 'temp', 'heat', 'cooling'],
    icon: 'climate',
    emoji: '🌡️',
  },
  humidity: {
    id: 'humidity',
    weight: 78,
    fa: ['رطوبت', 'رطوبت سالن', 'مه پاش', 'مهپاش'],
    en: ['humidity', 'moisture'],
    icon: 'humidity',
    emoji: '💦',
  },
  equipment: {
    id: 'equipment',
    weight: 70,
    fa: ['تجهیزات', 'تجهیز', 'ابزار', 'دستگاه', 'نگهداری'],
    en: ['equipment', 'tools', 'device'],
    icon: 'equipment',
    emoji: '🔧',
  },
  medication: {
    id: 'medication',
    weight: 85,
    fa: ['دارو', 'دارویی', 'درمان', 'آنتی بیوتیک', 'ویتامین', 'پرهیزات', 'پرهیزاتی'],
    en: ['medicine', 'meds', 'drug', 'treatment'],
    icon: 'meds',
    emoji: '💊',
  },
  vaccine: {
    id: 'vaccine',
    weight: 85,
    fa: ['واکسن', 'واکسیناسیون', 'ایمن سازی'],
    en: ['vaccine', 'vaccination'],
    icon: 'syringe_vaccine',
    emoji: '💉',
  },
  invoice: {
    id: 'invoice',
    weight: 72,
    fa: ['فاکتور', 'صورتحساب', 'خرید', 'خریداری', 'فروش', 'معامله', 'قیمت'],
    en: ['invoice', 'bill', 'purchase', 'sale', 'price'],
    icon: 'invoice',
    emoji: '🧾',
  },
  payment: {
    id: 'payment',
    weight: 72,
    fa: ['پرداخت', 'تسویه', 'نقدی', 'حساب بانکی', 'شبا', 'کارت', 'تامین شده', 'تأمین شده'],
    en: ['payment', 'settlement', 'bank', 'cash'],
    icon: 'cash',
    emoji: '💳',
  },
  customer: {
    id: 'customer',
    weight: 68,
    fa: ['مشتری', 'طرف حساب', 'خریدار', 'تامین کننده', 'تأمین کننده', 'فروشنده'],
    en: ['customer', 'client', 'vendor', 'supplier', 'buyer'],
    icon: 'deal_partnership',
    emoji: '🤝',
  },
  zone: {
    id: 'zone',
    weight: 55,
    fa: ['منطقه', 'بخش', 'ناحیه', 'محدوده'],
    en: ['zone', 'area', 'region'],
    icon: 'zone',
    emoji: '📍',
  },
  owner: {
    id: 'owner',
    weight: 65,
    fa: ['مالک'],
    en: ['owner'],
    icon: 'contact_user',
    emoji: '👤',
  },
  manager: {
    id: 'manager',
    weight: 65,
    fa: ['مدیر'],
    en: ['manager'],
    icon: 'manager',
    emoji: '👨‍💼',
  },
  worker: {
    id: 'worker',
    weight: 65,
    fa: ['کارگر'],
    en: ['worker'],
    icon: 'labor',
    emoji: '👷',
  },
  security: {
    id: 'security',
    weight: 75,
    fa: ['امنیت', 'قفل', 'رمز', 'پین'],
    en: ['security', 'lock', 'pin'],
    icon: 'safety',
    emoji: '🔐',
  },
};

export const CONCEPT_LIST: readonly ConceptDefinition[] = Object.values(CONCEPT_REGISTRY);
