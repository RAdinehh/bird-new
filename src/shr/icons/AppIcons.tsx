import { useEffect, useRef, useState } from 'react';
import { useTheme } from '../../cor/store/theme';
import { ICON_OPTICAL_WEIGHTS } from './opticalWeights.generated';
import React from 'react';
import { ICON_ASSET_HASHES, ICON_ASSET_FILES } from './iconManifest';
import { normalizePersianText } from '../domain/normalizeFa';

export type FrameShape = 'square' | 'rounded' | 'circle';

export interface FrameAwareOptions {
  readonly frameSize?: number;
  readonly safeMargin?: number;
  readonly hasBadge?: boolean;
  readonly frameShape?: FrameShape;
  readonly isDark?: boolean;
  readonly inline?: boolean;
}

export const RTL_FLIP_ICON_KEYS: ReadonlySet<string> = new Set([
  'cal_arrow_right',
  'cal_arrow_left',
  'undo_reset',
  'price_chart_trend',
  'profit_trend',
  'stock_in',
  'stock_out',
  'delivery_truck_green',
]);

export function shouldRtlFlipIcon(key: string): boolean {
  return RTL_FLIP_ICON_KEYS.has(key);
}

export interface OpticalTransformOptions {
  readonly rtlFlip?: boolean;
  readonly inline?: boolean;
}

export function getOpticalTransform(key: string, opts?: OpticalTransformOptions): string | undefined {
  const entry = (ICON_OPTICAL_WEIGHTS as Record<string, (typeof ICON_OPTICAL_WEIGHTS)[string] | undefined>)[key];
  const parts: string[] = [];
  if (entry) {
    const ox = entry.offsetX ?? 0;
    const oy = entry.offsetY ?? 0;
    if (Math.abs(ox) >= 0.001 || Math.abs(oy) >= 0.001) {
      parts.push(`translate(${(ox * 100).toFixed(2)}%, ${(oy * 100).toFixed(2)}%)`);
    }
  }
  if (opts?.inline) {
    parts.push('translateY(0.06em)');
  }
  if (opts?.rtlFlip) {
    parts.push('scaleX(-1)');
  }
  return parts.length > 0 ? parts.join(' ') : undefined;
}

export function getOpticalSize(
  key: string,
  size: number | string,
  frame?: FrameAwareOptions,
): number | string {
  if (typeof size !== 'number') return size;
  const entry = (ICON_OPTICAL_WEIGHTS as Record<string, (typeof ICON_OPTICAL_WEIGHTS)[string] | undefined>)[key];
  const rawScale = entry ? entry.scale : 1.0;

  // منحنی میراشونده غیرخطی: در 16px اثر کامل، در 48px+ میرا تا 0.35
  const damping = Math.max(0.35, Math.min(1, 1 - (size - 16) / 48));
  let scale = 1 + (rawScale - 1) * damping;

  // جبران هاله‌زنی تم تاریک (Dark Mode Halation Compensation)
  if (frame?.isDark) {
    scale *= 0.96;
  }

  if (frame?.hasBadge) {
    scale = Math.min(scale, 1.18);
  }

  let computed = Math.round(size * scale);

  if (typeof frame?.frameSize === 'number' && frame.frameSize > 0) {
    const margin = typeof frame.safeMargin === 'number' ? Math.max(0, frame.safeMargin) : 3;
    const effectiveFrame =
      frame.frameShape === 'circle'
        ? Math.floor(frame.frameSize * Math.SQRT1_2)
        : frame.frameSize;
    const maxAllowed = Math.max(12, effectiveFrame - margin * 2);
    computed = Math.min(computed, maxAllowed);
  }

  return Math.max(12, computed);
}


