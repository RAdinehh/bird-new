import { FormSection } from '../../shr/components/ui/FormSection';
import { t } from '../../shr/domain/dictionary';
import { OptionIcon } from '../../shr/components/OptionIcon';
import { detectConceptId } from '../../shr/icons/detect';
import { useFormat } from '../../shr/units/useFormat';
import { useEffect, useState } from 'react';
import { useForm, Controller, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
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
import { Btn, BtnRow, Field, Modal, NumField, ErrorBox } from '../../shr/components/ui';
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
  { key: 'layer',       label: t('farm_layer'), icon: 'farm_layer' },
  { key: 'breeder',     label: t('farm_breeder'),     icon: 'farm_breeder' },
  { key: 'broiler',     label: t('farm_broiler'),    icon: 'farm_broiler' },
  { key: 'ornamental',  label: t('breed_ornamental'),   icon: 'ornamental' },
  { key: 'racing',      label: 'مسافتی',   icon: 'breed_pigeon_racing' },
  { key: 'high_flying', label: 'پرشی',     icon: 'pigeon' },
];

const BreedFormSchema = z.object({
  id: z.string(),
  birdId: z.string().min(1, 'پرنده را انتخاب کنید'),
  name: z.string().trim().min(1, 'نام نژاد را وارد کنید').max(100, 'نام نژاد بیش از حد طولانی است'),
  fcr: z.string().optional().default('').refine(
    (v) => {
      if (!v) return true;
      const n = parseFloat(String(v).replace('٫', '.').replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))));
      return Number.isFinite(n) && n >= 0.5 && n <= 5;
    },
    { message: 'FCR باید بین ۰.۵ و ۵ باشد' }
  ),
  standardKey: z.string().optional().default(''),
  purposes: z.array(z.string()).min(1, 'حداقل یک هدف انتخاب کنید').default([]),
});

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
  const methods = useForm<BreedFormData>({
    resolver: zodResolver(BreedFormSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange',
    defaultValues: initialData,
  });
  const { control, setValue, setError, clearErrors, handleSubmit, formState: { errors } } = methods;
  const [businessError] = useState('');

  useEffect(() => {
    if (open) methods.reset(initialData);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialData]);

  const watchedStandardKey = useWatch({ control, name: 'standardKey' }) || '';
  const watchedFcr = useWatch({ control, name: 'fcr' }) || '';
  const watchedPurposes = useWatch({ control, name: 'purposes' }) || [];
  const watchedBirdId = useWatch({ control, name: 'birdId' }) || '';

  const parentBird = birds.find(x => x.id === watchedBirdId);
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
      toastMsg.info('حداکثر ۲ هدف می‌تونی انتخاب کنی — یکی رو بردار');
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
      footer={<BtnRow><Btn variant="primary" onClick={onSubmit}>{t('action_save')}</Btn><Btn onClick={onClose}>{t('action_cancel')}</Btn></BtnRow>}
    >
      <FormSection icon="chicken" title={t('breed')} divided={false}>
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
                      setValue('purposes', pickedStd.purposes.filter((p: string) => p !== 'dual'));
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

      <Field label="هدف پرورش" hint="می‌تونی چند تا انتخاب کنی" error={errors.purposes?.message}>
        <div className="pm-brd-purpose-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
          {PURPOSE_OPTIONS.map(opt => {
            const active = watchedPurposes.includes(opt.key);
            return (
              <button key={opt.key} type="button" onClick={() => togglePurpose(opt.key)}
                style={{ padding: '7px 12px', background: active ? 'var(--accent-soft)' : 'var(--input-bg)',
                  border: `1px solid ${active ? 'var(--accent)' : 'var(--border)'}`,
                  borderRadius: 'var(--r-md)', color: active ? 'var(--accent)' : 'var(--muted)',
                  fontFamily: 'inherit', fontSize: 'var(--fs-sm)',
                  fontWeight: active ? 700 : 500, cursor: 'pointer' }}>
                <OptionIcon icon={opt.icon} size={UI_TOKENS.icon.fieldControl} moduleId="brd" /> <span>{opt.label}</span>
              </button>
            );
          })}
        </div>
      </Field>

      {std && (
          <StandardInfoBox title={std.nameFa} source={std.source} publishYear={std.publishYear}>
            <div className="pm-brd-std-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2px 8px' }}>
            {std.production?.eggsPerYear && <div className="pm-brd-std-grid" style={{ display: 'flex', alignItems: 'center', gap: 4 }}><OptionIcon icon="egg" size={UI_TOKENS.icon.inlineHint} moduleId="brd" /> {fmt.count(std.production.eggsPerYear)} تخم/سال</div>}
            {std.biology?.layingStartDay && <div className="pm-brd-std-grid" style={{ display: 'flex', alignItems: 'center', gap: 4 }}><OptionIcon icon="date" size={UI_TOKENS.icon.inlineHint} moduleId="brd" /> {t('unit_day')} {fmt.day(std.biology.layingStartDay)}</div>}
            {std.production?.peakLayingPct && <div className="pm-brd-std-grid" style={{ display: 'flex', alignItems: 'center', gap: 4 }}><OptionIcon icon="stats" size={UI_TOKENS.icon.inlineHint} moduleId="brd" /> اوج {fmt.num(std.production.peakLayingPct)}٪</div>}
            {std.production?.fertilityPct && <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}><OptionIcon icon="fertile_egg" size={UI_TOKENS.icon.inlineHint} moduleId="brd" /> باروری {fmt.num(std.production.fertilityPct)}٪</div>}
            {std.production?.hatchabilityPct && <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}><OptionIcon icon="hatch" size={UI_TOKENS.icon.inlineHint} moduleId="brd" /> {t('hatch')} {fmt.num(std.production.hatchabilityPct)}٪</div>}
          </div>
          </StandardInfoBox>
        )}

      </FormSection>

      <FormSection icon="scale" title="رشد" divided={false}>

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

      <ErrorBox>{businessError}</ErrorBox>
    </Modal>
  );
}
