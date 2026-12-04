import { t } from '../../shr/domain/dictionary';
import { toEn } from '../../shr/utils/fa';
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { zustandHybridStorage } from '../../cor/storage/hybridStorage';
import { v4 as uuid } from 'uuid';
import { useFlk } from '../flk/store';
import { showToast } from '../../cor/store/toast';

export type Role = 'customer' | 'supplier' | 'worker';

/** 🆕 عنوان/جنسیت برای پیام‌های محترمانه (یادآوری، صورت‌حساب) */
export type Gender = 'male' | 'female' | 'unspecified';

export type BankGroup = 'gov' | 'private' | 'other';

export type BankCode =
  | 'melli'
  | 'mellat'
  | 'saderat'
  | 'tejarat'
  | 'sepah'
  | 'keshavarzi'
  | 'maskan'
  | 'refah'
  | 'postbank'
  | 'tosee'
  | 'sanatmadan'
  | 'tosee_coop'
  | 'markazi'
  | 'pasargad'
  | 'saman'
  | 'parsian'
  | 'en'
  | 'ayande'
  | 'sina'
  | 'day'
  | 'shahr'
  | 'sarmaye'
  | 'gardeshgari'
  | 'iranzamin'
  | 'karafarin'
  | 'khavarmiane'
  | 'mehreiran'
  | 'resalat'
  | 'mellal'
  | 'noor'
  | 'caspian'
  | 'ansar'
  | 'hekmat'
  | 'ghavamin'
  | 'kosar'
  | 'mehreghtesad'
  | 'other';

export interface BankInfo {
  key: BankCode;
  label: string;
  shortLabel: string;
  code: string;
  group: BankGroup;
  icon: string;
}

