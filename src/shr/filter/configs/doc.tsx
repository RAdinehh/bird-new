import { t } from '../../domain/dictionary';
/** filter/configs/doc.tsx */
import { IconFolder, IconActivity, IconTag, IconChart, IconCalendar, IconPin } from '../../icons';
import { type DocFile, CATEGORY_LABEL as DOC_CAT_LABEL, CATEGORY_ICON as DOC_CAT_ICON, LINKED_TYPE_LABEL, getExpiryStatus } from '../../../mod/doc/store';
import type { FilterConfig } from './_types';

const LINKED_TYPE_ICON: Record<string, string> = {
  flk: 'flock',
  hal: 'hall',
  ctc: 'contact_user',
  inc: 'hatch',
  whs: 'inventory',
  tra: 'invoice',
  none: 'unknown',
};

export function getDocFilesConfig(scope: 'active' | 'archived' = 'active'): FilterConfig<DocFile> {
  return {
    filterDefs: [
      {
        key: 'category', label: t('label_category'), kind: 'enum',
        icon: <IconFolder size={18} />,
        options: (Object.keys(DOC_CAT_LABEL) as Array<keyof typeof DOC_CAT_LABEL>).map(c => ({
          value: c,
          label: DOC_CAT_LABEL[c],
          icon: DOC_CAT_ICON[c],
        })),
        getValue: (f: DocFile) => f.category || '',
        multi: true,
      },
      {
        key: 'linkedType', label: 'اتصال', kind: 'enum',
        icon: <IconPin size={18} />,
        options: Object.keys(LINKED_TYPE_LABEL).map(k => ({
          value: k,
          label: k === 'tra' ? t('trade') : LINKED_TYPE_LABEL[k],
          icon: LINKED_TYPE_ICON[k] || 'unknown',
        })),
        getValue: (f: DocFile) => f.linkedType || 'none',
        multi: true,
      },
      {
        key: 'hasTags', label: 'برچسب', kind: 'enum',
        icon: <IconActivity size={18} />,
        options: [
          { value: 'yes', label: t('label_has') },
          { value: 'no', label: t('label_has_not') },
        ],
        getValue: (f: DocFile) => (f.tags && f.tags.length > 0) ? 'yes' : 'no',
      },
      {
        key: 'expiryStatus', label: 'اعتبار', kind: 'enum',
        icon: <IconCalendar size={18} />,
        options: [
          { value: 'expired', label: 'منقضی‌شده' },
          { value: 'expiring', label: 'نزدیک انقضا' },
          { value: 'valid', label: 'معتبر' },
          { value: 'none', label: 'بدون تاریخ' },
        ],
        getValue: (f: DocFile) => getExpiryStatus(f.expiresAt),
      },
    ],
    sortDefs: [
      {
        key: 'uploadedAt', label: 'تاریخ بارگذاری', icon: <IconCalendar size={18} />,
        hint: 'جدیدترین اول',
        compare: (a: DocFile, b: DocFile) => (a.uploadedAt || '').localeCompare(b.uploadedAt || ''),
      },
      {
        key: 'name', label: 'نام فایل', icon: <IconTag size={18} />,
        hint: 'از الف به ی',
        compare: (a: DocFile, b: DocFile) => (a.name || '').localeCompare(b.name || '', 'fa'),
      },
      {
        key: 'size', label: 'حجم', icon: <IconChart size={18} />,
        hint: 'از بزرگ به کوچک',
        compare: (a: DocFile, b: DocFile) => (a.size || 0) - (b.size || 0),
      },
      {
        key: 'category', label: t('label_category'), icon: <IconFolder size={18} />,
        hint: 'بر اساس نوع فایل',
        compare: (a: DocFile, b: DocFile) => (a.category || '').localeCompare(b.category || ''),
      },
      {
        key: 'linkedType', label: 'اتصال', icon: <IconPin size={18} />,
        hint: 'بر اساس بخش مرتبط',
        compare: (a: DocFile, b: DocFile) => (a.linkedType || 'none').localeCompare(b.linkedType || 'none', 'fa'),
      },
    ],
    persistKey: `doc-files-${scope}`,
    initialSort: { key: 'uploadedAt', dir: 'desc' },
  };
}
