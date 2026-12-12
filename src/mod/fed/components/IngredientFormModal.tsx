/**
 * IngredientFormModal — فرم افزودن/ویرایش ماده اولیه
 */
import { useEffect, useMemo, useRef } from 'react';
import { z } from 'zod';
import { ModalFooter } from '../../../shr/components/ui/ModalFooter';
import { FormSection } from '../../../shr/components/ui/FormSection';
import { Grid2, Input, Modal, MoneyField, NumField, Textarea } from '../../../shr/components/ui';
import { useAppForm } from '../../../shr/components/form/useAppForm';
import { FormField } from '../../../shr/components/form/FormField';
import { FormErrorSummary } from '../../../shr/components/form/FormErrorSummary';
import { MSG } from '../../../shr/validation/errorMessages';
import { t } from '../../../shr/domain/dictionary';
import { getWhsItemIcon } from '../../whs/helpers';
import { getSmartFeedIcon, type AppIconKey } from '../../../shr/icons/AppIcons';
import SmartSelect from '../../../shr/components/SmartSelect';
import { CATEGORY_LABEL, CATEGORY_ICON, type IngredientCategory } from '../store';
import { INGREDIENT_STANDARDS } from '../standards';
import type { F } from '../types-ingredients';
import { toEn } from '../../../shr/utils/fa';

const numOrNull = (s: string | undefined): number | null => {
  if (!s || !String(s).trim()) return null;
  const n = parseFloat(toEn(String(s)).replace('٫', '.'));
  return Number.isFinite(n) ? n : NaN;
};

const nonNegOrEmpty = (s: string | undefined, max = 1e15): boolean => {
  const n = numOrNull(s);
  if (n === null) return true;
  return Number.isFinite(n) && n >= 0 && n <= max;
};

function createIngredientFormSchema(existingIngredients: any[], editingId?: string): z.ZodType<F, z.ZodTypeDef, unknown> {
  return z
    .object({
      id: z.string().optional(),
      name: z.string().trim().min(1, MSG.required('نام ماده')).max(100, MSG.maxLength('نام ماده', 100)),
      category: z.custom<IngredientCategory>((v) => typeof v === 'string' && v.trim().length > 0, {
        message: MSG.select(t('label_category')),
      }),
      protein: z.string().optional().default('').refine((v) => nonNegOrEmpty(v, 100), MSG.range('پروتئین خام', 0, 100)),
      energy: z.string().optional().default('').refine((v) => nonNegOrEmpty(v, 10000), MSG.nonNegativeNumber(t('nutrient_energy'))),
      fat: z.string().optional().default('').refine((v) => nonNegOrEmpty(v, 100), MSG.range('چربی', 0, 100)),
      fiber: z.string().optional().default('').refine((v) => nonNegOrEmpty(v, 100), MSG.range('فیبر', 0, 100)),
      calcium: z.string().optional().default('').refine((v) => nonNegOrEmpty(v, 100), MSG.range(t('calcium'), 0, 100)),
      phosphorus: z.string().optional().default('').refine((v) => nonNegOrEmpty(v, 100), MSG.range(t('nutrient_phosphorus'), 0, 100)),
      methionine: z.string().optional().default('').refine((v) => nonNegOrEmpty(v, 100), MSG.range(t('nutrient_methionine'), 0, 100)),
      lysine: z.string().optional().default('').refine((v) => nonNegOrEmpty(v, 100), MSG.range(t('nutrient_lysine'), 0, 100)),
      minPercent: z.string().optional().default('').refine((v) => nonNegOrEmpty(v, 100), MSG.range('حداقل', 0, 100)),
      maxPercent: z.string().optional().default('').refine((v) => nonNegOrEmpty(v, 100), MSG.range('حداکثر', 0, 100)),
      price: z.string().optional().default('').refine((v) => nonNegOrEmpty(v), MSG.nonNegativeNumber('قیمت دستی')),
      stockItemId: z.string().optional().default(''),
      standardKey: z.string().optional().default(''),
      notes: z.string().max(1000, MSG.maxLength(t('label_notes'), 1000)).optional().default(''),
    })
    .superRefine((val, ctx) => {
      const trimmed = val.name.trim().toLowerCase();
      if (!trimmed) return;
      const dup = existingIngredients.find((x: any) => {
        if (editingId && x.id === editingId) return false;
        return String(x?.name || '').trim().toLowerCase() === trimmed;
      });
      if (dup) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['name'],
          message: MSG.duplicate('ماده اولیه', dup.name),
        });
      }
      const minP = numOrNull(val.minPercent);
      const maxP = numOrNull(val.maxPercent);
      if (minP !== null && maxP !== null && maxP > 0 && minP > maxP) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['maxPercent'],
          message: 'حداکثر نمی‌تواند کمتر از حداقل باشد.',
        });
      }
    });
}

