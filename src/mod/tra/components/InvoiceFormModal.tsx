import { t } from '../../../shr/domain/dictionary';
import { resolveCategoryIconKey } from '../../../shr/components/uiIconRegistry';
import { FIELD_META } from '../../../shr/constants/fieldMeta';
import { scrollToFocusId } from '../../../shr/utils/scrollToFocusId';
/**
 * InvoiceFormModal — فرم ثبت/ویرایش فاکتور (طراحی تمیز و استاندارد)
 */
import { useFormat } from '../../../shr/units/useFormat';

import React, { useState, useEffect } from 'react';
import { toFa, toEn } from '../../../shr/utils/fa';
import {
  Btn, BtnRow, Field, Grid2, Grid3, Input, Modal, MoneyField, NumField,
  SectionTitle, Select, Textarea, ErrorBox,
} from '../../../shr/components/ui';
import DatePicker from '../../../shr/components/DatePicker';
import SmartSelect from '../../../shr/components/SmartSelect';
import ItemDetailsForm from '../../../shr/components/ItemDetailsForm';
import { HELP } from '../../../shr/help/helpTexts';
import { getProfile, FieldHint } from '../../../shr/intelligence';
import PaymentsSection from './PaymentsSection';
import { type CheckStatus , computeUnappliedAdvances} from '../store';
import { CATEGORIES, generateInstallments, type InvoiceItem, type Payment } from '../store';
import { useBrd } from '../../brd/store';
import { isBreedAllowedForCategory } from '../../brd/categoryBreedRules';
import { UNIT_LABEL } from '../../whs/store';
import type { F } from '../types-invoice';
import { useCtc } from '../../ctc/store';
import { UOM_CATEGORIES, resolveItemPriceFactor, type UOMUnit } from '../hooks/useInvoiceForm';
import { getOtherCostConfig, UNIT_ICON_MAP } from '../../../shr/units/uom';
import { getTodayJalali } from '../calc';

export interface InvoiceFormModalProps {
  open: boolean;
  setOpen: (v: boolean) => void;
  form: F;
  setForm: React.Dispatch<React.SetStateAction<F>>;
  isPurchase: boolean;
  parties: any[];
  flocks: any[];
  whsItems: any[];
  deals?: any[];
  vErrors: Record<string, string>;
  err: string;
  total: number;
  paid: number;
  rem: number;
  save: () => void;
  addItem: () => void;
  updateItem: (id: string, patch: Partial<InvoiceItem>) => void;
  removeItem: (id: string) => void;
  addPayment: () => void;
  updatePayment: (id: string, patch: Partial<Payment>) => void;
  removePayment: (id: string) => void;
  onNewFlock?: () => void;
}

const getDescriptionPlaceholder = (cat: string): string => {
  switch (cat) {
    case 'chick':       return 'نژاد و سن';
    case 'adult':       return 'نژاد و مشخصات';
    case 'egg':         return 'نژاد و درجه';
    case 'fertile_egg': return 'نژاد و کیفیت';
    case 'feed':        return 'برند و نوع';
    case 'medicine':    return 'نام و دوز';
    case 'equipment':   return 'نوع و مدل';
    case 'broken':      return 'دلیل و مقدار';
    case 'manure':      return 'نوع و کیفیت';
    case 'other':       return 'مشخصات';
    default:            return 'توضیح';
  }
};

const getPricePlaceholder = (_cat: string): string => t('amount_money');

const getUnitForCategory = (cat: string): string => {
  switch (cat) {
    case 'chick': return 'pcs';
    case 'adult': return 'pcs';
    case 'egg': return 'pcs';
    case 'fertile_egg': return 'pcs';
    case 'broken': return 'pcs';
    case 'feed': return 'kg';
    case 'medicine': return 'ml';
    case 'equipment': return 'pcs';
    case 'manure': return 'kg';
    default: return 'pcs';
  }
};

const getQuantityMax = (cat: string): number | undefined => {
  switch (cat) {
    case 'chick': return 50000;
    case 'adult': return 100000;
    case 'egg':
    case 'fertile_egg': return 150000;
    case 'feed': return 20000;
    case 'medicine': return 5000;
    case 'equipment': return 500;
    default: return undefined;
  }
};

const CAT_SUB_MAP: Record<string, string> = {
  feed: 'ذرت، کنجاله سویا، گندم، مکمل و مواد اولیه خوراک',
  medicine: 'داروهای درمانی، آنتی‌بیوتیک، ویتامین و الکترولیت',
  vaccine: 'واکسن‌های آشامیدنی، تزریقی و اسپری گله',
  herbal: 'داروهای گیاهی، عصاره‌ها و تقویت‌کننده‌های طبیعی',
  chick: 'جوجه یک‌روزه و نیمچه آماده ورود به سالن',
  adult: 'مرغ مادر، تخم‌گذار، گوشتی و پرندگان بالغ',
  egg: 'تخم خوراکی، نطفه‌دار و شکسته‌شده',
  fertile_egg: 'تخم نطفه‌دار قابل جوجه‌کشی',
  broken: 'تخم شکسته و ترک‌دار قابل فروش',
  manure: 'کود مرغی و بستر تخلیه‌شده سالن',
  equipment: 'تجهیزات دانخوری، آبخوری، تهویه، گرمایش و سرمایش',
  other: 'سوخت، پوشال، دستمزد، قبوض، حمل‌ونقل و تعمیرات',
};

