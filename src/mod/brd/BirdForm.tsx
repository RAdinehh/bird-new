import { t } from '../../shr/domain/dictionary';
import { useEffect, useMemo , useRef } from 'react';
import { useWatch } from 'react-hook-form';
import { z } from 'zod';
import { MSG } from '../../shr/validation/errorMessages';
import type { Bird } from './store';
import BirdNameField, { type BirdPresetPick } from './BirdNameField';
import { Btn, BtnRow, Modal } from '../../shr/components/ui';
import { useAppForm, FormField, FormErrorSummary } from '../../shr/components/form';
import { OptionIcon } from '../../shr/components/OptionIcon';
import { toFa } from '../../shr/utils/fa';
import { DEFAULT_STANDARDS } from '../set/standards/data';
import { resolveStandard } from './_display-values';
import { DEFAULT_SPECIES } from './species';
import { useSet } from '../set/store';
import { UI_TOKENS } from '../../shr/ui/uiTokens';

export interface BirdFormData {
  id?: string;
  name: string;
  standardKey?: string;
  birdKind?: string;
}

export const EMPTY_BIRD_FORM: BirdFormData = {
  name: '',
  standardKey: '',
};

function createBirdFormSchema(existingBirds: Bird[], editingId?: string) {
  return z.object({
    id: z.string().optional(),
    name: z.string()
      .trim()
      .min(1, MSG.required('نام پرنده'))
      .max(100, MSG.maxLength('نام پرنده', 100)),
    standardKey: z.string().optional().default(''),
    birdKind: z.string().optional(),
  }).superRefine((val, ctx) => {
    const trimmed = val.name.trim().toLowerCase();
    if (!trimmed) return;
    const dup = existingBirds.find(
      (b) => b.id !== editingId && b.name.trim().toLowerCase() === trimmed
    );
    if (dup) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['name'],
        message: MSG.duplicate(t('bird'), dup.name),
      });
    }
  });
}

interface Props {
  open: boolean;
  onClose: () => void;
  initialData: BirdFormData;
  birds: Bird[];
  /** در صورت خطای بیزینسی (مثلاً نام تکراری)، متن خطا را برمی‌گرداند */
  onSave: (data: BirdFormData) => string | void;
  onDraftChange?: (data: BirdFormData) => void;
  openManageSignal?: number;
}

// ═══ کارت اطلاعات (2 ستونه) ═══
function StatBox({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <div className="pm-brd-stat-box" style={{
      padding: 'var(--pad-tight)',
      background: 'var(--input-bg)',
      borderRadius: 'var(--r-sm)',
      display: 'flex',
      alignItems: 'center',
      gap: 6,
    }}>
      <OptionIcon icon={icon} size={UI_TOKENS.icon.sectionHeader} moduleId="brd" />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 'var(--fs-2xs)', color: 'var(--muted)', fontWeight: 600 }}>
          {label}
        </div>
        <div className="pm-brd-stat-val" style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--text)' }}>
          {value}
        </div>
      </div>
    </div>
  );
}

