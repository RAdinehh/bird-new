/**
 * MoveFormModal — فرم افزودن/ویرایش حرکت انبار
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { useWatch } from 'react-hook-form';
import { z } from 'zod';
import { ModalFooter } from '../../../shr/components/ui/ModalFooter';
import { FormSection } from '../../../shr/components/ui/FormSection';
import { Field, Grid2, Modal, MoneyField, NumField, Textarea } from '../../../shr/components/ui';
import { AlertBox } from '../../../shr/components/ui/AlertBox';
import { useAppForm } from '../../../shr/components/form/useAppForm';
import { FormField } from '../../../shr/components/form/FormField';
import { FormErrorSummary } from '../../../shr/components/form/FormErrorSummary';
import { MSG } from '../../../shr/validation/errorMessages';
import { t } from '../../../shr/domain/dictionary';
import { useFormat } from '../../../shr/units/useFormat';
import { toEn } from '../../../shr/utils/fa';
import DatePicker from '../../../shr/components/DatePicker';
import SmartSelect from '../../../shr/components/SmartSelect';
import { FieldHint } from '../../../shr/intelligence';
import { getWhsItemIcon } from '../helpers';
import {
  useWhs,
  MOVEMENT_REASON,
  UNIT_LABEL,
  getStockAt,
  CATEGORY_ICON,
  CATEGORY_LABEL,
  type MovementType,
  type MovementReason,
  type Item,
} from '../store';
import { getEffectiveExpiry } from '../analytics';
import type { Person } from '../../ctc/store';
import type { F } from '../MovesPage';

const REASONS_BY_TYPE: Record<MovementType, MovementReason[]> = {
  in: ['purchase', 'gift', 'return', 'adjustment'],
  out: ['consumption', 'sale', 'loss', 'gift', 'adjustment'],
  adjust: ['adjustment'],
};

function createMoveFormSchema() {
  return z
    .object({
      type: z.custom<MovementType>((v) => v === 'in' || v === 'out' || v === 'adjust', {
        message: MSG.select('نوع گردش'),
      }),
      reason: z.custom<MovementReason>((v) => typeof v === 'string' && v.trim().length > 0, {
        message: MSG.select('دلیل'),
      }),
      itemId: z.string().min(1, MSG.select('کالا')),
      quantity: z.string().trim().min(1, MSG.required(t('unit_count'))).refine((v) => {
        const n = parseFloat(toEn(v).replace('٫', '.'));
        return Number.isFinite(n) && n > 0;
      }, MSG.positiveNumber(t('unit_count'))),
      unitPrice: z.string().optional().default(''),
      date: z.string().trim().min(1, MSG.required(t('label_date'))),
      partyId: z.string().optional().default(''),
      notes: z.string().max(1000, MSG.maxLength(t('label_notes'), 1000)).optional().default(''),
    })
    .superRefine((val, ctx) => {
      if ((val.reason === 'purchase' || val.reason === 'sale') && !val.partyId) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['partyId'],
          message: MSG.select(val.reason === 'purchase' ? 'تأمین‌کننده' : 'مشتری'),
        });
      }
    });
}

interface Props {
  open: boolean;
  onClose: () => void;
  initialData: F;
  items: Item[];
  filteredContacts: Person[];
  onSave: (data: F) => string | void;
}

export default function MoveFormModal({
  open,
  onClose,
  initialData,
  items,
  filteredContacts,
  onSave,
}: Props) {
  const fmt = useFormat();
  const movements = useWhs((s) => s.movements);
  const schema = useMemo(() => createMoveFormSchema(), []);

  const methods = useAppForm<F>({
    schema,
    defaultValues: initialData,
    liveValidateFields: ['itemId', 'quantity', 'partyId'],
  });

  const {
    control,
    setValue,
    handleSubmit,
    setBusinessError,
    clearBusinessError,
    isSaveDisabled,
    formState: { errors, isSubmitted },
  } = methods;

  const wasOpenRef = useRef(false);
  useEffect(() => {
    if (open && !wasOpenRef.current) {
      methods.reset(initialData);
    }
    wasOpenRef.current = open;
  }, [open, initialData, methods]);

  const watched = useWatch({ control }) || initialData;
  const selectedItem = items.find((i) => i.id === watched.itemId);
  const subUnits = (selectedItem?.subUnits || []).filter((s) => s.name && s.factor > 0);
  const [subUnitIdx, setSubUnitIdx] = useState<number>(-1);
  const [subQty, setSubQty] = useState<string>('');
  useEffect(() => {
    setSubUnitIdx(-1);
    setSubQty('');
  }, [watched.itemId, open]);

  const activeSub = subUnitIdx >= 0 ? subUnits[subUnitIdx] : null;
  const fefoInfo = watched.type === 'out' && selectedItem ? getEffectiveExpiry(selectedItem, movements) : null;
  const currentStock = selectedItem ? getStockAt(selectedItem, (watched as { locationId?: string }).locationId || 'stock') : 0;
  const isAdjustment = watched.type === 'adjust';
  const isPurchase = watched.reason === 'purchase';
  const isSale = watched.reason === 'sale';
  const partyRequired = isPurchase || isSale;
  const partyLabel = isPurchase ? 'تأمین‌کننده' : isSale ? 'مشتری' : 'طرف';

  const onSubmit = handleSubmit((data) => {
    clearBusinessError();
    const err = onSave(data);
    if (err) {
      setBusinessError(err);
    }
  });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="ثبت گردش انبار"
      footer={
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, width: '100%' }}>
          <FormErrorSummary errors={errors} isSubmitted={isSubmitted} />
          <ModalFooter
            actions={[
              { label: t('action_save'), role: 'primary', onClick: onSubmit, disabled: isSaveDisabled(false) },
              { label: t('action_cancel'), role: 'secondary', onClick: onClose },
            ]}
          />
        </div>
      }
    >
      <FormSection icon="whs" title="گردش" divided={false}>
        <Grid2>
          <FormField
            control={control}
            name="type"
            label="نوع گردش"
            required
            render={(field) => (
              <SmartSelect
                value={field.value}
                modalTitle="نوع عملیات"
                options={[
                  { value: 'in', label: 'ورود به انبار', icon: 'stock_in' },
                  { value: 'out', label: 'خروج از انبار', icon: 'stock_out' },
                ]}
                onChange={(v) => {
                  const newType = v as MovementType;
                  const validReasons = REASONS_BY_TYPE[newType];
                  const curReason = watched.reason;
                  const newReason: MovementReason = curReason && validReasons.includes(curReason) ? curReason : (validReasons[0] ?? 'purchase');
                  field.onChange(newType);
                  setValue('reason', newReason, { shouldDirty: true, shouldValidate: true });
                }}
              />
            )}
          />
          <FormField
            control={control}
            name="reason"
            label="دلیل"
            required
            render={(field) => (
              <SmartSelect
                value={field.value}
                modalTitle="دلیل"
                options={REASONS_BY_TYPE[watched.type || 'in'].map((r) => {
                  const reasonIcons: Record<string, string> = {
                    purchase: 'purchase',
                    consumption: 'consumable',
                    sale: 'cash',
                    gift: 'gift',
                    loss: 'alert_important',
                    adjustment: 'action_edit',
                    return: 'undo_reset',
                  };
                  const cleanLabel = String(MOVEMENT_REASON[r]).replace(/^[^؀-ۿa-zA-Z0-9]+s*/, '');
                  return { value: r, label: cleanLabel, icon: reasonIcons[r] || (watched.type === 'out' ? 'stock_out' : 'stock_in') };
                })}
                onChange={(v) => field.onChange(v as MovementReason)}
              />
            )}
          />
        </Grid2>

        <FormField
          control={control}
          name="itemId"
          label="کالا"
          required
          hint={selectedItem ? `موجودی فعلی — ${fmt.num(currentStock)} ${UNIT_LABEL[selectedItem.unit]}` : undefined}
          render={(field) => (
            <SmartSelect
              value={field.value}
              onChange={(v) => field.onChange(v)}
              options={items.map((it) => ({
                value: it.id,
                label: it.name,
                subtitle: `${fmt.num(it.currentStock)} ${UNIT_LABEL[it.unit]}`,
                group: it.category,
                icon: it.icon || getWhsItemIcon(it.name, it.category, (CATEGORY_ICON as any)[it.category]),
              }))}
              groupLabels={Object.fromEntries(Object.entries(CATEGORY_LABEL).map(([k, v]) => [k, v])) as Record<string, string>}
              groupIcons={Object.fromEntries(Object.entries(CATEGORY_ICON).map(([k, v]) => [k, v])) as Record<string, string>}
              placeholder={t('label_select_placeholder')}
              modalTitle="انتخاب کالای انبار"
            />
          )}
        />
      </FormSection>

      <FormSection icon="stats" title="جزئیات" divided={false}>
        <Grid2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 0, minWidth: 0 }}>
            <FormField
              control={control}
              name="quantity"
              label={t('unit_count')}
              required
              hint={activeSub && Number(watched.quantity) > 0 && selectedItem ? `معادل ${fmt.num(Number(watched.quantity))} ${UNIT_LABEL[selectedItem.unit]}` : undefined}
              render={(field) => (
                <>
                  <NumField
                    placeholder="۰"
                    value={activeSub ? subQty : field.value}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                      const raw = e.target.value;
                      if (activeSub) {
                        setSubQty(raw);
                        const n = Number(raw);
                        setValue('quantity', raw === '' || isNaN(n) ? '' : String(Number((n * activeSub.factor).toFixed(4))), { shouldDirty: true, shouldValidate: true });
                      } else {
                        field.onChange(raw);
                      }
                    }}
                    unit={activeSub ? activeSub.name : (selectedItem ? UNIT_LABEL[selectedItem.unit] : '')}
                    max={watched.type === 'out' ? (activeSub ? Number((currentStock / activeSub.factor).toFixed(4)) : currentStock) : undefined}
                    min={0}
                  />
                  {subUnits.length > 0 && selectedItem ? (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 6 }}>
                      <button
                        type="button"
                        onClick={() => { setSubUnitIdx(-1); setSubQty(''); }}
                        style={{
                          padding: '2px 8px', borderRadius: 'var(--r-sm)', fontSize: 'var(--fs-xs)', fontWeight: 600, cursor: 'pointer',
                          border: subUnitIdx === -1 ? '1px solid var(--accent)' : '1px solid var(--border)',
                          background: subUnitIdx === -1 ? 'var(--accent-soft)' : 'var(--card)',
                          color: subUnitIdx === -1 ? 'var(--accent)' : 'var(--muted)',
                        }}
                      >
                        {UNIT_LABEL[selectedItem.unit]}
                      </button>
                      {subUnits.map((su, idx) => (
                        <button
                          key={`${su.name}-${idx}`}
                          type="button"
                          onClick={() => {
                            setSubUnitIdx(idx);
                            const baseNum = Number(watched.quantity);
                            setSubQty(baseNum > 0 ? String(Number((baseNum / su.factor).toFixed(4))) : '');
                          }}
                          style={{
                            padding: '2px 8px', borderRadius: 'var(--r-sm)', fontSize: 'var(--fs-xs)', fontWeight: 600, cursor: 'pointer',
                            border: subUnitIdx === idx ? '1px solid var(--accent)' : '1px solid var(--border)',
                            background: subUnitIdx === idx ? 'var(--accent-soft)' : 'var(--card)',
                            color: subUnitIdx === idx ? 'var(--accent)' : 'var(--muted)',
                          }}
                        >
                          {su.name} ({fmt.num(su.factor)})
                        </button>
                      ))}
                    </div>
                  ) : null}
                </>
              )}
            />
            {!errors.quantity && <FieldHint fieldPath={selectedItem ? `whs.qty_${selectedItem.unit}` : ''} value={watched.quantity} context={{ itemId: watched.itemId }} />}
          </div>
          <FormField
            control={control}
            name="unitPrice"
            label={t('label_unit_price')}
            render={(field) => (
              <MoneyField placeholder="۰" value={field.value} onChange={(e: React.ChangeEvent<HTMLInputElement>) => field.onChange(e.target.value)} />
            )}
          />
        </Grid2>

        {fefoInfo && fefoInfo.source === 'batch' && fefoInfo.nearestDate ? (
          <AlertBox tone="warn">
            اولویت مصرف (FEFO): نزدیک‌ترین بچ با تاریخ انقضای {fmt.date(fefoInfo.nearestDate)}
          </AlertBox>
        ) : null}

        {!isAdjustment ? (
          <Grid2>
            <FormField
              control={control}
              name="date"
              label={t('label_date')}
              required
              render={(field) => (
                <DatePicker value={field.value} onChange={(v) => field.onChange(v)} autoToday />
              )}
            />
            <FormField
              control={control}
              name="partyId"
              label={partyLabel}
              required={partyRequired}
              hint={partyRequired ? undefined : t('label_optional')}
              render={(field) => (
                filteredContacts.length === 0 ? (
                  <AlertBox tone="warn" variant="dashed">
                    {isPurchase ? 'هیچ فروشنده‌ای تعریف نشده' : isSale ? 'هیچ مشتری‌ای تعریف نشده' : 'مخاطبی تعریف نشده'}
                  </AlertBox>
                ) : (
                  <SmartSelect
                    value={field.value}
                    onChange={(v) => field.onChange(v)}
                    options={filteredContacts.map((c) => ({
                      value: c.id,
                      label: c.name,
                      subtitle: c.roles.length > 0
                        ? c.roles.map((r) => r === 'customer' ? 'مشتری' : r === 'supplier' ? t('seller') : t('role_worker')).join('، ')
                        : undefined,
                      icon: 'contact_user',
                    }))}
                    placeholder={partyRequired ? `— انتخاب ${partyLabel} —` : '— بدون مخاطب —'}
                    modalTitle={`انتخاب ${partyLabel}`}
                  />
                )
              )}
            />
          </Grid2>
        ) : (
          <FormField
            control={control}
            name="date"
            label={t('label_date')}
            required
            render={(field) => (
              <DatePicker value={field.value} onChange={(v) => field.onChange(v)} autoToday />
            )}
          />
        )}
      </FormSection>

      <FormSection icon="daily_log" title={t('label_description')} divided={false}>
        <FormField
          control={control}
          name="notes"
          label={t('label_notes')}
          render={(field) => (
            <Textarea placeholder={t('label_description')} value={field.value} onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => field.onChange(e.target.value)} />
          )}
        />
      </FormSection>
    </Modal>
  );
}