export const BANKS: BankInfo[] = [
  { key: 'melli', label: 'بانک ملی ایران', shortLabel: 'ملی', code: '017', group: 'gov', icon: 'bank_melli' },
  { key: 'mellat', label: 'بانک ملت', shortLabel: 'ملت', code: '012', group: 'gov', icon: 'bank_mellat' },
  { key: 'saderat', label: 'بانک صادرات ایران', shortLabel: 'صادرات', code: '019', group: 'gov', icon: 'bank_saderat' },
  { key: 'tejarat', label: 'بانک تجارت', shortLabel: 'تجارت', code: '018', group: 'gov', icon: 'bank_tejarat' },
  { key: 'sepah', label: 'بانک سپه', shortLabel: 'سپه', code: '015', group: 'gov', icon: 'bank_sepah' },
  { key: 'keshavarzi', label: 'بانک کشاورزی', shortLabel: 'کشاورزی', code: '016', group: 'gov', icon: 'bank_keshavarzi' },
  { key: 'maskan', label: 'بانک مسکن', shortLabel: 'مسکن', code: '014', group: 'gov', icon: 'bank_maskan' },
  { key: 'refah', label: 'بانک رفاه کارگران', shortLabel: 'بانک رفاه', code: '013', group: 'gov', icon: 'bank_refah' },
  { key: 'postbank', label: 'پست بانک ایران', shortLabel: 'پست بانک', code: '021', group: 'gov', icon: 'bank_postbank' },
  { key: 'tosee', label: 'بانک توسعه صادرات', shortLabel: 'توسعه صادرات', code: '020', group: 'gov', icon: 'bank_tosee' },
  { key: 'sanatmadan', label: 'بانک صنعت و معدن', shortLabel: 'صنعت و معدن', code: '011', group: 'gov', icon: 'bank_sanatmadan' },
  { key: 'tosee_coop', label: 'بانک توسعه تعاون', shortLabel: 'توسعه تعاون', code: '022', group: 'gov', icon: 'bank_tosee_coop' },
  { key: 'markazi', label: 'بانک مرکزی جمهوری اسلامی', shortLabel: 'مرکزی', code: '010', group: 'gov', icon: 'bank_markazi' },
  { key: 'pasargad', label: 'بانک پاسارگاد', shortLabel: 'پاسارگاد', code: '057', group: 'private', icon: 'bank_pasargad' },
  { key: 'saman', label: 'بانک سامان', shortLabel: 'سامان', code: '056', group: 'private', icon: 'bank_saman' },
  { key: 'parsian', label: 'بانک پارسیان', shortLabel: 'پارسیان', code: '054', group: 'private', icon: 'bank_parsian' },
  { key: 'en', label: 'بانک اقتصاد نوین', shortLabel: 'اقتصاد نوین', code: '055', group: 'private', icon: 'bank_en' },
  { key: 'ayande', label: 'بانک آینده', shortLabel: 'آینده', code: '062', group: 'private', icon: 'bank_ayande' },
  { key: 'sina', label: 'بانک سینا', shortLabel: 'سینا', code: '059', group: 'private', icon: 'bank_sina' },
  { key: 'day', label: 'بانک دی', shortLabel: 'دی', code: '066', group: 'private', icon: 'bank_day' },
  { key: 'shahr', label: 'بانک شهر', shortLabel: 'شهر', code: '061', group: 'private', icon: 'bank_shahr' },
  { key: 'sarmaye', label: 'بانک سرمایه', shortLabel: 'سرمایه', code: '058', group: 'private', icon: 'bank_sarmaye' },
  { key: 'gardeshgari', label: 'بانک گردشگری', shortLabel: 'گردشگری', code: '064', group: 'private', icon: 'bank_gardeshgari' },
  { key: 'iranzamin', label: 'بانک ایران زمین', shortLabel: 'ایران زمین', code: '069', group: 'private', icon: 'bank_iranzamin' },
  { key: 'karafarin', label: 'بانک کارآفرین', shortLabel: 'کارآفرین', code: '053', group: 'private', icon: 'bank_karafarin' },
  { key: 'khavarmiane', label: 'بانک خاورمیانه', shortLabel: 'خاورمیانه', code: '078', group: 'private', icon: 'bank_khavarmiane' },
  { key: 'mehreiran', label: 'بانک قرض‌الحسنه مهر ایران', shortLabel: 'مهر ایران', code: '060', group: 'private', icon: 'bank_mehreiran' },
  { key: 'resalat', label: 'بانک قرض‌الحسنه رسالت', shortLabel: 'رسالت', code: '070', group: 'private', icon: 'bank_resalat' },
  { key: 'mellal', label: 'مؤسسه اعتباری ملل', shortLabel: 'ملل', code: '075', group: 'private', icon: 'bank_mellal' },
  { key: 'noor', label: 'مؤسسه اعتباری نور', shortLabel: 'نور', code: '080', group: 'private', icon: 'bank_noor' },
  { key: 'caspian', label: 'مؤسسه اعتباری کاسپین', shortLabel: 'کاسپین', code: '095', group: 'private', icon: 'bank_caspian' },
  { key: 'ansar', label: 'بانک انصار (ادغام سپه)', shortLabel: 'انصار', code: '063', group: 'private', icon: 'bank_ansar' },
  { key: 'hekmat', label: 'بانک حکمت ایرانیان (ادغام سپه)', shortLabel: 'حکمت', code: '065', group: 'private', icon: 'bank_hekmat' },
  { key: 'ghavamin', label: 'بانک قوامین (ادغام سپه)', shortLabel: 'قوامین', code: '052', group: 'private', icon: 'bank_ghavamin' },
  { key: 'kosar', label: 'مؤسسه اعتباری کوثر (ادغام سپه)', shortLabel: 'کوثر', code: '073', group: 'private', icon: 'bank_kosar' },
  { key: 'mehreghtesad', label: 'بانک مهر اقتصاد (ادغام سپه)', shortLabel: 'مهر اقتصاد', code: '079', group: 'private', icon: 'bank_mehreghtesad' },
  { key: 'other', label: 'سایر بانک‌ها', shortLabel: t('label_other'), code: '', group: 'other', icon: 'bank_other' },
];

export const BANKS_BY_GROUP = {
  gov: BANKS.filter(b => b.group === 'gov').sort((a, b) => a.label.localeCompare(b.label, 'fa')),
  private: BANKS.filter(b => b.group === 'private').sort((a, b) => a.label.localeCompare(b.label, 'fa')),
  other: BANKS.filter(b => b.group === 'other'),
};

