/**
 * ItemsFormModal — فرم افزودن/ویرایش قلم انبار
 */
import { useEffect, useMemo, useRef } from 'react';
import { useWatch } from 'react-hook-form';
import { z } from 'zod';
import { ModalFooter } from '../../../shr/components/ui/ModalFooter';
import { FormSection } from '../../../shr/components/ui/FormSection';
import { Grid2, Input, Modal, MoneyField, NumField, Textarea } from '../../../shr/components/ui';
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
  CATEGORY_DEFAULTS,
  UNIT_LABEL,
  CATEGORY_ICON,
  CATEGORY_LABEL,
  getCategorySpec,
  getDynamicPlaceholder,
  type ItemUnit,
  type ItemCategory,
} from '../store';
import HerbalForm from '../../../shr/components/HerbalForm';
import {
  MedicineUsageFields,
  FeedNutritionFields,
  EquipmentInfoFields,
} from '../../../shr/components/ItemCategoryFields';
import SubUnitEditor from '../../../shr/components/SubUnitEditor';
import { getItemIconOptions } from '../iconCatalog';
import { HELP } from '../../../shr/help/helpTexts';

const numOrNull = (s: unknown): number | null => {
  if (s === undefined || s === null || String(s).trim() === '') return null;
  const n = parseFloat(toEn(String(s)).replace('٫', '.'));
  return Number.isFinite(n) ? n : NaN;
};

const nonNegOrEmpty = (s: unknown, max = 1e15): boolean => {
  const n = numOrNull(s);
  if (n === null) return true;
  return Number.isFinite(n) && n >= 0 && n <= max;
};

function createItemFormSchema(existingItems: any[], editingId?: string) {
  return z
    .object({
      id: z.string().optional(),
      name: z.string().trim().min(1, MSG.required('نام قلم')).max(120, MSG.maxLength('نام قلم', 120)),
      category: z.custom<ItemCategory>((v) => typeof v === 'string' && v.trim().length > 0, {
        message: MSG.select(t('label_category')),
      }),
      subCategory: z.string().optional().default(''),
      unit: z.custom<ItemUnit>((v) => typeof v === 'string' && v.trim().length > 0, {
        message: MSG.select(t('label_unit')),
      }),
      icon: z.string().optional().default(''),
      iconManual: z.boolean().optional().default(false),
      subUnits: z.any().optional().default([]),
      initialStock: z.string().optional().default('').refine((v) => nonNegOrEmpty(v), MSG.nonNegativeNumber('موجودی اولیه')),
      minStock: z.string().optional().default('').refine((v) => nonNegOrEmpty(v), MSG.nonNegativeNumber('حداقل موجودی')),
      initialPrice: z.string().optional().default('').refine((v) => nonNegOrEmpty(v), MSG.nonNegativeNumber(t('label_unit_price'))),
      supplierId: z.string().optional().default(''),
      expireDate: z.string().optional().default(''),
      withdrawalDays: z.string().optional().default('').refine((v) => nonNegOrEmpty(v, 3650), MSG.range('دوره منع مصرف', 0, 3650)),
      storage: z.string().optional().default(''),
      herbalDetails: z.any().optional(),
      notes: z.string().max(1000, MSG.maxLength(t('label_notes'), 1000)).optional().default(''),
      _manual: z.any().optional(),
    })
    .superRefine((val, ctx) => {
      const trimmed = val.name.trim().toLowerCase();
      if (!trimmed) return;
      const dup = existingItems.find((x: any) => {
        if (editingId && x.id === editingId) return false;
        return String(x?.name || '').trim().toLowerCase() === trimmed;
      });
      if (dup) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['name'],
          message: MSG.duplicate('کالا', dup.name),
        });
      }
    });
}

const unitIcons: Record<string, string> = {
  kg: 'kg',
  g: 'unit_g',
  ton: 'unit_ton',
  l: 'liquid',
  ml: 'unit_ml',
  pcs: 'pcs',
  pack: 'pack',
  bag: 'sack_sealed_tag',
  vial: 'vial',
  dose: 'dose',
};

export interface ItemsFormModalProps {
  open: boolean;
  onClose: () => void;
  initialData: any;
  items: any[];
  suppliers: any[];
  halls: any[];
  currentStockForEdit: number;
  hasMovementsForEdit?: boolean;
  onSave: (data: any) => void;
}

