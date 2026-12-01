import { t } from '../../shr/domain/dictionary';
/**
 * tra/types.ts — انواع و labelهای معاملات
 */
import type { ItemCategoryFields } from '../../shr/utils/itemDetails';

export type InvoiceType = 'purchase' | 'sale';
export type PaymentMethod = 'cash' | 'card' | 'check' | 'installment' | 'mixed';
export type InvoiceStatus = 'paid' | 'partial' | 'unpaid' | 'overdue';
export type DealType = 'consignment' | 'partnership' | 'barter' | 'conditional';

// ===== انواع جدید (فاز A-F) =====

export type PaymentTerms = 'cash' | 'installment' | 'custom';
export type WorkflowStatus = 'draft' | 'confirmed' | 'received' | 'paid';
export type CheckStatus = 'pending' | 'in_transit' | 'cleared' | 'bounced';

export interface Installment {
  id: string;
  /** شماره قسط (۱، ۲، ۳، ...) */
  number: number;
  dueDate: string;
  amount: number;
  /** وضعیت: در انتظار | پرداخت شده | معوق */
  status: 'pending' | 'paid' | 'overdue';
  /** @deprecated — برای سازگاری با نسخه قبلی. از status استفاده کنید */
  paid: boolean;
  /** @deprecated — برای سازگاری با نسخه قبلی. از paidAt استفاده کنید */
  paidDate: string;
  paidAt?: string;
  paidAmount?: number;
  /** شناسه Payment که این قسط را پرداخت کرده */
  paymentId?: string;
}

export interface Deferral {
  id: string;
  fromDate: string;
  toDate: string;
  reason: string;
  createdAt: string;
}

export const PAYMENT_TERMS_LABEL: Record<PaymentTerms, string> = {
  cash: '💵 نقدی',
  installment: 'قسطی',
  custom: 'توافقی',
};

export const WORKFLOW_LABEL: Record<WorkflowStatus, string> = {
  draft: '✏️ در حال نوشتن',
  confirmed: 'خرید قطعی',
  received: '📦 کالا رسید',
  paid: '💰 تسویه شد',
};

export const CHECK_STATUS_LABEL: Record<CheckStatus, string> = {
  pending: '⏳ در دست',
  in_transit: 'در جریان وصول',
  cleared: 'نقد شد',
  bounced: t('check_bounced'),
};



/** پرداخت مستقل در سطح طرف حساب (برای تخصیص چندگانه) */
export interface PartyPayment {
  id: string;
  partyId: string;
  date: string;
  amount: number;
  method: 'cash' | 'card' | 'check';
  type?: 'regular' | 'advance' | 'refund' | 'settlement';
  checkNo: string;
  bank: string;
  dueDate: string;
  notes: string;
  status?: CheckStatus;
  clearedDate?: string;
  bouncedDate?: string;
  createdAt: string;
  updatedAt: string;
}

/** تخصیص پرداخت به فاکتور */
export interface Allocation {
  id: string;
  paymentId: string;
  invoiceId: string;
  amount: number;
  createdAt: string;
}