export const ICON_KEYS = [
  'ornamental',
  'unit_celsius', 'unit_fahrenheit', 'unit_mg', 'unit_ton', 'unit_mm', 'unit_cm', 'unit_m', 'unit_km', 'unit_m2', 'unit_ha',
  'unit_usd', 'unit_toman', 'unit_rial', 'unit_percent',
  'action_edit', 'action_delete', 'action_preview', 'action_bulk_delete', 'action_cancel', 'action_close', 'action_deselect_all', 'label_no', 'unit_gram', 'unit_ml',
  'home',
  'undo_reset',
  'moon_night',
  'cooling_snow',
  'medal_gold',
  'medal_silver',
  'medal_bronze',
  'ui_search', 'ui_key', 'ui_clipboard', 'ui_briefcase', 'ui_wave', 'ui_sparkles',
  'hall', 'zone',
  'feeder', 'drinker', 'litter',
  'ventilation', 'water_system', 'power', 'scale',
  'feeder_chain', 'feeder_sensor', 'drinker_manual', 'drinker_tank', 'feeder_tube', 'feeder_bucket', 'feeder_tray', 'sorghum', 'rye', 'oats', 'millet', 'rice_grain', 'ddgs', 'cottonseed_meal', 'legumes', 'flaxseed', 'meat_bone_meal', 'multivitamin', 'enzyme_probiotic', 'phosphorus_calcium', 'trace_minerals', 'concentrate', 'herbal_distillate', 'herbal_oil', 'herbal_powder', 'herbal_extract', 'chick_guard', 'alarm_system', 'egg_nest', 'manure_belt', 'transport_crate',
  'drinker_cup', 'drinker_hanging', 'drinker_trough', 'litter_straw',
  'kg', 'pcs',
  'bird', 'chicken', 'chick', 'adult_bird', 'duck', 'turkey', 'goose', 'quail', 'breed', 'iran', 'egg', 'fertile_egg', 'incubator', 'mode_setter', 'mode_hatcher', 'mode_combo', 'season', 'turn_auto', 'turn_on', 'turn_off', 'candling', 'egg_tray', 'old_rooster', 'soft_egg', 'dirty_egg', 'rotten_egg', 'cal_7', 'cal_30', 'cal_6m', 'cal_90', 'cal_all', 'broken_egg', 'manure', 'herbal', 'other', 'equipment', 'equip_healthy', 'equip_broken', 'equip_service', 'equip_repairing', 'equip_retired', 'equip_archived', 'status_active', 'status_inactive', 'hall_active', 'hall_empty', 'hall_sanitizing', 'hall_inactive', 'hall_maintenance', 'bag', 'vial', 'liquid', 'dose', 'pack', 'cage', 'corn', 'wheat', 'barley', 'bran', 'soybean_meal', 'sesame_meal', 'sunflower_meal', 'canola_meal', 'fish_meal', 'alfalfa', 'calcium_powder', 'oyster_shell', 'rock_salt', 'salt', 'oil', 'amino_acid', 'premix',
  'hatch', 'moves_empty', 'consumable', 'unit_g', 'stock_in', 'stock_out', 'search_empty', 'feed', 'invoice', 'deal_own', 'deal_consignment', 'deal_partnership', 'deal_barter', 'deal_rental', 'pay_cash', 'pay_card', 'pay_check', 'meds',
  'mortality', 'water', 'stats', 'flock',
  'inventory', 'behavior', 'alert_info', 'alert_important', 'alert_critical', 'alert_bell', 'payment_promise', 'reminder', 'expired', 'stock_empty', 'expiring_soon', 'stock_low', 'cash', 'climate', 'humidity', 'compare', 'trophy', 'broken', 'target', 'export_doc', 'profit_trend', 'export_report', 'cal_3m', 'excel_export', 'unknown'
,
  'fan_tunnel', 'fan_ceiling', 'air_inlet', 'cooling_pad', 'feeder_manual', 'nipple', 'drinker_capsule', 'heating', 'jet_heater', 'duct_heater', 'radiant_brooder', 'lighting', 'lamp_led', 'lamp_fluorescent', 'dimmer', 'litter_wood_shavings', 'litter_sawdust', 'litter_roll', 'litter_rice_hull', 'litter_sand', 'litter_peat', 'cooling', 'fogger', 'misting_system', 'swamp_cooler', 'water_filter', 'water_pipe', 'generator', 'electrical_panel', 'cable', 'weighing', 'platform_scale', 'bird_scale', 'feed_scale', 'cleaning', 'pressure_washer', 'sprayer', 'flame_gun', 'safety', 'fire_extinguisher', 'smoke_detector', 'emergency_light', 'first_aid', 'hand_tools', 'wheelbarrow', 'shovel', 'rake', 'feed_scoop', 'broom', 'bucket', 'auxiliary', 'camera', 'sensor', 'vet_eye_drop', 'vet_wing_web', 'vet_injection', 'vet_topical', 'cause_disease', 'cause_heat_stress', 'cause_suffocation', 'cause_cannibalism', 'cause_injury', 'cause_weakness', 'cause_culling', 'sale_reason_culling', 'sale_reason_sick', 'sale_reason_old_age', 'sale_reason_surplus', 'sale_reason_breeding', 'sale_reason_other', 'fed_stage_starter', 'fed_stage_grower', 'fed_stage_developer', 'fed_stage_prelayer', 'fed_stage_layer', 'fed_stage_finisher', 'fed_stage_breeder', 'sex_male', 'sex_female', 'sex_mixed',
  'bank_melli', 'bank_mellat', 'bank_saderat', 'bank_tejarat', 'bank_sepah', 'bank_keshavarzi', 'bank_maskan', 'bank_refah', 'bank_postbank', 'bank_tosee', 'bank_sanatmadan', 'bank_tosee_coop', 'bank_markazi', 'bank_pasargad', 'bank_saman', 'bank_parsian', 'bank_en', 'bank_ayande', 'bank_sina', 'bank_day', 'bank_shahr', 'bank_sarmaye', 'bank_gardeshgari', 'bank_iranzamin', 'bank_karafarin', 'bank_khavarmiane', 'bank_mehreiran', 'bank_resalat', 'bank_mellal', 'bank_noor', 'bank_caspian', 'bank_ansar', 'bank_hekmat', 'bank_ghavamin', 'bank_kosar', 'bank_mehreghtesad', 'bank_other',
  'fuel', 'biosecurity', 'vet_lab', 'labor', 'utilities', 'transport', 'rent',
  'calcium_bicarbonate',
  'cal_1', 'cal_3', 'cal_5', 'cal_15', 'cal_60', 'cal_today',
  'date',
  'monthly_loss', 'monthly_sales',
  'equip_repair',
  'hall_zones',
  'breed_african_g', 'breed_australorp', 'breed_beauty_t', 'breed_bourbon_t', 'breed_bovan', 'breed_breeder_q', 'breed_bronze_t', 'breed_chinese_g', 'breed_cobb500', 'breed_cochin', 'breed_embden', 'breed_glin', 'breed_golpayegani', 'breed_hyline', 'breed_lari', 'breed_layer_q', 'breed_leghorn', 'breed_lohmann', 'breed_marandi', 'breed_meat_q', 'breed_miniature', 'breed_muscovy', 'breed_pekin', 'breed_ross308', 'breed_sultan', 'breed_toulouse', 'breed_ukrainian_d', 'breed_ukrainian_g',
  'breed_brahma', 'breed_iran_layer',
  'breed_iran_broiler',
  'bird_industrial', 'bird_native',
  'purchase', 'sale', 'gift'
,
  'pigeon', 'swan_goose', 'breed_pigeon_texan', 'breed_pigeon_king', 'breed_pigeon_homer', 'breed_duck_native', 'breed_duck_pekin', 'breed_golin', 'breed_golpaygani', 'breed_goose_emden', 'breed_goose_linda', 'breed_goose_native', 'breed_goose_toulouse', 'breed_goose_ukrainian', 'breed_pigeon_native', 'breed_quail_broiler', 'breed_quail_english_white', 'breed_quail_layer', 'breed_quail_native', 'breed_ross_308', 'breed_swan_goose_african', 'breed_arian', 'breed_plymouth_rock', 'breed_wyandotte', 'breed_swan_goose_white_chinese', 'breed_swan_goose_brown_chinese', 'breed_swan_goose_native', 'breed_turkey_bourbon', 'breed_turkey_bronze', 'breed_turkey_white', 'breed_pigeon_racing', 'breed_pigeon_strasser', 'breed_pigeon_mondain', 'breed_pigeon_toughi', 'breed_swan_goose', 'breed_linda_g', 'breed_canada_g', 'breed_indian_river', 'breed_arbor_acres', 'breed_isa_brown', 'breed_orpington', 'breed_silkie', 'breed_polish', 'breed_ayam_cemani', 'breed_phoenix', 'breed_indian_runner', 'breed_mandarin_d', 'breed_california_q', 'gas_ammonia', 'gas_co2', 'gas_co', 'gas_oxygen', 'gas_h2s', 'static_pressure', 'air_speed', 'dust_level'
,
  'syringe_blue', 'syringe_vaccine', 'syringe_dose', 'syringe_vial_combo', 'pill_capsule_red', 'pill_blister', 'medicine_bottle_green', 'syrup_dropper', 'vial_ampoule', 'first_aid_kit', 'vet_stethoscope', 'thermometer_clinical', 'lab_test_tubes', 'biohazard_disinfect'
,
  'sack_grain_scoop', 'sack_sealed_tag', 'pallet_sacks', 'egg_basket_full', 'hen_nesting_box', 'rooster_red', 'wheelbarrow_farm', 'credit_card_blue', 'bank_building_gold', 'delivery_truck_green', 'receipt_invoice_doc', 'discount_tag_orange', 'handshake_deal_green', 'wallet_coins', 'recycle_bin_green'
,
  'cloud_upload_blue', 'cloud_download_green', 'cloud_sync_dual', 'database_stack_blue', 'archive_box_amber', 'price_chart_trend', 'coin_stack_gold', 'grain_sheaf_gold', 'corn_cob_gold', 'coop_barn_red', 'guide_book_teal', 'lightbulb_idea_gold',
  'cost_ledger',
  'flock_summary_chart',
  'archive_box', 'attachment', 'audio_file', 'bell_notify', 'book_guide', 'breed_chicken_native', 'breed_lsl', 'contact_user', 'daily_log', 'farm_breeder', 'farm_broiler', 'farm_layer', 'farm_mixed', 'folder', 'folder_open', 'gear_config', 'config_sliders', 'check_cleared', 'close_x', 'cal_arrow_right', 'cal_arrow_left', 'methionine', 'image_file', 'manager', 'palette', 'storage_disk', 'sys_storage', 'tab_account', 'tab_appearance', 'tab_guide', 'tab_notifications', 'tab_system', 'tag', 'ui_feedback_mail', 'ui_guide_book', 'ui_modules_grid', 'filter_all', 'ui_numbers', 'ui_density_compact', 'ui_density_comfortable', 'interval_6h', 'interval_12h', 'interval_24h', 'interval_2d', 'ui_privacy_lock', 'ui_reminder_bell', 'ui_restore_folder', 'ui_separator', 'ui_terms_doc', 'ui_typography', 'ui_update_sync', 'user_account', 'video_file', 'refund_cash', 'shop_store', 'shop_restaurant', 'buyers_group', 'worker_helmet', 'status_sold',
  'age_chick', 'age_pullet', 'age_adult', 'age_old', 'paper_a4', 'paper_a5', 'num_fa', 'num_en', 'dec_0', 'dec_1', 'dec_2', 'dec_3', 'dec_4', 'sep_fa_comma', 'sep_comma', 'sep_space', 'sep_dot', 'sep_slash', 'sep_none', 'cal_jalali', 'cal_gregorian',
] as const;

