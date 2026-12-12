import { ModalFooter } from '../../../shr/components/ui/ModalFooter';
import { FormSection } from '../../../shr/components/ui/FormSection';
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
import SmartSelect from '../../../shr/components/SmartSelect';
import { Field, Grid2, Modal, AlertBox, Textarea } from '../../../shr/components/ui';
import { FormErrorSummary } from '../../../shr/components/form/FormErrorSummary';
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
  isSubmitted?: boolean;
}

export default function FormModal(props: FormModalProps) {
  const {
    open, onClose, form, setForm, save, err, vErrors,
    showError, markTouched, isSubmitted = false, saving,
    selectedFlock, flockAliveCount, isLayerFlock, isLayerType,
    isFlockMature, vaccineEnabled, medicineEnabled, onFlockChange,
  } = props;

  const { flocks } = useFlk();
  const fmt = useFormat();
  const activeFlocks = useMemo(() => flocks.filter(f => f.status === 'active' && !f.paused && !f.hidden), [flocks]);

  const summaryErrors = useMemo(() => {
    const out: Record<string, { type: string; message: string }> = {};
    for (const [k, msg] of Object.entries(vErrors)) {
      if (msg) out[k] = { type: 'manual', message: msg };
    }
    if (err) out.root = { type: 'manual', message: err };
    return out;
  }, [vErrors, err]);

  return (
    <Modal open={open} onClose={onClose} title={form.id ? 'ویرایش ثبت روزانه' : 'ثبت روزانه جدید'}
      footer={
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, width: '100%' }}>
          <FormErrorSummary errors={summaryErrors} isSubmitted={isSubmitted || Boolean(err)} />
          <ModalFooter
            actions={[
              { label: t('action_save'), role: 'primary', onClick: save, disabled: saving },
              { label: t('action_cancel'), role: 'secondary', onClick: onClose },
            ]}
          />
        </div>
      }>
      <FormSection icon="cal_today" title="زمان" divided={false}>
        <Grid2>
        <Field label={t('label_date')} required error={showError('date')} onTouch={() => markTouched('date')}>
          <DatePicker value={form.date} onChange={v => setForm({ ...form, date: v })} autoToday />
        </Field>
        <Field label="ساعت ورود" required>
          <TimePicker value={form.entryTime} onChange={v => setForm({ ...form, entryTime: v })} placeholder={t('label_select_time')} />
        </Field>
      </Grid2>

      <Field
          label={form.id ? <span>{t('flock')} <OptionIcon icon="ui_privacy_lock" size={UI_TOKENS.icon.inlineHint} moduleId="dlg" /></span> : t('flock')}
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


      </FormSection>


      <FormSection icon="climate" title="محیط" divided={false}>
      <EnvironmentSection form={form} setForm={setForm} vErrors={vErrors} showError={showError} markTouched={markTouched} />

      </FormSection>

      <FormSection icon="feed" title="تغذیه" divided={false}>
      <FeedSection form={form} setForm={setForm} vErrors={vErrors} showError={showError} markTouched={markTouched} />

      </FormSection>

      {isLayerType && !isFlockMature && selectedFlock && (
        <AlertBox tone="warn" variant="dashed" style={{ marginBottom: 8 }}>گله هنوز به سن تخم‌گذاری نرسیده ({fmt.int(getAgeDays(selectedFlock))} از {fmt.int(selectedFlock.layingStartDay)} روز)؛ فرم پس از بلوغ فعال می‌شود.</AlertBox>
      )}

      {isLayerFlock && (
        <FormSection icon="egg" title="تولید" divided={false}>
          <EggsWeightSection form={form} setForm={setForm} vErrors={vErrors} flockAliveCount={flockAliveCount} showError={showError} markTouched={markTouched} />
        </FormSection>
      )}

      <FormSection icon="meds" title="سلامت" divided={false}>
      <HealthSection
        form={form} setForm={setForm} vErrors={vErrors}
        flockAliveCount={flockAliveCount}
        vaccineEnabled={vaccineEnabled}
        medicineEnabled={medicineEnabled} showError={showError} markTouched={markTouched} />

      </FormSection>

      <Field label={t('label_notes')}>

              <Textarea

                rows={3}

                placeholder={t('label_description')}

                value={form.notes}

                onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}

              />

            </Field>
    </Modal>
  );
}
