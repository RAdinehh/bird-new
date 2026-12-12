const STORE_NAME = 'files';

import type { DocCategory, DocFile } from './store';

const BLOCKED_EXTENSIONS = new Set([
  '.exe', '.bat', '.cmd', '.sh', '.msi', '.apk', '.scr',
  '.js', '.mjs', '.cjs', '.ts', '.tsx', '.jsx', '.html', '.htm', '.svg',
  '.php', '.py', '.rb', '.pl', '.jar', '.dll', '.so'
]);
const MAX_DOC_BYTES = 35 * 1024 * 1024;

function getExt(name: string): string {
  const idx = (name || '').lastIndexOf('.');
  return idx >= 0 ? name.slice(idx).toLowerCase() : '';
}

function detectCategory(mime: string, name: string): DocCategory {
  const m = (mime || '').toLowerCase();
  const ext = getExt(name);
  if (m.startsWith('image/') || ['.jpg', '.jpeg', '.png', '.webp', '.gif', '.heic', '.heif'].includes(ext)) return 'image';
  if (m === 'application/pdf' || ext === '.pdf') return 'pdf';
  if (m.startsWith('audio/') || ['.mp3', '.m4a', '.ogg', '.wav', '.aac'].includes(ext)) return 'audio';
  if (m.startsWith('video/') || ['.mp4', '.webm', '.mov'].includes(ext)) return 'video';
  if (m.includes('excel') || m.includes('spreadsheet') || ['.xlsx', '.xls', '.csv'].includes(ext)) return 'excel';
  return 'other';
}

function checkBasicFile(file: File): { ok: boolean; reason?: string } {
  if (!file || file.size <= 0) {
    return { ok: false, reason: 'فایل انتخاب‌شده خالی است.' };
  }
  if (file.size > MAX_DOC_BYTES) {
    return { ok: false, reason: 'حجم این فایل بیشتر از حد مجاز (۳۵ مگابایت) است.' };
  }
  const ext = getExt(file.name);
  if (ext && BLOCKED_EXTENSIONS.has(ext)) {
    return { ok: false, reason: 'این نوع فایل پشتیبانی نمی‌شود. لطفاً فایل مجاز انتخاب کنید.' };
  }
  return { ok: true };
}

function hasBytes(buf: Uint8Array, signature: number[], offset = 0): boolean {
  if (buf.length < offset + signature.length) return false;
  for (let i = 0; i < signature.length; i++) {
    if (buf[offset + i] !== signature[i]) return false;
  }
  return true;
}

function probeImageElement(blob: Blob): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof Image === 'undefined' || typeof URL === 'undefined' || !URL.createObjectURL) {
      resolve(true);
      return;
    }
    const url = URL.createObjectURL(blob);
    const img = new Image();
    const timer = setTimeout(() => {
      try { URL.revokeObjectURL(url); } catch { /* ignore */ }
      resolve(false);
    }, 3000);
    img.onload = () => {
      clearTimeout(timer);
      try { URL.revokeObjectURL(url); } catch { /* ignore */ }
      resolve(img.naturalWidth > 0 && img.naturalHeight > 0);
    };
    img.onerror = () => {
      clearTimeout(timer);
      try { URL.revokeObjectURL(url); } catch { /* ignore */ }
      resolve(false);
    };
    img.src = url;
  });
}

