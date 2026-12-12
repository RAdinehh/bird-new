import { t } from '../../shr/domain/dictionary';
import { OptionIcon } from '../../shr/components/OptionIcon';
import { Modal, Field, Input, Select, Textarea, ErrorBox } from '../../shr/components/ui';
import { ModalFooter } from '../../shr/components/ui/ModalFooter';
import DatePicker from '../../shr/components/DatePicker';
import { UI_TOKENS } from '../../shr/ui/uiTokens';
import { useSafeBlobUrl } from './helpers';
import { useState, useEffect } from 'react';
import {
  CATEGORY_LABEL,
  CATEGORY_ICON,
  LINKED_TYPE_LABEL,
  formatSize,
  formatDisplayFileName,
  canPreviewInline,
  downloadFile,
  openFile,
  updateFileMeta,
  getExpiryStatus,
  getFileExtension,
  type DocCategory,
  type DocFile
} from './store';

interface PreviewModalProps {
  file: DocFile | null;
  onClose: () => void;
  onUpdated?: () => void;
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

function stripExtension(name: string): string {
  const ext = getFileExtension(name);
  if (!ext || !name.toLowerCase().endsWith(ext)) return name;
  const base = name.slice(0, name.length - ext.length);
  return base || name;
}

export default function PreviewModal({ file, onClose, onUpdated }: PreviewModalProps) {
  const previewInline = file ? canPreviewInline(file.category, file.type) : false;
  const imgUrl = useSafeBlobUrl(file?.blob, Boolean(file && file.category === 'image'));
  const audioUrl = useSafeBlobUrl(file?.blob, Boolean(file && file.category === 'audio'));
  const videoUrl = useSafeBlobUrl(file?.blob, Boolean(file && file.category === 'video'));

  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');
  const [fileName, setFileName] = useState('');
  const [category, setCategory] = useState<DocCategory>('image');
  const [linkedType, setLinkedType] = useState('none');
  const [linkedId, setLinkedId] = useState('');
  const [tagsText, setTagsText] = useState('');
  const [notes, setNotes] = useState('');
  const [expiresAt, setExpiresAt] = useState('');

  useEffect(() => {
    setEditing(false);
    setErr('');
    setSaving(false);
    if (!file) return;
    setFileName(stripExtension(file.name));
    setCategory(file.category);
    setLinkedType(file.linkedType || 'none');
    setLinkedId(file.linkedId || '');
    setTagsText((file.tags || []).join('، '));
    setNotes(file.notes || '');
    setExpiresAt(file.expiresAt || '');
  }, [file]);

  const handleSaveMeta = async () => {
    if (!file) return;
    setSaving(true);
    setErr('');
    try {
      const parsedTags = tagsText
        .split(/[,،]/)
        .map((s) => s.trim())
        .filter(Boolean);
      await updateFileMeta(file.id, {
        name: fileName,
        category,
        linkedType,
        linkedId,
        tags: parsedTags,
        notes,
        expiresAt,
      });
      setEditing(false);
      onUpdated?.();
    } catch (e) {
      setErr(e instanceof Error && e.message ? e.message : 'خطا در ذخیره اطلاعات');
    } finally {
      setSaving(false);
    }
  };

  const expiryStatus = file ? getExpiryStatus(file.expiresAt) : 'none';

  return (
    <Modal
      open={file !== null}
      onClose={onClose}
      title={
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
          <OptionIcon icon="action_preview" size={UI_TOKENS.icon.fieldControl} moduleId="doc" />
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {file ? formatDisplayFileName(file.name, 42) : 'پیش‌نمایش'}
          </span>
        </span>
      }
      footer={
        file ? (
          editing ? (
            <ModalFooter
              actions={[
                {
                  label: saving ? 'در حال ذخیره...' : t('action_save'),
                  role: 'primary',
                  onClick: handleSaveMeta,
                  disabled: saving,
                },
                {
                  label: t('action_cancel'),
                  role: 'secondary',
                  onClick: () => {
                    setEditing(false);
                    setErr('');
                  },
                },
              ]}
            />
          ) : (
            <ModalFooter
              actions={[
                {
                  label: 'باز کردن',
                  role: 'primary',
                  onClick: () => openFile(file),
                },
                {
                  label: t('action_edit'),
                  role: 'secondary',
                  onClick: () => setEditing(true),
                },
                {
                  label: 'دانلود',
                  role: 'secondary',
                  onClick: () => downloadFile(file),
                },
                {
                  label: t('action_close'),
                  role: 'secondary',
                  onClick: onClose,
                },
              ]}
            />
          )
        ) : null
      }
    >
      {file ? (
        editing ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <Field label="نام فایل">
              <Input
                value={fileName}
                onChange={(e) => setFileName(e.target.value)}
                placeholder="نام فایل"
                dir="auto"
              />
            </Field>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8 }}>
              <Field label="دسته‌ی فایل">
                <Select value={category} onChange={(e) => setCategory(e.target.value as DocCategory)}>
                  {(Object.keys(CATEGORY_LABEL) as DocCategory[]).map((c) => (
                    <option
                      key={c}
                      value={c}
                      data-icon={<OptionIcon icon={CATEGORY_ICON[c]} size={UI_TOKENS.icon.fieldControl} moduleId="doc" />}
                    >
                      {CATEGORY_LABEL[c]}
                    </option>
                  ))}
                </Select>
              </Field>

              <Field label="تاریخ انقضا">
                <DatePicker value={expiresAt} onChange={setExpiresAt} placeholder="بدون تاریخ" />
              </Field>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: linkedType !== 'none' ? 'repeat(2, minmax(0, 1fr))' : 'minmax(0, 1fr)',
                gap: 8,
              }}
            >
              <Field label="اتصال به">
                <Select value={linkedType} onChange={(e) => setLinkedType(e.target.value)}>
                  {Object.entries(LINKED_TYPE_LABEL).map(([k, v]) => (
                    <option
                      key={k}
                      value={k}
                      data-icon={<OptionIcon icon={LINKED_TYPE_ICON[k] || 'action_deselect_all'} size={UI_TOKENS.icon.fieldControl} moduleId="doc" />}
                    >
                      {v}
                    </option>
                  ))}
                </Select>
              </Field>

