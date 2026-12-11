import { ModalFooter } from '../../shr/components/ui/ModalFooter';
import { FormSection } from '../../shr/components/ui/FormSection';
import { t } from '../../shr/domain/dictionary';
import { resolveCategoryIconKey } from '../../shr/components/uiIconRegistry';
import { OptionIcon } from '../../shr/components/OptionIcon';
import { IconCalendar, IconNote, IconSyringe, IconLeaf, IconEgg, IconDollar, IconBell } from '../../shr/icons';
import { useState } from 'react';
import { useManual, TYPE_OPTIONS } from './manual';
import { todayJalali, type EventType } from './store';
import { Field, Grid2, Input, Modal, Select, ErrorBox , Textarea } from '../../shr/components/ui';
import DatePicker from '../../shr/components/DatePicker';
import TimePicker from '../../shr/components/TimePicker';
import { UI_TOKENS } from '../../shr/ui/uiTokens';

interface Props {
  open: boolean;
  onClose: () => void;
  prefillDate?: string;
}

const EVENT_TYPE_ICONS: Record<string, React.ReactNode> = {
  daily: <OptionIcon icon="daily_log" size={UI_TOKENS.icon.fieldControl} moduleId="cal" />,
  vaccine: <OptionIcon icon={resolveCategoryIconKey('event', 'vaccine')} size={UI_TOKENS.icon.fieldControl} moduleId="cal" />,
  herbal: <OptionIcon icon={resolveCategoryIconKey('event', 'herbal')} size={UI_TOKENS.icon.fieldControl} moduleId="cal" />,
  hatch: <OptionIcon icon={resolveCategoryIconKey('event', 'hatch')} size={UI_TOKENS.icon.fieldControl} moduleId="cal" />,
  payment: <OptionIcon icon={resolveCategoryIconKey('event', 'payment')} size={UI_TOKENS.icon.fieldControl} moduleId="cal" />,
  finance: <OptionIcon icon="bell_notify" size={UI_TOKENS.icon.fieldControl} moduleId="cal" />,
};

export default function AddEventModal({ open, onClose, prefillDate }: Props) {
  const { add } = useManual();
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(prefillDate || todayJalali());
  const [time, setTime] = useState('');
  const [type, setType] = useState<EventType>('daily');
  const [notes, setNotes] = useState('');
  const [err, setErr] = useState('');

  const reset = () => {
    setTitle('');
    setDate(prefillDate || todayJalali());
    setTime('');
    setType('daily');
    setNotes('');
    setErr('');
  };

  const handleSave = () => {
    if (title.trim() === '') { setErr('عنوان را وارد کنید'); return; }
    if (date.trim() === '') { setErr('تاریخ را وارد کنید'); return; }

    add({
      title: title.trim(),
      date: date.trim(),
      time,
      type,
      notes: notes.trim()
    });

    reset();
    onClose();
  };

  const handleCancel = () => {
    reset();
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={handleCancel}
      title={<span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><IconCalendar size={16} /> افزودن رویداد</span>}
      footer={
        <ModalFooter
          actions={[
            { label: t('action_save'), role: 'primary', onClick: handleSave },
            { label: t('action_cancel'), role: 'secondary', onClick: handleCancel },
          ]}
        />
      }
    >
      <FormSection icon="cal_today" title="رویداد" divided={false}>
        <Field label="عنوان" required>
        <Input
          placeholder="عنوان"
          value={title}
          onChange={e => setTitle(e.target.value)}
        />
      </Field>

      <Grid2>
        <Field label={t('label_date')} required>
          <DatePicker value={date} onChange={setDate}  autoToday />
        </Field>
        <Field label="ساعت" hint={t('label_optional')}>
          <TimePicker value={time} onChange={setTime} placeholder={t('label_select_time')} />
        </Field>
      </Grid2>

      <Field label="نوع رویداد">
        <Select value={type} onChange={e => setType(e.target.value as EventType)}>
          {TYPE_OPTIONS.map(o => (
            <option key={o.id} value={o.id} data-icon={EVENT_TYPE_ICONS[o.id]}>{o.label}</option>
          ))}
        </Select>
      </Field>

      </FormSection>

      <FormSection icon="daily_log" title={t('label_description')} divided={false}>

        <Field label={t('label_notes')}>
            <Textarea
          placeholder={t('label_description')}
          value={notes}
          onChange={e => setNotes(e.target.value)}
        />
          </Field>

      </FormSection>

      <ErrorBox>{err}</ErrorBox>

      <div style={{
        padding: 'var(--pad-normal)',
        background: 'var(--accent-soft)',
        border: '1px solid var(--accent-border)',
        borderRadius: 'var(--r-md)',
        fontSize: 'var(--fs-xs)',
        color: 'var(--accent)',
        textAlign: 'center',
        lineHeight: 1.7
      }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}><IconNote size={14} /> این رویداد فقط برای یادآوری است — روی داده‌های دیگر تأثیر ندارد.</span>
      </div>
    </Modal>
  );
}
