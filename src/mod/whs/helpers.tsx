import EntityLink from '../../shr/components/EntityLink';
import { OptionIcon } from '../../shr/components/OptionIcon';
/**
 * helpers.tsx — ماژول whs
 */
import { getGlobalFormat } from '../../shr/units/useFormat';
import type { ReactNode, CSSProperties } from 'react';
import { Tag } from '../../shr/components/ui';
import { toFa } from '../../shr/utils/fa';
import { CATEGORY_ICON, type Item } from './store';
import { WHS_DOMAIN_ICONS } from './iconCatalog';
import { UI_TOKENS } from '../../shr/ui/uiTokens';
export { Row } from '../../shr/components/ui';
export { SectionTitle } from '../../shr/components/ui';
export { chipStyle as chip } from '../../shr/utils/chipStyle';
export function WarningGroup({ title, icon, color, items, renderLine, renderAction }: {
    title: string;
    icon: string;
    color: 'red' | 'amber';
    items: Item[];
    renderLine: (it: Item) => string;
    renderAction?: (it: Item) => ReactNode;
}) {
    const tone: 'red' | 'amber' = color;
    return (<div style={{
            background: 'var(--card)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--r-lg)',
        }}>
      <div style={{
            padding: '12px 16px',
            borderBottom: '1px solid var(--border)',
            display: 'flex', alignItems: 'center', gap: 10
        }}>
        <OptionIcon icon={icon} size={UI_TOKENS.icon.fieldControl} moduleId="whs"/>
        <div style={{ flex: 1, fontSize: 'var(--fs-base)', fontWeight: 700 }}>{title}</div>
        <Tag tone={tone}>{getGlobalFormat().count(items.length)}</Tag>
      </div>

      {items.map(it => (<div key={it.id} style={{
                padding: '10px 16px',
                display: 'flex', alignItems: 'center', gap: 10,
                borderBottom: '1px solid var(--border)'
            }}>
          <OptionIcon icon={it.icon || getWhsItemIcon(it.name, it.category, CATEGORY_ICON[it.category])} size={UI_TOKENS.icon.sectionHeader} moduleId="whs"/>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{
                fontSize: 'var(--fs-sm)', fontWeight: 600,
                whiteSpace: 'nowrap',
            }}>
                      <EntityLink type="item" id={it.id} label={it.name} />
                    </div>
            <div style={{
                fontSize: 'var(--fs-xs)', color: 'var(--muted)', marginTop: 2,
                whiteSpace: 'nowrap',
            }}>
              {renderLine(it)}
            </div>
          </div>
          {renderAction ? <div style={{ flexShrink: 0 }}>{renderAction(it)}</div> : null}
        </div>))}
    </div>);
}
/** انتخاب هوشمند آیکون SVG اختصاصی بر اساس نام و دسته کالا */
export function getWhsItemIcon(name: string, category: string, fallback?: string): string {
    const n = (name || '').toLowerCase().trim();
    // 1) کنسانتره‌ها (اولویت پیش از نام گله/دوره برای جلوگیری از تداخل با مادر/گوشتی/تخم‌گذار)
    if (/کنسانتره|concentrate/.test(n))
        return 'concentrate';
    // 2) داروهای گیاهی بر اساس فرم فرآوری و ترکیبات گیاهی
    if (/عرق\s*[\u0600-\u06ff]|عرقیات|distillate|hydrosol/.test(n))
        return 'herbal_distillate';
    if (/اسانس|روغن\s*(آویشن|نعناع|پونه|اکالیپتوس|سیاه‌?دانه|سیر|رزماری|بابونه|گیاهی)|essential\s*oil/.test(n))
        return 'herbal_oil';
    if (/روغن|oil/.test(n))
        return 'oil';
    if (/عصاره|extract/.test(n))
        return 'herbal_extract';
    if (/پودر\s*(سیر|زردچوبه|زنجبیل|دارچین|آویشن|پونه|نعناع|مورینگا|فلفل|بابونه|رزماری|کاسنی|شاتره)/.test(n))
        return 'herbal_powder';
    if (/آویشن|پونه|نعناع|بابونه|بومادران|سرخارگل|اکیناسه|خارمریم|آرتیشو|کاسنی|شاتره|رزماری|مریم\s*گلی|مرزه|درمنه|اکالیپتوس|مورینگا|سیاه‌?دانه|رازیانه|زیره|گیاه\s*دارویی|herbal/.test(n))
        return 'herbal';
    // 3) ویتامین‌ها، آنزیم‌ها و مکمل‌های معدنی/فسفر/نمک
    if (/مولتی\s*ویتامین|مولتی‌ویتامین|ad3e|b-?complex|ویتامین|multivitamin|vitamin/.test(n))
        return 'multivitamin';
    if (/پرمیکس|premix/.test(n))
        return 'premix';
    if (/فیتاز|زایلاناز|بتا-?گلوکاناز|ماناناز|پروتئاز|لیپاز|آنزیم|پروبیوتیک|پری\s*بیوتیک|سین\s*بیوتیک|مخمر|enzyme|probiotic|prebiotic|yeast/.test(n))
        return 'enzyme_probiotic';
    if (/لیزین|متیونین|ترئونین|والین|آمینو|amino|lysine|methionine|threonine/.test(n))
        return 'amino_acid';
    if (/دی\s*کلسیم\s*فسفات|مونوکلسیم\s*فسفات|mdcp|dcp|mcp|فسفر|phosphorus/.test(n))
        return 'phosphorus_calcium';
    if (/صدف|oyster/.test(n))
        return 'oyster_shell';
    if (/بی\s*کربنات|جوش\s*شیرین|bicarbonate/.test(n))
        return 'calcium_bicarbonate';
    if (/کلسیم|آهک|calcium/.test(n))
        return 'calcium_powder';
    if (/سنگ\s*نمک|rock_salt|rock\s*salt/.test(n))
        return 'rock_salt';
    if (/نمک|salt/.test(n))
        return 'salt';
    if (/روی|منگنز|مس|آهن|ید|سلنیوم|مواد\s*معدنی|عناصر\s*کمیاب|trace\s*mineral|zinc|manganese|copper|iron|iodine|selenium/.test(n))
        return 'trace_minerals';
    // 4) غلات، حبوبات، دانه‌های روغنی، کنجاله‌ها و پروتئین حیوانی
    if (/ذرت|corn/.test(n))
        return 'corn';
    if (/سبوس|bran/i.test(n))
        return 'bran';
    if (/گندم|wheat/i.test(n))
        return 'wheat';
    if (n === 'جو' || /(?:^|\s|\u200c)جو(?:$|\s|\u200c)|barley/i.test(n))
        return 'barley';
    if (/سورگوم|ذرت\s*خوشه‌ای|مایلو|sorghum|milo/.test(n))
        return 'sorghum';
    if (/چاودار|rye/.test(n))
        return 'rye';
    if (/یولاف|جو\s*دوسر|oats/.test(n))
        return 'oats';
    if (/ارزن|millet/.test(n))
        return 'millet';
    if (/شلتوک|برنج|rice|paddy/.test(n))
        return 'rice_grain';
    if (/ddgs|تفاله\s*تقطیر/.test(n))
        return 'ddgs';
    if (/سویا|soy/.test(n))
        return 'soybean_meal';
    if (/کلزا|کانولا|canola|rapeseed/.test(n))
        return 'canola_meal';
    if (/آفتابگردان|sunflower/.test(n))
        return 'sunflower_meal';
    if (/کنجد|sesame/.test(n))
        return 'sesame_meal';
    if (/پنبه|cottonseed/.test(n))
        return 'cottonseed_meal';
    if (/نخود|ماش|عدس|لوبیا|لوپین|باقلا|legume|chickpea|lentil|lupin/.test(n))
        return 'legumes';
    if (/کتان|flaxseed|linseed/.test(n))
        return 'flaxseed';
    if (/یونجه|alfalfa/.test(n))
        return 'alfalfa';
    if (/پودر\s*ماهی|fish\s*meal/.test(n))
        return 'fish_meal';
    if (/پودر\s*گوشت|پودر\s*استخوان|پودر\s*خون|پودر\s*پر|meat\s*bone|blood\s*meal|feather\s*meal/.test(n))
        return 'meat_bone_meal';
    // 5) تجهیزات و بستر سالن
    if (/لامپ|مهتابی|کم\s*مصرف|led|پروژکتور/.test(n))
        return /led/.test(n) ? 'lamp_led' : 'lamp_fluorescent';
    if (/هواکش|فن|اگزاست/.test(n))
        return /سقفی/.test(n) ? 'fan_ceiling' : 'fan_tunnel';
    if (/دانخوری|دان‌خوری/.test(n))
        return /سینی/.test(n) ? 'feeder_tray' : /زنجیر/.test(n) ? 'feeder_chain' : /سطل/.test(n) ? 'feeder_bucket' : 'feeder';
    if (/آبخوری|آب‌خوری/.test(n))
        return /نیپل/.test(n) ? 'nipple' : /آویز/.test(n) ? 'drinker_hanging' : /کله‌قندی|کپسول/.test(n) ? 'drinker_capsule' : 'drinker';
    if (/محافظ\s*جوجه|رینگ\s*جوجه|chick\s*guard/.test(n))
        return 'chick_guard';
    if (/هیتر|بخاری|جت/.test(n))
        return /جت/.test(n) ? 'jet_heater' : 'heating';
    if (/کولر|پد\s*سلولزی/.test(n))
        return /پد/.test(n) ? 'cooling_pad' : 'swamp_cooler';
    if (/مه‌پاش|مه\s*پاش|فوگر/.test(n))
        return 'fogger';
    if (/آلارم|هشدار|alarm/.test(n))
        return 'alarm_system';
    if (/لانه\s*تخم|nest/.test(n))
        return 'egg_nest';
    if (/کودکش|manure\s*belt/.test(n))
        return 'manure_belt';
    if (/سبد\s*حمل|قفس\s*حمل|crate/.test(n))
        return 'transport_crate';
    if (/ترازو|باسکول/.test(n))
        return /باسکول/.test(n) ? 'platform_scale' : 'scale';
    if (/سمپاش|ضدعفونی/.test(n))
        return 'sprayer';
    if (/ژنراتور|موتور\s*برق/.test(n))
        return 'generator';
    if (/دوربین/.test(n))
        return 'camera';
    if (/سنسور|ترموستات/.test(n))
        return 'sensor';
    if (/قفس/.test(n))
        return 'cage';
    if (/پوشال|اره|خاک\s*اره/.test(n))
        return 'litter_sawdust';
    if (/کلش|کاه/.test(n))
        return 'litter_straw';
    if (/پوسته\s*برنج/.test(n))
        return 'litter_rice_hull';
    // سناریوهای نادر و تخصصی تکمیلی (آمارانت، کنجاله‌های خاص و امنیت زیستی/ضدعفونی)
    if (/آمارانت|amaranth/.test(n))
        return 'corn';
    if (/نارگیل|پالم|copra|palm\s*kernel/.test(n))
        return 'canola_meal';
    if (/ضدعفونی|گندزدایی|فرمالین|گلوتارآلدئید|disinfectant|biosecurity|footbath/.test(n))
        return 'sprayer';
    // پیش‌فرض دسته
    const catMap: Record<string, string> = {
        egg: 'egg', feed: 'feed', medicine: 'meds', vaccine: 'vet_injection',
        herbal: 'herbal', equipment: 'equipment', consumable: WHS_DOMAIN_ICONS.categories.consumable,
        manure: 'manure', broken: 'broken_egg',
    };
    return catMap[category] || fallback || 'inventory';
}
