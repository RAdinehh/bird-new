import { t } from '../../shr/domain/dictionary';
/**
 * BreedNameField.tsx — فیلد نام نژاد با Bottom Sheet
 *
 * گروه‌بندی بر اساس دسته‌بندی (native/industrial/ornamental)
 * هر نژاد یه بار نشون داده می‌شه — هدف توی BreedForm انتخاب می‌شه.
 *
 * Cascade: فقط نژادهای matching با kind پرنده والد
 */
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AutocompleteSheet, { type AutoOption } from '../../shr/components/AutocompleteSheet';
import { Btn, BtnRow, Modal } from '../../shr/components/ui';
import { OptionIcon } from '../../shr/components/OptionIcon';
import { DEFAULT_STANDARDS } from '../set/standards/data';
import { resolveStandard } from './_display-values';
import { toastMsg } from '../../cor/store/toast';
import { getMasterPath } from './data-ownership';
import { UI_TOKENS } from '../../shr/ui/uiTokens';

export interface BreedPick {
  name: string;
  standardKey?: string;
  fcr: number | null;
  isCustom: boolean;
  linked: boolean;
}

interface Props {
  value: string;
  onChange: (v: string) => void;
  onPick: (pick: BreedPick) => void;
  error?: string;
  excludeNames?: string[];
  /** نام پرنده والد — برای placeholder */
  parentBirdName?: string;
  /** شناسه‌ی گونه‌ی پرنده والد — برای cascade */
  parentKind?: string;
  /** استانداردهای سفارشی کاربر */
  customStandards?: Record<string, any>;
  /** 🆕 ویرایش‌های Diff-based */
  customOverrides?: Record<string, any>;
  /** 🆕 مخفی کردن متن خطای داخلی */
  hideInternalError?: boolean;
}

// ═══ گروه‌بندی بر اساس دسته‌بندی ═══
const CATEGORY_GROUPS: Record<string, { label: string; icon: string; order: number }> = {
  native:     { label: t('breed_native'),    icon: 'bird_native', order: 1 },
  industrial: { label: 'صنعتی',   icon: 'bird_industrial', order: 2 },
  fancy:      { label: t('breed_ornamental'),  icon: 'ornamental', order: 3 },
};

const KIND_EMOJI: Record<string, string> = {
  chicken: 'chicken', duck: 'duck', turkey: 'turkey', quail: 'quail', goose: 'goose',
};

const SHARED_BREED_ICON_BY_KIND: Record<string, string> = {
  chicken: 'chicken',
  turkey: 'turkey',
  duck: 'duck',
  quail: 'quail',
  goose: 'goose',
  swan_goose: 'swan_goose',
  pigeon: 'pigeon',
};
function getSharedBreedIcon(kind?: string): string {
  if (!kind) return 'breed';
  return SHARED_BREED_ICON_BY_KIND[kind] || 'breed';
}

export function resolveBirdIcon(nameFa: string, birdKind?: string): string {
  const k = (birdKind || '').toLowerCase();
  if (k && SHARED_BREED_ICON_BY_KIND[k]) return SHARED_BREED_ICON_BY_KIND[k];
  const n = (nameFa || '').toLowerCase();
  if (n.includes(t('pigeon')) || n.includes('pigeon')) return 'pigeon';
  if (n.includes(t('swan_goose')) || n.includes('قوقاز') || n.includes('swan')) return 'swan_goose';
  if (n.includes(t('duck')) || n.includes('duck')) return 'duck';
  if (n.includes(t('turkey')) || n.includes('turkey')) return 'turkey';
  if (n.includes(t('quail')) || n.includes('quail')) return 'quail';
  if (n.includes(t('goose')) || n.includes('goose')) return 'goose';
  return 'chicken';
}

