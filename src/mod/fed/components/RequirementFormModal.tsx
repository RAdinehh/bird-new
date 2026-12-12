/**
 * RequirementFormModal — فرم افزودن/ویرایش نیاز غذایی
 */
import { useEffect, useMemo, useRef } from 'react';
import { useWatch } from 'react-hook-form';
import { z } from 'zod';
import { ModalFooter } from '../../../shr/components/ui/ModalFooter';
import { FormSection } from '../../../shr/components/ui/FormSection';
import { Btn, Grid2, Input, Modal, NumField, Textarea } from '../../../shr/components/ui';
import { useAppForm } from '../../../shr/components/form/useAppForm';
import { FormField } from '../../../shr/components/form/FormField';
import { FormErrorSummary } from '../../../shr/components/form/FormErrorSummary';
import { MSG } from '../../../shr/validation/errorMessages';
import { t } from '../../../shr/domain/dictionary';
import { OptionIcon } from '../../../shr/components/OptionIcon';
import SmartSelect from '../../../shr/components/SmartSelect';
import { UI_TOKENS } from '../../../shr/ui/uiTokens';
import { toEn } from '../../../shr/utils/fa';

export interface ReqForm {
  id?: string;
  name: string;
  birdType: string;
  stage: string;
  protein: string;
  energy: string;
  calcium: string;
  phosphorus: string;
  methionine: string;
  lysine: string;
  notes: string;
}

const numOrNull = (s: string | undefined): number | null => {
  if (!s || !String(s).trim()) return null;
  const n = parseFloat(toEn(String(s)).replace('٫', '.'));
  return Number.isFinite(n) ? n : NaN;
};

const nonNegOrEmpty = (s: string | undefined, max = 10000): boolean => {
  const n = numOrNull(s);
  if (n === null) return true;
  return Number.isFinite(n) && n >= 0 && n <= max;
};

function createRequirementFormSchema(existing: any[], editingId?: string): z.ZodType<ReqForm, z.ZodTypeDef, unknown> {
  return z
    .object({
      id: z.string().optional(),
      name: z.string().trim().min(1, MSG.required('نام نیاز')).max(100, MSG.maxLength('نام نیاز', 100)),
      birdType: z.string().optional().default(''),
      stage: z.string().optional().default(''),
      protein: z.string().optional().default('').refine((v) => nonNegOrEmpty(v, 100), MSG.range('پروتئین خام', 0, 100)),
      energy: z.string().optional().default('').refine((v) => nonNegOrEmpty(v, 10000), MSG.nonNegativeNumber(t('nutrient_energy'))),
      calcium: z.string().optional().default('').refine((v) => nonNegOrEmpty(v, 100), MSG.range(t('calcium'), 0, 100)),
      phosphorus: z.string().optional().default('').refine((v) => nonNegOrEmpty(v, 100), MSG.range(t('nutrient_phosphorus'), 0, 100)),
      methionine: z.string().optional().default('').refine((v) => nonNegOrEmpty(v, 100), MSG.range(t('nutrient_methionine'), 0, 100)),
      lysine: z.string().optional().default('').refine((v) => nonNegOrEmpty(v, 100), MSG.range(t('nutrient_lysine'), 0, 100)),
      notes: z.string().max(1000, MSG.maxLength(t('label_notes'), 1000)).optional().default(''),
    })
    .superRefine((val, ctx) => {
      const trimmed = val.name.trim().toLowerCase();
      if (!trimmed) return;
      const dup = existing.find((x: any) => {
        if (editingId && x.id === editingId) return false;
        return String(x?.name || '').trim().toLowerCase() === trimmed;
      });
      if (dup) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['name'],
          message: MSG.duplicate('نیاز غذایی', dup.name),
        });
      }
    });
}

interface Props {
  open: boolean;
  onClose: () => void;
  initialData: ReqForm;
  requirements: any[];
  stageOptions: { value: string; label: string; icon: string }[];
  presets: Record<string, Partial<ReqForm>>;
  onSave: (data: ReqForm) => void;
}

export default function RequirementFormModal({
  open,
  onClose,
  initialData,
  requirements,
  stageOptions,
  presets,
  onSave,
}: Props) {
  const schema = useMemo<z.ZodType<ReqForm, z.ZodTypeDef, unknown>>(
    () => createRequirementFormSchema(requirements, initialData.id),
    [requirements, initialData.id],
  );

  const methods = useAppForm<ReqForm>({
    schema,
    defaultValues: initialData,
    liveValidateFields: ['name', 'protein', 'energy'],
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

  const watchedBird = useWatch({ control, name: 'birdType' }) || '';
  const watchedStage = useWatch({ control, name: 'stage' }) || '';
  const presetKey = watchedBird.trim() + '-' + watchedStage;
  const preset = presets[presetKey];

  const applyPreset = () => {
    if (!preset) return;
    (Object.keys(preset) as (keyof ReqForm)[]).forEach((k) => {
      const v = preset[k];
      if (v !== undefined) setValue(k, v as string, { shouldDirty: true });
    });
  };

  const onSubmit = handleSubmit((data) => {
    clearBusinessError();
    onSave(data);
  });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initialData.id ? 'ویرایش نیاز' : 'افزودن نیاز غذایی'}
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
      <FormSection icon="tag" title="مشخصات" divided={false}>
        <FormField
          control={control}
          name="name"
          label="نام نیاز"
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
            name="birdType"
            label={t('bird')}
            render={(field) => (
              <Input placeholder={t('bird')} value={field.value} onChange={(e) => field.onChange(e.target.value)} />
            )}
          />
          <FormField
            control={control}
            name="stage"
            label={t('growth_stage')}
            render={(field) => (
              <SmartSelect
                value={field.value}
                onChange={(v) => v && field.onChange(String(v))}
                options={stageOptions}
                modalTitle="انتخاب مرحله"
              />
            )}
          />
        </Grid2>
        {preset ? (
          <Btn size="sm" full onClick={applyPreset}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <OptionIcon icon="alert_info" size={UI_TOKENS.icon.inlineHint} moduleId="fed" /> پر کردن خودکار با مقادیر پیش‌فرض
            </span>
          </Btn>
        ) : null}
      </FormSection>

      <FormSection icon="feed" title="نیازهای مغذی" divided={false}>
        <Grid2>
          <FormField control={control} name="protein" label="پروتئین خام" render={(field) => (
            <NumField value={field.value} onChange={(e) => field.onChange(e.target.value)} unit="٪" min={0} />
          )} />
          <FormField control={control} name="energy" label={t('nutrient_energy')} render={(field) => (
            <NumField value={field.value} onChange={(e) => field.onChange(e.target.value)} unit="kcal" min={0} />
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