const CAT_ICON_MAP: Record<string, string> = {
  egg: 'egg',
  fertile_egg: 'fertile_egg',
  chick: 'chick',
  adult: 'adult_bird',
  feed: 'feed',
  medicine: 'meds',
  herbal: 'herbal',
  equipment: 'equipment',
  manure: 'manure',
  broken: 'broken_egg',
  other: 'other',
};

export default function InvoiceFormModal(props: InvoiceFormModalProps) {
  const { breeds } = useBrd();
  const fmt = useFormat();
  const {
    open, setOpen, form, setForm, isPurchase,
    parties, flocks, whsItems, vErrors, err, onNewFlock,
    total, paid, rem,
    save, addItem, updateItem, removeItem,
    addPayment, updatePayment, removePayment,
  } = props;

  const prevItemsLenRef = React.useRef(form.items.length);
  React.useEffect(() => {
    if (form.items.length > prevItemsLenRef.current && form.items.length > 0) {
      const lastItem = form.items[form.items.length - 1];
      if (lastItem?.id) scrollToFocusId(`tra-item-${lastItem.id}`);
    }
    prevItemsLenRef.current = form.items.length;
  }, [form.items]);

  // 🆕 Local showError identity (vErrors prop is already filtered by saveAttempted in parent)
  const showError = (f: string) => vErrors[f];
  const markTouched = (_f: string) => {};

  const [expandedItemId, setExpandedItemId] = useState<string | null>(null);
  const [expandedPaymentId, setExpandedPaymentId] = useState<string | null>(null);
  const [showPaymentSection, setShowPaymentSection] = useState(false);

  // باز کردن خودکار قلم جدید به همراه تنظیمات تکمیلی آن
  const prevLengthRef = React.useRef(form.items.length);
  useEffect(() => {
    if (form.items.length > prevLengthRef.current) {
      // یک قلم جدید اضافه شده است
      const lastItem = form.items[form.items.length - 1];
      if (lastItem) {
        setExpandedItemId(lastItem.id);
      }
    }
    prevLengthRef.current = form.items.length;
  }, [form.items.length]);

  const prevPaymentsLengthRef = React.useRef(form.payments.length);
  useEffect(() => {
    if (form.payments.length > prevPaymentsLengthRef.current) {
      const lastPayment = form.payments[form.payments.length - 1];
      if (lastPayment) {
        setExpandedPaymentId(lastPayment.id);
      }
    }
    prevPaymentsLengthRef.current = form.payments.length;
  }, [form.payments.length]);

  return (
    <Modal
      open={open} onClose={() => setOpen(false)}
      title={form.id ? (isPurchase ? 'ویرایش خرید' : 'ویرایش فروش') : (isPurchase ? 'ثبت خرید' : 'ثبت فروش')}
      footer={
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-2)', width: '100%' }}>
          {err && (
            <div style={{ marginBottom: 'var(--sp-1)', padding: '10px 12px', background: 'var(--danger-soft)', color: 'var(--danger)', border: '1px solid var(--danger)', borderRadius: 'var(--r-md)', fontSize: 'var(--fs-sm)', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6, direction: 'rtl' }}>
              <span aria-hidden="true">⚠</span> <span>{err}</span>
            </div>
          )}
          <BtnRow>
            <Btn variant="primary" onClick={save}>ذخیره فاکتور</Btn>
            <Btn onClick={() => setOpen(false)}>{t('action_cancel')}</Btn>
          </BtnRow>
        </div>
      }
    >
      {/* ====== اطلاعات پایه ====== */}

      <SectionTitle first><span style={{ fontSize: 'var(--fs-sm)', lineHeight: 1, display: 'inline-block', marginLeft: 4 }}>🧾</span> اطلاعات پایه</SectionTitle>

      
      <Grid2>
        <Field label={form.relatedSettlementId ? '🔒 تاریخ فاکتور' : 'تاریخ فاکتور'} hint={form.relatedSettlementId ? '🔒 از تسویه — برای تغییر، تسویه را ویرایش کنید' : undefined} error={showError('date')} onTouch={() => markTouched('date')}>
          <DatePicker value={form.date} onChange={v => setForm(f => ({ ...f, date: v}))} disabled={!!form.relatedSettlementId} autoToday />
        </Field>
        <Field label={form.relatedSettlementId ? '🔒 دسته' : t('label_category')} hint={form.relatedSettlementId ? '🔒 از تسویه — برای تغییر، تسویه را ویرایش کنید' : undefined} required error={showError('category')} onTouch={() => markTouched('category')}>
          <SmartSelect
            value={form.category}
            disabled={!!form.relatedSettlementId}
            modalTitle="انتخاب دسته"
            placeholder={FIELD_META.category.placeholder}
            options={(isPurchase ? CATEGORIES.purchase : CATEGORIES.sale).map(([v, l]: [string, string]) => ({
              value: v,
              label: l,
              icon: (isPurchase && v === 'egg') ? resolveCategoryIconKey('invoice', 'fertile_egg') : (CAT_ICON_MAP[v] ? resolveCategoryIconKey('invoice', v) : '📋'),
            }))}
            onChange={newCat => {
              if (newCat === form.category) return;
              const isOther = newCat === 'other';
              setExpandedItemId(null);
              setForm({
                ...form,
                category: newCat,
                partyId: '',
                items: [],
                isPreorder: isOther ? false : form.isPreorder,
                deliveryDate: isOther ? '' : form.deliveryDate,
                advanceValue: isOther ? '' : form.advanceValue,
              });
            }}
          />
        </Field>
      </Grid2>
      
      <Grid2>
        <Field label="نوع سفارش" help={isPurchase ? HELP.tra.invoice.orderType : HELP.tra.invoice.orderTypeSale}>
          <SmartSelect
            value={(form.isPreorder && form.category !== 'other') ? 'preorder' : 'stock'}
            modalTitle="انتخاب نوع سفارش"
            options={[
              { value: 'stock', label: isPurchase ? 'خرید فوری' : 'فروش فوری', icon: isPurchase ? 'purchase' : 'invoice' },
              ...(form.category !== 'other' ? [{ value: 'preorder', label: isPurchase ? 'پیش‌خرید' : t('presale'), icon: 'calendar' }] : []),
            ]}
            onChange={v => setForm(f => ({ ...f, isPreorder: v === 'preorder' }))}
          />
        </Field>
                {(() => {
          const isPartyLocked = !!form.relatedSettlementId && !!form.partyId;
          return (
            <Field 
              label={isPurchase 
                ? (isPartyLocked ? '🔒 فروشنده' : t('seller')) 
                : (isPartyLocked ? '🔒 مشتری' : 'مشتری')} 
              hint={isPartyLocked ? '🔒 از تسویه — برای تغییر، تسویه را ویرایش کنید' : undefined} 
              required error={showError('partyId')} onTouch={() => markTouched('partyId')}
            >
              <SmartSelect
                value={form.partyId}
                onChange={v => setForm(f => ({ ...f, partyId: v}))}
                options={parties.map(cc => ({ value: cc.id, label: cc.name, subtitle: cc.phone || undefined, icon: 'contact_user' }))} 
                placeholder={FIELD_META.category.placeholder} 
                modalTitle={isPurchase ? 'انتخاب فروشنده' : 'انتخاب مشتری'}
                disabled={isPartyLocked}
              />
            </Field>
          );
        })()}
      </Grid2>

      
      {/* قرارداد مرتبط — فقط وقتی قرارداد باز مرتبط وجود دارد */}
      {(() => {
        const expectedType = isPurchase ? 'monthly_purchase' : 'sale';
        const relevantDeals = (props.deals || []).filter((d: any) => {
          if (form.relatedDealId && d.id === form.relatedDealId) return true;
          const dType = d.type || 'sale';
          if (dType !== expectedType) return false;
          if (d.status && d.status !== 'active' && d.status !== 'pending' && d.status !== 'open') return false;
          if (form.partyId && d.partyId && d.partyId !== form.partyId) return false;
          return true;
        });
        if (relevantDeals.length === 0) return null;
        return (
          <Field
            label="قرارداد مرتبط"
            help="اگر این فاکتور در راستای یک قرارداد یا پیش‌فروش/پیش‌خرید ثبت‌شده صادر می‌شود، آن را انتخاب کنید تا بدهی یا طلب قرارداد دوبار حساب نشود و وضعیت قرارداد تکمیل شود. در معاملات عادی این فیلد را بدون اتصال بگذارید."
          >
            <SmartSelect
              value={form.relatedDealId || ''}
              placeholder="— بدون اتصال —"
              modalTitle="انتخاب قرارداد مرتبط"
              options={relevantDeals.map((d: any) => ({
                value: d.id,
                label: d.dealNumber ? `#${d.dealNumber}` : `#${d.id.slice(0, 6)}`,
                subtitle: d.description || undefined,
              }))}
              onChange={val => setForm(f => ({ ...f, relatedDealId: val }))}
            />
          </Field>
        );
      })()}

      {form.isPreorder && (
        <Field label={form.relatedSettlementId ? '🔒 تاریخ تحویل' : 'تاریخ تحویل'} hint={form.relatedSettlementId ? '🔒 از تسویه — برای تغییر، تسویه را ویرایش کنید' : undefined} required error={showError('deliveryDate')} onTouch={() => markTouched('deliveryDate')}>
          <DatePicker value={form.deliveryDate} onChange={v => setForm(f => ({ ...f, deliveryDate: v}))} disabled={!!form.relatedSettlementId} autoToday />
        </Field>
      )}

      {/* ====== اقلام (گروه) ====== */}
      <div style={{
        border: '1.5px solid var(--border)',
        borderRadius: 'var(--r-md)',
        padding: 'var(--sp-3)',
        marginBottom: 'var(--sp-3)',
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--sp-2)',
      }}>
      {/* ====== اقلام ====== */}
      <SectionTitle>
        <span style={{ fontSize: 'var(--fs-sm)', lineHeight: 1, display: 'inline-block', marginLeft: 4 }}>📦</span> اقلام {total > 0 && `— جمع: ${fmt.money(total, { withUnit: false })} تومان`}
      </SectionTitle>
      <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--muted)', marginTop: 'var(--sp-1)', marginBottom: 'var(--sp-2)', paddingRight: 4, lineHeight: 1.4 }}>کالا یا خدمت اضافه کنید</div>
      
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-2)', marginBottom: 'var(--sp-3)', pointerEvents: form.relatedSettlementId ? 'none' : 'auto', opacity: form.relatedSettlementId ? 0.7 : 1 }}>
        
        
        {form.items.map((it, idx) => {
          const isExpanded = expandedItemId === it.id;
          const cat = it.category || form.category;
          
          // 🆕 دریافت سقف قیمت از سیستم هوشمند
          const priceProfile = getProfile(`tra.price_${cat}`);
          const maxPrice = priceProfile && typeof priceProfile.hardMax === 'number' ? priceProfile.hardMax : undefined;
          
          return (
            <div key={it.id}
              data-focus-id={`tra-item-${it.id}`} style={{ 
              background: 'var(--card-solid)',
              border: `1px solid ${isExpanded ? 'var(--accent)' : 'var(--border)'}`, 
              borderRadius: 'var(--r-md)', 
              padding: 'var(--pad-normal)',  marginBottom: 8,
              display: 'flex', 
              flexDirection: 'column', 
              gap: 8,
              
            }}>
              {/* هدر قلم */}
              <div 
                style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: isExpanded ? 'default' : 'pointer' }}
                onClick={() => setExpandedItemId(isExpanded ? null : it.id)}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <span style={{ fontSize: 'var(--fs-base)', fontWeight: 800, color: 'var(--text)' }}>
                    {it.description || (cat === 'chick' ? t('chick') : cat === 'egg' || cat === 'fertile_egg' ? t('fertile_egg') : 'قلم جدید')}
                  </span>
                  <span style={{ fontSize: 'var(--fs-sm)', color: 'var(--muted)' }}>
                    {it.quantity > 0 || it.unitPrice > 0
                      ? `${fmt.num(it.quantity)} ${(UNIT_LABEL as any)[it.unit || 'pcs'] || t('unit_pcs')} × ${fmt.money(it.unitPrice || 0, { withUnit: false })} تومان`
                      : ''}
                  </span>
                </div>
                
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-2)' }}>
                  <span style={{ fontSize: 'var(--fs-base)', fontWeight: 800, color: it.total > 0 ? 'var(--accent)' : 'var(--muted)' }}>
                    {it.total > 0 ? `${fmt.money(it.total, { withUnit: false })} تومان` : ''}
                  </span>
                  <button 
                    type="button" 
                    onClick={(e) => { e.stopPropagation(); removeItem(it.id); }} 
                    style={{ 
                      background: 'var(--danger-soft)', 
                      border: '1px solid var(--danger)', 
                      color: 'var(--danger)', 
                      cursor: 'pointer', 
                      borderRadius: 'var(--r-sm)', 
                      width: 28, 
                      height: 28, 
                      display: 'flex', 
                      alignItems: 'center', 
                      justifyContent: 'center', 
                      fontSize: 12, 
                      padding: 0, 
                      flexShrink: 0, 
                      fontFamily: 'inherit', 
                      fontWeight: 700
                    }}
                    title="حذف قلم"
                  >
                    ✕
                  </button>
                </div>
              </div>

              {/* بدنه قلم */}
              {isExpanded && (
                <div style={{ marginTop: 'var(--sp-1)', display: 'flex', flexDirection: 'column', gap: 'var(--sp-3)' }}>

                  {/* 🆕 ItemDetailsForm در بالا برای همه دسته‌ها */}
                        <ItemDetailsForm
                          category={cat}
                          item={it}
                          invoiceDate={form.date}
                          updateItem={(patch: Record<string, unknown>) => updateItem(it.id, patch as Record<string, unknown>)}
                          isPurchase={isPurchase}
                          showError={showError}
                          markTouched={markTouched}
                          itemIndex={idx}
                          quantityField={
                            cat === 'chick' && (UOM_CATEGORIES[cat] || UOM_CATEGORIES.other).units.length === 1 ? (
                              <Field label={t('unit_count')} required error={showError(`items.${idx}.quantity`)} onTouch={() => markTouched(`items.${idx}.quantity`)}>
                                <NumField placeholder={t('unit_count')} unit={t('bird')} value={it.quantity > 0 ? fmt.code(String(it.quantity)) : ''} onChange={e => {
                                  let val = parseFloat(toEn(e.target.value).replace('٫','.')) || 0;
                                  const max = getQuantityMax(cat);
                                  if (max && val > max) val = max;
                                  if (val < 0) val = 0;
                                  updateItem(it.id, { quantity: val });
                                }} min={0} max={getQuantityMax(cat)} />
                              </Field>
                            ) : undefined
                          }
                        />

                        {(() => {
                          const baseUom = UOM_CATEGORIES[cat] || UOM_CATEGORIES.other;
                          const otherCfg = cat === 'other' ? getOtherCostConfig((it as any).costType) : null;
                          const filteredUnits = otherCfg
                            ? baseUom.units.filter((u: UOMUnit) => otherCfg.units.includes(u.value))
                            : baseUom.units;
                          const uom = { ...baseUom, units: filteredUnits.length > 0 ? filteredUnits : baseUom.units, default: otherCfg ? otherCfg.defaultUnit : baseUom.default };
                          const currentUnit = it.unit || uom.default;
                          const isFlatOther = !!(otherCfg && otherCfg.isFlat);
                          const isFlatUnit = !!(otherCfg && currentUnit === 'flat');
                          const hidePriceUnit = !!(otherCfg && (!otherCfg.showPriceUnit || isFlatUnit));
                          const unitDef = uom.units.find((u: UOMUnit) => u.value === currentUnit);
                          const needsWeight = !!(unitDef && unitDef.factor === null);
                          const weightLabel = currentUnit === 'pack'
                            ? `وزن/حجم هر بسته (${uom.baseUnit === 'ml' ? t('unit_ml') : uom.baseUnit === 'dose' ? t('unit_dose') : t('unit_gram')})`
                            : currentUnit === 'vial'
                            ? `تعداد دوز هر ویال`
                            : `مقدار هر واحد (${uom.baseUnit === 'ml' ? t('unit_ml') : uom.baseUnit === 'dose' ? t('unit_dose') : uom.baseUnit === 'g' ? t('unit_gram') : uom.baseUnit === 'kg' ? t('unit_kg') : t('label_unit')})`;

                          const currentUnitDef = uom.units.find((u: UOMUnit) => u.value === currentUnit);
                          const currentUnitLabel = currentUnitDef?.label || t('label_unit');
                          const factor = (currentUnitDef && currentUnitDef.factor !== null) ? currentUnitDef.factor : (it.unitWeight || 1);
                          const rawPriceUnit = String(it.priceUnit || currentUnit || '');
                          const effectivePriceUnit = uom.units.some((u: UOMUnit) => u.value === rawPriceUnit) ? rawPriceUnit : currentUnit;
                          const compatiblePriceUnits = uom.units.filter((u: UOMUnit) => {
                            if (!currentUnitDef) return true;
                            if (currentUnitDef.factor === null) return u.value === currentUnit || u.factor !== null;
                            return u.factor !== null && u.dimension === currentUnitDef.dimension;
                          });
                          const priceUnitOptions = compatiblePriceUnits.length > 0 ? compatiblePriceUnits : uom.units;
                          const activePriceUnitDef = priceUnitOptions.find((u: UOMUnit) => u.value === effectivePriceUnit) || currentUnitDef;
                          const activePriceUnitLabel = cat === 'adult'
                            ? (it.priceUnit === 'perKg' ? t('unit_kg') : t('bird'))
                            : (cat === 'chick' ? t('bird') : (activePriceUnitDef?.label || currentUnitLabel));
                          const priceRatio = resolveItemPriceFactor(cat, currentUnit, it.unitWeight, effectivePriceUnit, it.liveWeight, it.quantity);
                          const baseQty = (it.quantity || 0) * factor;
                          const liveTotal = Math.round((it.quantity || 0) * priceRatio * (it.unitPrice || 0));
                          const baseUnitLabel = uom.baseUnit === 'kg' ? t('unit_kg') : uom.baseUnit === 'g' ? t('unit_gram') : uom.baseUnit === 'ml' ? t('unit_ml') : uom.baseUnit === 'dose' ? t('unit_dose') : t('label_unit');

                          const showPriceUnit = !hidePriceUnit && priceUnitOptions.length > 1;
                          const showShipping = !otherCfg || otherCfg.showShipping;
                          const hasUnitSelect = !isFlatOther && uom.units.length > 1;

                          const unitField = hasUnitSelect ? (
                            <Field label={t('label_unit')} error={showError(`items.${idx}.unit`)} onTouch={() => markTouched(`items.${idx}.unit`)}>
                              <SmartSelect
                                value={currentUnit}
                                modalTitle="انتخاب واحد"
                                placeholder={undefined}
                                options={uom.units.map((u: UOMUnit) => ({ value: u.value, label: u.label, icon: UNIT_ICON_MAP[u.value] || 'pcs' }))}
                                onChange={val => updateItem(it.id, { unit: val, unitWeight: null, priceUnit: val as any, ...(val === 'flat' ? { quantity: 1 } : {}) })}
                              />
                            </Field>
                          ) : null;

                          const healthyField = (cat === 'chick' || cat === 'adult') && isPurchase ? (
                            <Field label="تعداد سالم" error={showError(`items.${idx}.healthyCount`)} onTouch={() => markTouched(`items.${idx}.healthyCount`)}>
                              <NumField placeholder={t('status_healthy')} unit={t('bird')} value={it.healthyCount != null && it.healthyCount > 0 ? fmt.code(String(it.healthyCount)) : ''} onChange={e => { const v = Math.round(parseFloat(toEn(e.target.value).replace('٫','.'))) || 0; const clamped = v > 0 ? Math.min(v, it.quantity || 0) : null; updateItem(it.id, { healthyCount: clamped }); }} min={0} />
                            </Field>
                          ) : null;

                          const flatPriceField = (
                            <Field label={otherCfg?.priceLabel || t('amount_money')} required error={showError(`items.${idx}.unitPrice`)} onTouch={() => markTouched(`items.${idx}.unitPrice`)}>
                              <MoneyField placeholder={t('amount_money')} value={it.unitPrice > 0 ? fmt.code(String(it.unitPrice)) : ''} onChange={e => {
                                let val = parseFloat(toEn(e.target.value).replace('٫', '.')) || 0;
                                if (maxPrice && val > maxPrice) val = maxPrice;
                                if (val < 0) val = 0;
                                updateItem(it.id, { unitPrice: val, quantity: 1 });
                              }} />
                            </Field>
                          );

                          const qtyField = (
                            <Field label={otherCfg?.qtyLabel || t('unit_count')} required error={showError(`items.${idx}.quantity`)} onTouch={() => markTouched(`items.${idx}.quantity`)}>
                              <NumField placeholder={otherCfg?.qtyLabel === 'مدت' ? 'مدت' : otherCfg?.qtyLabel === 'مقدار' ? t('label_amount') : t('unit_count')} value={it.quantity > 0 ? fmt.code(String(it.quantity)) : ''} onChange={e => {
                                let val = parseFloat(toEn(e.target.value).replace('٫', '.')) || 0;
                                const max = getQuantityMax(cat);
                                if (max && val > max) val = max;
                                if (val < 0) val = 0;
                                updateItem(it.id, { quantity: val });
                              }} min={0} max={getQuantityMax(cat)} />
                            </Field>
                          );

                          const unitPriceField = (
                            <Field label={`قیمت هر ${activePriceUnitLabel}`} required error={showError(`items.${idx}.unitPrice`)} onTouch={() => markTouched(`items.${idx}.unitPrice`)}>
                              <MoneyField placeholder={t('label_price')} value={it.unitPrice > 0 ? fmt.code(String(it.unitPrice)) : ''} onChange={e => {
                                let val = parseFloat(toEn(e.target.value).replace('٫', '.')) || 0;
                                if (maxPrice && val > maxPrice) val = maxPrice;
                                if (val < 0) val = 0;
                                updateItem(it.id, { unitPrice: val });
                              }} />
                              {it.unitPrice > 0 && <FieldHint fieldPath={`tra.price_${cat}`} value={it.unitPrice} />}
                            </Field>
                          );

                          const priceUnitField = (
                            <Field label={FIELD_META.priceUnit.label}>
                              <SmartSelect
                                value={effectivePriceUnit}
                                modalTitle={FIELD_META.priceUnit.modalTitle}
                                placeholder={undefined}
                                options={priceUnitOptions.map((u: UOMUnit) => ({ value: u.value, label: u.label, icon: UNIT_ICON_MAP[u.value] || 'pcs' }))}
                                onChange={val => updateItem(it.id, { priceUnit: val as any })}
                              />
                            </Field>
                          );

                          const shippingField = (
                            <Field label={t('flock_shipping_cost')} error={showError(`items.${idx}.shipping`)} onTouch={() => markTouched(`items.${idx}.shipping`)}>
                              <MoneyField placeholder="هزینه" value={it.shipping && it.shipping > 0 ? fmt.code(String(it.shipping)) : ''} onChange={e => updateItem(it.id, { shipping: parseFloat(toEn(e.target.value).replace('٫', '.')) || 0 })} min={0} />
                            </Field>
                          );

                          const discountField = (
                            <Field label="تخفیف" error={showError(`items.${idx}.discountValue`)} onTouch={() => markTouched(`items.${idx}.discountValue`)}>
                              <MoneyField placeholder="تخفیف" value={String(it.discountValue || '')} onChange={e => updateItem(it.id, { discountType: 'amount', discountValue: Math.max(0, parseFloat(toEn(e.target.value).replace('٫','.')) || 0) })} min={0} />
                            </Field>
                          );

                          const totalField = (
                            <Field label="مبلغ کل">
                              <div style={{ height: 38, display: 'flex', alignItems: 'center', fontWeight: 800, color: 'var(--accent)', direction: 'rtl', background: 'var(--input-bg)', border: '1px solid var(--border)', borderRadius: 'var(--r-md)', padding: '0 12px', justifyContent: 'flex-end' }}>
                                {it.total > 0 ? `${fmt.money(it.total, { withUnit: false })} تومان` : ''}
                              </div>
                            </Field>
                          );

                          const sexBreakdown = (cat === 'chick' || cat === 'adult') ? (() => {
                            const sf = !isPurchase && it.flockId ? flocks.find(x => x.id === it.flockId) : undefined;
                            const maxU = sf ? (sf.unknownCount ?? 0) : undefined;
                            return (
                              <div style={{ display: (it.quantity || 0) > 0 ? 'contents' : 'none' }}>
                                <Grid3>
                                  <Field label={t('sex_male')} hint={sf ? `موجود: ${fmt.int(sf.maleCount ?? 0)}` : undefined} error={showError(`items.${idx}.maleCount`)} onTouch={() => markTouched(`items.${idx}.maleCount`)}>
                                    <NumField placeholder="۰" value={it.maleCount != null && it.maleCount > 0 ? fmt.code(String(it.maleCount)) : ''} onChange={e => {
                                      let v = Math.round(parseFloat(toEn(e.target.value).replace('٫','.'))) || null;
                                      if (v !== null && v < 0) v = 0;
                                      if (v !== null && v > (it.quantity || 0)) v = it.quantity || 0;
                                      const patch: Record<string, number | null> = { maleCount: v };
                                      if (v !== null && it.femaleCount != null) {
                                        const safeMale = v;
                                        const safeFemale = it.femaleCount;
                                        const rem = Math.max(0, (it.quantity || 0) - safeMale - safeFemale);
                                        patch.unknownCount = sf ? Math.min(rem, maxU ?? 0) : rem;
                                      }
                                      updateItem(it.id, patch);
                                    }} min={0} max={it.quantity || undefined} />
                                  </Field>
                                  <Field label={t('sex_female')} hint={sf ? `موجود: ${fmt.int(sf.femaleCount ?? 0)}` : undefined} error={showError(`items.${idx}.femaleCount`)} onTouch={() => markTouched(`items.${idx}.femaleCount`)}>
                                    <NumField placeholder="۰" value={it.femaleCount != null && it.femaleCount > 0 ? fmt.code(String(it.femaleCount)) : ''} onChange={e => {
                                      let v = Math.round(parseFloat(toEn(e.target.value).replace('٫','.'))) || null;
                                      if (v !== null && v < 0) v = 0;
                                      if (v !== null && v > (it.quantity || 0)) v = it.quantity || 0;
                                      const patch: Record<string, number | null> = { femaleCount: v };
                                      if (v !== null && it.maleCount != null) {
                                        const safeMale = it.maleCount;
                                        const safeFemale = v;
                                        const rem = Math.max(0, (it.quantity || 0) - safeMale - safeFemale);
                                        patch.unknownCount = sf ? Math.min(rem, maxU ?? 0) : rem;
                                      }
                                      updateItem(it.id, patch);
                                    }} min={0} max={it.quantity || undefined} />
                                  </Field>
                                  <Field label={t('status_unknown')} hint={sf ? `موجود: ${fmt.int(maxU)}` : "جنسیت مخلوط"} error={showError(`items.${idx}.unknownCount`)} onTouch={() => markTouched(`items.${idx}.unknownCount`)}>
                                    <NumField placeholder="۰" value={it.unknownCount != null && it.unknownCount > 0 ? fmt.code(String(it.unknownCount)) : ''} onChange={e => {
                                      let v = Math.round(parseFloat(toEn(e.target.value).replace('٫','.'))) || null;
                                      if (v !== null && v < 0) v = 0;
                                      if (v !== null && v > (it.quantity || 0)) v = it.quantity || 0;
                                      updateItem(it.id, { unknownCount: v });
                                    }} min={0} max={maxU !== undefined ? Math.min(it.quantity || 0, maxU) : (it.quantity || undefined)} disabled={sf ? (maxU ?? 0) === 0 : false} />
                                  </Field>
                                </Grid3>
                                {(() => {
                                  const total = (it.maleCount ?? 0) + (it.femaleCount ?? 0) + (it.unknownCount ?? 0);
                                  const qty = it.quantity || 0;
                                  if (total === 0 && qty === 0) return null;
                                  const isMatch = total === qty;
                                  return (
                                    <div style={{ fontSize: 'var(--fs-xs)', marginTop: 6, textAlign: 'center', fontWeight: 600, color: isMatch ? 'var(--accent)' : 'var(--warn)' }}>
                                      {isMatch ? '✅' : '⚠️'} مجموع: {fmt.count(total)} از {fmt.count(qty)}
                                    </div>
                                  );
                                })()}
                              </div>
                            );
                          })() : null;

                          const weightField = needsWeight ? (
                            <Field label={weightLabel} hint="لازم برای تبدیل به واحد پایه انبار و محاسبه قیمت">
                              <NumField
                                placeholder="۰"
                                value={it.unitWeight != null && it.unitWeight > 0 ? fmt.code(String(it.unitWeight)) : ''}
                                onChange={e => updateItem(it.id, { unitWeight: parseFloat(toEn(e.target.value).replace('٫','.')) || 0 })}
                                min={0}
                              />
                            </Field>
                          ) : null;

                          const liveSummary = (it.quantity > 0 && it.unitPrice > 0) ? (
                            <div style={{
                              marginTop: 'var(--sp-1)',
                              padding: '10px 12px',
                              background: 'var(--accent-soft)',
                              border: '1px dashed var(--accent)',
                              borderRadius: 'var(--r-md)',
                              display: 'flex',
                              flexDirection: 'column',
                              gap: '6px'
                            }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--fs-sm)', color: 'var(--text)', fontWeight: 600 }}>
                                <span>
                                  {fmt.num(it.quantity)} {currentUnitLabel}
                                  {factor !== 1 && !currentUnitLabel.includes(baseUnitLabel) ? ` (${fmt.num(baseQty)} ${baseUnitLabel})` : ''}
                                </span>
                                <span>× {fmt.money(it.unitPrice, { withUnit: false })} {t('unit_toman')}</span>
                              </div>
                              <div style={{
                                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                                borderTop: '1px dashed var(--accent)', paddingTop: '6px', marginTop: '2px'
                              }}>
                                <span style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--accent)' }}>جمع محاسبه‌شده:</span>
                                <span style={{ fontSize: 'var(--fs-md)', fontWeight: 800, color: 'var(--accent)' }}>
                                  {fmt.money(liveTotal, { withUnit: false })} {t('unit_toman')}
                                </span>
                              </div>
                            </div>
                          ) : null;

                          // ۱. اقلام مقطوع (قبوض، تعمیرات، یا انتخاب واحد مقطوع)
                          if (isFlatOther || isFlatUnit) {
                            return (
                              <>
                                {unitField ? <Grid2>{unitField}{flatPriceField}</Grid2> : <Grid2>{flatPriceField}{discountField}</Grid2>}
                                {unitField && (showShipping ? <Grid2>{shippingField}{discountField}</Grid2> : discountField)}
                                {totalField}
                              </>
                            );
                          }

                          // ۲. جوجه یک‌روزه (تعداد در فرم بالا کنار وزن اولیه قرار دارد)
                          if (cat === 'chick') {
                            return (
                              <>
                                {sexBreakdown}
                                {healthyField ? (
                                  <>
                                    <Grid2>{healthyField}{unitPriceField}</Grid2>
                                    {liveSummary}
                                    {showShipping ? <Grid2>{shippingField}{discountField}</Grid2> : discountField}
                                    {totalField}
                                  </>
                                ) : (
                                  <>
                                    {showShipping ? <Grid2>{unitPriceField}{shippingField}</Grid2> : unitPriceField}
                                    {liveSummary}
                                    <Grid2>{discountField}{totalField}</Grid2>
                                  </>
                                )}
                              </>
                            );
                          }

                          // ۳. دسته‌های چندواحدی (دان، دارو، واکسن، داروی گیاهی، تجهیزات، مصرفی، کود، سایر)
                          if (unitField) {
                            return (
                              <>
                                <Grid2>{qtyField}{unitField}</Grid2>
                                {weightField}
                                {showPriceUnit ? (
                                  <>
                                    <Grid2>{priceUnitField}{unitPriceField}</Grid2>
                                    {liveSummary}
                                    {showShipping ? (
                                      <>
                                        <Grid2>{shippingField}{discountField}</Grid2>
                                        {totalField}
                                      </>
                                    ) : (
                                      <Grid2>{discountField}{totalField}</Grid2>
                                    )}
                                  </>
                                ) : showShipping ? (
                                  <>
                                    <Grid2>{unitPriceField}{shippingField}</Grid2>
                                    {liveSummary}
                                    <Grid2>{discountField}{totalField}</Grid2>
                                  </>
                                ) : (
                                  <>
                                    <Grid2>{unitPriceField}{discountField}</Grid2>
                                    {liveSummary}
                                    {totalField}
                                  </>
                                )}
                              </>
                            );
                          }

                          // ۴. دسته‌های تک‌واحدی (تخم، تخم نطفه‌دار، تخم شکسته، پرنده بالغ)
                          if (healthyField) {
                            return (
                              <>
                                <Grid2>{qtyField}{healthyField}</Grid2>
                                {sexBreakdown}
                                {showShipping ? <Grid2>{unitPriceField}{shippingField}</Grid2> : unitPriceField}
                                {liveSummary}
                                <Grid2>{discountField}{totalField}</Grid2>
                              </>
                            );
                          }

                          return (
                            <>
                              <Grid2>{qtyField}{unitPriceField}</Grid2>
                              {sexBreakdown}
                              {liveSummary}
                              {showShipping ? <Grid2>{shippingField}{discountField}</Grid2> : discountField}
                              {totalField}
                            </>
                          );
                        })()}

                      </div>
                    )}
                  </div>
                );
              })}

              <Btn full onClick={addItem}>
                + {form.items.length === 0 ? 'افزودن اولین قلم' : 'افزودن قلم دیگر'}
              </Btn>
      </div>
      </div>

      {/* + دکمه تنظیم شرایط پرداخت (وقتی قیمت هنوز وارد نشده) */}
      {form.items.length > 0 && total === 0 && !showPaymentSection && (
        <button 
          type="button" 
          onClick={() => setShowPaymentSection(true)}
          style={{
            width: '100%', height: 40, marginBottom: 'var(--sp-4)',
            background: 'var(--card-solid)', border: '1px solid var(--border)', borderRadius: 'var(--r-md)', color: 'var(--text)',
            fontFamily: 'inherit', fontSize: 'var(--fs-sm)', fontWeight: 700,
            cursor: 'pointer', display: 'flex', alignItems: 'center',
            justifyContent: 'center', gap: 6
          }}
        >
          + تنظیم شرایط پرداخت (اختیاری)
        </button>
      )}

      {/* ====== پرداخت و تسویه ====== */}
      {(total > 0 || showPaymentSection) && form.items.length > 0 && (
        <>
        {form.partyId && (() => {
          const _unapplied = computeUnappliedAdvances(form.partyId);
          if (_unapplied <= 0.5) return null;
          const _use = form.useAdvance || false;
          return (
            <div style={{
              padding: '8px 12px',
              background: 'var(--accent-soft)',
              border: '1px solid var(--accent-border)',
              borderRadius: 'var(--r-md)',
              marginBottom: 8,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 8,
              flexWrap: 'wrap',
            }}>
              <div style={{ fontSize: 'var(--fs-sm)' }}>
                🪙 <b>پیش‌پرداخت موجود:</b> {fmt.money(_unapplied)}
              </div>
              <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', fontSize: 'var(--fs-sm)', fontWeight: 600 }}>
                <input
                  type="checkbox"
                  checked={_use}
                  onChange={e => setForm(f => ({ ...f, useAdvance: e.target.checked }))}
                  style={{ accentColor: 'var(--accent)', cursor: 'pointer' }}
                />
                مصرف در این فاکتور
              </label>
            </div>
          );
        })()}
        <div style={{
          border: '1.5px solid var(--border)',
          borderRadius: 'var(--r-md)',
          padding: 'var(--sp-3)',
        }}>
        <PaymentsSection
          form={form}
          setForm={setForm}
          total={total}
          paid={paid}
          rem={rem}
          expandedPaymentId={expandedPaymentId}
          setExpandedPaymentId={setExpandedPaymentId}
          addPayment={addPayment}
          updatePayment={updatePayment}
          removePayment={removePayment}
          showError={showError}
          markTouched={markTouched}
        />
        </div>
        </>
      )}

      

      {/* ====== یادداشت ====== */}
      <SectionTitle><span style={{ fontSize: 'var(--fs-sm)', lineHeight: 1, display: 'inline-block', marginLeft: 4 }}>📝</span> {t('label_notes')}</SectionTitle>
      
      <Textarea placeholder={t('label_description')} rows={3} minRows={3} value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value}))} />
    </Modal>
  );
}
