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
  native:     { label: 'بومی',    icon: 'grain', order: 1 },
  industrial: { label: 'صنعتی',   icon: 'hall', order: 2 },
  fancy:      { label: 'تزئینی',  icon: 'ornamental', order: 3 },
};

const KIND_EMOJI: Record<string, string> = {
  chicken: 'chicken', duck: 'duck', turkey: 'turkey', quail: 'quail', goose: 'goose',
};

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
      if (!name || exclude.has(name.toLowerCase())) continue;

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

      // آیکن بر اساس گونه
      const stdKind = std.birdKind || parentKind || 'breed';
      const icon = KIND_EMOJI[stdKind] || 'breed';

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
            <Btn onClick={() => setNotFound(null)}>بستن</Btn>
          </BtnRow>
        }
      >
        <div style={{ padding: 'var(--pad-normal)', lineHeight: 1.8, textAlign: 'center' }}>
          <div style={{ marginBottom: 8, display: 'flex', justifyContent: 'center' }}><OptionIcon icon="alert_important" size={34} /></div>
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
      placeholder="نام"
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