export function resolveSpecificBreedIcon(key: string, nameFa: string, kind?: string): string {
  const k = (key || '').toLowerCase();
  const n = (nameFa || '').trim();
  if (k.includes('marandi') || n.includes('مرندی')) return 'breed_marandi';
  if (k.includes('chicken-native') || ((kind === 'chicken' || n.includes(t('chicken'))) && n.includes(t('breed_native')))) return 'breed_chicken_native';
  if (k.includes('brahma') || n.includes('برهما')) return 'breed_brahma';
  if (k.includes('arian') || n.includes('آرین')) return 'breed_arian';
  if (k.includes('lsl') || n.includes('ال‌اس‌ال') || n.includes('ال اس ال')) return 'breed_lsl';
  if (n.includes('تکسن') || k.includes('texan')) return 'breed_pigeon_texan';
  if (n.includes('کینگ') || k.includes('king')) return 'breed_pigeon_king';
  if (n.includes('مونداین') || k.includes('mondain')) return 'breed_pigeon_mondain';
  if (n.includes('استرایزر') || k.includes('strasser')) return 'breed_pigeon_strasser';
  if (n.includes('هومر') || n.includes('هامر') || k.includes('giant-homer')) return 'breed_pigeon_homer';
  if (n.includes('پلاکی') || n.includes('مسافتی') || k.includes('homing')) return 'breed_pigeon_racing';
  if (n.includes('طوقی') || k.includes('toughi')) return 'breed_pigeon_toughi';
  if (n.includes('قوغاز آفریقایی') || n.includes('خاکستری آفریقایی') || k.includes('swan-goose-african')) return 'breed_swan_goose_african';
  if (k.includes('swan-goose-native') || n === 'بومی' || n.includes('قوغاز بومی')) return 'breed_swan_goose_native';
  if (k.includes('white-chinese') || n.includes('سفید چینی') || n.includes('چینی سفید') || n.includes('قوغاز سفید') || n.includes('قوقاز سفید')) return 'breed_swan_goose_white_chinese';
  if (k.includes('brown-chinese') || n.includes('قهوه‌ای چینی') || n.includes(t('swan_goose')) || n.includes('قوقاز') || k.includes('swan')) return 'breed_swan_goose_brown_chinese';
  if (n.includes('لیندا') || k.includes('linda')) return 'breed_goose_linda';
  if (n.includes('کانادایی') || k.includes('canada')) return 'breed_canada_g';
if (n.includes('ایندین ریور') || k.includes('indian-river')) return 'breed_indian_river';
  if (n.includes('آربور') || n.includes('پلاس') || k.includes('arbor')) return 'breed_arbor_acres';
  if (n.includes('ایزابراون') || n.includes('ایزا براون') || k.includes('isa-brown')) return 'breed_isa_brown';
  if (n.includes('اورپینگتون') || k.includes('orpington')) return 'breed_orpington';
  if (n.includes('ابریشمی') || k.includes('silkie')) return 'breed_silkie';
  if (n.includes('لهستانی') || k.includes('polish')) return 'breed_polish';
  if (n.includes('آیام') || k.includes('cemani')) return 'breed_ayam_cemani';
  if (n.includes('فونیکس') || k.includes('phoenix')) return 'breed_phoenix';
  if (n.includes('رانر') || k.includes('runner')) return 'breed_indian_runner';
  if (n.includes('ماندارین') || k.includes('mandarin')) return 'breed_mandarin_d';
if (n.includes('کالیفرنیایی') || k.includes('california')) return 'breed_california_q';
  if (k.includes('lari') || n.includes('لاری')) return 'breed_lari';
  if (k.includes('golpayegani') || n.includes('گلپایگانی')) return 'breed_golpayegani';
  if (k.includes('english-white') || n.includes('سفید انگلیسی')) return 'breed_quail_english_white';
  if ((kind === 'chicken' || !kind) && (k === 'glin' || k === 'golin' || n === 'گلین' || n === 'گلی')) return 'breed_glin';
  if (k.includes('ross') || n.includes(t('unit_head'))) return 'breed_ross_308';
  if (k.includes('cobb') || n.includes('کاب')) return 'breed_cobb500';
    if (n.includes('وایندوت') || k.includes('wyandotte')) return 'breed_wyandotte';
  if (n.includes('پلیموت') || k.includes('plymouth')) return 'breed_plymouth_rock';
  if (k.includes('duck-native') || (n.includes(t('duck')) && n.includes(t('breed_native')))) return 'breed_duck_native';
  if (k.includes('turkey-native') || (n.includes(t('turkey')) && n.includes(t('breed_native')))) return 'breed_beauty_t';
  if (k.includes('swan-goose-white-chinese') || n.includes('سفید چینی')) return 'breed_swan_goose_white_chinese';
  if (k.includes('swan-goose-native')) return 'breed_swan_goose_native';
  if (k.includes('australorp') || n.includes('استرالوپ')) return 'breed_australorp';
  if (k.includes('cochin') || n.includes('کوشین')) return 'breed_cochin';
  if (k.includes('hyline') || k.includes('hy-line') || n.includes('های‌لاین')) return 'breed_hyline';
  if (k.includes('leghorn') || n.includes('لگهورن')) return 'breed_leghorn';
  if (k.includes('lohmann') || n.includes('لوهمن')) return 'breed_lohmann';
  if (k.includes('bovan') || k.includes('بوونز')) return 'breed_bovan';
  if (k.includes('sultan') || n.includes('سلطان')) return 'breed_sultan';
  if (k.includes('miniature') || n.includes('مینیاتوری')) return 'breed_miniature';

  if (k.includes('pekin') || n.includes('پکنی')) return 'breed_duck_pekin';
  if (k.includes('muscovy') || n.includes('موسیقا') || n.includes('مسکووی')) return 'breed_muscovy';
  if ((kind === 'duck' || n.includes(t('duck'))) && (k.includes('ukrain') || n.includes('اوکراینی'))) return 'breed_ukrainian_d';

  if (k.includes('embden') || n.includes('امبدن')) return 'breed_goose_emden';
  if (k.includes('chinese') || n.includes('چینی')) return 'breed_swan_goose_brown_chinese';
  if (k.includes('toulouse') || n.includes('تولوز')) return 'breed_goose_toulouse';
  if (k.includes('african') || n.includes('آفریقایی')) return 'breed_swan_goose_african';
  if ((kind === 'goose' || n.includes(t('goose'))) && (k.includes('ukrain') || n.includes('اوکراینی'))) return 'breed_goose_ukrainian';
  if ((kind === 'goose' || n.includes(t('goose'))) && (k.includes('native') || n.includes(t('breed_native')) || n.includes('محلی'))) return 'breed_goose_native';

  if (k.includes('bronze') || n.includes('برنز')) return 'breed_turkey_bronze';
  if (k.includes('beauty') || n.includes('بیوتی')) return 'breed_turkey_white';
  if (k.includes('bourbon') || n.includes('بوربون')) return 'breed_turkey_bourbon';

    if (kind === 'pigeon' || n.includes(t('pigeon'))) return 'pigeon';
  if (kind === 'swan_goose') return 'swan_goose';
  if (kind === 'quail' || n.includes(t('quail'))) {
    if (n.includes(t('egg'))) return 'breed_quail_layer';
    if (n.includes(t('farm_breeder'))) return 'breed_quail_english_white';
    return 'breed_quail_broiler';
  }
  return getSharedBreedIcon(kind || key);
}

