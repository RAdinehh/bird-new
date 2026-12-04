import { isValidIconKey, normalizeIconKey } from './AppIcons';
import { resolveSemanticIconKey } from './semanticConcepts';

export const MODULE_DEFAULT_ICONS: Readonly<Record<string, string>> = {
  dsh: 'home',
  brd: 'breed',
  hal: 'hall',
  ctc: 'contact_user',
  flk: 'flock',
  inc: 'hatch',
  egg: 'egg',
  dlg: 'daily_log',
  whs: 'inventory',
  fed: 'feed',
  tra: 'invoice',
  rep: 'price_chart_trend',
  alt: 'alert_bell',
  cal: 'date',
  doc: 'archive_box_amber',
  set: 'gear_config',
};

export interface IconHierarchyInput {
  itemIcon?: string | null;
  text?: string | null;
  subgroup?: string | null;
  moduleId?: string | null;
  fallback?: string;
}

/**
 * موتور ارث‌بری ۵سطحی آیکون:
 * 1. Item (آیکون صریح و معتبر روی خود آیتم)
 * 2. Text (استخراج معنایی از برچسب/متن فارسی)
 * 3. Subgroup (زیرگروه یا دسته والد)
 * 4. Module (آیکون پیش‌فرض ماژول)
 * 5. Default (fallback نهایی)
 */
export function resolveIconHierarchy(input: IconHierarchyInput): string {
  // Level 1: Explicit Item icon
  if (input.itemIcon && isValidIconKey(input.itemIcon.trim())) {
    return normalizeIconKey(input.itemIcon.trim());
  }

  // Level 2: Text / Domain label resolution
  if (input.text && input.text.trim()) {
    const fromText = resolveSemanticIconKey(input.text);
    if (fromText && fromText !== 'unknown' && fromText !== 'other' && isValidIconKey(fromText)) {
      return normalizeIconKey(fromText);
    }
  }

  // Level 3: Subgroup / Category inheritance
  if (input.subgroup && input.subgroup.trim()) {
    const subTrimmed = input.subgroup.trim();
    if (isValidIconKey(subTrimmed)) {
      return normalizeIconKey(subTrimmed);
    }
    const fromSubgroup = resolveSemanticIconKey(subTrimmed);
    if (fromSubgroup && fromSubgroup !== 'unknown' && fromSubgroup !== 'other' && isValidIconKey(fromSubgroup)) {
      return normalizeIconKey(fromSubgroup);
    }
  }

  // Level 4: Module default icon
  if (input.moduleId) {
    const modKey = MODULE_DEFAULT_ICONS[input.moduleId.trim().toLowerCase()];
    if (modKey && isValidIconKey(modKey)) {
      return modKey;
    }
  }

  // Level 5: Safe Default
  if (input.fallback && isValidIconKey(input.fallback)) {
    return normalizeIconKey(input.fallback);
  }
  return 'unknown';
}
