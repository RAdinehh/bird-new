import { t } from '../../shr/domain/dictionary';
/**
 * _display.ts — helperهای نمایش پرنده و نژاد
 *
 * طبق طرح گام ۱ و ۲:
 *   - ایموجی و رنگ برای birdKind
 *   - برچسب فارسی برای purposes
 *   - برچسب فارسی برای category
 *   - تبدیل اطلاعات به بج‌های UI
 */

// ═══ birdKind ═══
export interface KindInfo {
  emoji: string;
  label: string;
}

export const KIND_MAP: Record<string, KindInfo> = {
  chicken:    { emoji: 'chicken', label: t('chicken') },
  duck:       { emoji: 'duck', label: t('duck') },
  turkey:     { emoji: 'turkey', label: t('turkey') },
  quail:      { emoji: 'quail', label: t('quail') },
  goose:      { emoji: 'goose', label: t('goose') },
  swan_goose: { emoji: 'swan_goose', label: t('swan_goose') },
  pigeon:     { emoji: 'pigeon', label: t('pigeon') },
};

export function getKindInfo(kind?: string): KindInfo {
  if (!kind) return { emoji: 'breed', label: t('bird') };
  return KIND_MAP[kind] || { emoji: 'breed', label: t('bird') };
}

// ═══ purpose ═══
export interface PurposeInfo {
  emoji: string;
  label: string;
  tone: 'green' | 'blue' | 'amber' | 'purple' | 'gray' | 'rose';
}

export const PURPOSE_MAP: Record<string, PurposeInfo> = {
  broiler:    { emoji: 'farm_broiler', label: t('farm_broiler'),    tone: 'green' },
  layer:      { emoji: 'egg', label: t('farm_layer'), tone: 'green' },
  breeder:    { emoji: 'farm_breeder', label: t('farm_breeder'),     tone: 'purple' },
  dual:       { emoji: 'farm_mixed', label: 'دو منظوره', tone: 'green' },
  ornamental: { emoji: 'bird', label: t('breed_ornamental'),   tone: 'amber' },
};

export function getPurposeInfo(purpose?: string): PurposeInfo | null {
  if (!purpose) return null;
  return PURPOSE_MAP[purpose] || null;
}

// ═══ category ═══
export interface CategoryInfo {
  emoji: string;
  label: string;
  tone: 'green' | 'blue' | 'amber';
}

export const CATEGORY_MAP: Record<string, CategoryInfo> = {
  native:     { emoji: 'wheat', label: t('breed_native'),    tone: 'amber' },
  industrial: { emoji: 'hall', label: 'صنعتی',   tone: 'blue' },
  fancy:      { emoji: 'bird', label: t('breed_ornamental'),  tone: 'amber' },
};

export function getCategoryInfo(category?: string): CategoryInfo | null {
  if (!category) return null;
  return CATEGORY_MAP[category] || null;
}

// ═══ خواندن اطلاعات از استاندارد ═══
