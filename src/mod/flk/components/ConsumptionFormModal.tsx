import { t } from '../../../shr/domain/dictionary';
import { OptionIcon } from '../../../shr/components/OptionIcon';
import SmartSelect from '../../../shr/components/SmartSelect';
/**
 * ConsumptionFormModal.tsx — فرم ثبت دان/آب
 * فاز ۸b — داده اصلی دو ستونه، جزئیات تک ستونه
 */
import { useState } from 'react';
import { Modal, Btn, BtnRow, Field, Grid2, Select, NumField, Textarea } from '../../../shr/components/ui';
import DatePicker from '../../../shr/components/DatePicker';
import { useFlk, type Flock } from '../store';
import { todayJ } from '../api/flocksCalc';
import { toastMsg } from '../../../cor/store/toast';
import { toEn } from '../../../shr/utils/fa';
import { HELP } from '../../../shr/help/helpTexts';
import { UI_TOKENS } from '../../../shr/ui/uiTokens';

interface Props {
  open: boolean;
  onClose: () => void;
  flock: Flock;
}

// الگوی group header — match dlg/FormModal.tsx
const GROUP_TITLE: React.CSSProperties = {
  fontSize: 'var(--fs-base)',
  color: 'var(--text)',
  fontWeight: 700,
  letterSpacing: '.3px',
  paddingTop: 8,
  paddingBottom: 6,
};

export default function ConsumptionFormModal({ open, onClose, flock }: Props) {
  const [type, setType] = useState<'feed' | 'water'>('feed');
  const [date, setDate] = useState(todayJ());
  const [amount, setAmount] = useState('');
  const [sex, setSex] = useState<'' | 'male' | 'female' | 'mixed'>('');
  const [source, setSource] = useState<'bulk_manual' | 'daily_manual' | 'sensor_scale' | 'sensor_level' | 'auto_feeder'>('bulk_manual');
  const [notes, setNotes] = useState('');
  const add = useFlk(s => s.addConsumptionEvent);

  const num = parseFloat(toEn(amount).replace('٫', '.')) || 0;
  const unit = type === 'feed' ? 'kg' : 'L';
  const hasSplit = !!flock.genderSplitAt;
  const amountPlaceholder = '۰';
  const confidence: 'exact' | 'estimated' = source === 'sensor_level' ? 'estimated' : 'exact';

  const handleSave = () => {
    if (num <= 0) {
      toastMsg.error('مقدار را وارد کنید');
      return;
    }
    if (!date) {
      toastMsg.error('تاریخ را وارد کنید');
      return;
    }
    add({
      flockId: flock.id,
      type,
      date,
      amount: num,
      unit,
      sex: type === 'feed' && hasSplit ? sex : '',
      source,
      confidence,
      notes: notes.trim(),
    });
    toastMsg.success(type === 'feed' ? 'دان ثبت شد' : 'آب ثبت شد');
    setAmount('');
    setNotes('');
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title={'ثبت دان/آب — ' + flock.name}>

      {/* ═══ داده اصلی — دو ستونه ═══ */}
      <div style={GROUP_TITLE}><span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><OptionIcon icon="inventory" size={UI_TOKENS.icon.inlineHint} moduleId="flk" /> داده اصلی</span></div>

      <Grid2>
        <Field label={t('label_date')} required>
          <DatePicker value={date} onChange={setDate} />
        </Field>
        <Field label={t('label_type')} required>
          <SmartSelect
            value={type}
            modalTitle="انتخاب نوع مصرف"
            options={[
              { value: 'feed', label: t('feed_grain'), icon: 'feed' },
              { value: 'water', label: t('water'), icon: 'water' },
            ]}
            onChange={v => setType(v as 'feed' | 'water')}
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
          <Field label={t('label_gender')} hint={`گله «${flock.name}» تفکیک نشده`}>
            <Select value="" disabled>
              <option value="">— ابتدا تفکیک کنید —</option>
            </Select>
          </Field>
        )}
        <Field label={`مقدار (${unit})`} required>
          <NumField
            value={amount}
            onChange={e => setAmount(e.target.value)}
            placeholder={amountPlaceholder}
            unit={unit}
          />
        </Field>
      </Grid2>

      {/* ═══ جزئیات — تک ستونه ═══ */}
      <div style={GROUP_TITLE}><span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><OptionIcon icon="daily_log" size={UI_TOKENS.icon.inlineHint} moduleId="flk" /> جزئیات — اختیاری</span></div>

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
          placeholder={t('label_description')}
          rows={2}
        />
      </Field>

      {source === 'sensor_level' && (
        <div style={{
          fontSize: 10,
          color: 'var(--warn)',
          padding: '6px 10px',
          background: 'var(--warn-soft)',
          border: '1px solid var(--warn)',
          borderRadius: 'var(--r-sm)',
          marginTop: 4,
        }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><OptionIcon icon="alert_important" size={UI_TOKENS.icon.inlineHint} moduleId="flk" /> سنسور سطح — مقدار به‌عنوان «تخمینی» ثبت می‌شود</span>
        </div>
      )}

      <BtnRow>
        <Btn variant="primary" onClick={handleSave}>ثبت</Btn>
        <Btn onClick={onClose}>{t('action_cancel')}</Btn>
      </BtnRow>
    </Modal>
  );
}
