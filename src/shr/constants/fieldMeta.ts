import { t } from '../domain/dictionary';
/**
 * constants/fieldMeta.ts — منبع واحد حقیقت برای برچسب، پلیس‌هولدر و عنوان مودال فیلدها
 *
 * اصول استاندارد:
 * ۱. برچسب‌ها کوتاه، اسمی و بدون فعل اضافی (مثلاً «پرنده» نه «نوع پرنده»، «گله» نه «انتخاب گله»).
 * ۲. نقش‌های منطقی متفاوت (مبدأ / مقصد / استقرار / مرتبط) کلید مستقل دارند و ادغام نمی‌شوند.
 * ۳. پلیس‌هولدر Selectها یکدست «— انتخاب —» است، مگر وقتی مقدار خالی معنای خاصی دارد.
 * ۴. عنوان مودال‌ها دقیقاً برابر «انتخاب + برچسب دقیق فیلد» است.
 */

export interface FieldMetaEntry {
  readonly label: string;
  readonly placeholder: string;
  readonly modalTitle: string;
}

export const SELECT_PLACEHOLDER = t('label_select_placeholder');

export const COMMON_PLACEHOLDERS = {
  select: SELECT_PLACEHOLDER,
  number: '۰',
  money: '۰',
  date: t('label_select_date'),
  dateFrom: t('label_date_from'),
  dateTo: t('label_date_to'),
  time: t('label_select_time'),
  notes: t('label_description'),
} as const;

export const FIELD_META = {
  bird: {
    label: t('bird'),
    placeholder: SELECT_PLACEHOLDER,
    modalTitle: 'انتخاب پرنده',
  },
  breed: {
    label: t('breed'),
    placeholder: SELECT_PLACEHOLDER,
    modalTitle: 'انتخاب نژاد',
  },
  flock: {
    base: {
      label: t('flock'),
      placeholder: SELECT_PLACEHOLDER,
      modalTitle: 'انتخاب گله',
    },
    origin: {
      label: t('flock_source'),
      placeholder: SELECT_PLACEHOLDER,
      modalTitle: 'انتخاب گله مبدأ',
    },
    destination: {
      label: 'گله مقصد',
      placeholder: SELECT_PLACEHOLDER,
      modalTitle: 'انتخاب گله مقصد',
    },
    destinationOptional: {
      label: 'گله مقصد',
      placeholder: '— بدون گله (سربار کل) —',
      modalTitle: 'انتخاب گله مقصد',
    },
    attachExisting: {
      label: 'گله موجود',
      placeholder: '— ایجاد گله جدید —',
      modalTitle: 'انتخاب گله',
    },
  },
  hatch: {
    origin: {
      label: 'هچ مبدأ',
      placeholder: SELECT_PLACEHOLDER,
      modalTitle: 'انتخاب هچ مبدأ',
    },
  },
  hall: {
    base: {
      label: t('hall'),
      placeholder: SELECT_PLACEHOLDER,
      modalTitle: 'انتخاب سالن',
    },
    destination: {
      label: 'سالن مقصد',
      placeholder: SELECT_PLACEHOLDER,
      modalTitle: 'انتخاب سالن مقصد',
    },
    installed: {
      label: 'سالن استقرار',
      placeholder: '— بدون سالن —',
      modalTitle: 'انتخاب سالن استقرار',
    },
    relatedOptional: {
      label: 'سالن مرتبط',
      placeholder: SELECT_PLACEHOLDER,
      modalTitle: 'انتخاب سالن مرتبط',
    },
  },
  zone: {
    base: {
      label: t('hall_section'),
      placeholder: '— بدون بخش —',
      modalTitle: 'انتخاب بخش',
    },
    destinationOptional: {
      label: 'بخش مقصد',
      placeholder: SELECT_PLACEHOLDER,
      modalTitle: 'انتخاب بخش مقصد',
    },
  },
  category: {
    label: t('label_category'),
    placeholder: SELECT_PLACEHOLDER,
    modalTitle: 'انتخاب دسته',
  },
  unit: {
    label: t('label_unit'),
    placeholder: SELECT_PLACEHOLDER,
    modalTitle: 'انتخاب واحد',
  },
  priceUnit: {
    label: 'قیمت بر حسب',
    placeholder: SELECT_PLACEHOLDER,
    modalTitle: 'انتخاب مبنای قیمت',
  },
  stockItem: {
    decrease: {
      label: 'کاهش از انبار',
      placeholder: SELECT_PLACEHOLDER,
      modalTitle: 'انتخاب کالای انبار',
    },
    increase: {
      label: 'افزودن به انبار',
      placeholder: SELECT_PLACEHOLDER,
      modalTitle: 'انتخاب کالای انبار',
    },
  },
  equipment: {
    category: {
      label: 'دسته تجهیزات',
      placeholder: SELECT_PLACEHOLDER,
      modalTitle: 'انتخاب دسته تجهیزات',
    },
    kind: {
      label: 'نوع تجهیز',
      placeholder: SELECT_PLACEHOLDER,
      modalTitle: 'انتخاب نوع تجهیز',
    },
  },
  // فیلدهای پویا (وابسته به واحد یا جهت معامله)
  unitPrice: (unitLabel: string) => ({
    label: `قیمت هر ${unitLabel}`,
    placeholder: t('label_price'),
  }),
  flockByDirection: (isPurchase: boolean) =>
    isPurchase ? FIELD_META.flock.destination : FIELD_META.flock.origin,
} as const;
