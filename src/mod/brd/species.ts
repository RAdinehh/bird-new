import { t } from '../../shr/domain/dictionary';
/**
 * species.ts — گونه‌های پرنده (سطح ۱ مدل داده)
 *
 * طبق FOUNDATION: ۳ سطح
 *   ۱. گونه (Species) — این فایل
 *   ۲. پرنده (Bird) — instance از گونه
 *   ۳. نژاد (Breed) — نژاد + هدف
 *
 * کاربر می‌تونه گونه‌ی جدید اضافه کنه (customSpecies در useSet).
 */

export interface Species {
  /** شناسه یکتا — built-in از BirdKind، custom آزاد */
  kind: string;
  /** نام فارسی — «مرغ» */
  nameFa: string;
  /** نام انگلیسی */
  nameEn?: string;
  /** آیکون */
  icon: string;
  /** آیا built-in ئه؟ (کاربر نمی‌تونه حذف کنه) */
  builtIn: boolean;
}

export const DEFAULT_SPECIES: Species[] = [
  { kind: 'chicken',    nameFa: t('chicken'),      nameEn: 'Chicken',    icon: 'chicken',    builtIn: true },
  { kind: 'turkey',     nameFa: t('turkey'),  nameEn: 'Turkey',     icon: 'turkey',     builtIn: true },
  { kind: 'duck',       nameFa: t('duck'),     nameEn: 'Duck',       icon: 'duck',       builtIn: true },
  { kind: 'goose',      nameFa: t('goose'),      nameEn: 'Goose',      icon: 'goose',      builtIn: true },
  { kind: 'swan_goose', nameFa: t('swan_goose'),    nameEn: 'Swan Goose', icon: 'swan_goose', builtIn: true },
  { kind: 'quail',      nameFa: t('quail'),  nameEn: 'Quail',      icon: 'quail',      builtIn: true },
  { kind: 'pigeon',     nameFa: t('pigeon'),    nameEn: 'Pigeon',     icon: 'pigeon',     builtIn: true },
];

/** پیدا کردن گونه با kind */
export function findSpecies(kind: string, custom: Species[] = []): Species | undefined {
  return [...DEFAULT_SPECIES, ...custom].find(s => s.kind === kind);
}

/** پیدا کردن گونه با نام فارسی */
export function findSpeciesByName(nameFa: string, custom: Species[] = []): Species | undefined {
  const trimmed = nameFa.trim();
  return [...DEFAULT_SPECIES, ...custom].find(s => s.nameFa === trimmed);
}

/** لیست کامل — default + custom */
export function listSpecies(custom: Species[] = []): Species[] {
  return [...DEFAULT_SPECIES, ...custom];
}
