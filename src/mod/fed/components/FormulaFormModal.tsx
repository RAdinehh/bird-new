/**
 * FormulaFormModal — فرم ساخت/ویرایش جیره
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { z } from 'zod';
import { ModalFooter } from '../../../shr/components/ui/ModalFooter';
import { FormSection } from '../../../shr/components/ui/FormSection';
import { Btn, Field, Grid2, Input, Modal, NumField, Textarea } from '../../../shr/components/ui';
import { useAppForm } from '../../../shr/components/form/useAppForm';
import { FormField } from '../../../shr/components/form/FormField';
import { FormErrorSummary } from '../../../shr/components/form/FormErrorSummary';
import { MSG } from '../../../shr/validation/errorMessages';
import { t } from '../../../shr/domain/dictionary';
import { OptionIcon } from '../../../shr/components/OptionIcon';
import { CATEGORY_ICON, type FormulaLine } from '../store';
import { getSmartFeedIcon, type AppIconKey } from '../../../shr/icons/AppIcons';
import { useFormat } from '../../../shr/units/useFormat';
import DatePicker from '../../../shr/components/DatePicker';
import SmartSelect from '../../../shr/components/SmartSelect';
import { toEn } from '../../../shr/utils/fa';
import { NutrientRow } from '../helpers';
import type { F } from '../types-formulas';
import { UI_TOKENS } from '../../../shr/ui/uiTokens';

function createFormulaFormSchema(existingFormulas: any[], editingId?: string): z.ZodType<F, z.ZodTypeDef, unknown> {
  return z
    .object({
      id: z.string().optional(),
      name: z.string().trim().min(1, MSG.required('نام جیره')).max(100, MSG.maxLength('نام جیره', 100)),
      requirementId: z.string().optional().default(''),
      lines: z.array(z.custom<FormulaLine>()).min(1, 'حداقل یک ماده اضافه کنید'),
      date: z.string().optional().default(''),
      status: z.enum(['draft', 'active', 'archived']),
      notes: z.string().max(1000, MSG.maxLength(t('label_notes'), 1000)).optional().default(''),
    })
    .superRefine((val, ctx) => {
      const trimmed = val.name.trim().toLowerCase();
      if (trimmed) {
        const dup = existingFormulas.find((x: any) => {
          if (editingId && x.id === editingId) return false;
          return String(x?.name || '').trim().toLowerCase() === trimmed;
        });
        if (dup) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['name'],
            message: MSG.duplicate('جیره', dup.name),
          });
        }
      }
      if (val.lines.length > 0) {
        const sum = Math.round(val.lines.reduce((acc, l) => acc + (Number(l.percent) || 0), 0) * 100) / 100;
        if (sum !== 100) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['lines'],
            message: sum > 100 ? 'مجموع درصدها بیشتر از ۱۰۰ است.' : 'مجموع درصدها باید دقیقاً ۱۰۰ باشد.',
          });
        }
      }
    });
}

interface Props {
  open: boolean;
  onClose: () => void;
  form: F;
  setForm: React.Dispatch<React.SetStateAction<F>>;
  formulas: any[];
  ingredients: any[];
  requirements: any[];
  total: number;
  nutrients: any;
  selectedReq: any;
  addLine: () => void;
  updateLine: (id: string, patch: Partial<FormulaLine>) => void;
  removeLine: (id: string) => void;
  autoBalance: () => void;
  onSave: (data: F) => string | void;
}

export default function FormulaFormModal(props: Props) {
  const fmt = useFormat();
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const {
    open, onClose, form, setForm, formulas,
    ingredients, requirements, total, nutrients, selectedReq,
    addLine, updateLine, removeLine, autoBalance, onSave,
  } = props;

  const schema = useMemo<z.ZodType<F, z.ZodTypeDef, unknown>>(
    () => createFormulaFormSchema(formulas, form.id),
    [formulas, form.id],
  );

  const methods = useAppForm<F>({
    schema,
    defaultValues: form,
    liveValidateFields: ['name', 'lines'],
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
      methods.reset(form);
    }
    wasOpenRef.current = open;
  }, [open, form, methods]);

  useEffect(() => {
    if (open) {
      setValue('lines', form.lines, { shouldValidate: true });
    }
  }, [open, form.lines, setValue]);

  const onSubmit = handleSubmit((data) => {
    clearBusinessError();
    const err = onSave({ ...data, lines: form.lines });
    if (err) {
      setBusinessError(err);
    }
  });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={form.id ? 'ویرایش جیره' : 'ساخت جیره جدید'}
      footer={
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, width: '100%' }}>
          <FormErrorSummary errors={errors} isSubmitted={isSubmitted} />
          <ModalFooter
            actions={[
              { label: t('action_save'), role: 'primary', onClick: onSubmit, disabled: isSaveDisabled(Boolean(form.id)) },
              { label: t('action_cancel'), role: 'secondary', onClick: onClose },
            ]}
          />
        </div>
      }
    >
      <FormSection icon="tag" title="جیره" divided={false}>
        <FormField
          control={control}
          name="name"
          label="نام جیره"
          required
          render={(field) => (
            <Input
              placeholder={t('label_name')}
              value={field.value}
              onChange={(e) => {
                clearBusinessError();
                field.onChange(e.target.value);
                setForm((f) => ({ ...f, name: e.target.value }));
              }}
            />
          )}
        />

        <Grid2>
          <FormField
            control={control}
            name="requirementId"
            label="نیاز مرجع"
            hint="برای مقایسه"
            render={(field) => (
              <SmartSelect
                value={field.value}
                onChange={(v) => {
                  field.onChange(v);
                  setForm((f) => ({ ...f, requirementId: v }));
                }}
                options={requirements.map((c) => ({
                  value: c.id,
                  label: c.name,
                  subtitle: c.name,
                }))}
                placeholder={t('label_select_placeholder')}
                modalTitle="انتخاب نیاز"
              />
            )}
          />
          <FormField
            control={control}
            name="date"
            label={t('label_date')}
            render={(field) => (
              <DatePicker
                value={field.value}
                onChange={(v) => {
                  field.onChange(v);
                  setForm((f) => ({ ...f, date: v }));
                }}
                autoToday
              />
            )}
          />
        </Grid2>
      </FormSection>

      <FormSection icon="feed" title={<>مواد تشکیل‌دهنده — مجموع: {fmt.num(total)}٪</>} divided={false}>
        {total !== 100 && form.lines.length > 0 ? (
          <div style={{
            padding: 'var(--pad-normal)',
            background: total > 100 ? 'var(--danger-soft)' : 'var(--warn-soft)',
            border: '1px solid ' + (total > 100 ? 'var(--danger)' : 'var(--warn)'),
            borderRadius: 'var(--r-md)',
            fontSize: 'var(--fs-xs)',
            color: total > 100 ? 'var(--danger)' : 'var(--warn)',
            fontWeight: 700,
            textAlign: 'center',
          }}>
            {total > 100 ? (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <OptionIcon icon="alert_critical" size={UI_TOKENS.icon.inlineHint} moduleId="fed" /> مجموع بیشتر از ۱۰۰ است
              </span>
            ) : (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <OptionIcon icon="alert_important" size={UI_TOKENS.icon.inlineHint} moduleId="fed" /> مجموع باید ۱۰۰ باشد
              </span>
            )}
          </div>
        ) : null}

        {form.lines.length > 1 ? (
          <Btn full onClick={autoBalance}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <OptionIcon icon="scale" size={UI_TOKENS.icon.inlineHint} moduleId="fed" /> تقسیم مساوی (کمک)
            </span>
          </Btn>
        ) : null}

        {form.lines.map((line, idx) => {
          const ing = ingredients.find((x) => x.id === line.ingredientId);
          if (ing === undefined) return null;
          const usedIds = form.lines.filter((l) => l.id !== line.id).map((l) => l.ingredientId);
          const available = ingredients.filter((i) => !usedIds.includes(i.id));
          return (
            <div key={line.id} style={{ padding: 'var(--pad-normal)', background: 'var(--card-solid)', border: `1px solid ${expandedId === line.id ? 'var(--accent)' : 'var(--border)'}`, borderRadius: 'var(--r-md)', display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 8 }}>
              <div onClick={() => setExpandedId(expandedId === line.id ? null : line.id)} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', cursor: expandedId === line.id ? 'default' : 'pointer' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 2, flex: 1, minWidth: 0 }}>
                  <span style={{ fontSize: 'var(--fs-base)', fontWeight: 800, color: 'var(--text)' }}>{ing.name || 'ماده ' + fmt.count(idx + 1)}</span>
                  <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--muted)' }}>{line.percent ? `${fmt.num(line.percent)}٪` : 'بدون درصد'}</span>
                </div>
                <button type="button" onClick={(e) => { e.stopPropagation(); removeLine(line.id); }} style={{ background: 'var(--danger-soft)', border: '1px solid var(--danger)', color: 'var(--danger)', cursor: 'pointer', borderRadius: 'var(--r-sm)', width: 28, height: 28, padding: 0, fontFamily: 'inherit', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <OptionIcon icon="close_x" size={UI_TOKENS.icon.inlineHint} moduleId="fed" />
                </button>
              </div>
              {expandedId === line.id && (
                <>
                  <SmartSelect
                    value={line.ingredientId}
                    placeholder={t('label_select_placeholder')}
                    modalTitle="انتخاب ماده اولیه"
                    options={available.map((i) => ({
                      value: String(i.id),
                      label: String(i.name),
                      subtitle: fmt.num(i.protein) + '٪ پروتئین',
                      icon: getSmartFeedIcon(i.name, ((CATEGORY_ICON as Record<string, string>)[String(i.category)] || 'feed') as AppIconKey),
                    }))}
                    onChange={(val: string) => updateLine(line.id, { ingredientId: val })}
                  />
                  <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
                    <div style={{ flex: 1 }}>
                      <Field label="درصد در جیره">
                        <NumField
                          placeholder="۰"
                          value={String(line.percent)}
                          onChange={(e) => updateLine(line.id, { percent: parseFloat(toEn(e.target.value).replace('٫', '.')) || 0 })}
                          unit="٪"
                          max={100}
                          min={0}
                        />
                      </Field>
                    </div>
                    <div style={{ paddingBottom: 12, fontSize: 'var(--fs-xs)', fontWeight: 600, color: (100 - total) < 0 ? 'var(--danger)' : 'var(--muted)', whiteSpace: 'nowrap' }}>
                      {fmt.num(100 - total)}٪ مانده
                    </div>
                  </div>
                  {ing.maxPercent > 0 && line.percent > ing.maxPercent ? (
                    <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--danger)', display: 'flex', alignItems: 'center', gap: 4 }}>
                      <OptionIcon icon="alert_important" size={UI_TOKENS.icon.inlineHint} moduleId="fed" /> حداکثر {fmt.num(ing.maxPercent)}٪ برای این ماده
                    </div>
                  ) : null}
                  {ing.minPercent > 0 && line.percent < ing.minPercent && line.percent > 0 ? (
                    <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--warn)', display: 'flex', alignItems: 'center', gap: 4 }}>
                      <OptionIcon icon="alert_important" size={UI_TOKENS.icon.inlineHint} moduleId="fed" /> حداقل {fmt.num(ing.minPercent)}٪ برای این ماده
                    </div>
                  ) : null}
                </>
              )}
            </div>
          );
        })}

        <Btn full onClick={addLine}>+ افزودن ماده</Btn>
      </FormSection>

      <FormSection icon="export_report" title="آنالیز" divided={false}>
        <Grid2>
          <NutrientRow l={t('nutrient_protein')} value={nutrients.protein} target={selectedReq ? selectedReq.protein : undefined} unit="٪" />
          <NutrientRow l={t('nutrient_energy')} value={nutrients.energy} target={selectedReq ? selectedReq.energy : undefined} unit="kcal" />
        </Grid2>
        <Grid2>
          <NutrientRow l={t('calcium')} value={nutrients.calcium} target={selectedReq ? selectedReq.calcium : undefined} unit="٪" />
          <NutrientRow l={t('nutrient_phosphorus')} value={nutrients.phosphorus} target={selectedReq ? selectedReq.phosphorus : undefined} unit="٪" />
        </Grid2>
        <Grid2>
          <NutrientRow l={t('nutrient_methionine')} value={nutrients.methionine} target={selectedReq ? selectedReq.methionine : undefined} unit="٪" />
          <NutrientRow l={t('nutrient_lysine')} value={nutrients.lysine} target={selectedReq ? selectedReq.lysine : undefined} unit="٪" />
        </Grid2>

        {nutrients.price > 0 ? (
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--fs-sm)', padding: 'var(--pad-normal)', background: 'var(--accent-soft)', color: 'var(--accent)', borderRadius: 'var(--r-sm)', fontWeight: 700 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <OptionIcon icon="cash" size={UI_TOKENS.icon.sectionHeader} moduleId="fed" /> هزینه هر کیلوگرم:
            </span>
            <span>{fmt.money(nutrients.price)} ت</span>
          </div>
        ) : null}
      </FormSection>

      <FormSection icon="gear_config" title={t('label_status')} divided={false}>
        <FormField
          control={control}
          name="status"
          label={t('label_status')}
          render={(field) => (
            <SmartSelect
              value={field.value}
              modalTitle={t('label_status')}
              options={[
                { value: 'draft', label: 'پیش‌نویس', icon: 'daily_log' },
                { value: 'active', label: t('status_active'), icon: 'status_active' },
                { value: 'archived', label: t('action_archive'), icon: 'status_inactive' },
              ]}
              onChange={(v) => {
                field.onChange(v as 'draft' | 'active' | 'archived');
                setForm((f) => ({ ...f, status: v as 'draft' | 'active' | 'archived' }));
              }}
            />
          )}
        />
        <FormField
          control={control}
          name="notes"
          label={t('label_notes')}
          render={(field) => (
            <Textarea
              placeholder={t('label_description')}
              value={field.value}
              onChange={(e) => {
                field.onChange(e.target.value);
                setForm((f) => ({ ...f, notes: e.target.value }));
              }}
            />
          )}
        />
      </FormSection>
    </Modal>
  );
}