/** پیشوندهای کارت (BIN) — بر اساس ۶ رقم اول کارت */
export const CARD_BINS: Partial<Record<BankCode, string[]>> = {
  melli: ['603799', '170019'],
  sepah: ['589210'],
  saderat: ['603769', '903769'],
  mellat: ['610433', '991975'],
  tejarat: ['627353', '585983'],
  maskan: ['628023'],
  keshavarzi: ['603770', '639217'],
  refah: ['589463'],
  postbank: ['627760'],
  tosee_coop: ['502908'],
  tosee: ['627648', '207177'],
  sanatmadan: ['627961'],
  mehreiran: ['606373'],
  resalat: ['504172'],
  parsian: ['622106', '627884', '639194'],
  pasargad: ['502229', '639347'],
  saman: ['621986'],
  en: ['627412'],
  ayande: ['636214'],
  shahr: ['502806', '504706'],
  day: ['502938'],
  sina: ['639346'],
  sarmaye: ['639607'],
  gardeshgari: ['505416', '505426'],
  iranzamin: ['505785'],
  karafarin: ['627488', '502910'],
  khavarmiane: ['585947'],
  mellal: ['606256'],
  noor: ['507677'],
  caspian: ['505801'],
  ansar: ['627381'],
  hekmat: ['636949'],
  ghavamin: ['639599'],
  kosar: ['505809'],
  mehreghtesad: ['639370'],
  markazi: ['636795', '636797'],
};

/** جدول BIN → BankCode (برای lookup سریع) */
const BIN_MAP: Record<string, BankCode> = (() => {
  const map: Record<string, BankCode> = {};
  for (const [bank, bins] of Object.entries(CARD_BINS)) {
    if (bins) for (const bin of bins) map[bin] = bank as BankCode;
  }
  return map;
})();

/** پیشوندهای ۴ رقمی → بانک‌های ممکن (برای hint وقتی ۶ رقم ناقصه) */
const PREFIX4_MAP: Record<string, BankCode[]> = (() => {
  const map: Record<string, BankCode[]> = {};
  for (const [bin, bank] of Object.entries(BIN_MAP)) {
    const p4 = bin.slice(0, 4);
    if (!map[p4]) map[p4] = [];
    if (!map[p4].includes(bank)) map[p4].push(bank);
  }
  return map;
})();

export interface CardDetectionResult {
  /** بانک تشخیص‌داده‌شده (فقط وقتی ۶ رقم کامل و یکتا) */
  bank?: BankCode;
  /** پیشوند فعلی */
  prefix: string;
  /** اگر ۴-۵ رقم داشت و مبهم بود، لیست بانک‌های ممکن */
  possibleBanks?: BankCode[];
}

export function findBankByCardBin(cardNumber: string): CardDetectionResult {
  const digits = toEn(cardNumber || '').replace(/\D/g, '');
  const prefix = digits.slice(0, 6);
  if (digits.length < 4) return { prefix };
  if (digits.length >= 6) {
    const bank = BIN_MAP[prefix];
    if (bank) return { bank, prefix };
    return { prefix };
  }
  // ۴ یا ۵ رقم — ambiguous
  const p4 = digits.slice(0, 4);
  const possible = PREFIX4_MAP[p4];
  if (possible && possible.length > 0) {
    return { prefix: digits, possibleBanks: possible };
  }
  return { prefix: digits };
}

export function isGender(v: string): v is Gender {
  return v === 'male' || v === 'female' || v === 'unspecified';
}

export function isBankCode(v: string): v is BankCode {
  return BANKS.some(b => b.key === v);
}

export function findBankByShabaCode(code: string): BankInfo | undefined {
  return BANKS.find(b => b.code !== '' && b.code === code);
}

export interface BankAccount {
  bank?: BankCode;
  accountHolder?: string;
  accountNumber?: string;
  cardNumber?: string;
  shaba?: string;
}

export interface Person {
  id: string;
  name: string;
  phone: string;
  phone2: string;
  email: string;
  address: string;
  city: string;
  nationalId: string;
  roles: Role[];
  notes: string;

  // مشتری
  customerType: string;        // [قدیمی] wholesale | retail | ...
  customerTypes: string[];     // [جدید] چندتایی: wholesale, retail, ...
  trustScore: number | null; // 1-10
  /** 🆕 سقف اعتبار مشتری (تومان) — 0 یا null = بدون سقف */
  creditLimit?: number | null;
  defaultDiscount: number | null;

  // فروشنده
  supplierTypes: string[];   // egg | chick | adult | feed | medicine | equipment

  // کارگر
  position: string;
  startDate: string;
  salaryType: string;        // monthly | daily | hourly
  salaryAmount: number | null;
  insurance: boolean;

  createdAt: string;
  updatedAt: string;
  /** موجودی اعتباری: مثبت=طلبکار، منفی=بدهکار */
  creditBalance?: number;
  /** 🆕 جنسیت: مرد/زن/بی‌طرف (برای پیام‌های محترمانه) */
  gender?: Gender;
  /** 🆕 حساب بانکی (MVP: یک حساب) */
  bankAccount?: BankAccount;
}

