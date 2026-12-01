import { t } from '../../../shr/domain/dictionary';
import { OptionIcon } from '../../../shr/components/OptionIcon';
/**
 * FormModal — فرم افزودن/ویرایش ثبت روزانه
 */
import { useFormat } from '../../../shr/units/useFormat';

import type { Dispatch, SetStateAction } from 'react';
import { useMemo } from 'react';
import { useFlk } from '../../flk/store';
import type { F } from '../types';
import type { Flock } from '../../flk/store';
import { toFa } from '../../../shr/utils/fa';
import { FEED_SYSTEM_LABEL, WATER_SYSTEM_LABEL } from '../../../shr/utils/systemType';
import SmartSelect from '../../../shr/components/SmartSelect';
import { Btn, BtnRow, Field, Grid2, Modal, ErrorBox, SectionTitle, AlertBox, Textarea } from '../../../shr/components/ui';
import DatePicker from '../../../shr/components/DatePicker';
import TimePicker from '../../../shr/components/TimePicker';
import { getAgeDays } from '../../flk/store';
import EnvironmentSection from './EnvironmentSection';
import FeedSection from './FeedSection';
import EggsWeightSection from './EggsWeightSection';
import HealthSection from './HealthSection';
import { UI_TOKENS } from '../../../shr/ui/uiTokens';

export interface FormModalProps {
  open: boolean;
  onClose: () => void;
  form: F;
  setForm: Dispatch<SetStateAction<F>>;
  save: () => void;
  saving: boolean;
  err: string;
  vErrors: Record<string, string>;
  selectedFlock: Flock | undefined;
  flockAliveCount: number;
  isLayerFlock: boolean;
  isLayerType: boolean;
  isFlockMature: boolean;
  vaccineEnabled: boolean;
  medicineEnabled: boolean;
  onFlockChange: (id: string) => void;
  showError: (field: string) => string | undefined;
  markTouched: (field: string) => void;
}

export default function FormModal(props: FormModalProps) {
  const {
    open, onClose, form, setForm, save, err, vErrors,
    showError, markTouched,
    selectedFlock, flockAliveCount, isLayerFlock, isLayerType,
    isFlockMature, vaccineEnabled, medicineEnabled, onFlockChange,
  } = props;

  const { flocks } = useFlk();
  const fmt = useFormat();
  const activeFlocks = useMemo(() => flocks.filter(f => f.status === 'active' && !f.paused && !f.hidden), [flocks]);

  return (
    <Modal open={open} onClose={onClose} title={form.id ? 'ویرایش ثبت روزانه' : 'ثبت روزانه جدید'}
      footer={<BtnRow><Btn variant="primary" onClick={save}>{t('action_save')}</Btn><Btn onClick={onClose}>{t('action_cancel')}</Btn></BtnRow>}>
      <Grid2>
        <Field label={t('label_date')} required error={showError('date')} onTouch={() => markTouched('date')}>
          <DatePicker value={form.date} onChange={v => setForm({ ...form, date: v })} autoToday />
        </Field>
        <Field label="ساعت ورود" required>
          <TimePicker value={form.entryTime} onChange={v => setForm({ ...form, entryTime: v })} placeholder={t('label_select_time')} />
        </Field>
      </Grid2>

      <Field
          label={form.id ? <span>{t('flock')} <OptionIcon icon="lock" size={UI_TOKENS.icon.inlineHint} /></span> : t('flock')}
          hint={form.id ? 'در حالت ویرایش امکان تغییر گله نیست' : undefined}
          required
          error={showError('flockId')}
          onTouch={() => markTouched('flockId')}
        >
        <SmartSelect
          value={form.flockId}
          onChange={onFlockChange}
          options={activeFlocks.map(f => ({
            value: f.id, label: f.name, icon: 'flock',
            subtitle: f.currentCount ? `${fmt.count(f.currentCount)} پرنده` : undefined,
          }))}
          placeholder={t('label_select_placeholder')}
          modalTitle="انتخاب گله"
            disabled={Boolean(form.id)}
        />
      </Field>


      <SectionTitle><span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><OptionIcon icon="temp" size={UI_TOKENS.icon.inlineHint} /> محیط و پرنده</span></SectionTitle>
      <EnvironmentSection form={form} setForm={setForm} vErrors={vErrors} showError={showError} markTouched={markTouched} />

      <SectionTitle><span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><OptionIcon icon="feed" size={UI_TOKENS.icon.inlineHint} /><span>تغذیه و آب</span></span></SectionTitle>
      <FeedSection form={form} setForm={setForm} vErrors={vErrors} showError={showError} markTouched={markTouched} />

      {isLayerType && !isFlockMature && selectedFlock && (
        <AlertBox tone="warn" variant="dashed" style={{ marginBottom: 8 }}>گله هنوز به سن تخم‌گذاری نرسیده ({fmt.int(getAgeDays(selectedFlock))} از {fmt.int(selectedFlock.layingStartDay)} روز)؛ فرم پس از بلوغ فعال می‌شود.</AlertBox>
      )}

      {isLayerFlock && (
        <>
          <SectionTitle><span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><OptionIcon icon="egg" size={UI_TOKENS.icon.inlineHint} /> تخم و وزن</span></SectionTitle>
          <EggsWeightSection form={form} setForm={setForm} vErrors={vErrors} flockAliveCount={flockAliveCount} showError={showError} markTouched={markTouched} />
        </>
      )}

      <SectionTitle><span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><OptionIcon icon="medicine" size={UI_TOKENS.icon.inlineHint} /> سلامت</span></SectionTitle>
      <HealthSection
        form={form} setForm={setForm} vErrors={vErrors}
        flockAliveCount={flockAliveCount}
        vaccineEnabled={vaccineEnabled}
        medicineEnabled={medicineEnabled} showError={showError} markTouched={markTouched} />

      <SectionTitle><span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><OptionIcon icon="notes" size={UI_TOKENS.icon.inlineHint} /> یادداشت روز</span></SectionTitle>
      <Field label={t('label_notes')}>
        <Textarea
          rows={3}
          placeholder={t('label_description')}
          value={form.notes}
          onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
        />
      </Field>


      {err && <ErrorBox>{err}</ErrorBox>}
    </Modal>
  );
}
