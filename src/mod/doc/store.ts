import { t } from '../../shr/domain/dictionary';
import { openDB, type IDBPDatabase } from 'idb';
import type { SyncState } from '../../cor/context/types';
import { formatSize } from '../../shr/utils/backup';

export { formatSize };

const DB_NAME = 'pm-docs';
const DB_VERSION = 1;
const STORE_NAME = 'files';

export const MAX_DOC_FILE_BYTES = 10 * 1024 * 1024; // 10 MB

const BLOCKED_EXTENSIONS = new Set([
  '.exe', '.apk', '.aab', '.bat', '.cmd', '.com', '.msi', '.scr',
  '.sh', '.bash', '.ps1', '.vbs', '.js', '.mjs', '.cjs', '.ts', '.tsx', '.html', '.htm'
]);

const ALLOWED_EXTENSIONS = new Set([
  '.jpg', '.jpeg', '.png', '.webp', '.gif', '.heic', '.heif',
  '.pdf',
  '.xlsx', '.xls', '.csv',
  '.mp3', '.m4a', '.ogg', '.wav', '.aac',
  '.mp4', '.webm', '.mov',
  '.txt', '.doc', '.docx'
]);

export interface DocFile {
  id: string;
  name: string;
  type: string;        // MIME type
  size: number;        // bytes
  blob: Blob;
  category: DocCategory;
  linkedType: string;  // flk | hal | ctc | inc | whs | tra | none
  linkedId: string;    // شناسه‌ی رکورد
  tags: string[];
  notes: string;
  uploadedAt: string;  // ISO
  updatedAt?: string;  // ISO — آمادگی برای همگام‌سازی و تاریخچه
  archived?: boolean;  // آمادگی برای بایگانی سوابق
  expiresAt?: string;  // ISO — تاریخ اعتبار/انقضا (گواهی/مجوز/بیمه)
  syncState?: SyncState; // 'pending' | 'synced' | 'conflict' — آمادگی برای سرور/چندکاربره
}

export type DocCategory = 'image' | 'pdf' | 'audio' | 'video' | 'excel' | 'other';

export const CATEGORY_LABEL: Record<DocCategory, string> = {
  image: 'تصویر',
  pdf: 'PDF',
  audio: 'صدا',
  video: 'ویدیو',
  excel: 'Excel',
  other: t('label_other')
};

export const CATEGORY_ICON: Record<DocCategory, string> = {
  image: 'image_file',
  pdf: 'export_report',
  audio: 'audio_file',
  video: 'video_file',
  excel: 'excel_export',
  other: 'attachment'
};

export const LINKED_TYPE_LABEL: Record<string, string> = {
  flk: t('flock'),
  hal: t('hall'),
  ctc: 'مخاطب',
  inc: 'جوجه‌کشی',
  whs: t('inventory'),
  tra: t('trade'),
  none: 'بدون اتصال'
};

export interface DocStorageQuotaInfo {
  usageBytes: number;
  quotaBytes: number;
  ratio: number | null;
  nearLimit: boolean;
}

export function getFileExtension(name: string): string {
  const clean = (name || '').trim().toLowerCase();
  const dot = clean.lastIndexOf('.');
  return dot >= 0 ? clean.slice(dot) : '';
}

export function validateFileCandidate(file: { name: string; type?: string; size: number }): {
  ok: boolean;
  reason?: string;
} {
  if (!file || typeof file.size !== 'number' || file.size <= 0) {
    return { ok: false, reason: 'فایل انتخاب‌شده خالی یا نامعتبر است.' };
  }
  const ext = getFileExtension(file.name);
  if (ext && BLOCKED_EXTENSIONS.has(ext)) {
    return { ok: false, reason: `فرمت ${ext} به دلایل امنیتی و استاندارد سوابق پشتیبانی نمی‌شود.` };
  }
  if (ext && !ALLOWED_EXTENSIONS.has(ext) && !(file.type || '').startsWith('image/') && !(file.type || '').startsWith('audio/') && !(file.type || '').startsWith('video/')) {
    return {
      ok: false,
      reason: `فرمت ${ext} در فهرست فرمت‌های پشتیبانی‌شده نیست (تصویر، PDF، Excel/CSV، صدا یا ویدیوی استاندارد).`
    };
  }
  if (file.size > MAX_DOC_FILE_BYTES) {
    return {
      ok: false,
      reason: `حجم فایل (${formatSize(file.size)}) بیشتر از سقف مجاز ${formatSize(MAX_DOC_FILE_BYTES)} است.`
    };
  }
  return { ok: true };
}