/** اعتبارسنجی واقعی محتوا و هدر فایل (جلوگیری از ورود فایل‌های خراب یا مخدوش) */
export async function validateFileContent(file: File): Promise<{ ok: boolean; reason?: string }> {
  const basic = checkBasicFile(file);
  if (!basic.ok) return basic;

  const ext = getExt(file.name);
  const mime = (file.type || '').toLowerCase();
  const cat = detectCategory(mime, file.name);

  try {
    if (cat === 'image') {
      if (typeof file.slice === 'function' && typeof file.arrayBuffer === 'function') {
        const head = new Uint8Array(await file.slice(0, 16).arrayBuffer());
        const isJpeg = hasBytes(head, [0xff, 0xd8, 0xff]);
        const isPng = hasBytes(head, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
        const isGif = hasBytes(head, [0x47, 0x49, 0x46, 0x38, 0x37, 0x61]) || hasBytes(head, [0x47, 0x49, 0x46, 0x38, 0x39, 0x61]);
        const isWebp = hasBytes(head, [0x52, 0x49, 0x46, 0x46]) && hasBytes(head, [0x57, 0x45, 0x42, 0x50], 8);
        const isKnownHeader = isJpeg || isPng || isGif || isWebp;
        if (!isKnownHeader && ext !== '.heic' && ext !== '.heif') {
          return {
            ok: false,
            reason: 'این تصویر خراب یا ناقص است و باز نمی‌شود. لطفاً عکس دیگری انتخاب کنید.',
          };
        }
      }
      if (typeof document !== 'undefined') {
        const imgOk = await probeImageElement(file);
        if (!imgOk) {
          return {
            ok: false,
            reason: 'این تصویر خراب یا ناقص است و باز نمی‌شود. لطفاً عکس دیگری انتخاب کنید.',
          };
        }
      }
    } else if (cat === 'pdf' && typeof file.slice === 'function' && typeof file.arrayBuffer === 'function') {
      const head = new Uint8Array(await file.slice(0, 5).arrayBuffer());
      const isPdf = hasBytes(head, [0x25, 0x50, 0x44, 0x46, 0x2d]); // %PDF-
      if (!isPdf) {
        return {
          ok: false,
          reason: 'این فایل PDF خراب یا ناقص است و باز نمی‌شود. لطفاً فایل دیگری انتخاب کنید.',
        };
      }
    } else if ((ext === '.txt' || ext === '.csv') && typeof file.slice === 'function' && typeof file.arrayBuffer === 'function') {
      const sample = new Uint8Array(await file.slice(0, 1024).arrayBuffer());
      if (sample.includes(0x00)) {
        return {
          ok: false,
          reason: 'این فایل متنی خراب یا ناقص است و باز نمی‌شود. لطفاً فایل دیگری انتخاب کنید.',
        };
      }
    }
  } catch {
    return {
      ok: false,
      reason: 'این فایل خوانده نشد؛ ممکن است خراب باشد. لطفاً فایل دیگری انتخاب کنید.',
    };
  }

  return { ok: true };
}

export interface DocFileMetaPatch {
  name?: string;
  category?: DocCategory;
  linkedType?: string;
  linkedId?: string;
  tags?: string[];
  notes?: string;
  expiresAt?: string;
  archived?: boolean;
}

export type DocExpiryStatus = 'none' | 'valid' | 'expiring' | 'expired';


export interface LinkedRecordOption {
  id: string;
  label: string;
}

/** استخراج فهرست رکوردهای واقعیِ موجود در ماژول‌های مرتبط بدون وابستگی به لایه UI */
export function listLinkedRecordOptions(linkedType: string): LinkedRecordOption[] {
  try {
    if (linkedType === 'flk') {
      const req = Function('m', 'return require(m)');
      const mod = req('../../mod/flk/store');
      const flocks = mod?.useFlk?.getState?.()?.flocks;
      if (Array.isArray(flocks)) {
        return flocks
          .filter((f: { id?: string; name?: string }) => f && f.id)
          .map((f: { id: string; name?: string }) => ({
            id: f.id,
            label: f.name ? `${f.name} (${f.id.slice(0, 6)})` : f.id,
          }));
      }
    } else if (linkedType === 'hal') {
      const req = Function('m', 'return require(m)');
      const mod = req('../../mod/hal/store');
      const halls = mod?.useHal?.getState?.()?.halls;
      if (Array.isArray(halls)) {
        return halls
          .filter((h: { id?: string; name?: string; code?: string }) => h && h.id)
          .map((h: { id: string; name?: string; code?: string }) => ({
            id: h.id,
            label: h.name ? (h.code ? `${h.name} — ${h.code}` : h.name) : h.id,
          }));
      }
    } else if (linkedType === 'whs') {
      const req = Function('m', 'return require(m)');
      const mod = req('../../mod/whs/store');
      const items = mod?.useWhs?.getState?.()?.items;
      if (Array.isArray(items)) {
        return items
          .filter((it: { id?: string; name?: string }) => it && it.id)
          .map((it: { id: string; name?: string }) => ({
            id: it.id,
            label: it.name ? `${it.name} (${it.id.slice(0, 6)})` : it.id,
          }));
      }
    } else if (linkedType === 'tra') {
      const req = Function('m', 'return require(m)');
      const mod = req('../../mod/tra/store');
      const invoices = mod?.useTra?.getState?.()?.invoices;
      if (Array.isArray(invoices)) {
        return invoices
          .filter((inv: { id?: string; title?: string; number?: string; invoiceNumber?: string }) => inv && inv.id)
          .map((inv: { id: string; title?: string; number?: string; invoiceNumber?: string }) => {
            const code = inv.invoiceNumber || inv.number || inv.id.slice(0, 6);
            return {
              id: inv.id,
              label: inv.title ? `${inv.title} (#${code})` : `فاکتور #${code}`,
            };
          });
      }
    }
  } catch {
    // در صورت نبود داده یا محیط تست، لیست خالی برمی‌گردد و شناسه دستی/خالی آزاد می‌ماند
  }
  return [];
}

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
async function openDocDb() {
  const { openDB } = await import('idb');
  return openDB('poultry_doc_db', 1);
}

export async function updateFileMeta(id: string, patch: DocFileMetaPatch): Promise<DocFile | null> {
  const db = await openDocDb();
  const existing = (await db.get(STORE_NAME, id)) as DocFile | undefined;
  if (!existing) return null;
  let nextName = existing.name;
  if (patch.name !== undefined) {
    const cleaned = patch.name.trim().replace(/[\\/:*?"<>|]/g, '_');
    if (!cleaned) {
      throw new Error('لطفاً نام فایل را وارد کنید؛ نام فایل نمی‌تواند خالی باشد.');
    }
    const oldExt = getExt(existing.name);
    const newExt = getExt(cleaned);
    if (newExt && BLOCKED_EXTENSIONS.has(newExt)) {
      throw new Error(`فرمت ${newExt} مجاز نیست.`);
    }
    if (oldExt && !newExt) {
      nextName = cleaned + oldExt;
    } else if (oldExt && newExt && newExt !== oldExt) {
      const baseOnly = cleaned.slice(0, cleaned.length - newExt.length).trim() || cleaned;
      nextName = baseOnly + oldExt;
    } else {
      nextName = cleaned;
    }
  }
  const updated: DocFile = {
    ...existing,
    name: nextName,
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