              {linkedType !== 'none' ? (
                <Field label="شناسه‌ی رکورد">
                  <Input value={linkedId} onChange={(e) => setLinkedId(e.target.value)} placeholder="شناسه" dir="ltr" />
                </Field>
              ) : null}
            </div>

            <Field label="برچسب‌ها">
              <Input value={tagsText} onChange={(e) => setTagsText(e.target.value)} placeholder="فاکتور، آذر ۱۴۰۵" />
            </Field>

            <Field label={t('label_notes')}>
              <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder={t('label_description')} />
            </Field>

            <ErrorBox>{err}</ErrorBox>
          </div>
        ) : (
          <>
            {file.category === 'image' && imgUrl ? (
              <img
                src={imgUrl}
                alt={file.name}
                style={{
                  width: '100%',
                  maxHeight: 400,
                  objectFit: 'contain',
                  borderRadius: 'var(--r-md)',
                  background: 'var(--input-bg)'
                }}
              />
            ) : file.category === 'audio' && audioUrl ? (
              <audio controls src={audioUrl} style={{ width: '100%' }} />
            ) : file.category === 'video' && videoUrl ? (
              <video controls src={videoUrl} style={{ width: '100%', borderRadius: 'var(--r-md)' }} />
            ) : (
              <div style={{
                padding: 32,
                textAlign: 'center',
                background: 'var(--input-bg)',
                borderRadius: 'var(--r-md)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 8
              }}>
                <OptionIcon icon={CATEGORY_ICON[file.category]} size={UI_TOKENS.icon.heroEmpty} moduleId="doc" />
                <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--muted)' }}>
                  {previewInline
                    ? 'برای مشاهده کامل این فایل از دکمه «باز کردن» استفاده کنید.'
                    : 'این فرمت در پنجره داخلی قابل پیش‌نمایش مستقیم نیست؛ برای بررسی از «باز کردن» یا «دانلود» استفاده کنید.'}
                </div>
              </div>
            )}

            <div style={{
              background: 'var(--input-bg)',
              borderRadius: 'var(--r-md)',
              padding: 12,
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
              fontSize: 'var(--fs-sm)',
              marginTop: 10
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                <span style={{ color: 'var(--muted)', flexShrink: 0 }}>نام:</span>
                <span
                  title={file.name}
                  dir="auto"
                  style={{
                    fontWeight: 600,
                    maxWidth: '72%',
                    textAlign: 'left',
                    overflowWrap: 'anywhere',
                    wordBreak: 'break-word'
                  }}
                >
                  {file.name}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                <span style={{ color: 'var(--muted)' }}>حجم:</span>
                <span style={{ fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>{formatSize(file.size)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                <span style={{ color: 'var(--muted)' }}>دسته:</span>
                <span style={{ fontWeight: 600 }}>{CATEGORY_LABEL[file.category]}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                <span style={{ color: 'var(--muted)' }}>وضعیت:</span>
                <span style={{ fontWeight: 600 }}>{file.archived ? t('action_archive') : t('status_active')}</span>
              </div>
              {file.expiresAt ? (
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                  <span style={{ color: 'var(--muted)' }}>انقضا:</span>
                  <span
                    style={{
                      fontWeight: 600,
                      color: expiryStatus === 'expired' ? 'var(--danger)' : expiryStatus === 'expiring' ? 'var(--warn)' : 'var(--text)'
                    }}
                  >
                    {file.expiresAt}
                    {expiryStatus === 'expired' ? ' (منقضی)' : expiryStatus === 'expiring' ? ' (نزدیک انقضا)' : ''}
                  </span>
                </div>
              ) : null}
              {file.linkedType !== 'none' ? (
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                  <span style={{ color: 'var(--muted)' }}>اتصال:</span>
                  <span style={{ fontWeight: 600 }}>
                    {LINKED_TYPE_LABEL[file.linkedType] || file.linkedType}
                    {file.linkedId ? ' • ' + file.linkedId : ''}
                  </span>
                </div>
              ) : null}
              {file.tags.length > 0 ? (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                  <span style={{ color: 'var(--muted)', flexShrink: 0 }}>برچسب‌ها:</span>
                  <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', justifyContent: 'flex-end', maxWidth: '72%' }}>
                    {file.tags.map((tag, i) => (
                      <span key={i} style={{
                        padding: '2px 8px',
                        background: 'var(--info-soft)',
                        color: 'var(--info)',
                        borderRadius: 6,
                        fontSize: 'var(--fs-xs)',
                        fontWeight: 600
                      }}>{tag}</span>
                    ))}
                  </div>
                </div>
              ) : null}
              {file.notes ? (
                <div style={{ marginTop: 4, paddingTop: 6, borderTop: '1px dashed var(--border)' }}>
                  <div style={{ color: 'var(--muted)', marginBottom: 2 }}>یادداشت:</div>
                  <div style={{ lineHeight: 1.7, overflowWrap: 'anywhere' }}>{file.notes}</div>
                </div>
              ) : null}
            </div>
          </>
        )
      ) : null}
    </Modal>
  );
}
