import { FormSection } from '../../shr/components/ui/FormSection';
import { t } from '../../shr/domain/dictionary';
import { OptionIcon } from '../../shr/components/OptionIcon';
import { detectConceptId } from '../../shr/icons/detect';
import { useFormat } from '../../shr/units/useFormat';
import { useEffect, useMemo, useRef } from 'react';
import { Controller, useWatch } from 'react-hook-form';
import { useAppForm, FormErrorSummary, countErrorsInPaths, useAutoSelectSingle } from '../../shr/components/form';
import { z } from 'zod';
import { MSG } from '../../shr/validation/errorMessages';
import type { Bird, Breed } from './store';
import { getKindInfo } from './_display';
import { toFa, toEn } from '../../shr/utils/fa';
import { detectBreedFcrSource, getBreedFcrBaseline } from './_source';
import { resolveStandard } from './_display-values';
import { useOverride } from '../../shr/hooks/useOverride';
import SourceBadge from '../../shr/components/SourceBadge';
import OverrideHint from '../../shr/components/OverrideHint';
import BreedNameField, { type BreedPick } from './BreedNameField';
import SmartSelect from '../../shr/components/SmartSelect';
import { FieldHint } from '../../shr/intelligence';
import { DEFAULT_STANDARDS } from '../set/standards/data';
import { Btn, BtnRow, Field, Modal, NumField } from '../../shr/components/ui';
import { toastMsg } from '../../cor/store/toast';
import { HELP } from '../../shr/help/helpTexts';
import StandardInfoBox from '../../shr/components/StandardInfoBox';
import { UI_TOKENS } from '../../shr/ui/uiTokens';

export interface BreedFormData {
  id: string;
  birdId: string;
  name: string;
  fcr: string;
  standardKey: string;
  purposes: string[];
}

export const EMPTY_BREED_FORM: BreedFormData = {
  id: '', birdId: '', name: '', fcr: '', standardKey: '', purposes: [],
};

const PURPOSE_OPTIONS = [
  { key: 'layer',       label: t('farm_layer'), icon: 'farm_layer', pigeonOnly: false },
  { key: 'breeder',     label: t('farm_breeder'),     icon: 'farm_breeder', pigeonOnly: false },
  { key: 'broiler',     label: t('farm_broiler'),    icon: 'farm_broiler', pigeonOnly: false },
  { key: 'ornamental',  label: t('breed_ornamental'),   icon: 'ornamental', pigeonOnly: false },
  { key: 'racing',      label: 'مسافتی',   icon: 'breed_pigeon_racing', pigeonOnly: true },
  { key: 'high_flying', label: 'پرشی',     icon: 'pigeon', pigeonOnly: true },
];

function createBreedFormSchema(existingBreeds: Breed[], editingId?: string) {
  return z.object({
    id: z.string(),
    birdId: z.string().min(1, MSG.required(t('bird'))),
    name: z.string().trim().min(1, MSG.required('نام نژاد')).max(100, MSG.maxLength('نام نژاد', 100)),
    fcr: z.string().optional().default('').refine(
      (v) => {
        if (!v) return true;
        const n = parseFloat(String(v).replace('٫', '.').replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))));
        return Number.isFinite(n) && n >= 0.5 && n <= 5;
      },
      { message: MSG.range('ضریب تبدیل غذایی (FCR)', 0.5, 5) }
    ),
    standardKey: z.string().optional().default(''),
    purposes: z.array(z.string()).max(2, MSG.maxSelect('هدف پرورش', 2)).default([]),
  }).superRefine((val, ctx) => {
    const trimmed = val.name.trim();
    if (!trimmed || !val.birdId) return;
    const newPurposes = (val.purposes || []).slice().sort().join(',');
    const dup = existingBreeds.find((x) => {
      if (editingId && x.id === editingId) return false;
      if (x.birdId !== val.birdId) return false;
      if (x.name.trim().toLowerCase() !== trimmed.toLowerCase()) return false;
      if (!newPurposes) return true;
      return (x.purposes || []).slice().sort().join(',') === newPurposes;
    });
    if (dup) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['name'],
        message: 'این نژاد با این هدف قبلاً ثبت شده است.',
      });
    } else if (!val.purposes || val.purposes.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['purposes'],
        message: MSG.minSelect('هدف پرورش', 1),
      });
    }
  });
}

interface Props {
  open: boolean;
  onClose: () => void;
  initialData: BreedFormData;
  birds: Bird[];
  breeds: Breed[];
  onSaved: (data: BreedFormData) => void;
  onRedirectToStandards?: (name: string) => void;
  customStandards?: Record<string, any>;
  customOverrides?: Record<string, any>;
}