export function canPreviewInline(category: DocCategory, mime?: string): boolean {
  if (category === 'image' || category === 'audio' || category === 'video') return true;
  if (category === 'pdf' || mime === 'application/pdf') return true;
  return false;
}

export function formatDisplayFileName(name: string, maxLen = 34): string {
  const raw = (name || '').trim();
  if (!raw || raw.length <= maxLen) return raw;
  const dotIdx = raw.lastIndexOf('.');
  const hasExt = dotIdx > 0 && dotIdx < raw.length - 1 && raw.length - dotIdx <= 8;
  const ext = hasExt ? raw.slice(dotIdx) : '';
  const stem = hasExt ? raw.slice(0, dotIdx) : raw;
  const budget = Math.max(8, maxLen - ext.length - 1);
  const headLen = Math.ceil(budget * 0.65);
  const tailLen = Math.max(3, budget - headLen);
  if (stem.length <= headLen + tailLen) return raw;
  return `${stem.slice(0, headLen)}…${stem.slice(-tailLen)}${ext}`;
}

export async function getDocStorageQuota(): Promise<DocStorageQuotaInfo | null> {
  try {
    if (typeof navigator === 'undefined' || !navigator.storage?.estimate) return null;
    const est = await navigator.storage.estimate();
    const usageBytes = typeof est.usage === 'number' ? est.usage : 0;
    const quotaBytes = typeof est.quota === 'number' ? est.quota : 0;
    const ratio = quotaBytes > 0 ? usageBytes / quotaBytes : null;
    return {
      usageBytes,
      quotaBytes,
      ratio,
      nearLimit: ratio !== null && ratio >= 0.85
    };
  } catch {
    return null;
  }
}

export function isQuotaError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const anyErr = err as { name?: string; message?: string };
  return anyErr.name === 'QuotaExceededError' || /quota/i.test(String(anyErr.message || ''));
}

let dbPromise: Promise<IDBPDatabase> | null = null;

function getDB() {
  if (dbPromise === null) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
          store.createIndex('linkedType', 'linkedType');
          store.createIndex('linkedId', 'linkedId');
          store.createIndex('category', 'category');
          store.createIndex('uploadedAt', 'uploadedAt');
        }
      }
    });
  }
  return dbPromise;
}

/** تبدیل MIME و پسوند به دسته */
export function fileCategory(mime: string, name: string): DocCategory {
  const lowerMime = (mime || '').toLowerCase();
  const ext = getFileExtension(name);
  if (lowerMime.startsWith('image/') || ['.jpg', '.jpeg', '.png', '.webp', '.gif', '.heic', '.heif'].includes(ext)) return 'image';
  if (lowerMime === 'application/pdf' || ext === '.pdf') return 'pdf';
  if (lowerMime.startsWith('audio/') || ['.mp3', '.m4a', '.ogg', '.wav', '.aac'].includes(ext)) return 'audio';
  if (lowerMime.startsWith('video/') || ['.mp4', '.webm', '.mov'].includes(ext)) return 'video';
  if (lowerMime.includes('excel') || lowerMime.includes('spreadsheet') || ['.xlsx', '.xls', '.csv'].includes(ext)) return 'excel';
  return 'other';
}

/** افزودن فایل با اعتبارسنجی و آمادگی برای همگام‌سازی و آرشیو */
export async function addFile(
  file: File,
  category: DocCategory,
  linkedType: string,
  linkedId: string,
  tags: string[],
  notes: string,
  meta?: { archived?: boolean; expiresAt?: string; syncState?: SyncState }
): Promise<DocFile> {
  const check = validateFileCandidate(file);
  if (!check.ok) {
    throw new Error(check.reason || 'فایل انتخاب‌شده معتبر نیست.');
  }
  const db = await getDB();
  const nowIso = new Date().toISOString();
  const doc: DocFile = {
    id: crypto.randomUUID(),
    name: file.name,
    type: file.type || 'application/octet-stream',
    size: file.size,
    blob: file,
    category,
    linkedType: linkedType || 'none',
    linkedId: (linkedId || '').trim(),
    tags: tags || [],
    notes: (notes || '').trim(),
    uploadedAt: nowIso,
    updatedAt: nowIso,
    archived: Boolean(meta?.archived),
    expiresAt: meta?.expiresAt,
    syncState: meta?.syncState ?? 'pending'
  };
  await db.put(STORE_NAME, doc);
  return doc;
}