export type AppIconKey = typeof ICON_KEYS[number];

export const ICON_ASSET_VERSION = 1;

/** نگاشت کلیدهای قدیمی یا مترادف به کلیدهای استاندارد برای حفظ سازگاری با داده‌های ذخیره‌شده */
export const ICON_KEY_ALIASES: Record<string, AppIconKey> = {
  monthly_purchase: 'purchase',
  drinker_fountain: 'drinker',
  display_palette: 'palette',
  tab_config: 'config_sliders',
  compare_scale: 'compare',
  'cycle': 'ui_update_sync',
  'grain': 'corn',
  bell: 'alert_bell',
  critical: 'alert_critical',
  important: 'alert_important',
  warn: 'alert_important',
  warning: 'alert_important',
  info: 'alert_info',
  remind: 'reminder',
  promise: 'payment_promise',
  pay_promise: 'payment_promise',
  stock: 'inventory',
  temp: 'climate',
  temperature: 'climate',
  layer: 'farm_layer',
  broiler: 'farm_broiler',
  breeder: 'farm_breeder',
  mixed: 'farm_mixed',
  dual: 'farm_mixed',
  meat: 'farm_broiler',
  notes: 'daily_log',
  edit: 'gear_config',
  x: 'broken',
  genetics: 'breed',

  'bank_check': 'pay_check',
  'calendar': 'date',
  'day_old_chick': 'chick',
  'preorder': 'date',
  'clock': 'reminder',
  'delete': 'broken',
  'trash': 'broken',
  'lock': 'ui_privacy_lock',
  'medicine': 'meds',
  'payment': 'cash',
  'report': 'export_report',
  'settings': 'gear_config',
  'waste': 'manure',
  'ammonia': 'gas_ammonia',
  'nh3': 'gas_ammonia',
  'co2': 'gas_co2',
  'co': 'gas_co',
  'oxygen': 'gas_oxygen',
  'o2': 'gas_oxygen',
  'h2s': 'gas_h2s',
  'pigeon_texan': 'breed_pigeon_texan',
  'pigeon_king': 'breed_pigeon_king',
  'pigeon_homing': 'breed_pigeon_racing',
  'isa_brown': 'breed_isa_brown',
  'indian_river': 'breed_indian_river',
  'arbor_acres_plus': 'breed_arbor_acres',
  'duck_indian_runner': 'breed_indian_runner',
  'duck_mandarin': 'breed_mandarin_d',
  'quail_california': 'breed_california_q',
  'goose_linda': 'breed_linda_g',

  'goose_canada': 'breed_canada_g',
  'pigeon_mondain': 'breed_pigeon_mondain',
  'pigeon_strasser': 'breed_pigeon_strasser',
};

