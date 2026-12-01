import { t } from '../../domain/dictionary';
/** filter/configs/doc.tsx */
import { IconFolder, IconActivity, IconTag, IconChart, IconCalendar } from '../../icons';
import { type DocFile, CATEGORY_LABEL as DOC_CAT_LABEL, CATEGORY_ICON as DOC_CAT_ICON } from '../../../mod/doc/store';
import type { FilterConfig } from './_types';

export function getDocFilesConfig(): FilterConfig<DocFile> {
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
        icon: <IconTag size={18} />,
        options: [
          { value: 'flk', label: t('flock'), icon: 'flock' },
          { value: 'hal', label: t('hall'), icon: 'hall' },
          { value: 'ctc', label: 'مخاطب', icon: 'contact_user' },
          { value: 'inc', label: 'جوجه‌کشی', icon: 'incubator' },
          { value: 'whs', label: t('inventory'), icon: 'inventory' },
          { value: 'tra', label: t('trades'), icon: 'invoice' },
          { value: 'none', label: 'بدون اتصال', icon: 'unknown' },
        ],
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
    ],
    persistKey: 'doc-files',
    initialSort: { key: 'uploadedAt', dir: 'desc' },
  };
}