export default function BirdForm({
  open,
  onClose,
  initialData,
  birds,
  onSave,
  onDraftChange,
  openManageSignal,
}: Props) {
  const customSpecies = useSet((st: any) => st.customSpecies || []);
  const customStandards = useSet((st: any) => st.customStandards || {});
  const customOverrides = useSet((st: any) => st.customOverrides || {});

  const schema = useMemo(
    () => createBirdFormSchema(birds, initialData.id),
    [birds, initialData.id],
  );

  const methods = useAppForm<BirdFormData>({
    schema,
    defaultValues: initialData,
    liveValidateFields: ['name'],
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

  const watchedName = useWatch({ control, name: 'name' }) || '';

  // آمار runtime — بر اساس نام فعلی (نه birdKind قدیمی)
  const stats = useMemo(() => {
    const trimmed = watchedName.trim();
    if (!trimmed) return null;

    const allSpecies = [...DEFAULT_SPECIES, ...customSpecies];
    const matched = allSpecies.find(
      (s: any) => s.nameFa.trim().toLowerCase() === trimmed.toLowerCase()
    );
    if (!matched) return null;

    const allKeys = [
      ...Object.keys(DEFAULT_STANDARDS),
      ...Object.keys(customStandards),
    ];
    const matching = allKeys
      .map(k => resolveStandard(k, customStandards, customOverrides))
      .filter((s) => s?.birdKind === matched.kind);

    if (matching.length === 0) return null;

    const native = matching.filter((s) => s.category === 'native').length;
    const industrial = matching.filter((s) => s.category === 'industrial').length;
    const fancy = matching.filter((s) => s.category === 'fancy').length;

    const culls = matching
      .map((s) => s.biology?.cullDay)
      .filter((c) => typeof c === 'number' && c > 0) as number[];

    const minAge = culls.length > 0 ? Math.min(...culls) : null;
    const maxAge = culls.length > 0 ? Math.max(...culls) : null;

    return {
      total: matching.length,
      native,
      industrial,
      fancy,
      minAge,
      maxAge,
    };
  }, [watchedName, customSpecies, customStandards, customOverrides]);

  const onSubmit = handleSubmit((data) => {
    clearBusinessError();
    const businessErr = onSave(data);
    if (businessErr) {
      setBusinessError(businessErr);
    }
  });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initialData.id ? 'ویرایش پرنده' : 'افزودن پرنده'}
      contentGap={14}
      footer={
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, width: '100%' }}>
          <FormErrorSummary errors={errors} isSubmitted={isSubmitted} />
          <BtnRow>
            <Btn variant="primary" disabled={isSaveDisabled(Boolean(initialData.id))} onClick={onSubmit}>
              {t('action_save')}
            </Btn>
            <Btn onClick={onClose}>{t('action_cancel')}</Btn>
          </BtnRow>
        </div>
      }
    >
      <FormField
        control={control}
        name="name"
        label="نام پرنده"
        required
        hint="انتخاب یا تایپ"
        render={(field, { error }) => (
          <BirdNameField
            value={field.value}
            onChange={(v) => {
              clearBusinessError();
              field.onChange(v);
              onDraftChange?.({ ...methods.getValues(), name: v });
            }}
            onPick={(pick: BirdPresetPick) => {
              clearBusinessError();
              field.onChange(pick.name);
              if (pick.standardKey) setValue('standardKey', pick.standardKey, { shouldDirty: true });
              if (pick.birdKind) setValue('birdKind', pick.birdKind, { shouldDirty: true });
              onDraftChange?.({
                ...methods.getValues(),
                name: pick.name,
                standardKey: pick.standardKey || methods.getValues('standardKey'),
                birdKind: pick.birdKind || methods.getValues('birdKind'),
              });
            }}
            error={error}
            openManageSignal={openManageSignal}
          />
        )}
      />

      {stats && (
        <div className="pm-brd-info-section" style={{ marginTop: 8 }}>
          <div style={{
            fontSize: 'var(--fs-xs)',
            fontWeight: 700,
            color: 'var(--muted)',
            marginBottom: 6,
            display: 'flex',
            alignItems: 'center',
            gap: 4,
          }}>
            <OptionIcon icon="stats" size={UI_TOKENS.icon.inlineHint} moduleId="brd" /> اطلاعات {watchedName}
          </div>
          <div className="pm-brd-stats-grid" style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 6,
          }}>
            <StatBox icon="breed" label="تعداد نژاد" value={toFa(`${stats.total} نژاد`)} />
            <StatBox
              icon="date"
              label="بازه سن"
              value={
                stats.minAge != null
                  ? toFa(`${stats.minAge}–${stats.maxAge} روز`)
                  : '—'
              }
            />
            <StatBox icon="bird_native" label={t('breed_native')} value={toFa(`${stats.native} نژاد`)} />
            <StatBox icon="bird_industrial" label="صنعتی" value={toFa(`${stats.industrial} نژاد`)} />
            {stats.fancy > 0 && (
              <StatBox icon="ornamental" label={t('breed_ornamental')} value={toFa(`${stats.fancy} نژاد`)} />
            )}
          </div>
        </div>
      )}

      <div className="pm-brd-tip-box" style={{
        fontSize: 'var(--fs-xs)',
        color: 'var(--muted)',
        lineHeight: 1.7,
        padding: 'var(--pad-normal)',
        background: 'var(--input-bg)',
        borderRadius: 'var(--r-sm)',
        marginTop: 8,
      }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
          <OptionIcon icon="alert_info" size={UI_TOKENS.icon.inlineHint} moduleId="brd" />
          <span>بعد از ذخیره، برو تب <b>نژادها</b> تا نژادهای این پرنده رو اضافه کنی.</span>
        </span>
      </div>
    </Modal>
  );
}