export default function ItemsFormModal(props: ItemsFormModalProps) {
  const fmt = useFormat();
  const {
    open,
    onClose,
    initialData,
    items,
    suppliers,
    halls,
    currentStockForEdit,
    hasMovementsForEdit = false,
    onSave,
  } = props;

  const schema = useMemo(
    () => createItemFormSchema(items, initialData?.id),
    [items, initialData?.id],
  );

  const methods = useAppForm<any>({
    schema,
    defaultValues: initialData,
    liveValidateFields: ['name', 'category', 'unit', 'initialStock', 'minStock', 'withdrawalDays'],
  });

  const {
    control,
    setValue,
    handleSubmit,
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

  const watched = useWatch({ control }) || {};
  const isEditingWithHistory = Boolean(watched.id) && hasMovementsForEdit;
  const currentCat = (watched.category || 'consumable') as ItemCategory;
  const spec = getCategorySpec(currentCat);
  const extras = (CATEGORY_DEFAULTS as any)[currentCat];
  const isMedicine = currentCat === 'medicine' || currentCat === 'vaccine';
  const unitLabel = (UNIT_LABEL as any)[watched.unit] || t('unit_pcs');
  const dynamicNamePlaceholder = getDynamicPlaceholder(currentCat, watched.subCategory);
  const subSummary = spec.subcategories.map((s) => s.label).join('، ');

  const allowedUnitSet = new Set<ItemUnit>(spec.allowedUnits.filter((u) => u !== 'L'));
  if (watched.unit && watched.unit !== 'L') {
    allowedUnitSet.add(watched.unit as ItemUnit);
  }
  const unitOptions = Array.from(allowedUnitSet).map((u) => ({
    value: u,
    label: UNIT_LABEL[u],
    icon: unitIcons[u] || 'scale',
  }));

  const initStockNum = parseFloat(toEn(String(watched.initialStock || ''))) || 0;
  const initPriceNum = parseFloat(toEn(String(watched.initialPrice || ''))) || 0;
  const initTotalValue = initStockNum > 0 && initPriceNum > 0 ? Math.round(initStockNum * initPriceNum) : 0;

  const onSubmit = handleSubmit((data) => {
    clearBusinessError();
    onSave(data);
  });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={watched.id ? 'ویرایش قلم' : 'افزودن قلم'}
      footer={
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, width: '100%' }}>
          <FormErrorSummary errors={errors} isSubmitted={isSubmitted} />
          <ModalFooter
            actions={[
              { label: t('action_save'), role: 'primary', onClick: onSubmit, disabled: isSaveDisabled(Boolean(watched.id)) },
              { label: t('action_cancel'), role: 'secondary', onClick: onClose },
            ]}
          />
        </div>
      }
    >
      <FormSection icon="inventory" title="قلم" divided={false}>
        <Grid2>
          <FormField
            control={control}
            name="category"
            label={t('label_category')}
            required
            locked={isEditingWithHistory}
            render={(field) => (
              <SmartSelect
                value={field.value}
                disabled={isEditingWithHistory}
                modalTitle="دسته بندی قلم"
                options={(Object.keys(CATEGORY_LABEL) as ItemCategory[]).map((c) => {
                  const cSpec = getCategorySpec(c);
                  return {
                    value: c,
                    label: CATEGORY_LABEL[c],
                    icon: cSpec.icon || (CATEGORY_ICON as any)[c] || 'inventory',
                  };
                })}
                onChange={(v) => {
                  if (isEditingWithHistory) return;
                  const newCat = v as ItemCategory;
                  const nextSpec = getCategorySpec(newCat);
                  const def = CATEGORY_DEFAULTS[newCat];
                  const firstSub = nextSpec.subcategories[0];
                  const manual = watched._manual || {};
                  const nextSub = manual.subCategory ? watched.subCategory : (firstSub?.id || '');
                  const subSpec = nextSpec.subcategories.find((s) => s.id === nextSub);
                  field.onChange(newCat);
                  setValue('subCategory', nextSub, { shouldDirty: true });
                  setValue('unit', manual.unit ? watched.unit : (subSpec?.defaultUnit || nextSpec.defaultUnit), { shouldDirty: true });
                  setValue('storage', manual.storage ? watched.storage : (subSpec?.storageDefault || nextSpec.storageDefault), { shouldDirty: true });
                  if (!(manual.icon || watched.iconManual)) {
                    setValue('icon', getWhsItemIcon(watched.name, newCat, nextSpec.icon), { shouldDirty: true });
                  }
                  setValue('expireDate', def.needsExpiry ? watched.expireDate : '', { shouldDirty: true });
                  setValue('withdrawalDays', def.needsWithdrawal ? watched.withdrawalDays : '', { shouldDirty: true });
                }}
              />
            )}
          />
          <FormField
            control={control}
            name="subCategory"
            label="زیردسته"
            render={(field) => (
              <SmartSelect
                value={field.value || ''}
                modalTitle="انتخاب زیردسته"
                placeholder="انتخاب زیردسته"
                options={spec.subcategories.map((s) => ({
                  value: s.id,
                  label: s.label,
                  icon: s.icon || spec.icon,
                  badge: s.badge,
                }))}
                onChange={(v) => {
                  const subId = String(v || '');
                  const subSpec = spec.subcategories.find((s) => s.id === subId);
                  const manual = watched._manual || {};
                  field.onChange(subId);
                  setValue('_manual', { ...manual, subCategory: true }, { shouldDirty: true });
                  if (!manual.unit && subSpec?.defaultUnit) setValue('unit', subSpec.defaultUnit, { shouldDirty: true });
                  if (!manual.storage && subSpec?.storageDefault) setValue('storage', subSpec.storageDefault, { shouldDirty: true });
                }}
              />
            )}
          />
        </Grid2>

        {subSummary && (
          <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--muted)', marginTop: -4 }}>
            زیرمجموعه‌ها: {subSummary}
          </div>
        )}

        <FormField
          control={control}
          name="name"
          label="نام قلم"
          required
          render={(field) => (
            <Input
              placeholder={dynamicNamePlaceholder}
              value={field.value}
              onChange={(e) => {
                clearBusinessError();
                const nextName = e.target.value;
                field.onChange(nextName);
                const manual = watched._manual || {};
                setValue('_manual', { ...manual, name: true }, { shouldDirty: true });
                if (!(manual.icon || watched.iconManual)) {
                  setValue('icon', getWhsItemIcon(nextName, currentCat, spec.icon), { shouldDirty: true });
                }
              }}
            />
          )}
        />

        <Grid2>
          <FormField
            control={control}
            name="unit"
            label={t('label_unit')}
            required
            locked={isEditingWithHistory}
            render={(field) => (
              <SmartSelect
                value={field.value}
                disabled={isEditingWithHistory}
                modalTitle="واحد اندازه‌گیری"
                options={unitOptions}
                onChange={(v) => {
                  if (isEditingWithHistory) return;
                  field.onChange(v as ItemUnit);
                  setValue('_manual', { ...(watched._manual || {}), unit: true }, { shouldDirty: true });
                }}
              />
            )}
          />
          <FormField
            control={control}
            name="icon"
            label="آیکون قلم"
            render={(field) => (
              <SmartSelect
                value={field.value || getWhsItemIcon(watched.name, currentCat, spec.icon)}
                modalTitle="انتخاب آیکون قلم"
                onChange={(v) => {
                  field.onChange(v);
                  setValue('iconManual', true, { shouldDirty: true });
                  setValue('_manual', { ...(watched._manual || {}), icon: true }, { shouldDirty: true });
                }}
                options={getItemIconOptions(currentCat)}
              />
            )}
          />
        </Grid2>

        <SubUnitEditor
          subUnits={watched.subUnits || []}
          onChange={(next) => setValue('subUnits', next, { shouldDirty: true })}
          unitLabel={unitLabel}
          presets={spec.suggestedSubUnits}
        />

        {!watched.id || !hasMovementsForEdit ? (
          <Grid2>
            <FormField
              control={control}
              name="initialStock"
              label="موجودی اولیه"
              render={(field) => (
                <NumField placeholder="۰" value={field.value} onChange={(e) => field.onChange(e.target.value)} unit={unitLabel} min={0} />
              )}
            />
            <FormField
              control={control}
              name="minStock"
              label="حداقل موجودی"
              render={(field) => (
                <NumField placeholder="۰" value={field.value} onChange={(e) => field.onChange(e.target.value)} unit={unitLabel} min={0} />
              )}
            />
          </Grid2>
        ) : (
          <Grid2>
            <FormField
              control={control}
              name="initialStock"
              label="موجودی فعلی"
              render={() => (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 12px', background: 'var(--input-bg)', border: '1px dashed var(--border)', borderRadius: 'var(--r-sm)', fontFamily: 'inherit', fontSize: 'var(--fs-base)', color: 'var(--text)', fontWeight: 700, minHeight: 38 }}>
                  <span>{fmt.num(currentStockForEdit)}</span>
                  <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--muted)', fontWeight: 500 }}>{unitLabel}</span>
                </div>
              )}
            />
            <FormField
              control={control}
              name="minStock"
              label="حداقل موجودی"
              render={(field) => (
                <NumField placeholder="۰" value={field.value} onChange={(e) => field.onChange(e.target.value)} unit={unitLabel} min={0} />
              )}
            />
          </Grid2>
        )}

        <Grid2>
          {(!watched.id || !hasMovementsForEdit) && (
            <FormField
              control={control}
              name="initialPrice"
              label={`قیمت هر ${unitLabel}`}
              render={(field) => (
                <MoneyField placeholder="۰" value={field.value} onChange={(e) => field.onChange(e.target.value)} />
              )}
            />
          )}
          <FormField
            control={control}
            name="supplierId"
            label="تأمین‌کننده"
            render={(field) => (
              <SmartSelect
                value={field.value}
                onChange={(v) => field.onChange(v)}
                options={suppliers.map((c) => ({
                  value: c.id,
                  label: c.name,
                  subtitle: (s => s.phone || undefined)(c),
                  icon: 'contact_user',
                }))}
                placeholder="انتخاب فروشنده"
                modalTitle="انتخاب فروشنده"
              />
            )}
          />
        </Grid2>

        {initTotalValue > 0 && (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 'var(--pad-tight) var(--pad-normal)', background: 'var(--accent-soft)', color: 'var(--accent)', borderRadius: 'var(--r-sm)', fontSize: 'var(--fs-xs)', fontWeight: 700 }}>
            <span>ارزش کل موجودی اولیه:</span>
            <span>{fmt.money(initTotalValue, { withUnit: false })} {t('unit_toman')}</span>
          </div>
        )}
      </FormSection>

      {!!extras && ((extras.needsExpiry && initStockNum > 0) || extras.needsWithdrawal || extras.needsStorage || isMedicine) && (
        <FormSection icon="tag" title="تکمیلی" divided={false}>
          {extras.needsExpiry && initStockNum > 0 && (
            <Grid2>
              <FormField
                control={control}
                name="expireDate"
                label="تاریخ انقضا"
                render={(field) => (
                  <DatePicker value={field.value} onChange={(v) => field.onChange(v)} />
                )}
              />
            </Grid2>
          )}
          {(extras.needsWithdrawal || extras.needsStorage) && (
            <Grid2>
              {extras.needsWithdrawal && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 0, minWidth: 0 }}>
                  <FormField
                    control={control}
                    name="withdrawalDays"
                    label="دوره منع مصرف"
                    render={(field) => (
                      <NumField placeholder="۰" value={field.value} onChange={(e) => field.onChange(e.target.value)} unit={t('unit_day')} min={0} />
                    )}
                  />
                  {!errors.withdrawalDays && <FieldHint fieldPath="whs.withdrawalDays" value={watched.withdrawalDays} />}
                </div>
              )}
              {extras.needsStorage && (
                <FormField
                  control={control}
                  name="storage"
                  label="نگهداری"
                  render={(field) => (
                    <SmartSelect
                      value={field.value}
                      modalTitle="شرایط نگهداری"
                      options={[
                        { value: 'room', label: 'دمای اتاق', icon: 'climate' },
                        { value: 'fridge', label: 'یخچال (۲-۸°)', icon: 'cooling_snow' },
                        { value: 'freezer', label: 'فریزر', icon: 'cooling' },
                      ]}
                      onChange={(v) => {
                        field.onChange(v);
                        setValue('_manual', { ...(watched._manual || {}), storage: true }, { shouldDirty: true });
                      }}
                    />
                  )}
                />
              )}
            </Grid2>
          )}
          {isMedicine && (
            <MedicineUsageFields
              form={watched}
              update={(patch) => {
                Object.entries(patch).forEach(([k, v]) => setValue(k, v, { shouldDirty: true }));
              }}
              showError={(k) => (errors as any)[k]?.message}
              markTouched={() => {}}
            />
          )}
        </FormSection>
      )}

      {currentCat === 'herbal' && (
        <FormSection icon="herbal" title="گیاهی" divided={false}>
          <HerbalForm
            item={watched}
            hideIdentityFields
            updateItem={(patch: any) => {
              const merged = {
                ...patch,
                herbalDetails: {
                  ...(watched.herbalDetails || {}),
                  ...(patch.herbalDetails || {}),
                  name: watched.name,
                  form: watched.subCategory || (patch.herbalDetails?.form ?? ''),
                },
              };
              Object.entries(merged).forEach(([k, v]) => setValue(k, v, { shouldDirty: true }));
            }}
          />
        </FormSection>
      )}

      {currentCat === 'feed' && (
        <FormSection icon="feed" title="تغذیه" divided={false}>
          <FeedNutritionFields
            form={watched}
            update={(patch) => {
              Object.entries(patch).forEach(([k, v]) => setValue(k, v, { shouldDirty: true }));
            }}
          />
        </FormSection>
      )}

      {currentCat === 'equipment' && (
        <FormSection icon="gear_config" title={t('equipment_item')} divided={false}>
          <EquipmentInfoFields
            form={watched}
            update={(patch) => {
              Object.entries(patch).forEach(([k, v]) => setValue(k, v, { shouldDirty: true }));
            }}
            halls={halls}
          />
        </FormSection>
      )}

      <FormField
        control={control}
        name="notes"
        label={t('label_notes')}
        render={(field) => (
          <Textarea placeholder="مثلاً یادداشت یا توضیح تکمیلی" value={field.value} onChange={(e) => field.onChange(e.target.value)} />
        )}
      />
    </Modal>
  );
}
