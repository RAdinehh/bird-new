import { ModalFooter } from '../../../shr/components/ui/ModalFooter';
import { FormSection } from '../../../shr/components/ui/FormSection';
import { t } from '../../../shr/domain/dictionary';
/**
 * ZoneFormModal — مودال فرم بخش (Zone)
 * استخراج‌شده از ZonesPage طبق FOUNDATION ۳.۳ (فایل ≤ ۴۰۰ خط)
 */
import { useFormat } from '../../../shr/units/useFormat';

import { ErrorBox, Field, Grid2, Input, Modal, NumField, Textarea } from '../../../shr/components/ui';
import SmartSelect from '../../../shr/components/SmartSelect';
import type { Hall } from '../store';
import { toFa } from '../../../shr/utils/fa';

interface ZoneFormData {
  id: string;
  hallId: string;
  name: string;
  capacity: string;
  notes: string;
}

interface Props {
  open: boolean;
  onClose: () => void;
  form: ZoneFormData;
  setForm: React.Dispatch<React.SetStateAction<ZoneFormData>>;
  err: string;
  vErrors: Record<string, string>;
  crossError?: string | null;
  halls: Hall[];
  birds: Array<{ id: string; name: string }>;
  breeds: Array<{ id: string; name: string }>;
  save: () => void;
  /** 🆕 پاک کردن خطا هنگام تایپ */
  onErrorClear?: () => void;
  /** 🆕 ظرفیت سالن انتخاب‌شده */
  hallCap?: number | null;
  /** 🆕 ظرفیت باقی‌مونده سالن */
  hallRemaining?: number | null;
}

export default function ZoneFormModal({
  open, onClose, form, setForm, err, vErrors, crossError, halls, birds, breeds, save, onErrorClear, hallCap, hallRemaining,
}: Props) {
  const fmt = useFormat();
  const isEdit = !!form.id;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? 'ویرایش بخش' : 'افزودن بخش'}
      footer={
        <ModalFooter
          actions={[
            { label: t('action_save'), role: 'primary', onClick: save },
            { label: t('action_cancel'), role: 'secondary', onClick: onClose },
          ]}
        />
      }
    >
      <FormSection icon="hall" title={t('hall_section')} divided={false}>
        <Field label={t('hall')} required error={vErrors.hallId}>
        <SmartSelect
          value={form.hallId}
          onChange={v => setForm((f) => ({ ...f, hallId: v }))}
          options={halls.map(c => ({ value: c.id, label: c.name, icon: 'hall' }))}
          placeholder={t('label_select_placeholder')}
          modalTitle="انتخاب سالن"
        />
      </Field>

      {form.hallId && (() => {
        const hall = halls.find((h: Hall) => h.id === form.hallId);
        const hallBird = hall?.birdId ? birds.find((b) => b.id === hall.birdId) : null;
        const hallBreed = hall?.breedId ? breeds.find((b) => b.id === hall.breedId) : null;
        if (!hallBird && !hallBreed) return null;
        const target = hallBird && hallBreed
          ? (hallBreed.name.includes(hallBird.name) ? hallBreed.name : `${hallBird.name} ${hallBreed.name}`)
          : (hallBreed?.name || hallBird?.name || "");
        return (
          <div style={{
            fontSize: "var(--fs-xs)",
            color: "var(--muted)",
            lineHeight: 1.6,
            marginTop: "calc(-1 * var(--sp-1))",
          }}>
            ثبت شده طبق سالن برای {target}
          </div>
        );
      })()}

      <Grid2>
        <Field label="نام بخش" required error={vErrors.name}>
          <Input
            placeholder="الف"
            value={form.name}
            onChange={e => { onErrorClear?.(); setForm({ ...form, name: e.target.value }); }}
          />
        </Field>
        <Field
          label={t('hall_capacity')}
          error={vErrors.capacity || crossError || undefined}
          hint={
            hallCap != null
              ? hallRemaining != null && hallRemaining > 0
                ? `ظرفیت سالن: ${fmt.count(hallCap)} — باقی‌مونده: ${fmt.count(hallRemaining)}`
                : `ظرفیت سالن: ${fmt.count(hallCap)} — اشغال کامل`
              : 'ظرفیت در تب سالن‌ها تنظیم نشده'
          }
        >
          <NumField
            placeholder="۰"
            value={form.capacity}
            onChange={e => { onErrorClear?.(); setForm({ ...form, capacity: e.target.value }); }}
            unit={t('bird')}
            min={0}
            max={hallRemaining != null && hallRemaining > 0 ? hallRemaining : 100000}
          />
        </Field>
      </Grid2>

      </FormSection>

      <Field label={t('label_notes')}>

              <Textarea

                placeholder={t('label_description')}

                value={form.notes}

                onChange={e => setForm({ ...form, notes: e.target.value })}

              />

            </Field>

      <ErrorBox>{err}</ErrorBox>
    </Modal>
  );
}