interface State {
  contacts: Person[];
  add: (c: Omit<Person, 'id'|'createdAt'|'updatedAt'>) => void;
  update: (id: string, patch: Partial<Person>) => void;
  remove: (id: string) => boolean;

  /** 🆕 وضعیت لود داده‌ها از IndexedDB */
  isLoading: boolean;
}

const now = () => new Date().toISOString();

export const useCtc = create<State>()(
  persist(
    (set, get) => ({
      isLoading: true,
      contacts: [],
      add: (c) => set({ contacts: [...get().contacts, {...c, id: uuid(), createdAt: now(), updatedAt: now()}] }),
      update: (id, patch) => set({ contacts: get().contacts.map(x => x.id === id ? {...x, ...patch, updatedAt: now()} : x) }),
      remove: (id): boolean => {
        // 🆕 guard: چک استفاده در گله‌ها (شریک، امانت‌دهنده، موجر)
        const flkState = useFlk.getState();
        const linked = flkState.flocks.filter((f: any) =>
          f.dealData?.partnerId === id ||
          f.dealData?.consignorId === id ||
          f.dealData?.lessorId === id
        );
        if (linked.length > 0) {
          showToast('این مخاطب ' + linked.length + ' گله دارد — ابتدا گله را ویرایش کنید', 'error');
          return false;
        }
                const exists = get().contacts.some(x => x.id === id);
        if (!exists) return false;
        set({ contacts: get().contacts.filter(x => x.id !== id) });
        return true;
}
    }),
    {
      name: 'pm-ctc',
      storage: createJSONStorage(() => zustandHybridStorage),
      partialize: (state) => {
        const { isLoading, ...rest } = state;
        return rest as any;
      },
      onRehydrateStorage: () => {
        return (state, error) => {
          if (error) {
            console.error('[ctc] Hydration failed:', error);
          }
          useCtc.setState({ isLoading: false });
        };
      },      version: 2,
      migrate: (persisted: unknown, version: number) => {
        if (!persisted || typeof persisted !== 'object') return persisted;
        const record = persisted as Record<string, unknown>;
        const mapCustomerTypes = (item: unknown): string[] => {
          if (!item || typeof item !== 'object') return [];
          const person = item as Record<string, unknown>;
          if (Array.isArray(person.customerTypes)) {
            return person.customerTypes.filter((x): x is string => typeof x === 'string');
          }
          if (typeof person.customerType === 'string' && person.customerType.trim()) {
            return [person.customerType.trim()];
          }
          return [];
        };
        if (version < 2) {
          const rawList = Array.isArray(record.contacts)
            ? record.contacts
            : Array.isArray(record.people)
              ? record.people
              : null;
          if (rawList) {
            record.contacts = rawList.map((item) => {
              const base = item && typeof item === 'object' ? (item as Record<string, unknown>) : {};
              return {
                ...base,
                customerTypes: mapCustomerTypes(item),
              };
            });
          }
        }
        return persisted;
      }
    }
  )
);

export const ROLE_LABEL: Record<Role, string> = {
  customer: 'مشتری',
  supplier: t('seller'),
  worker: t('role_worker')
};

export const ROLE_COLOR: Record<Role, string> = {
  customer: 'blue',
  supplier: 'green',
  worker: 'purple'
};

export const CUSTOMER_TYPES: [string, string][] = [
  ['wholesale', 'عمده'],
  ['retail', 'خرده'],
  ['restaurant', 'رستوران'],
  ['shop', 'مغازه'],
  ['other', t('label_other')]
];

export const SUPPLIER_TYPES: [string, string][] = [
  ['egg', t('fertile_egg')],
  ['chick', t('chick')],
  ['adult', t('adult_bird')],
  ['feed', 'دان و مواد اولیه'],
  ['medicine', 'دارو و واکسن'],
  ['equipment', t('equipment')]
];

export const SALARY_TYPES: [string, string][] = [
  ['monthly', t('pay_monthly')],
  ['daily', t('pay_daily')],
  ['hourly', 'ساعتی']
];

export function avatarLetter(name: string): string {
  if (!name) return '؟';
  return name.trim().charAt(0);
}


export function setPartyCredit(partyId: string, amount: number): void {
  const state = useCtc.getState() as any;
  const updated = state.contacts.map((c: any) =>
    c.id === partyId ? { ...c, creditBalance: amount } : c
  );
  useCtc.setState({ contacts: updated } as any);
}
