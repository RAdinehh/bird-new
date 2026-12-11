import { SummaryCard, SummaryRow } from '../../../shr/components/ui/SummaryCard';
import { ModalFooter } from '../../../shr/components/ui/ModalFooter';
import { FormSection } from '../../../shr/components/ui/FormSection';
import { t } from '../../../shr/domain/dictionary';
import SmartSelect from '../../../shr/components/SmartSelect';
/**
 * ConsumptionFormModal.tsx — فرم ثبت دان/آب
 * استایل بنتو با خلاصه زنده مصرف، اعتبارسنجی دقیق محدوده (شامل اعداد بزرگ)، کلیدهای دیکشنری و رعایت مرزهای معماری
 */
import { useState, useEffect } from 'react';
import { Modal, Field, Grid2, Select, NumField, Textarea } from '../../../shr/components/ui';
import DatePicker from '../../../shr/components/DatePicker';
import { useFlk, type Flock } from '../store';
import { todayJ } from '../api/flocksCalc';
import { daysBetweenJalali } from '../../../shr/date/jalali';
import { getSpeciesExpected, getSexFeedStandardGrams } from '../../../shr/calc/species-expected';
import { toastMsg } from '../../../cor/store/toast';
import { toEn } from '../../../shr/utils/fa';
import { useFormat } from '../../../shr/units/useFormat';
import { HELP } from '../../../shr/help/helpTexts';
import { FIELD_PROFILES } from '../../../shr/intelligence/fieldProfiles';
import { MSG } from '../../../shr/validation/errorMessages';

interface Props {
  open: boolean;
  onClose: () => void;
  flock: Flock;
  availableFeedStockKg?: number | null;
}

const DEFAULT_MAX_FEED_KG = 100_000;
const MAX_WATER_L = 500_000;

function formatFaUnit(unit: 'kg' | 'L' | 'g' | 'ton'): string {
  if (unit === 'kg') return t('unit_kg');
  if (unit === 'L') return t('unit_liter');
  if (unit === 'g') return t('unit_gram');
  return t('unit_ton');
}

function normalizeNumericInput(raw: string): { normalizedStr: string; value: number } {
  const cleaned = toEn(raw)
    .replace(/[٬,،s]/g, '')
    .replace('٫', '.')
    .trim();
  if (!cleaned) {
    return { normalizedStr: '', value: NaN };
  }
  const num = Number(cleaned);
  return { normalizedStr: cleaned, value: num };
}

function validateConsumptionAmount(
  rawNumStr: string,
  parsedAmount: number,
  maxAllowed: number,
  type: 'feed' | 'water',
  hasStockCap: boolean,
  formatDigits: (v: string) => string,
): { ok: true; value: number } | { ok: false; message: string } {
  const amountLabel = t('label_amount');
  if (rawNumStr === '') {
    return { ok: false, message: MSG.required(amountLabel).replace(/.$/, '') };
  }
  if (!Number.isFinite(parsedAmount) || Number.isNaN(parsedAmount)) {
    return { ok: false, message: 'عدد معتبر وارد کنید' };
  }
  if (parsedAmount <= 0) {
    return { ok: false, message: MSG.positiveNumber(amountLabel).replace(/.$/, '') };
  }
  if (parsedAmount > maxAllowed) {
    const limitText = formatDigits(String(Math.round(maxAllowed * 100) / 100));
    if (type === 'feed') {
      return {
        ok: false,
        message: hasStockCap
          ? `بیش از موجودی انبار (${limitText} ${t('unit_kg')})`
          : `حداکثر ${limitText} ${t('unit_kg')} مجاز است`,
      };
    }
    return {
      ok: false,
      message: `حداکثر ${limitText} ${t('unit_liter')} مجاز است`,
    };
  }
  return { ok: true, value: parsedAmount };
}

