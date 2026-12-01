import type { DictionaryEntry } from '../dictionary';

export const TRADE_DICTIONARY = {
  trade: { label: 'معامله', icon: 'deal_partnership', aliases: ['قرارداد'] },
  trades: { label: 'معاملات', icon: 'deal_partnership', aliases: ['قراردادها'] },
  purchase: { label: 'خرید', icon: 'purchase', aliases: ['ثبت خرید', 'تأمین'] },
  sale: { label: 'فروش', icon: 'profit_trend', aliases: ['ثبت فروش'] },
  presale: { label: 'پیش‌فروش', icon: 'payment_promise', aliases: ['سفارش آینده'] },
  invoice: { label: 'فاکتور', icon: 'invoice', aliases: ['صورت‌حساب'] },
  deal_own: { label: 'مالکیت شخصی', icon: 'deal_own', aliases: ['ملکی'] },
  deal_partnership: { label: 'مشارکتی', icon: 'deal_partnership', aliases: ['شراکتی'] },
  deal_consignment: { label: 'امانی', icon: 'deal_consignment', aliases: ['حق‌العمل‌کاری'] },
  deal_barter: { label: 'تهاتری', icon: 'deal_barter', aliases: ['معاوضه'] },
  deal_rental: { label: 'اجاره‌ای', icon: 'deal_rental', aliases: ['استیجاری'] },
  pay_cash: { label: 'نقدی', icon: 'pay_cash', aliases: ['پرداخت نقدی', 'وجه نقد'] },
  pay_card: { label: 'کارت‌خوان / واریز', icon: 'pay_card', aliases: ['کارت به کارت', 'حواله بانکی'] },
  pay_check: { label: 'چک', icon: 'pay_check', aliases: ['چک بانکی'] },
  payment_promise: { label: 'نسیه / وعده پرداخت', icon: 'payment_promise', aliases: ['قسطی', 'اقساط', 'اعتباری'] },
  cash: { label: 'مبلغ / وجه', icon: 'cash', aliases: ['پول', 'مالی'] },
} as const satisfies Record<string, DictionaryEntry>;
