import { ModalFooter } from '../../../../shr/components/ui/ModalFooter';
import { FormSection } from '../../../../shr/components/ui/FormSection';
import { t } from '../../../../shr/domain/dictionary';
import { OptionIcon } from '../../../../shr/components/OptionIcon';
import { useState } from 'react';
import { Field, Input, Modal, ErrorBox } from '../../../../shr/components/ui';
import { DEFAULT_STANDARDS, type BirdStandard } from '../index';
import { DEFAULT_SPECIES } from '../../../brd/species';
import { Select } from '../../../../shr/components/ui/Select';
import { UI_TOKENS } from '../../../../shr/ui/uiTokens';

export function AddBirdModal({
  open, onClose, existingCustom, customSpecies = [], onAdd,
}: {
  open: boolean;
  onClose: () => void;
  existingCustom: Record<string, BirdStandard>;
  customSpecies?: Array<{ kind: string; nameFa: string; icon: string; builtIn?: boolean }>;
  onAdd: (key: string, nameFa: string, nameEn: string, birdName: string, template: BirdStandard) => void;
}) {
  const [customNameFa, setCustomNameFa] = useState('');
  const [customNameEn, setCustomNameEn] = useState('');
  const [customBirdName, setCustomBirdName] = useState(t('chicken'));
  const [templateKey, setTemplateKey] = useState<string>('marandi');
  const [err, setErr] = useState('');

  const allStandardKeys = Object.keys(DEFAULT_STANDARDS);
  const existingKeys = Object.keys(existingCustom);

  const reset = () => {
    setCustomNameFa('');
    setCustomNameEn('');
    setCustomBirdName(t('chicken'));
    setTemplateKey('marandi');
    setErr('');
  };

  const handleAdd = () => {
    if (!customNameFa.trim()) { setErr('نام نژاد را وارد کنید'); return; }
    if (!customBirdName.trim()) { setErr('نام پرنده مادر را وارد کنید'); return; }
    const key = customNameFa.trim().toLowerCase().replace(/\s+/g, '-');
    if (allStandardKeys.includes(key) || existingKeys.includes(key)) {
      setErr('این نام قبلاً هست');
      return;
    }
    const template = existingCustom[templateKey] || DEFAULT_STANDARDS[templateKey];
    onAdd(key, customNameFa.trim(), customNameEn.trim() || customNameFa.trim(), customBirdName.trim(), template);
    // 🆕 reset فقط — modal باز بمونه برای ویرایش
    reset();
    // onClose(); — حذف شد تا کاربر بتونه ادامه بده
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="افزودن نژاد جدید"
      footer={
        <ModalFooter
          actions={[
            { label: 'افزودن', role: 'primary', onClick: handleAdd },
            { label: t('action_cancel'), role: 'secondary', onClick: onClose },
          ]}
        />
      }
    >
      <FormSection icon="chicken" title="نژاد" divided={false}>
        <Field label="پرنده مادر" required hint="انتخاب یا تایپ">
        <Input
          value={customBirdName}
          onChange={e => setCustomBirdName(e.target.value)}
          placeholder={t('label_name')}
          list="bird-species-list"
        />
        <datalist id="bird-species-list">
          {[...DEFAULT_SPECIES, ...customSpecies].map((sp) => (
            <option key={sp.kind} value={sp.nameFa} />
          ))}
        </datalist>
      </Field>
      <Field label="نام نژاد (فارسی)" required>
        <Input value={customNameFa} onChange={e => setCustomNameFa(e.target.value)} placeholder={t('label_name')} />
      </Field>
      <Field label="نام نژاد (انگلیسی)">
        <Input value={customNameEn} onChange={e => setCustomNameEn(e.target.value)} placeholder="Lari" />
      </Field>
      <Field label="کپی مقادیر از" hint="یک نژاد مشابه">
        <Select
          value={templateKey}
          onChange={e => setTemplateKey(e.target.value)}
          style={{
            width: '100%', height: 38,
            background: 'var(--input-bg)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--r-md)',
            padding: '0 10px',
            color: 'var(--text)',
            fontFamily: 'inherit',
            fontSize: 'var(--fs-base)',
          }}
        >
          {[...allStandardKeys, ...existingKeys].map(k => {
            const std = existingCustom[k] || DEFAULT_STANDARDS[k];
            return <option key={k} value={k}>{std.nameFa}</option>;
          })}
        </Select>
      </Field>
      <div style={{
        padding: 'var(--pad-normal)',
        background: 'var(--input-bg)',
        borderRadius: 'var(--r-sm)',
        fontSize: 'var(--fs-xs)',
        color: 'var(--muted)',
        lineHeight: 1.8,
      }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><OptionIcon icon="alert_info" size={UI_TOKENS.icon.inlineHint} moduleId="set" /> تمام مقادیر از نژاد انتخاب‌شده کپی می‌شود.</span>
      </div>
      </FormSection>
      <ErrorBox>{err}</ErrorBox>
    </Modal>
  );
}