const INLINE_FALLBACK_SVG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="7" opacity="0.55"/></svg>'
  );

const ICON_KEY_SET = new Set<string>(ICON_KEYS);

function canonicalizeRawKey(raw: string): string {
  return raw.trim().toLowerCase().replace(/[\s-]+/g, '_');
}

export function normalizeIconKey(name?: string): AppIconKey {
  if (!name) return 'unknown';
  const trimmed = name.trim();
  if (!trimmed) return 'unknown';
  if (ICON_KEY_SET.has(trimmed)) {
    return trimmed as AppIconKey;
  }
  if (trimmed in ICON_KEY_ALIASES) {
    return ICON_KEY_ALIASES[trimmed];
  }
  const canon = canonicalizeRawKey(trimmed);
  if (ICON_KEY_SET.has(canon)) {
    return canon as AppIconKey;
  }
  if (canon in ICON_KEY_ALIASES) {
    return ICON_KEY_ALIASES[canon];
  }
  if (canon in ICON_ASSET_FILES) {
    return canon as AppIconKey;
  }
  return 'unknown';
}

function resolveAssetsBaseUrl(): string {
  const base = (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.BASE_URL) || '/';
  return base.endsWith('/') ? base : base + '/';
}

// تابع پیدا کردن مسیر آیکون‌های تایید شده‌ی اپلی در پروژه
export function getAppIconPath(key: AppIconKey): string {
  const ver = ICON_ASSET_HASHES[key] ?? String(ICON_ASSET_VERSION);
  const fileName = ICON_ASSET_FILES[key] ?? (key + '.svg');
  return resolveAssetsBaseUrl() + 'assets/emojis/' + fileName + '?v=' + ver;
}