export interface InvoiceItem extends ItemCategoryFields {
  /** دسته اختصاصی قلم — برای فاکتور مختلط. اگر خالی باشد از Invoice.category استفاده می‌شود. */
  category?: string;
  /** تعداد سالم در زمان تحویل (DOA) — اگر خالی باشد از quantity استفاده می‌شود */
  healthyCount?: number | null;
  baseQuantity?: number | null;
  /** وزن هر بسته/واحد برای تبدیل به واحد پایه انبار */
  unitWeight?: number | null;
  /** تاریخ تولید تخم — اگر خالی باشد از Invoice.date استفاده می‌شود */
  eggDate?: string;
  /** مبدأ / مرغداری مادر (برای تخم نطفه‌دار) */
  /** تعداد تخم‌های غیرقابل جوجه‌کشی */
  nonIncubableCount?: number | null;
  /** تعداد تخم شکسته (کمک به healthyCount) */
  brokenEggCount?: number | null;
  /** وزن یک تخم به گرم (برای entry به جوجه‌کشی) */
  eggWeight?: number | null;
  /** شماره بچ هچری (برای جوجه یک‌روزه) */
  /** وزن اولیه جوجه به گرم */
  chickWeight?: number | null;
  /** تاریخ انقضا دارو/دان (برای انتقال به Movement) */
  expiryDate?: string;
  /** شماره بچ / سریال (برای واکسن و دارو) */
  batchNo?: string;
  /** دوره پرهیز (روز) — برای دارو و واکسن */
  withdrawalDays?: number | null;
  flockName?: string;
  storage?: string;
  usageType?: string;
  usageTypes?: string[];
  costType?: string;
  billId?: string;
  paymentId?: string;
  subscriptionNo?: string;
  refNo?: string;
  periodLabel?: string;
  equipmentCategory?: string;
  equipmentType?: string;
  equipmentId?: string;
  stockItemId?: string;
  model?: string;
  warrantyMonths?: number | null;
  hallId?: string;
  zoneId?: string;
  hatchDate?: string;
  /** هزینه حمل اختصاصی این قلم */
  transportCost?: number | null;
  id: string;
  description: string;
  unit: string;
  quantity: number;
  unitPrice: number;
  total: number;
  itemId?: string;
  movementId?: string;
  // تخفیف و حمل قلم
  discountType?: '' | 'percent' | 'amount';
  discountValue?: number;
  shipping?: number;
  // فروشنده/خریدار قلم
  /** 🆕 اتصال به گله موجود (بدون ساخت گله جدید) */
  existingFlockId?: string;
  /** 🆕 منبع قلم — گله موجود یا هچری */
  source?: 'flock' | 'hatch';
  /** 🆕 شناسه هچ مبدأ (اگه source = 'hatch') */
  hatchId?: string;
}

export interface Payment {
  id: string;
  date: string;
  amount: number;
  method: 'cash' | 'card' | 'check';
  checkNo: string;
  bank: string;
  dueDate: string;
  notes: string;
  // فاز F — چک کامل
  status?: CheckStatus;
  clearedDate?: string;
  bouncedDate?: string;
  bouncedInvoiceId?: string;

  /** نوع پرداخت: عادی | پیش‌پرداخت | عودت | تسویه */
  type?: 'regular' | 'advance' | 'refund' | 'settlement';
  /** شناسه فاکتور مرتبط (برای تخصیص چندگانه) */
  invoiceId?: string;
  partyPaymentId?: string;
  /** شناسه طرف حساب (برای اعتبار) */
  partyId?: string;
}

export interface DeletedDealSnapshot {
  deal: Deal;
}

export interface DeletedInvoiceSnapshot {
  invoice: Invoice;
  linkedFlocks: Array<{ id: string; sourceCategory: string; birdId?: string | null; breedId?: string | null }>;
  linkedSettlement?: { id: string; periodStart: string; periodEnd: string };
}

export type ReminderMethod = 'other';

export interface ReminderLogEntry {
  date: string;
  method: ReminderMethod;
  methodLabel?: string;
  note: string;
  intervalDays: number;
  /** 🆕 تاریخ قول پرداخت از طرف مشتری (jalali) */
  promisedDate?: string;
  /** 🆕 مبلغ قول (اختیاری) */
  promisedAmount?: number;
}

export interface Invoice {
  id: string;
  type: InvoiceType;
  number?: string;   // خودکار تولید میشه
  date: string;
  partyId: string;
  category: string;
  items: InvoiceItem[];
  discount?: number;
  shipping?: number;
  total: number;
  payments: Payment[];
  dueDate: string;
  relatedFlockId: string;
  relatedEntryId: string;
  relatedDealId?: string;
  relatedSettlementId?: string;
  sourceType?: 'manual' | 'deal' | 'settlement' | 'flock';
  notes: string;
  createdAt: string;
  updatedAt: string;

  // ===== فاز A — شرایط پرداخت =====
  paymentTerms?: PaymentTerms;
  installmentCount?: number;
  installmentGapDays?: number;
  customDueDate?: string;
  paymentNote?: string;
  /** درصد تخفیف نقدی */
  cashDiscountPct?: number;
  /** مهلت تخفیف نقدی (روز) */
  cashDiscountDays?: number;

