import { t } from '../domain/dictionary';
/** تعریف منابع جستجوی سراسری — فقط این فایل رو برای اضافه/کم کردن ماژول دست بزن */

export interface SourceDef {
  id: string;
  label: string;
  icon: string;
  route: string;
}

export const SOURCES: SourceDef[] = [
  { id: 'flk', label: 'گله‌ها',     icon: 'flock', route: '/flk' },
  { id: 'hal', label: 'سالن‌ها',    icon: 'hall', route: '/hal' },
  { id: 'ctc', label: 'مخاطبین',    icon: 'contact_user', route: '/ctc' },
  { id: 'whs', label: t('inventory'),      icon: 'inventory', route: '/whs' },
  { id: 'tra', label: t('trades'),    icon: 'deal_partnership', route: '/tra' },
  { id: 'egg', label: 'تخم‌مرغ',    icon: 'egg', route: '/egg' },
  { id: 'inc', label: 'جوجه‌کشی',   icon: 'hatch', route: '/inc' },
  { id: 'dlg', label: t('action_daily_log'), icon: 'daily_log', route: '/dlg' },
  { id: 'fed', label: 'جیره',       icon: 'grain_sheaf_gold', route: '/fed' },
  { id: 'alt', label: 'هشدارها',    icon: 'alert_bell', route: '/alt' },
  { id: 'brd', label: 'پرندگان',    icon: 'bird', route: '/brd' },
  { id: 'arc', label: t('action_archive'),      icon: 'storage_disk', route: '/arc' },
];

/** ترتیب نمایش — مهم‌ترها اول */
export const PRIORITY = ['flk','hal','ctc','whs','tra','egg','inc','dlg','fed','alt','brd','arc'];

export const MAX_PER_GROUP = 6;

/** نرمال‌سازی متن فارسی (ی/ک عربی، اعراب، نیم‌فاصله) */
export function normalize(s: string): string {
  if (!s) return '';
  return String(s)
    .toLowerCase()
    .replace(/[\u064A\u0649]/g, 'ی')
    .replace(/\u0643/g, 'ک')
    .replace(/[\u0622\u0623\u0625]/g, 'ا')
    .replace(/\u0629/g, 'ه')
    .replace(/[\u064B-\u0652]/g, '')
    .replace(/\u200C/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** آیا needle توی هرکدوم از فیلدها هست؟ */
export function hit(fields: (string | number | undefined | null)[], needle: string): boolean {
  if (!needle) return false;
  for (const f of fields) {
    if (f == null) continue;
    if (normalize(String(f)).includes(needle)) return true;
  }
  return false;
}

/** آیتم نتیجه */
export interface SearchHit {
  id: string;
  sourceId: string;
  title: string;
  sub?: string;
}

export interface GroupedResult {
  source: SourceDef;
  hits: SearchHit[];
}