interface Props {
  open: boolean;
  onClose: () => void;
  initialData: F;
  ingredients: any[];
  items: any[];
  onSave: (data: F) => void;
}

export default function IngredientFormModal({
  open,
  onClose,
  initialData,
  ingredients,
  items,
  onSave,
}: Props) {
  const schema = useMemo<z.ZodType<F, z.ZodTypeDef, unknown>>(
    () => createIngredientFormSchema(ingredients, initialData.id),
    [ingredients, initialData.id],
  );

  const methods = useAppForm<F>({
    schema,
    defaultValues: initialData,
    liveValidateFields: ['name', 'minPercent', 'maxPercent', 'protein', 'energy'],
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

  const handlePickLibrary = (key: string) => {
    setValue('standardKey', key, { shouldDirty: true });
    const st = INGREDIENT_STANDARDS.find((x) => x.key === key);
    if (!st) return;
    setValue('name', st.name, { shouldDirty: true, shouldValidate: true });
    setValue('category', st.category, { shouldDirty: true, shouldValidate: true });
    setValue('protein', st.protein != null ? String(st.protein) : '', { shouldDirty: true });
    setValue('energy', st.energy != null ? String(st.energy) : '', { shouldDirty: true });
    setValue('fat', st.fat != null ? String(st.fat) : '', { shouldDirty: true });
    setValue('fiber', st.fiber != null ? String(st.fiber) : '', { shouldDirty: true });
    setValue('calcium', st.calcium != null ? String(st.calcium) : '', { shouldDirty: true });
    setValue('phosphorus', st.phosphorus != null ? String(st.phosphorus) : '', { shouldDirty: true });
    setValue('methionine', st.methionine != null ? String(st.methionine) : '', { shouldDirty: true });
    setValue('lysine', st.lysine != null ? String(st.lysine) : '', { shouldDirty: true });
    setValue('minPercent', st.minPercent != null ? String(st.minPercent) : '', { shouldDirty: true });
    setValue('maxPercent', st.maxPercent != null ? String(st.maxPercent) : '', { shouldDirty: true });
  };

  const onSubmit = handleSubmit((data) => {
    clearBusinessError();
    onSave(data);
  });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initialData.id ? 'ویرایش ماده' : 'افزودن ماده اولیه'}
      footer={
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, width: '100%' }}>
          <FormErrorSummary errors={errors} isSubmitted={isSubmitted} />
          <ModalFooter
            actions={[
              { label: t('action_save'), role: 'primary', onClick: onSubmit, disabled: isSaveDisabled(Boolean(initialData.id)) },
              { label: t('action_cancel'), role: 'secondary', onClick: onClose },
            ]}
          />
        </div>
      }
    >
      <FormSection icon="tag" title="هویت" divided={false}>
        {!initialData.id && (
          <FormField
            control={control}
            name="standardKey"
            label="انتخاب از کتابخانه"
            hint="یکی از مواد پیش‌فرض را انتخاب کنید"
            render={(field) => (
              <SmartSelect
                value={field.value}
                onChange={(v) => handlePickLibrary(String(v || ''))}
                options={INGREDIENT_STANDARDS.map((st) => ({
                  value: st.key,
                  label: st.name,
                  icon: getSmartFeedIcon(st.name, (CATEGORY_ICON[st.category] || 'feed') as AppIconKey),
                }))}
                placeholder="— انتخاب از کتابخانه (اختیاری) —"
                modalTitle="انتخاب از کتابخانه"
              />
            )}
          />
        )}

        <FormField
          control={control}
          name="name"
          label="نام ماده"
          required
          render={(field) => (
            <Input
              placeholder={t('label_name')}
              value={field.value}
              onChange={(e) => {
                clearBusinessError();
                field.onChange(e.target.value);
              }}
            />
          )}
        />

        <Grid2>
          <FormField
            control={control}
            name="category"
            label={t('label_category')}
            required
            render={(field) => (
              <SmartSelect
                value={field.value}
                onChange={(v) => v && field.onChange(v as IngredientCategory)}
                options={(Object.keys(CATEGORY_LABEL) as IngredientCategory[]).map((c) => ({
                  value: c,
                  label: CATEGORY_LABEL[c],
                  icon: CATEGORY_ICON[c],
                }))}
                modalTitle="انتخاب دسته"
              />
            )}
          />
          <FormField
            control={control}
            name="price"
            label="قیمت دستی"
            hint="اگر پر شود، بر قیمت انبار اولویت دارد"
            render={(field) => (
              <MoneyField placeholder="۰" value={field.value} onChange={(e) => field.onChange(e.target.value)} />
            )}
          />
        </Grid2>
      </FormSection>

      <FormSection icon="feed" title="ترکیبات" divided={false}>
        <Grid2>
          <FormField control={control} name="protein" label="پروتئین خام" render={(field) => (
            <NumField value={field.value} onChange={(e) => field.onChange(e.target.value)} unit="٪" min={0} />
          )} />
          <FormField control={control} name="energy" label="انرژی (kcal/kg)" render={(field) => (
            <NumField value={field.value} onChange={(e) => field.onChange(e.target.value)} min={0} unit="kcal" />
          )} />
        </Grid2>
        <Grid2>
          <FormField control={control} name="fat" label="چربی" render={(field) => (
            <NumField value={field.value} onChange={(e) => field.onChange(e.target.value)} unit="٪" min={0} />
          )} />
          <FormField control={control} name="fiber" label="فیبر" render={(field) => (
            <NumField value={field.value} onChange={(e) => field.onChange(e.target.value)} unit="٪" min={0} />
          )} />
        </Grid2>
        <Grid2>
          <FormField control={control} name="calcium" label={t('calcium')} render={(field) => (
            <NumField value={field.value} onChange={(e) => field.onChange(e.target.value)} unit="٪" min={0} />
          )} />
          <FormField control={control} name="phosphorus" label={t('nutrient_phosphorus')} render={(field) => (
            <NumField value={field.value} onChange={(e) => field.onChange(e.target.value)} unit="٪" min={0} />
          )} />
        </Grid2>
        <Grid2>
          <FormField control={control} name="methionine" label={t('nutrient_methionine')} render={(field) => (
            <NumField value={field.value} onChange={(e) => field.onChange(e.target.value)} unit="٪" min={0} />
          )} />
          <FormField control={control} name="lysine" label={t('nutrient_lysine')} render={(field) => (
            <NumField value={field.value} onChange={(e) => field.onChange(e.target.value)} unit="٪" min={0} />
          )} />
        </Grid2>
      </FormSection>

      <FormSection icon="scale" title="مصرف" divided={false}>
        <Grid2>
          <FormField control={control} name="minPercent" label="حداقل" hint="۰ = بدون محدودیت" render={(field) => (
            <NumField value={field.value} onChange={(e) => field.onChange(e.target.value)} unit="٪" min={0} />
          )} />
          <FormField control={control} name="maxPercent" label="حداکثر" hint="۰ = بدون محدودیت" render={(field) => (
            <NumField value={field.value} onChange={(e) => field.onChange(e.target.value)} unit="٪" max={100} min={0} />
          )} />
        </Grid2>
      </FormSection>

      <FormSection icon="inventory" title={t('inventory')} divided={false}>
        <FormField
          control={control}
          name="stockItemId"
          label="کالای مرتبط"
          hint="اگر وصل شود، موجودی خودکار کم و قیمت از انبار خونده می‌شود"
          render={(field) => (
            <SmartSelect
              value={field.value}
              onChange={(v) => field.onChange(v)}
              options={items.map((c) => ({
                value: c.id,
                label: c.name,
                subtitle: c.name,
                icon: c.icon || getWhsItemIcon(c.name, c.category),
              }))}
              placeholder={t('label_select_placeholder')}
              modalTitle="انتخاب کالا"
            />
          )}
        />
        <FormField
          control={control}
          name="notes"
          label={t('label_notes')}
          render={(field) => (
            <Textarea placeholder={t('label_description')} value={field.value} onChange={(e) => field.onChange(e.target.value)} />
          )}
        />
      </FormSection>
    </Modal>
  );
}
