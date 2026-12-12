/**
 * validation/errorMessages.ts — پیام‌های استاندارد خطا
 *
 * استاندارد GOV.UK: کوتاه، مثبت (فعل امری)، شامل اقدام
 */
import { getGlobalFormat } from '../units/useFormat';


const fa = (n: number) => getGlobalFormat().num(Number(n));

export const MSG = {
  // اجباری‌ها
  required: (label: string) => `${label} را وارد کنید.`,
  select: (label: string) => `${label} را انتخاب کنید.`,
  positiveNumber: (label: string) => `${label} باید بیشتر از صفر باشد.`,
  nonNegativeNumber: (label: string) => `${label} نمی‌تواند منفی باشد.`,
  
  // منطقی و ریاضی
  totalMismatch: (entered: number, calculated: number) => 
    `جمع کل (${fa(entered)}) با محاسبه اقلام (${fa(calculated)}) برابر نیست.`,
  paymentsOverTotal: (paid: number, total: number) => 
    `مجموع پرداخت‌ها (${fa(paid)}) از جمع کل (${fa(total)}) بیشتر است.`,
  genderSumMismatch: (sum: number, total: number) => 
    `مجموع جنسیت‌ها (${fa(sum)}) با تعداد کل (${fa(total)}) برابر نیست.`,
    
  // اختصاصی
  birdRequired: () => 'پرنده را انتخاب کنید.',
  equipmentCategory: () => 'دسته تجهیزات را انتخاب کنید.',
  equipmentType: () => 'نوع تجهیز را انتخاب کنید.',
  costType: () => 'نوع هزینه را انتخاب کنید.',
  saleFlockRequired: () => 'گله مبدأ را انتخاب کنید.',
  saleReason: () => 'دلیل فروش را انتخاب کنید.',
  stockItem: () => 'کالای انبار را انتخاب کنید.',
  equipmentItem: () => 'تجهیز موجود را انتخاب کنید.',
  withdrawalSale: () => 'دوره پرهیز فقط در خرید ثبت می‌شود.',
  liveWeightPerKg: () => 'برای قیمت کیلویی، وزن زنده را وارد کنید.',

  // طول، بازه و یکتایی (مشترک در کل ماژول‌ها)
  minLength: (label: string, min: number) => `${label} باید حداقل ${fa(min)} کاراکتر باشد.`,
  maxLength: (label: string, max: number) => `${label} نباید بیشتر از ${fa(max)} کاراکتر باشد.`,
  duplicate: (entity: string, value?: string) =>
    value ? `${entity} «${value}» قبلاً ثبت شده است.` : `این ${entity} قبلاً ثبت شده است.`,
  range: (label: string, min: number, max: number) =>
    `${label} باید بین ${fa(min)} تا ${fa(max)} باشد.`,
  minVal: (label: string, min: number) => `${label} نباید کمتر از ${fa(min)} باشد.`,
  maxVal: (label: string, max: number) => `${label} نباید بیشتر از ${fa(max)} باشد.`,
  minSelect: (label: string, min = 1) =>
    min === 1 ? `حداقل یک ${label} انتخاب کنید.` : `حداقل ${fa(min)} ${label} انتخاب کنید.`,
  maxSelect: (label: string, max: number) =>
    `حداکثر ${fa(max)} ${label} قابل انتخاب است.`,
  notFound: (entity: string, value?: string) =>
    value ? `${entity} «${value}» در فهرست استاندارد یافت نشد.` : `${entity} در فهرست استاندارد یافت نشد.`,
  invalid: (label: string) => `${label} معتبر نیست.`,
} as const;