/** لیست همه فایل‌ها */
export async function listFiles(): Promise<DocFile[]> {
  const db = await getDB();
  const all = await db.getAll(STORE_NAME);
  return (all as DocFile[]).sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt));
}

/** فایل‌های یک رکورد */
export async function filesOfLinked(linkedType: string, linkedId: string): Promise<DocFile[]> {
  const all = await listFiles();
  return all.filter(f => f.linkedType === linkedType && f.linkedId === linkedId);
}


export interface DocFileMetaPatch {
  category?: DocCategory;
  linkedType?: string;
  linkedId?: string;
  tags?: string[];
  notes?: string;
  expiresAt?: string;
  archived?: boolean;
}

export type DocExpiryStatus = 'none' | 'valid' | 'expiring' | 'expired';

/** محاسبه وضعیت اعتبار/انقضای سند (آستانه هشدار: ۳۰ روز) */
export function getExpiryStatus(expiresAt?: string, nowMs: number = Date.now(), warnDays = 30): DocExpiryStatus {
  if (!expiresAt || !expiresAt.trim()) return 'none';
  const normalized = expiresAt
    .trim()
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/\//g, '-');
  const ts = new Date(normalized).getTime();
  if (Number.isNaN(ts)) return 'none';
  const diffMs = ts - nowMs;
  if (diffMs < 0) return 'expired';
  if (diffMs <= warnDays * 24 * 60 * 60 * 1000) return 'expiring';
  return 'valid';
}

/** ویرایش متادیتای فایل بدون نیاز به بارگذاری مجدد */
export async function updateFileMeta(id: string, patch: DocFileMetaPatch): Promise<DocFile | null> {
  const db = await getDB();
  const existing = (await db.get(STORE_NAME, id)) as DocFile | undefined;
  if (!existing) return null;
  const updated: DocFile = {
    ...existing,
    ...(patch.category !== undefined ? { category: patch.category } : {}),
    ...(patch.linkedType !== undefined ? { linkedType: patch.linkedType || 'none' } : {}),
    ...(patch.linkedId !== undefined ? { linkedId: (patch.linkedId || '').trim() } : {}),
    ...(patch.tags !== undefined ? { tags: patch.tags.map(s => s.trim()).filter(Boolean) } : {}),
    ...(patch.notes !== undefined ? { notes: (patch.notes || '').trim() } : {}),
    ...(patch.expiresAt !== undefined ? { expiresAt: patch.expiresAt ? patch.expiresAt.trim() : undefined } : {}),
    ...(patch.archived !== undefined ? { archived: Boolean(patch.archived) } : {}),
    updatedAt: new Date().toISOString(),
    syncState: existing.syncState === 'synced' ? 'pending' : existing.syncState ?? 'pending',
  };
  await db.put(STORE_NAME, updated);
  return updated;
}

/** تغییر وضعیت آرشیو فایل و ثبت زمان به‌روزرسانی */
export async function setFileArchived(id: string, archived: boolean): Promise<void> {
  const db = await getDB();
  const existing = (await db.get(STORE_NAME, id)) as DocFile | undefined;
  if (!existing) return;
  const updated: DocFile = {
    ...existing,
    archived,
    updatedAt: new Date().toISOString(),
    syncState: existing.syncState === 'synced' ? 'pending' : existing.syncState ?? 'pending'
  };
  await db.put(STORE_NAME, updated);
}

/** حذف فایل */
export async function deleteFile(id: string): Promise<void> {
  const db = await getDB();
  await db.delete(STORE_NAME, id);
}

/** حذف چند فایل */
export async function deleteFiles(ids: string[]): Promise<void> {
  if (!ids.length) return;
  const db = await getDB();
  const tx = db.transaction(STORE_NAME, 'readwrite');
  await Promise.all(ids.map(id => tx.store.delete(id)));
  await tx.done;
}

/** حجم کل مصرفی */
export async function totalSize(): Promise<number> {
  const files = await listFiles();
  return files.reduce((a, f) => a + (f.size || 0), 0);
}

/** دانلود فایل (ذخیره در گوشی) */
export function downloadFile(doc: DocFile): void {
  const url = URL.createObjectURL(doc.blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = doc.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

/** باز کردن فایل در تب جدید */
export function openFile(doc: DocFile): boolean {
  try {
    const url = URL.createObjectURL(doc.blob);
    const win = window.open(url, '_blank', 'noopener,noreferrer');
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    return Boolean(win);
  } catch {
    return false;
  }
}

/** ایجاد URL برای پیش‌نمایش */
export function fileURL(blob: Blob): string {
  return URL.createObjectURL(blob);
}
