import { t } from '../../../shr/domain/dictionary';
/**
 * groupsConstants.ts — constants گروه
 * جدا شده از GroupsPage.tsx
 */
import type { FlockGroupType } from '../store';

export const TYPE_LABEL: Record<FlockGroupType, string> = {
  season: 'فصلی',
  breed: 'نژادی',
  cohort: 'هم‌دوره',
  farm: 'مزرعه',
  owner: t('role_owner'),
  custom: 'سفارشی',
  smart: 'هوشمند',
};

export const TYPE_DESC: Record<FlockGroupType, string> = {
  season: 'گله‌های یه فصل (هر ترکیبی)',
  breed: 'گله‌های هم‌نژاد (سن آزاد)',
  cohort: 'گله‌های هم‌دوره (سن نزدیک)',
  farm: 'گله‌های یه مزرعه',
  owner: 'گله‌های یه مالک/شریک',
  custom: 'دسته بندی دلخواه',
  smart: 'قوانین خودکار',
};

export const TYPE_OPTIONS = [
  { value: 'season', label: 'فصلی', icon: 'cal_3m', subtitle: 'گله‌های یه فصل' },
  { value: 'breed', label: 'نژادی', icon: 'breed', subtitle: 'گله‌های هم‌نژاد (سن آزاد)' },
  { value: 'cohort', label: 'هم‌دوره', icon: 'flocks_group', subtitle: 'گله‌های هم‌دوره (سن نزدیک)' },
  { value: 'farm', label: 'مزرعه', icon: 'hall', subtitle: 'گله‌های یه مزرعه' },
  { value: 'owner', label: t('role_owner'), icon: 'user_account', subtitle: 'گله‌های یه مالک' },
  { value: 'custom', label: 'سفارشی', icon: 'folder', subtitle: 'دسته بندی دلخواه' },
  { value: 'smart', label: 'هوشمند', icon: 'ui_sparkles', subtitle: 'قوانین خودکار' },
];

export const TYPE_ICON_MAP: Record<FlockGroupType, string> = TYPE_OPTIONS.reduce((acc, o) => {
  acc[o.value as FlockGroupType] = o.icon;
  return acc;
}, {} as Record<FlockGroupType, string>);

export const NAME_PLACEHOLDER: Record<FlockGroupType, string> = {
  season: t('label_name'),
  breed: t('label_name'),
  cohort: t('label_name'),
  farm: t('label_name'),
  owner: t('label_name'),
  custom: t('label_name'),
  smart: t('label_name'),
};