  // ===== فاز B — Workflow =====
  workflowStatus?: WorkflowStatus;
  confirmedAt?: string;
  receivedAt?: string;
  receivedNote?: string;
  paidAt?: string;
  paidNote?: string;

  // ===== فاز C — پیش‌فروش =====
  isPreorder?: boolean;
  deliveryDate?: string;
  advancePayment?: number;
  advancePercent?: number;

  // ===== فاز D — سرسید و تعویق =====
  deferrals?: Deferral[];
  // ===== اقساط =====
  installments?: Installment[];
  remindersMuted?: boolean;
  /** 🆕 تاریخ آخرین یادآوری (jalali) */
  lastRemindedAt?: string;
  /** 🆕 تاریخ یادآوری بعدی (auto = lastRemindedAt + intervalDays) */
  nextReminderAt?: string;
  /** 🆕 تاریخچه یادآوری‌ها */
  reminderLog?: ReminderLogEntry[];

  // ===== فاز E — اختلاف و بدحساب =====
  /** 🆕 وضعیت اختلاف (اگر open → از aging خارج) */
  disputeStatus?: 'open' | 'resolved';
  /** 🆕 دلیل اختلاف */
  disputeReason?: 'price' | 'quantity' | 'quality' | 'other';
  /** 🆕 توضیح اختلاف */
  disputeNote?: string;
  /** 🆕 زمان باز کردن اختلاف */
  disputeOpenedAt?: string;
  /** 🆕 زمان حل اختلاف */
  disputeResolvedAt?: string;
  /** 🆕 وضعیت حذف بدحساب */
  writtenOff?: boolean;
  /** 🆕 مبلغ حذف‌شده (از remaining کم می‌شود) */
  writtenOffAmount?: number;
  /** 🆕 دلیل حذف */
  writtenOffReason?: string;
  /** 🆕 زمان حذف */
  writtenOffAt?: string;
}

export type DealUnit = 'kg' | 'g' | 'L' | 'l' | 'ml' | 'pcs' | 'vial' | 'pack' | 'ton' | 'bag' | 'dose';
export type DealDeliveryType = 'out' | 'return' | 'loss' | 'in';
export type DealPaymentDirection = 'in' | 'out';

export interface DealGood {
  id: string;
  name: string;
  quantity: number;
  unit: DealUnit;
  estimatedPrice?: number;
  
  /** 🆕 Phase 1.0: دسته کالا — تعیین‌کننده منبع */
  category?: 'chick' | 'adult' | 'egg' | 'fertile_egg' | 'feed' | 'medicine' | 'equipment' | 'other';
  
  /** 🆕 Phase 1.0: منبع کالا */
  source?: 'flock' | 'hatch' | 'whs';
  
  /** 🆕 Phase 1.0: گله موجود (chick/adult) */
  existingFlockId?: string;
  
  /** 🆕 Phase 1.0: هچری (chick) */
  hatchId?: string;
  
  /** 🆕 Phase 1.0: کالای انبار (feed/medicine/egg/equipment) */
  stockItemId?: string;
  
  /** @deprecated — استفاده از stockItemId */
  linkedItemId?: string;
}

export interface DealDelivery {
  id: string;
  goodId: string;
  date: string;
  /** ساعت تحویل به فرمت HH:MM (لاتین) — برای تمایز چند تحویل هم‌روز */
  time?: string;
  type: DealDeliveryType;
  quantity: number;
  notes?: string;
  whsMovementId?: string;
  /** @deprecated — از ownership استفاده کنید */
  whsEnabled?: boolean;
  /**
   * 🆕 Phase B: مالکیت کالای تحویل‌شده
   * - 'none'   — بدون اثر انباری
   * - 'mine'   — امانت: کالا از stock به consignment:partyId می‌ره (currentStock ثابت)
   * - 'theirs' — فروش: کالا از stock کم می‌شه
   */
  ownership?: 'none' | 'mine' | 'theirs';
  /** 🆕 Phase B: movement ورود به موقعیت امانی (فقط ownership='mine') */
  whsMovementIdIn?: string;
  /** Phase D: لینک به تحویل دیگر برای تهاتر */
  linkedDeliveryId?: string;
  /** 🆕 Phase 1.6: مقدار کم/زیاد شده از گله */
  flockDeductedQuantity?: number;
  /** 🆕 Phase 1.6: گله مبدأ که تغییر کرد */
  flockSourceId?: string;
}