export default function BreedNameField({
  value, onChange, onPick, error, excludeNames = [],
  parentBirdName, parentKind, customStandards = {}, customOverrides = {}, hideInternalError = false,
}: Props) {
  const navigate = useNavigate();
  const [notFound, setNotFound] = useState<string | null>(null);
  const options: AutoOption[] = useMemo(() => {
    // 🆕 اگه پرنده انتخاب نشده → هیچ نژادی نشون نده
    if (!parentKind) return [];
    const opts: AutoOption[] = [];
    const exclude = new Set(excludeNames.map(n => n.trim().toLowerCase()));
    const seenNames = new Set<string>();

    // merge با overrides — شامل customStandards هم
    const baseStandards: Record<string, any> = {};
    const allKeys = new Set([
      ...Object.keys(DEFAULT_STANDARDS),
      ...Object.keys(customStandards || {}),
    ]);
    for (const k of allKeys) {
      const s = resolveStandard(k, customStandards, customOverrides);
      if (s) baseStandards[k] = s;
    }
    const allStandards: Record<string, any> = {};
    for (const [k, v] of Object.entries(baseStandards)) {
      const ov = customOverrides[k];
      allStandards[k] = ov?.nameFa ? { ...(v as any), nameFa: ov.nameFa } : v;
    }

    for (const [key, std] of Object.entries(allStandards) as [string, any][]) {
      const name = std.nameFa;
      const normName = name.trim().toLowerCase();
      if (!name || exclude.has(normName) || seenNames.has(normName)) continue;
      seenNames.add(normName);

      // 🆕 حذف breeder-only (فقط از چک‌باکس هدف انتخاب می‌شن)
      if (key.endsWith('-breeder')) continue;
      // 🆕 حذف legacy keys (broiler/layer/turkey/goose) — جایگزین‌های جدید داریم
      if (['broiler', 'layer', 'turkey', 'goose'].includes(key)) continue;

      // 🆕 فیلتر cascade سخت‌گیرانه
      if (parentKind) {
        // ۱. match دقیق birdKind
        const exactKindMatch = std.birdKind === parentKind;
        // ۲. match با birdName (برای custom و legacy)
        const nameMatch = parentBirdName &&
          (std.birdName || '').trim() === parentBirdName.trim();
        // ۳. legacy custom
        const legacyCustom = std.birdKind === 'custom' &&
          parentKind.startsWith('custom-');

        if (exactKindMatch || nameMatch || legacyCustom) {
          // OK — نشون بده
        } else if (parentKind.startsWith('custom-')) {
          continue;
        } else if (std.birdKind && std.birdKind !== parentKind) {
          continue;
        } else if (!std.birdKind && parentKind !== 'chicken') {
          continue;
        }
      }

      // آیکن اختصاصی هر نژاد (با fallback به گونه)
      const stdKind = std.birdKind || parentKind || '';
      const icon = resolveSpecificBreedIcon(key, name, stdKind);

      // گروه بر اساس دسته‌بندی (نه هدف)
      const cat = std.category || 'industrial';
      const group = CATEGORY_GROUPS[cat] || CATEGORY_GROUPS.industrial;

      opts.push({
        value: key,
        label: name,
        icon,
        group: cat,
        groupLabel: group.label,
        groupIcon: group.icon,
      });
    }

    // مرتب‌سازی: اول بومی، بعد صنعتی، بعد تزئینی
    return opts.sort((a, b) => {
      const oa = CATEGORY_GROUPS[a.group || '']?.order || 99;
      const ob = CATEGORY_GROUPS[b.group || '']?.order || 99;
      return oa - ob;
    });
  }, [excludeNames, parentKind, customStandards]);

  const handleSelect = (opt: AutoOption) => {
    const key = opt.value;

    // 🆕 merge با overrides (همون منطق useMemo)
    const base = resolveStandard(key, customStandards, customOverrides) || {};
    const ov = customOverrides[key];
    const std = ov?.nameFa ? { ...base, nameFa: ov.nameFa } : base;

    const lastGrowth = std?.growth?.weightByAge?.[std.growth.weightByAge.length - 1];

    onPick({
      name: std?.nameFa || opt.label,
      standardKey: key,
      fcr: lastGrowth?.fcr ?? null,
      isCustom: false,
      linked: true,
    });
  };

  const handleCustom = (text: string) => {
    const typed = text.trim();
    if (!typed) return;

    // 🆕 اگه پرنده انتخاب نشده → اجازه نده
    if (!parentKind) {
      toastMsg.info('اول پرنده رو انتخاب کن');
      return;
    }

    // چک کن که این نام توی استانداردها هست یا نه (با resolveStandard)
    const allKeys = new Set([
      ...Object.keys(DEFAULT_STANDARDS),
      ...Object.keys(customStandards || {}),
    ]);
    let match: [string, any] | undefined;
    for (const k of allKeys) {
      const std = resolveStandard(k, customStandards, customOverrides);
      if (std?.nameFa?.trim().toLowerCase() === typed.toLowerCase()) {
        match = [k, std];
        break;
      }
    }

    if (match) {
      const [key, std] = match;

      // اگه پرنده‌ی سفارشیه → هیچ استانداردی مجاز نیست
      if (parentKind?.startsWith('custom-')) {
        setNotFound(typed);
        return;
      }

      // اگه گونه‌ی نژاد با پرنده فرق می‌کنه → بلاک
      if (parentKind && std.birdKind && std.birdKind !== parentKind) {
        toastMsg.error(`«${typed}» مخصوص ${std.birdKind} ئه، نه ${parentBirdName}.`);
        return;
      }

      // استاندارد معتبر → انتخاب به‌جای custom
      const lastGrowth = std?.growth?.weightByAge?.[std.growth.weightByAge.length - 1];
      onPick({
        name: std.nameFa,
        standardKey: key,
        fcr: lastGrowth?.fcr ?? null,
        isCustom: false,
        linked: true,
      });
      return;
    }

    // نژاد واقعاً جدید — ولی اجازه نمی‌دیم که از استاندارد ساخته شه
    // طبق طراحی: کاربر باید نژاد رو توی تنظیمات → استانداردها بسازه
    toastMsg.error(`«${typed}» توی استانداردها نیست. اول توی تنظیمات → استانداردها بسازش.`);
  };

  const title = parentBirdName
    ? `نژاد ${parentBirdName}`
    : 'انتخاب نژاد';

  const emptyMessage = options.length === 0
    ? (!parentKind
        ? 'اول پرنده رو انتخاب کن'
        : (parentBirdName ? `${parentBirdName} نژادی نداره` : 'نژادی برای انتخاب نیست'))
    : undefined;

  const emptyHint = options.length === 0
    ? (!parentKind
        ? 'بالا، فیلد «پرنده» رو انتخاب کن تا نژادهای مربوطش بیان.'
        : 'برو به تب تنظیمات → استانداردها و اولین نژاد رو بساز، بعد اینجا انتخابش کن.')
    : undefined;

  return (
    <>
      <Modal
        open={!!notFound}
        onClose={() => setNotFound(null)}
        title="نژاد پیدا نشد"
        footer={
          <BtnRow>
            <Btn variant="primary" onClick={() => { navigate(getMasterPath('breedStandard')); setNotFound(null); }}>رفتن به تنظیمات</Btn>
            <Btn onClick={() => setNotFound(null)}>{t('action_close')}</Btn>
          </BtnRow>
        }
      >
        <div style={{ padding: 'var(--pad-normal)', lineHeight: 1.8, textAlign: 'center' }}>
          <div style={{ marginBottom: 8, display: 'flex', justifyContent: 'center' }}><OptionIcon icon="alert_important" size={UI_TOKENS.icon.kpiCard} moduleId="brd" /></div>
          <div style={{ fontWeight: 700, marginBottom: 8 }}>«{notFound}» توی استانداردها نیست</div>
          <div style={{ color: 'var(--muted)', fontSize: 'var(--fs-sm)' }}>
            برای ساختنش برو تنظیمات → استانداردها → افزودن نژاد جدید
          </div>
        </div>
      </Modal>
      <AutocompleteSheet
      value={value}
      onChange={onChange}
      onSelect={handleSelect}
      onSubmit={handleCustom}
      hideCustom
      options={options}
      placeholder={t('label_name')}
      title={title}
      error={error}
      hideInternalError={hideInternalError}
      emptyMessage={emptyMessage}
      emptyHint={emptyHint}
      defaultIcon={parentKind || 'breed'}
    />
    </>
  );
}