// کامپوننت هوشمند برای نمایش ایموجی‌های جدید با سایز استاندارد و مقاوم در برابر خطای لود
interface AppIconProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  name?: string;
  size?: number | string;
  frameSize?: number;
  safeMargin?: number;
  hasBadge?: boolean;
  observeFrame?: boolean;
  frameShape?: FrameShape;
  isDark?: boolean;
  inline?: boolean;
  rtlFlip?: boolean;
}

export const AppIcon: React.FC<AppIconProps> = ({
  name,
  size = '1.25em',
  frameSize,
  safeMargin,
  hasBadge,
  frameShape,
  isDark,
  inline,
  rtlFlip,
  observeFrame = false,
  style,
  onError,
  ...props
}) => {
  const { theme } = useTheme();
  const resolvedIsDark = isDark ?? theme === 'dark';
  const key = normalizeIconKey(name);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [measuredFrame, setMeasuredFrame] = useState<number | undefined>(frameSize);

  useEffect(() => {
    if (typeof frameSize === 'number' && frameSize > 0) {
      setMeasuredFrame(frameSize);
      return;
    }
    if (!observeFrame || typeof ResizeObserver === 'undefined') return;
    const el = imgRef.current?.parentElement;
    if (!el) return;

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = entry.contentRect?.width ?? 0;
        const h = entry.contentRect?.height ?? 0;
        const minSide = Math.min(w, h);
        if (minSide > 0) {
          setMeasuredFrame(Math.round(minSide));
        }
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [frameSize, observeFrame]);

  const handleError: React.ReactEventHandler<HTMLImageElement> = (e) => {
    const img = e.currentTarget;
    const step = img.dataset.fallbackStep || '0';
    if (step === '0' && key !== 'unknown') {
      img.dataset.fallbackStep = '1';
      img.src = getAppIconPath('unknown');
    } else if (step !== '2') {
      img.dataset.fallbackStep = '2';
      img.src = INLINE_FALLBACK_SVG;
    }
    onError?.(e);
  };

  const resolvedSize = getOpticalSize(key, size, {
    frameSize: measuredFrame,
    safeMargin,
    hasBadge,
    frameShape,
    isDark: resolvedIsDark,
    inline,
  });

  return (
    <img
      ref={imgRef}
      src={getAppIconPath(key)}
      alt={key}
      onError={handleError}
      style={{
        display: 'block',
        flexShrink: 0,
        width: resolvedSize,
        height: resolvedSize,
        verticalAlign: 'middle',
        objectFit: 'contain',
        ...style,
        transform: [getOpticalTransform(key, { rtlFlip, inline }), style?.transform].filter(Boolean).join(" ") || undefined
      }}
      {...props}
    />
  );
};

// تابع تشخیص خودکار ایموجی از روی متن‌های فارسی (Keyword Matcher)
export function getSmartIconByText(text?: string): AppIconKey {
  if (!text) return 'unknown';
  const t = normalizePersianText(text).toLowerCase();

  if (t.includes('دان') || t.includes('تغذیه') || t.includes('خوراک') || t.includes('جیره') || t.includes('feeder') || t.includes('feed')) return 'feeder';
  if ((t.includes('اب') || t.includes('آب')) || t.includes('نیپل') || t.includes('کاپ') || t.includes('drinker') || t.includes('water')) return 'drinker';
  if (t.includes('بستر') || t.includes('پوشال') || t.includes('کاه') || t.includes('litter')) return 'litter';
  if (t.includes('سالن') || t.includes('سوله') || (t.includes('اشیانه') || t.includes('آشیانه')) || t.includes('hall') || t.includes('coop')) return 'hall';
  if (t.includes('جوجه‌کشی') || t.includes('جوجه کشی') || t.includes('هچ') || t.includes('hatch')) return 'hatch';
  if (t.includes('جوجه') || t.includes('chick')) return 'chick';
  if (t.includes('مرغ') || t.includes('خروس') || t.includes('chicken') || t.includes('hen')) return 'chicken';
  if (t.includes('اردک') || t.includes('duck')) return 'duck';
  if (t.includes('بوقلمون') || t.includes('turkey')) return 'turkey';
  if (t.includes('غاز') || t.includes('goose')) return 'goose';
  if (t.includes('نطفه') || t.includes('fertile')) return 'fertile_egg';
  if (t.includes('تخم') || t.includes('egg')) return 'egg';
  if (t.includes('دارو') || t.includes('واکسن') || t.includes('درمان') || t.includes('سرنگ') || t.includes('meds') || t.includes('vaccine')) return 'meds';
  if (t.includes('تلفات') || t.includes('مرگ') || t.includes('mortality') || t.includes('dead')) return 'mortality';
  if (t.includes('مالی') || t.includes('پول') || t.includes('هزینه') || t.includes('پرداخت') || t.includes('cash') || t.includes('pay') || t.includes('تومن')) return 'cash';
  if (t.includes('خرید') || t.includes('purchase')) return 'purchase';
  if (t.includes('فاکتور') || t.includes('فروش') || t.includes('معامله') || t.includes('چک') || t.includes('invoice') || t.includes('deal') || t.includes('bill')) return 'invoice';
  if (t.includes('انبار') || t.includes('کیسه') || t.includes('کارتن') || t.includes('بسته') || t.includes('inventory') || t.includes('stock')) return 'inventory';
  if (t.includes('دما') || t.includes('رطوبت') || t.includes('هوا') || t.includes('فن') || t.includes('تهویه') || t.includes('climate') || t.includes('temp') || t.includes('humidity')) return 'climate';
  if ((t.includes('امار') || t.includes('آمار')) || t.includes('نمودار') || t.includes('گزارش') || t.includes('تولید') || t.includes('stats')) return 'stats';

  return 'unknown';
}

export function isValidIconKey(key?: string): key is AppIconKey {
  if (!key) return false;
  const t = key.trim();
  if (!t) return false;
  if (ICON_KEY_SET.has(t) || t in ICON_KEY_ALIASES || t in ICON_ASSET_FILES) return true;
  const canon = canonicalizeRawKey(t);
  return ICON_KEY_SET.has(canon) || canon in ICON_KEY_ALIASES || canon in ICON_ASSET_FILES;
}

export function getSmartFeedIcon(name?: string, fallback: AppIconKey = 'feed'): AppIconKey {
  if (!name) return fallback;
  const n = name.trim().toLowerCase();
  if (n.includes('سبوس') || n.includes('bran')) return 'bran';
  if (n.includes('ذرت')) return 'corn';
  if (n.includes('گندم')) return 'wheat';
  if (/(?:^|\s|\u200c)جو(?:$|\s|\u200c)|barley/.test(n)) return 'barley';
  if (n.includes('روغن')) return 'oil';
  if (n.includes('سویا')) return 'soybean_meal';
  if (n.includes('کنجد')) return 'sesame_meal';
  if (n.includes('آفتابگردان')) return 'sunflower_meal';
  if (n.includes('کانولا') || n.includes('کلزا')) return 'canola_meal';
  if (n.includes('ماهی')) return 'fish_meal';
  if (n.includes('یونجه')) return 'alfalfa';
  if (n.includes('صدف')) return 'oyster_shell';
  if (n.includes('دی‌کلسیم') || n.includes('دی کلسیم') || n.includes('فسفات') || n.includes('dcp')) return 'phosphorus_calcium';
  if (n.includes('کلسیم') || n.includes('آهک')) return 'calcium_powder';
  if (n.includes('سنگ نمک') || n.includes('سنگ‌نمک')) return 'rock_salt';
  if (n.includes('نمک')) return 'salt';
  if (n.includes('متیونین')) return 'amino_acid';
  if (n.includes('لیزین')) return 'amino_acid';
  if (n.includes('پرمیکس') || n.includes('ویتامین') || n.includes('مکمل')) return 'premix';
  return fallback;
}