export interface DealPayment {
  id: string;
  date: string;
  amount: number;
  direction: DealPaymentDirection;
  method: 'cash' | 'card' | 'check';
  notes?: string;
  /** Phase 2: check details (اختیاری) */
  checkNo?: string;
  bank?: string;
  dueDate?: string;
  /** 🆕 وضعیت چک (فقط برای method='check') */
  status?: 'pending' | 'in_transit' | 'cleared' | 'bounced';
  /** 🆕 تاریخ پاس شدن چک */
  clearedDate?: string;
  /** 🆕 تاریخ برگشت چک */
  bouncedDate?: string;
  /** 🆕 شناسه PartyPayment مرتبط (برای sync با computePartyCredit) */
  partyPaymentId?: string;
}

export interface DealSale {
  id: string;
  goodId: string;
  date: string;
  quantity: number;
  unitPrice: number;
  notes?: string;
}

export type SettlementType =
  | 'percent'
  | 'per_unit'
  | 'fixed'
  | 'rental'
  | 'barter';

export type SettlementStatus = 'draft' | 'confirmed' | 'invoiced';

export interface Settlement {
  id: string;
  dealId: string;
  periodStart: string;
  periodEnd: string;
  deliveriesSnapshot: DealDelivery[];
  salesSnapshot: DealSale[];
  paymentsSnapshot: DealPayment[];
  grossSales: number;
  commission: number;
  netPayable: number;
  paidAmount: number;
  status: SettlementStatus;
  invoiceId?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Deal {
  id: string;
  type: DealType;
  date: string;
  partyId: string;
  description: string;
  value: number;
  percent: number | null;
  dueDate: string;
  status: 'open' | 'settled' | 'cancelled';
  notes: string;
  dealNumber?: string;
  startDate?: string;
  endDate?: string;
  settlementType?: SettlementType;
  settlementValue?: number | null;
  cancelReason?: string;
  goods?: DealGood[];
  deliveries?: DealDelivery[];
  sales?: DealSale[];
  payments?: DealPayment[];
  /** 🆕 undo/reopen: زمان تسویه */
  settledAt?: string;
  /** 🆕 undo/reopen: زمان لغو */
  cancelledAt?: string;
  /** 🆕 undo/reopen: تاریخچه بازگشایی */
  reopenHistory?: Array<{ from: 'settled' | 'cancelled'; to: 'open'; reason: string; at: string }>;
  /** 🆕 Phase C — یادآوری معامله */
  lastRemindedAt?: string;
  deferrals?: Deferral[];
  nextReminderAt?: string;
  reminderLog?: ReminderLogEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface PaymentAllocation {
  id: string;
  paymentId: string;
  invoiceId: string;
  amount: number;
  date: string;
  notes?: string;
}

export interface State {
  reopenInvoice: (id: string) => void;
  invoices: Invoice[];
  deals: Deal[];
  settlements: Settlement[];
  addSettlement: (s: Omit<Settlement, 'id' | 'createdAt' | 'updatedAt'>) => string;
  undoSettlement: (id: string) => boolean;
  reopenSettlement: (id: string) => boolean;
  updateSettlement: (id: string, patch: Partial<Settlement>) => void;
  deleteSettlement: (id: string) => void;
  allocations: PaymentAllocation[];
  addAllocation: (a: Omit<PaymentAllocation, 'id'>) => string;
  /** 🆕 ثبت یادآوری برای فاکتور (Phase C1) */
  addReminder: (invoiceId: string, params: {
    method: ReminderMethod;
    methodLabel?: string;
    note: string;
    intervalDays: number;
    promisedDate?: string;
    promisedAmount?: number;
  }) => void;
  /** 🆕 Phase C — ثبت یادآوری برای معامله */
  addDealReminder: (dealId: string, params: {
    method: ReminderMethod;
    methodLabel?: string;
    note: string;
    intervalDays: number;
    promisedDate?: string;
    promisedAmount?: number;
  }) => void;
  updateAllocation: (id: string, patch: Partial<PaymentAllocation>) => void;
  deleteAllocation: (id: string) => void;
  addInvoice: (i: Omit<Invoice, 'id'|'createdAt'|'updatedAt'>) => string;
  updateInvoice: (id: string, patch: Partial<Invoice>) => void;
  markDispute: (invoiceId: string, reason: 'price' | 'quantity' | 'quality' | 'other', note: string) => void;
  resolveDispute: (invoiceId: string, note?: string) => void;
  writeOffInvoice: (invoiceId: string, amount: number, reason: string) => void;
  deleteInvoice: (id: string) => void;
  restoreInvoice: (id: string) => boolean;
  listDeletedInvoices: () => DeletedInvoiceSnapshot[];
  addDeal: (d: Omit<Deal, 'id'|'createdAt'|'updatedAt'>) => void;
  updateDeal: (id: string, patch: Partial<Deal>) => void;
  deleteDeal: (id: string) => void;
  restoreDealFromBin: (id: string) => boolean;
  listDeletedDeals: () => DeletedDealSnapshot[];
  reopenDeal: (id: string, reason: string) => boolean;
  restoreDeal: (deal: Deal) => boolean;
  /** پرداخت‌های سطح طرف حساب (Phase 6) */
  partyPayments: PartyPayment[];
  addPartyPayment: (p: Omit<PartyPayment, 'id'|'createdAt'|'updatedAt'>) => string;
  updatePartyPayment: (id: string, patch: Partial<PartyPayment>) => void;
  deletePartyPayment: (id: string) => void;
  bouncePartyPayment: (ppId: string) => void;
  clearPartyPayment: (ppId: string) => void;
  depositPartyPayment: (ppId: string) => void;
  /** 🆕 وضعیت لود داده‌ها از IndexedDB */
  archiveInvoices: (invoiceIds: string[]) => Promise<number>;
  restoreInvoices: (invoiceIds: string[]) => Promise<number>;
  isLoading: boolean;
}


/** ساخت یا حذف movementهای انبار برای فاکتور */

// ===== Labelها =====

export const CATEGORIES: Record<InvoiceType, [string, string][]> = {
  purchase: [
    ['egg', t('fertile_egg')],
    ['chick', t('chick')],
    ['adult', t('adult_bird')],
    ['feed', 'دان و مواد اولیه'],
    ['medicine', 'دارو و واکسن'],
    ['herbal', t('herbal')],
    ['equipment', t('equipment')],
    ['other', t('label_other')]
  ],
  sale: [
    ['egg', t('table_egg')],
    ['fertile_egg', t('fertile_egg')],
    ['broken', t('broken_egg')],
    ['chick', t('chick')],
    ['adult', t('adult_bird')],
    ['feed', 'دان و مواد اولیه'],
    ['equipment', t('equipment')],
    ['manure', t('manure')],
    ['other', t('label_other')]
  ]
};

export const PAYMENT_LABEL: Record<string, string> = {
  cash: t('pay_cash'), card: 'کارت', check: t('pay_check'), installment: 'اقساط', mixed: t('farm_mixed')
};

export const DEAL_LABEL: Record<DealType, string> = {
  consignment: t('deal_consignment'), partnership: 'شراکتی', barter: 'تهاتر', conditional: 'توافقی'
};

export const STATUS_LABEL: Record<InvoiceStatus, string> = {
  paid: 'پرداخت‌شده', partial: 'نیمه‌پرداخت', unpaid: 'پرداخت‌نشده', overdue: 'سرسید گذشته'
};



/** محاسبه تاریخ سرسید از شرایط پرداخت */


/** تولید شماره فاکتور خودکار: P140507001 */