export default function ConsumptionFormModal({ open, onClose, flock, availableFeedStockKg = null }: Props) {
  const fmt = useFormat();
  const liveFlock = useFlk(s => s.flocks.find(f => f.id === flock.id) ?? flock);
  const activeFlock = liveFlock ?? flock;

  const [type, setType] = useState<'feed' | 'water'>('feed');
  const [date, setDate] = useState(todayJ());
  const [amount, setAmount] = useState('');
  const [sex, setSex] = useState<'' | 'male' | 'female' | 'mixed'>('');
  const [source, setSource] = useState<'bulk_manual' | 'daily_manual' | 'sensor_scale' | 'sensor_level' | 'auto_feeder'>('bulk_manual');
  const [notes, setNotes] = useState('');
  const [amountTouched, setAmountTouched] = useState(false);
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [err, setErr] = useState('');

  const add = useFlk(s => s.addConsumptionEvent);

  useEffect(() => {
    if (open) {
      setType('feed');
      setDate(todayJ());
      setAmount('');
      setSex('');
      setSource('bulk_manual');
      setNotes('');
      setAmountTouched(false);
      setSubmitAttempted(false);
      setErr('');
    }
  }, [open, flock.id]);

  const { normalizedStr: rawNumStr, value: parsedAmount } = normalizeNumericInput(amount);
  const hasRawInput = rawNumStr !== '';
  const unit = type === 'feed' ? 'kg' : 'L';
  const unitFa = formatFaUnit(unit);

  const normalizedStock =
    typeof availableFeedStockKg === 'number' && Number.isFinite(availableFeedStockKg) && availableFeedStockKg > 0
      ? availableFeedStockKg
      : null;

  const profileKey = type === 'feed' ? 'dlg.feedDelivered' : 'dlg.waterAmount';
  const intelProfile = FIELD_PROFILES[profileKey];
  const profileHardMax =
    intelProfile && typeof intelProfile.hardMax === 'number' && Number.isFinite(intelProfile.hardMax)
      ? intelProfile.hardMax
      : (type === 'feed' ? DEFAULT_MAX_FEED_KG : MAX_WATER_L);

  const maxAllowed =
    type === 'feed'
      ? (normalizedStock !== null ? normalizedStock : profileHardMax)
      : profileHardMax;

  const amountCheck = validateConsumptionAmount(
    rawNumStr,
    parsedAmount,
    maxAllowed,
    type,
    type === 'feed' && normalizedStock !== null,
    val => fmt.raw.digits(val, fmt.units.numberFormat),
  );
  const isValidAmount = amountCheck.ok;
  const num = amountCheck.ok ? amountCheck.value : 0;

  const dateError = submitAttempted && !date.trim() ? MSG.required(t('label_date')).replace(/.$/, '') : undefined;
  const shouldShowAmountError =
    !amountCheck.ok && (submitAttempted || amountTouched || hasRawInput);
  const amountError = shouldShowAmountError && !amountCheck.ok ? amountCheck.message : undefined;

  const hasSplit = !!activeFlock.genderSplitAt;
  const accuracyLabel = source === 'sensor_level' ? 'تخمینی' : 'دقیق';

  const aliveCount = activeFlock.currentCount ?? activeFlock.initialCount ?? 0;
  const initialFlockCount = activeFlock.initialCount ?? aliveCount;
  const flockAny = activeFlock as any;
  const effectiveSex = type === 'feed' && hasSplit ? sex : '';
  const targetPopulation = (() => {
    if (effectiveSex === 'male' && typeof flockAny.maleCount === 'number' && flockAny.maleCount > 0) {
      return flockAny.maleCount;
    }
    if (effectiveSex === 'female' && typeof flockAny.femaleCount === 'number' && flockAny.femaleCount > 0) {
      return flockAny.femaleCount;
    }
    if (effectiveSex === 'mixed' && typeof flockAny.unknownCount === 'number' && flockAny.unknownCount > 0) {
      return flockAny.unknownCount;
    }
    return aliveCount;
  })();

  const birthOrStartDate = activeFlock.hatchDate || activeFlock.startDate || '';
  const rawAgeDays = birthOrStartDate && date ? daysBetweenJalali(birthOrStartDate, date) : null;
  const ageDays = typeof rawAgeDays === 'number' && Number.isFinite(rawAgeDays) && rawAgeDays >= 0 ? rawAgeDays : 0;
  const resolvedFlockType: 'broiler' | 'layer' | 'breeder' | 'ornamental' =
    activeFlock.type === 'layer'
      ? 'layer'
      : activeFlock.type === 'breeder'
        ? 'breeder'
        : activeFlock.type === 'broiler'
          ? 'broiler'
          : 'ornamental';

  const sexFeedStandard =
    type === 'feed' && activeFlock.breedId
      ? getSexFeedStandardGrams(activeFlock.breedId, ageDays, effectiveSex, {
          breedId: activeFlock.breedId,
          flockType: resolvedFlockType,
          ageDays,
          aliveCount: targetPopulation,
          initialCount: initialFlockCount,
        })
      : { gramsPerDay: null, sourceName: null };

  const sexSpecificGrams: number | null = sexFeedStandard.gramsPerDay;

  const standardRangeText =
    type === 'feed'
      ? (sexSpecificGrams != null
          ? `${Math.round(sexSpecificGrams)} گرم/روز`
          : 'عددی ثبت نشده')
      : null;

  const maxFeedPerHeadKg =
    sexSpecificGrams != null && sexSpecificGrams > 0
      ? (sexSpecificGrams * 1.1) / 1000
      : null;
  const maxWaterPerHeadL = 10;

  const perHead =
    num > 0 && targetPopulation > 0
      ? num / targetPopulation
      : null;

  const isHighVsFlock =
    num > 0 &&
    targetPopulation > 0 &&
    ((type === 'feed' && maxFeedPerHeadKg !== null && perHead !== null && perHead > maxFeedPerHeadKg) ||
      (type === 'water' && perHead !== null && perHead > maxWaterPerHeadL));

  const breedNameForLabel = activeFlock.breedLabel || sexFeedStandard.sourceName || activeFlock.name || '';
  const sexGroupLabel =
    effectiveSex === 'male'
      ? t('sex_male')
      : effectiveSex === 'female'
        ? t('sex_female')
        : effectiveSex === 'mixed'
          ? 'مخلوط'
          : 'کل گله';




  const sexTargetPhrase = effectiveSex === 'male' ? 'برای نر' : effectiveSex === 'female' ? 'برای ماده' : effectiveSex === 'mixed' ? 'برای مخلوط' : 'برای کل گله';
  const hasRegisteredStandard =
    type === 'feed' && Boolean(standardRangeText) && standardRangeText !== 'عددی ثبت نشده';

  const amountWarning =
    !amountError && isValidAmount && isHighVsFlock
      ? (hasRegisteredStandard
          ? `بیش از استاندارد (${standardRangeText})`
          : `بیش از حد معمول ${sexTargetPhrase}`)
      : undefined;

  const amountHint =
    !amountError && !amountWarning && type === 'feed' && standardRangeText
      ? (hasRegisteredStandard
          ? `استاندارد: ${standardRangeText}`
          : `${sexTargetPhrase} عددی ثبت نشده`)
      : undefined;

  const handleTypeChange = (nextType: 'feed' | 'water') => {
    if (err) setErr('');
    setType(nextType);
    if (nextType === 'water') {
      setSex('');
    }
  };

  const handleAmountChange = (val: string) => {
    if (err) setErr('');
    setAmount(val);
  };

  const handleSave = () => {
    setSubmitAttempted(true);
    setAmountTouched(true);
    if (!date.trim()) {
      const msg = MSG.required(t('label_date')).replace(/.$/, '');
      setErr(msg);
      toastMsg.error(msg);
      return;
    }
    if (!amountCheck.ok) {
      setErr(amountCheck.message);
      toastMsg.error(amountCheck.message);
      return;
    }
    add({
      flockId: activeFlock.id,
      type,
      date: date.trim(),
      amount: amountCheck.value,
      unit,
      sex: type === 'feed' && hasSplit ? sex : '',
      source,
      confidence: accuracyLabel === 'تخمینی' ? 'estimated' : 'exact',
      notes: notes.trim(),
    });
    setErr('');
    toastMsg.success(type === 'feed' ? 'دان ثبت شد' : 'آب ثبت شد');
    setAmount('');
    setNotes('');
    onClose();
  };

  const canSubmit = isValidAmount && Boolean(date.trim());

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="ثبت دان و آب"
      summary={
        <SummaryCard tone="neutral">
          <SummaryRow label={t('flock')} value={activeFlock.name} />
        </SummaryCard>
      }
      size="md"
      footer={
        <ModalFooter
          actions={[
            { label: 'ثبت', role: 'primary', onClick: handleSave, disabled: !canSubmit },
            { label: t('action_cancel'), role: 'secondary', onClick: onClose },
          ]}
        />
      }
    >
      <FormSection icon="feed" title="مصرف" divided={false}>

        <Grid2>
          <Field label={t('label_date')} required error={dateError}>
            <DatePicker
              value={date}
              onChange={v => {
                if (err) setErr('');
                setDate(v);
              }}
            />
          </Field>
          <Field label={t('label_type')} required>
            <SmartSelect
              value={type}
              modalTitle="انتخاب نوع مصرف"
              options={[
                { value: 'feed', label: t('feed_grain'), icon: 'feed' },
                { value: 'water', label: t('water'), icon: 'water' },
              ]}
              onChange={v => handleTypeChange(v as 'feed' | 'water')}
            />
          </Field>
        </Grid2>

        <Grid2>
          {type === 'water' ? (
            <Field label={t('label_gender')} hint="آب بین همه مشترک است">
              <Select value="" disabled>
                <option value="">— بدون تفکیک —</option>
              </Select>
            </Field>
          ) : hasSplit ? (
            <Field label={t('label_gender')}>
              <SmartSelect
                value={sex}
                modalTitle="انتخاب جنسیت"
                options={[
                  { value: '', label: 'کل گله', icon: 'flock' },
                  { value: 'male', label: t('sex_male'), icon: 'rooster_red' },
                  { value: 'female', label: t('sex_female'), icon: 'hen_nesting_box' },
                  { value: 'mixed', label: 'مخلوط', icon: 'sex_mixed' },
                ]}
                onChange={v => setSex(v as '' | 'male' | 'female' | 'mixed')}
              />
            </Field>
          ) : (
            <Field label={t('label_gender')} hint={`گله «${activeFlock.name}» تفکیک نشده`}>
              <Select value="" disabled>
                <option value="">— ابتدا تفکیک کنید —</option>
              </Select>
            </Field>
          )}

          <Field
            label={`${t('label_amount')} (${unit})`}
            required
            error={amountError}
            warning={amountWarning}
            hint={amountHint}
            onTouch={() => setAmountTouched(true)}
          >
            <NumField
              value={amount}
              onChange={e => handleAmountChange(e.target.value)}
              onBlur={() => setAmountTouched(true)}
              placeholder="۰"
              unit={unit}
            />
          </Field>
        </Grid2>

        {isValidAmount && (
          <div className="pm-consumption-summary" data-tone={isHighVsFlock ? 'warn' : 'ok'} style={{ display: 'flex', flexWrap: 'wrap', gap: 8, minWidth: 0 }}>
            <div className="pm-consumption-summary-item" style={{ flex: '1 1 120px', minWidth: 0, overflow: 'visible' }}>
              <span className="pm-consumption-summary-k">مقدار ثبتی</span>
              <span className="pm-consumption-summary-v" style={{ display: 'inline-flex', alignItems: 'center', gap: 4, flexWrap: 'wrap', wordBreak: 'break-word', whiteSpace: 'normal', maxWidth: '100%' }}>
                <bdi>{fmt.raw.digits(`${num}`, fmt.units.numberFormat)}</bdi>
                <span>{unitFa}</span>
              </span>
            </div>
            <div className="pm-consumption-summary-item" style={{ flex: '1 1 120px', minWidth: 0, overflow: 'visible' }}>
              <span className="pm-consumption-summary-k">دقت ثبت</span>
              <span className="pm-consumption-summary-v" style={{ display: 'inline-flex', alignItems: 'center', gap: 4, flexWrap: 'wrap', wordBreak: 'break-word', whiteSpace: 'normal', maxWidth: '100%' }}>{accuracyLabel}</span>
            </div>
            {perHead !== null && (
              <div className="pm-consumption-summary-item" style={{ flex: '1 1 120px', minWidth: 0, overflow: 'visible' }}>
                <span className="pm-consumption-summary-k">سهم هر پرنده</span>
                <span className="pm-consumption-summary-v" style={{ display: 'inline-flex', alignItems: 'center', gap: 4, flexWrap: 'wrap', wordBreak: 'break-word', whiteSpace: 'normal', maxWidth: '100%' }}>
                  <bdi>{fmt.raw.digits(`${perHead.toFixed(perHead < 1 ? 3 : 2)}`, fmt.units.numberFormat)}</bdi>
                  <span>{unitFa}</span>
                </span>
              </div>
            )}
            {type === 'feed' && standardRangeText && (
              <div className="pm-consumption-summary-item" style={{ flex: '1 1 120px', minWidth: 0, overflow: 'visible' }}>
                <span className="pm-consumption-summary-k">استاندارد سن و نژاد</span>
                <span className="pm-consumption-summary-v" style={{ display: 'inline-flex', alignItems: 'center', gap: 4, flexWrap: 'wrap', wordBreak: 'break-word', whiteSpace: 'normal', maxWidth: '100%' }}>{standardRangeText}</span>
              </div>
            )}
          </div>
        )}
      </FormSection>

      <FormSection icon="daily_log" title="جزئیات" divided={false}>

        <Field label="روش توزیع" help={HELP.flk.consumptionSource}>
          <Select value={source} onChange={e => setSource(e.target.value as any)}>
            <option value="bulk_manual" data-icon="bucket">پر کردن سطل</option>
            <option value="daily_manual" data-icon="feeder_manual">روزانه دستی</option>
            <option value="sensor_scale" data-icon="feed_scale">سنسور وزن</option>
            <option value="sensor_level" data-icon="sensor">سنسور سطح</option>
            <option value="auto_feeder" data-icon="turn_auto">اتومات هوشمند</option>
          </Select>
        </Field>

        <Field label={t('label_notes')}>
          <Textarea
            value={notes}
            onChange={e => setNotes(e.target.value)}
            placeholder="نکته کوتاه (حداکثر یک خط)"
            rows={2}
          />
        </Field>

        {source === 'sensor_level' && (
          <div className="pm-consumption-notice">
            سنسور سطح — مقدار به‌عنوان «تخمینی» ثبت می‌شود
          </div>
        )}
      </FormSection>

      {err && (
        <div className="pm-consumption-error">
          {err}
        </div>
      )}
    </Modal>
  );
}
