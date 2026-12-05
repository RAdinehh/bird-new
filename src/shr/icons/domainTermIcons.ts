/**
 * نگاشت اصطلاحات دامنه‌ای تاییدشده به کلیدهای معتبر SVG (خارج از تعارض با DICTIONARY)
 * فایل مستقل نگه داشته شده تا semanticConcepts.ts از سقف ۵۰۰ خط (LAW-L7) عبور نکند.
 */
export const DOMAIN_TERM_ICON_MAP: Record<string, string> = {
  'دریافت': 'stock_in',
  'دریافت از طرف': 'stock_in',
  'دریافت (تهاتر)': 'deal_barter',
  'دریافت نقدی': 'pay_cash',
  'دریافت کارت': 'pay_card',
  'دریافت چک': 'pay_check',
  'پرداخت به طرف': 'stock_out',
  'پرداخت عادی': 'pay_cash',
  'عودت وجه': 'refund_cash',
  'تحویل': 'delivery_truck_green',
  'برگشت': 'undo_reset',
  'قسطی': 'payment_promise',
  'توافقی': 'handshake_deal_green',
  'نقد شد': 'check_cleared',
  'وصول شده': 'check_cleared',
  'مبلغ ثابت': 'cash',
  'هر واحد': 'pcs',
  'کالینگ': 'cause_culling',
  'بیماری': 'cause_disease',
  'پایان‌دوره': 'age_old',
  'مازاد گله': 'flock_summary_chart',
  'فروش مولد': 'breed',
  'سایر': 'other',
};

export function resolveDomainTermIcon(label?: string): string | undefined {
  if (!label) return undefined;
  const clean = label.trim().replace(/[\u200c]/g, '\u200c');
  return DOMAIN_TERM_ICON_MAP[clean];
}