export default function BreedForm({
  open, onClose, initialData, birds, breeds, onSaved, onRedirectToStandards,
  customStandards = {}, customOverrides = {},
}: Props) {
  const fmt = useFormat();
  const schema = useMemo(
    () => createBreedFormSchema(breeds, initialData.id),
    [breeds, initialData.id],
  );
  const methods = useAppForm<BreedFormData>({
    schema,
    defaultValues: initialData,
    liveValidateFields: ['name', 'fcr', 'purposes'],
  });
  const {
    control, setValue, setError, clearErrors, handleSubmit, isSaveDisabled,
    formState: { errors, isSubmitted },
  } = methods;
  useAutoSelectSingle(
    methods,
    'birdId',
    birds.map((b) => ({ value: b.id })),
    open && !initialData.id,
  );

  const wasOpenRef = useRef(false);
  useEffect(() => {
    if (open && !wasOpenRef.current) {
      methods.reset(initialData);
    }
    wasOpenRef.current = open;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialData]);

  const watchedStandardKey = useWatch({ control, name: 'standardKey' }) || '';
  const watchedFcr = useWatch({ control, name: 'fcr' }) || '';
  const watchedPurposes = useWatch({ control, name: 'purposes' }) || [];
  const watchedBirdId = useWatch({ control, name: 'birdId' }) || '';

  const parentBird = birds.find(x => x.id === watchedBirdId);
  const rawKind = String((parentBird as any)?.birdKind || (parentBird as any)?.kind || parentBird?.name || '').toLowerCase();
  const isPigeonBird = rawKind.includes('pigeon') || rawKind.includes(t('pigeon'));
  const allowedPurposeKeys = useMemo(
    () => new Set(PURPOSE_OPTIONS.filter((o) => !o.pigeonOnly || isPigeonBird).map((o) => o.key)),
    [isPigeonBird],
  );
  const fcrBaseline = getBreedFcrBaseline(watchedStandardKey, null);
  const fcrCurrent = watchedFcr ? parseFloat(toEn(watchedFcr).replace('٫', '.')) || null : null;
  const { hint: fcrHint } = useOverride({
    current: fcrCurrent,
    stdValue: fcrBaseline.value,
    onReset: () => setValue('fcr', fcrBaseline.value != null ? fmt.num(fcrBaseline.value) : ''),
    unit: 'FCR',
    decimals: 1,
  });

  const std = resolveStandard(watchedStandardKey, customStandards, customOverrides);

  const togglePurpose = (key: string) => {
    const has = watchedPurposes.includes(key);
    if (!has && watchedPurposes.length >= 2) {
      
      return;
    }
    setValue('purposes', has
      ? watchedPurposes.filter(p => p !== key)
      : [...watchedPurposes, key], { shouldDirty: true, shouldValidate: true });
  };

  const onSubmit = handleSubmit((data) => {
    const trimmed = data.name.trim();

    if (!data.id) {
      const newPurposes = (data.purposes || []).slice().sort().join(',');
      const dup = breeds.find((x) => {
        if (x.birdId !== data.birdId) return false;
        if (x.name.trim() !== trimmed) return false;
        return (x.purposes || []).slice().sort().join(',') === newPurposes;
      });
      if (dup) {
        setError('name', { type: 'manual', message: 'این نژاد با این هدف قبلاً ثبت شده است' });
        return;
      }
    }

    const allStandardKeys = new Set([
      ...Object.keys(DEFAULT_STANDARDS),
      ...Object.keys(customStandards || {}),
    ]);
    const baseStandards: Record<string, any> = {};
    for (const k of allStandardKeys) {
      const s = resolveStandard(k, customStandards, customOverrides);
      if (s) baseStandards[k] = s;
    }
    const allStandards: Record<string, any> = {};
    for (const [k, v] of Object.entries(baseStandards)) {
      const ov = customOverrides[k];
      allStandards[k] = ov?.nameFa ? { ...(v as any), nameFa: ov.nameFa } : v;
    }

    const trimmedLower = trimmed.toLowerCase();
    let finalKey = data.standardKey || '';
    let finalName = trimmed;

    const matchedByKey = finalKey ? allStandards[finalKey] : null;
    if (matchedByKey) {
      const stdName = matchedByKey.nameFa?.trim() || '';
      if (stdName.toLowerCase() !== trimmedLower) {
        const baseStd = resolveStandard(finalKey, customStandards, customOverrides);
        if (baseStd?.nameFa?.trim().toLowerCase() === trimmedLower) {
          finalName = stdName;
        } else {
          setError('name', { type: 'manual', message: `نام نژاد با استاندارد «${stdName}» هماهنگ نیست` });
          return;
        }
      }
    } else {
      const matchedByName = Object.entries(allStandards).find(
        ([_, s]: [string, any]) => s?.nameFa?.trim().toLowerCase() === trimmedLower
      );
      if (!matchedByName) {
        onRedirectToStandards?.(trimmed);
        return;
      }
      finalKey = matchedByName[0];
    }

    onSaved({ ...data, name: finalName, standardKey: finalKey });
  });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initialData.id ? 'ویرایش نژاد' : 'افزودن نژاد'}
      footer={
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, width: '100%' }}>
          <FormErrorSummary errors={errors} isSubmitted={isSubmitted} />
          <BtnRow>
            <Btn variant="primary" disabled={isSaveDisabled(Boolean(initialData.id))} onClick={onSubmit}>{t('action_save')}</Btn>
            <Btn onClick={onClose}>{t('action_cancel')}</Btn>
          </BtnRow>
        </div>
      }
    >
      <FormSection icon="chicken" title={t('breed')} divided={false} errorCount={countErrorsInPaths(errors, ['birdId', 'name', 'purposes'])}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
        <Field label={t('bird')} required error={errors.birdId?.message}>
          <Controller
            name="birdId"
            control={control}
            render={({ field }) => (
              <SmartSelect
                value={field.value}
                onChange={(v) => {
                  field.onChange(v);
                  setValue('name', ''); setValue('standardKey', '');
                  setValue('fcr', ''); setValue('purposes', []);
                }}
                error={errors.birdId?.message}
                options={birds.map((c: any) => {
                  const k = c.birdKind || c.kind || c.type || '';
                        const n = c.name || '';
                        const detectedKind = detectConceptId(n);
                        const icon = (k === 'swan_goose' || c.name?.includes(t('swan_goose'))) ? 'swan_goose' : (k === 'pigeon' || c.name?.includes(t('pigeon'))) ? 'pigeon' : (k === 'goose') ? 'goose' : (k === 'duck' || detectedKind === 'water') ? 'duck' : (k === 'turkey') ? 'turkey' : (k === 'quail') ? 'quail' : (k === 'broiler' || detectedKind === 'broiler') ? 'farm_broiler' : 'chicken';
                        return { value: c.id, label: c.name, icon };
                })}
                placeholder={t('label_select_placeholder')}
                modalTitle="انتخاب پرنده"
              />
            )}
          />
        </Field>

        <Field label="نام نژاد" required hint="انتخاب یا تایپ" error={errors.name?.message}>
          <Controller
            name="name"
            control={control}
            render={({ field }) => (
              <BreedNameField
                error={errors.name?.message}
                hideInternalError
                value={field.value}
                onChange={(v) => {
                  field.onChange(v);
                  const t = v.trim().toLowerCase();
                  if (!t) { setValue('standardKey', ''); return; }
                  const allStandards: Record<string, any> = {};
                  const allKeys = new Set([...Object.keys(DEFAULT_STANDARDS), ...Object.keys(customStandards)]);
                  for (const k of allKeys) {
                    const s = resolveStandard(k, customStandards, customOverrides);
                    if (s) allStandards[k] = s;
                  }
                  const match = Object.entries(allStandards).find(
                    ([_, s]: [string, any]) => s?.nameFa?.trim().toLowerCase() === t
                  );
                  if (match) {
                    setValue('standardKey', match[0]);
                    const last = (match[1] as any)?.growth?.weightByAge?.slice(-1)?.[0];
                    if (last?.fcr != null) setValue('fcr', fmt.num(last.fcr));
                  }
                }}
                onPick={(pick: BreedPick) => {
                  field.onChange(pick.name);
                  if (pick.standardKey) {
                    setValue('standardKey', pick.standardKey);
                    const pickedStd = resolveStandard(pick.standardKey, customStandards, customOverrides);
                    if (pickedStd?.purposes?.length) {
                      const nextPurposes = pickedStd.purposes
                        .filter((p: string) => p !== 'dual' && allowedPurposeKeys.has(p))
                        .slice(0, 2);
                      setValue('purposes', nextPurposes, { shouldDirty: true, shouldValidate: true });
                    }
                  }
                  if (pick.fcr !== null) setValue('fcr', fmt.num(pick.fcr));
                }}
                parentBirdName={parentBird?.name}
                parentKind={(parentBird as any)?.birdKind}
                customStandards={customStandards}
                customOverrides={customOverrides}
              />
            )}
          />
        </Field>
      </div>

      <Field label="هدف پرورش" required hint={MSG.maxSelect('هدف پرورش', 2)} error={errors.purposes?.message}>
        <div className="pm-brd-purpose-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
          {PURPOSE_OPTIONS.map(opt => {
            const disallowedByBird = !allowedPurposeKeys.has(opt.key);
            const active = watchedPurposes.includes(opt.key) && !disallowedByBird;
            const atLimit = !active && watchedPurposes.length >= 2;
            const disabled = disallowedByBird || atLimit;
            return (
              <button key={opt.key} type="button" disabled={disabled} onClick={() => togglePurpose(opt.key)}
                title={disallowedByBird ? 'فقط مخصوص کبوتر' : undefined}
                style={{ padding: '7px 12px', background: active ? 'var(--accent-soft)' : 'var(--input-bg)',
                  border: `1px solid ${active ? 'var(--accent)' : 'var(--border)'}`,
                  borderRadius: 'var(--r-md)', color: active ? 'var(--accent)' : 'var(--muted)',
                  fontFamily: 'inherit', fontSize: 'var(--fs-sm)',
                  fontWeight: active ? 700 : 500,
                  cursor: disabled ? 'not-allowed' : 'pointer',
                  opacity: disabled ? 0.4 : 1 }}>
                <OptionIcon icon={opt.icon} size={UI_TOKENS.icon.fieldControl} moduleId="brd" /> <span>{opt.label}</span>
              </button>
            );
          })}
        </div>
      </Field>

      {std && (() => {
        const stdStats = [
          std.production?.eggsPerYear ? { icon: 'egg', text: `${fmt.count(std.production.eggsPerYear)} تخم/سال` } : null,
          std.biology?.layingStartDay ? { icon: 'date', text: `${t('unit_day')} ${fmt.day(std.biology.layingStartDay)}` } : null,
          std.production?.peakLayingPct ? { icon: 'stats', text: `اوج ${fmt.num(std.production.peakLayingPct)}٪` } : null,
          std.production?.fertilityPct ? { icon: 'fertile_egg', text: `باروری ${fmt.num(std.production.fertilityPct)}٪` } : null,
          std.production?.hatchabilityPct ? { icon: 'hatch', text: `${t('hatch')} ${fmt.num(std.production.hatchabilityPct)}٪` } : null,
        ].filter(Boolean) as { icon: string; text: string }[];
        return (
          <StandardInfoBox title={std.nameFa} source={std.source} publishYear={std.publishYear}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
              {stdStats.map((st, idx) => {
                const isLastOdd = stdStats.length % 2 === 1 && idx === stdStats.length - 1;
                return (
                  <div
                    key={st.icon}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: isLastOdd ? 'center' : 'flex-start',
                      gap: 5,
                      padding: '6px 10px',
                      background: 'var(--input-bg)',
                      border: '1px solid var(--border)',
                      borderRadius: 'var(--r-sm)',
                      fontSize: 'var(--fs-xs)',
                      fontWeight: 600,
                      gridColumn: isLastOdd ? '1 / -1' : undefined,
                    }}
                  >
                    <OptionIcon icon={st.icon} size={UI_TOKENS.icon.inlineHint} moduleId="brd" />
                    <span>{st.text}</span>
                  </div>
                );
              })}
            </div>
          </StandardInfoBox>
        );
      })()}

      </FormSection>

      <FormSection icon="scale" title="رشد" divided={false} errorCount={countErrorsInPaths(errors, ['fcr'])}>

        <Field
        label={<span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
          ضریب تبدیل غذایی (FCR)
          {(() => {
            const src = detectBreedFcrSource(fcrCurrent, watchedStandardKey, null);
            const source = fcrHint.overridden ? 'manual' : src.source;
            return <SourceBadge source={source} label={src.label} />;
          })()}
        </span>}
        hint="دان مصرفی برای هر کیلوگرم رشد"
        help={HELP.brd.breed.fcr}
        error={errors.fcr?.message}
      >
        <Controller
          name="fcr"
          control={control}
          render={({ field }) => {
            const handleFcrChange = (e: React.ChangeEvent<HTMLInputElement>) => {
              field.onChange(e);
            };
            return (
              <NumField placeholder="۲٫۰" value={field.value} autoClamp
                onChange={handleFcrChange}
                min={0.5} max={5} unit="FCR" error={errors.fcr?.message} />
            );
          }}
        />
        <OverrideHint {...fcrHint} />
        <FieldHint
          fieldPath="brd.fcr"
          hasError={Boolean(errors.fcr)}
          value={fcrCurrent}
          context={{
            standardKey: watchedStandardKey,
            expected: fcrBaseline.value ?? undefined,
            expectedSource: 'context',
            expectedLabel: fcrBaseline.kind === 'standard'
              ? `استاندارد ${fcrBaseline.label}`
              : fcrBaseline.kind === 'parent' ? 'FCR والد' : undefined,
          }}
        />
      </Field>

      </FormSection>
    </Modal>
  );
}
