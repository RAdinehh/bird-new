import { ModalFooter } from '../../shr/components/ui/ModalFooter';
import { FormSection } from '../../shr/components/ui/FormSection';
import { t } from '../../shr/domain/dictionary';
import { OptionIcon } from '../../shr/components/OptionIcon';
import { useState, useRef, useEffect } from 'react';
import {
  addFile,
  fileCategory,
  CATEGORY_LABEL,
  CATEGORY_ICON,
  LINKED_TYPE_LABEL,
  formatSize,
  listLinkedRecordOptions,
  validateFileCandidate,
  validateFileContent,
  canPreviewInline,
  formatDisplayFileName,
  getDocStorageQuota,
  isQuotaError,
  MAX_DOC_FILE_BYTES,
  type DocCategory
} from './store';
import { Field, Input, Modal, Select, ErrorBox, Textarea } from '../../shr/components/ui';
import DatePicker from '../../shr/components/DatePicker';
import { UI_TOKENS } from '../../shr/ui/uiTokens';

interface Props {
  open: boolean;
  onClose: () => void;
  onUploaded: () => void;
  prefillType?: string;
  prefillId?: string;
}

const LINKED_TYPE_ICON: Record<string, string> = {
  flk: 'flock',
  hal: 'hall',
  ctc: 'contact_user',
  inc: 'incubator',
  whs: 'inventory',
  tra: 'invoice',
  none: 'action_deselect_all',
};

const ACCEPT = 'image/*,application/pdf,audio/*,video/*,.xlsx,.xls,.csv,.txt,.doc,.docx';

export default function UploadModal({ open, onClose, onUploaded, prefillType, prefillId }: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [category, setCategory] = useState<DocCategory>('image');
  const [linkedType, setLinkedType] = useState(prefillType || 'none');
  const [linkedId, setLinkedId] = useState(prefillId || '');
  const [tags, setTags] = useState('');
  const [notes, setNotes] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [err, setErr] = useState('');
  const [infoNotice, setInfoNotice] = useState('');
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (!open) return;
    setLinkedType(prefillType || 'none');
    setLinkedId(prefillId || '');
      setExpiresAt('');
    let active = true;
    getDocStorageQuota().then((q) => {
      if (!active || !q) return;
      if (q.nearLimit) {
        setInfoNotice(`هشدار فضا: ${formatSize(q.usageBytes)} از فضای ذخیره‌سازی مرورگر/گوشی استفاده شده است.`);
      }
    });
    return () => { active = false; };
  }, [open, prefillType, prefillId]);

  const reset = () => {
    setFile(null);
    setCategory('image');
    setLinkedType(prefillType || 'none');
    setLinkedId(prefillId || '');
    setTags('');
    setNotes('');
    setExpiresAt('');
    setErr('');
    setInfoNotice('');
    setUploading(false);
    if (fileRef.current) fileRef.current.value = '';
  };

  const handleSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const validation = validateFileCandidate(f);
    if (!validation.ok) {
      setFile(null);
      setErr(validation.reason || 'فایل انتخاب‌شده معتبر نیست.');
      setInfoNotice('');
      if (fileRef.current) fileRef.current.value = '';
      return;
    }
    const contentCheck = await validateFileContent(f);
    if (!contentCheck.ok) {
      setFile(null);
      setErr(contentCheck.reason || 'محتوای فایل معتبر نیست.');
      setInfoNotice('');
      if (fileRef.current) fileRef.current.value = '';
      return;
    }
    const detectedCat = fileCategory(f.type, f.name);
    setFile(f);
    setCategory(detectedCat);
    setErr('');
    if (!canPreviewInline(detectedCat, f.type)) {
      setInfoNotice('این فرمت در داخل برنامه پیش‌نمایش تصویری/پخش مستقیم ندارد؛ پس از ذخیره می‌توانید آن را دانلود یا با برنامه مرتبط باز کنید.');
    } else {
      setInfoNotice('');
    }
  };

  const handleUpload = async () => {
    if (file === null) {
      setErr('لطفاً یک فایل انتخاب کنید');
      return;
    }
    const contentCheck = await validateFileContent(file);
    if (!contentCheck.ok) {
      setErr(contentCheck.reason || 'محتوای فایل معتبر نیست.');
      return;
    }

    setUploading(true);
    try {
      const tagList = tags.split(',').map(t => t.trim()).filter(t => t.length > 0);
      await addFile(file, category, linkedType, linkedId, tagList, notes, expiresAt ? { expiresAt } : undefined);
      reset();
      onUploaded();
      onClose();
    } catch (e) {
      if (isQuotaError(e)) {
        setErr('فضای ذخیره‌سازی دستگاه/مرورگر پر شده است. برخی فایل‌های قدیمی یا آرشیو را آزاد یا پشتیبان‌گیری کنید.');
      } else {
        setErr(e instanceof Error && e.message ? e.message : 'خطا در ذخیره‌ی فایل');
      }
    }
    setUploading(false);
  };

  const handleCancel = () => {
    reset();
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={handleCancel}
      title={<span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><OptionIcon icon="attachment" size={UI_TOKENS.icon.fieldControl} moduleId="doc" /><span>افزودن فایل</span></span>}
      footer={
        <ModalFooter
          actions={[
            {
              label: uploading ? 'در حال ذخیره...' : t('action_save'),
              role: 'primary',
              onClick: handleUpload,
              disabled: uploading || file === null,
            },
            { label: t('action_cancel'), role: 'secondary', onClick: handleCancel },
          ]}
        />
      }
    >
      {/* انتخاب فایل */}
      <input
        ref={fileRef}
        type="file"
        accept={ACCEPT}
        style={{ display: 'none' }}
        onChange={handleSelect}
      />

      <button
        type="button"
        onClick={() => fileRef.current?.click()}
        style={{
          padding: '24px 16px',
          background: 'var(--input-bg)',
          border: '2px dashed var(--accent-border)',
          borderRadius: 'var(--r-lg)',
          cursor: 'pointer',
          fontFamily: 'inherit',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 8
        }}
      >
        {file === null ? (
          <>
            <div style={{ display: 'flex', justifyContent: 'center' }}><OptionIcon icon="attachment" size={UI_TOKENS.icon.galleryCard} moduleId="doc" /></div>
            <div style={{ fontSize: 'var(--fs-base)', fontWeight: 700, color: 'var(--accent)' }}>
              برای انتخاب فایل بزنید
            </div>
            <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--muted)' }}>
              تصویر، PDF، Excel، صدا، ویدیو یا سند متنی — حداکثر {formatSize(MAX_DOC_FILE_BYTES)}
            </div>
          </>
        ) : (
          <>
            <div style={{ display: 'flex', justifyContent: 'center' }}><OptionIcon icon={CATEGORY_ICON[category]} size={UI_TOKENS.icon.galleryCard} moduleId="doc" /></div>
            <div
              title={file.name}
              style={{
                fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--text)',
                maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap'
              }}
            >
              {formatDisplayFileName(file.name)}
            </div>
            <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--muted)' }}>
              {formatSize(file.size)} • {CATEGORY_LABEL[category]} • {canPreviewInline(category, file.type) ? 'قابل پیش‌نمایش در اپ' : 'ذخیره/باز کردن بیرونی'}
            </div>
            <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--accent)', marginTop: 4 }}>
              برای تغییر، دوباره بزنید
            </div>
          </>
        )}
      </button>

      {/* دسته و اتصال */}
      <FormSection icon="tag" title="دسته‌بندی" divided={false}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8 }}>
          <Field label="دسته‌ی فایل">
            <Select value={category} onChange={e => setCategory(e.target.value as DocCategory)}>
              {(Object.keys(CATEGORY_LABEL) as DocCategory[]).map(c => (
                <option key={c} value={c} data-icon={<OptionIcon icon={CATEGORY_ICON[c]} size={UI_TOKENS.icon.fieldControl} moduleId="doc" />}>{CATEGORY_LABEL[c]}</option>
              ))}
            </Select>
          </Field>

          <Field label="اتصال به">
            <Select value={linkedType} onChange={e => setLinkedType(e.target.value)}>
              {Object.entries(LINKED_TYPE_LABEL).map(([k, v]) => (
                <option key={k} value={k} data-icon={<OptionIcon icon={LINKED_TYPE_ICON[k] || 'action_deselect_all'} size={UI_TOKENS.icon.fieldControl} moduleId="doc" />}>{v}</option>
              ))}
            </Select>
          </Field>
        </div>

        {linkedType !== 'none' ? (
          <Field label="شناسه‌ی رکورد" hint="اگر نمی‌دانید خالی بگذارید">
            <Input
              value={linkedId}
              onChange={e => setLinkedId(e.target.value)}
              placeholder="شناسه"
              dir="ltr"
            />
          </Field>
        ) : null}
      </FormSection>

      {/* اعتبار، برچسب‌ها و یادداشت */}
      <FormSection icon="daily_log" title={t('label_description')} divided={false}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8 }}>
          <Field label="تاریخ انقضا">
            <DatePicker value={expiresAt} onChange={setExpiresAt} placeholder="بدون تاریخ" />
          </Field>

          <Field label="برچسب‌ها">
            <Input value={tags} onChange={e => setTags(e.target.value)} placeholder="فاکتور، آذر ۱۴۰۵" />
          </Field>
        </div>

        <Field label={t('label_notes')}>
          <Textarea value={notes} onChange={e => setNotes(e.target.value)} placeholder={t('label_description')} />
        </Field>
      </FormSection>

      {infoNotice ? (
        <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--muted)', lineHeight: 1.6, marginTop: 8 }}>
          {infoNotice}
        </div>
      ) : null}

      <ErrorBox>{err}</ErrorBox>
    </Modal>
  );
}
