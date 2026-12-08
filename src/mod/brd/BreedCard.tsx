import { t } from '../../shr/domain/dictionary';
import { useFormat, getGlobalFormat } from '../../shr/units/useFormat';
import type { Bird, Breed } from './store';
import { toFa } from '../../shr/utils/fa';
import { getPurposeInfo, getCategoryInfo, getKindInfo } from './_display';
import { getBirdDisplayName, getBreedDisplayName } from './_display-name';
import { getBreedFcr, resolveStandard } from './_display-values';
import EntityLink from '../../shr/components/EntityLink';
import ExpandableCard from '../../shr/components/ExpandableCard';
import { Btn, Tag } from '../../shr/components/ui';
import { getBreedDeleteWarning } from './_deps';
import { showConfirmAsync } from '../../cor/store/dialog';
import { toastMsg } from '../../cor/store/toast';
import { logAction } from '../../cor/logger/auditLog';
import { CardActions } from '../../shr/components/ui';
import { ACTION_PRESETS } from '../../shr/constants/cardActions';
import StandardInfoBox from '../../shr/components/StandardInfoBox';
import { OptionIcon } from '../../shr/components/OptionIcon';
import { UI_TOKENS } from '../../shr/ui/uiTokens';

function resolveBreedCardIcon(breedName: string, standardKey?: string, speciesKey?: string): string {
  const n = (breedName || '').trim();
  const k = (standardKey || '').toLowerCase();
  if (n.includes('مرندی') || k.includes('marandi')) return 'breed_marandi';
  if (k.includes('chicken-native') || n.includes('مرغ بومی') || ((speciesKey === 'chicken' || n.includes(t('chicken'))) && (n.includes(t('breed_native')) || n.includes('محلی')))) return 'breed_chicken_native';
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
  if (k.includes('english-white') || n.includes('سفید انگلیسی')) return 'breed_quail_english_white';
  if (n === 'گلین' || n === 'گلی' || k === 'glin' || k === 'golin') return 'breed_glin';
  if (n.includes('گلپایگانی') || k.includes('golpayegani')) return 'breed_golpayegani';
  if (n.includes('لاری') || k.includes('lari')) return 'breed_lari';
    if (n.includes('وایندوت') || k.includes('wyandotte')) return 'breed_wyandotte';
  if (n.includes('پلیموت') || k.includes('plymouth')) return 'breed_plymouth_rock';
  if (k.includes('duck-native') || (n.includes(t('duck')) && n.includes(t('breed_native')))) return 'breed_duck_native';
  if (k.includes('turkey-native') || (n.includes(t('turkey')) && n.includes(t('breed_native')))) return 'breed_beauty_t';
  if (k.includes('swan-goose-white-chinese') || n.includes('سفید چینی')) return 'breed_swan_goose_white_chinese';
  if (k.includes('swan-goose-native')) return 'breed_swan_goose_native';
  if (n.includes('استرالوپ') || k.includes('australorp')) return 'breed_australorp';
  if (n.includes('کوشین') || k.includes('cochin')) return 'breed_cochin';
  if (n.includes('برهما') || k.includes('brahma')) return 'breed_brahma';
  if (n.includes('سلطان') || k.includes('sultan')) return 'breed_sultan';
  if (n.includes('مینیاتوری') || k.includes('miniature')) return 'breed_miniature';
  if (n.includes('لگهورن') || k.includes('leghorn')) return 'breed_leghorn';
  if (n.includes('ال‌اس‌ال') || n.includes('ال اس ال') || k.includes('lsl')) return 'breed_lsl';
  if (n.includes('های‌لاین') || n.includes('های لاین') || k.includes('hyline')) return 'breed_hyline';
  if (n.includes('تخم‌گذار ایران') || k.includes('iran-layer')) return 'breed_iran_layer';
  if (n.includes('گوشتی ایران') || k.includes('iran-broiler')) return 'breed_iran_broiler';
  if (n.includes('لوهمن') || k.includes('lohmann')) return 'breed_lohmann';
  if (n.includes('بوونز') || k.includes('bovan')) return 'breed_bovan';
  if (n.includes(t('unit_head')) || k.includes('ross')) return 'breed_ross_308';
  if (n.includes('کاب') || k.includes('cobb')) return 'breed_cobb500';
  if (n.includes('مسکووی') || k.includes('muscovy')) return 'breed_muscovy';
  if (n.includes('پکنی') || k.includes('pekin')) return 'breed_duck_pekin';
  
  if (k.includes('duck-ukrainian') || (n.includes('اوکراینی') && speciesKey === 'duck')) return 'breed_ukrainian_d';
  if (n.includes('امبدن') || k.includes('embden')) return 'breed_goose_emden';
  if (n.includes('چینی') || k.includes('chinese')) return 'breed_swan_goose_brown_chinese';
  if (n.includes('تولوز') || k.includes('toulouse')) return 'breed_goose_toulouse';
  if (n.includes('آفریقایی') || k.includes('african')) return 'breed_swan_goose_african';
  if (n.includes('غاز اوکراینی') || (n.includes('اوکراینی') && speciesKey === 'goose')) return 'breed_goose_ukrainian';
  if (k.includes('goose-native') || ((n.includes(t('breed_native')) || n.includes('محلی')) && speciesKey === 'goose')) return 'breed_goose_native';
  if (n.includes('بیوتی') || k.includes('beauty')) return 'breed_turkey_white';
  if (n.includes('برنز') || k.includes('bronze')) return 'breed_turkey_bronze';
  if (n.includes('بوربون') || k.includes('bourbon')) return 'breed_turkey_bourbon';
  if (n.includes('بلدرچین گوشتی') || k.includes('meat-quail')) return 'breed_quail_broiler';
  if (n.includes('بلدرچین تخم') || k.includes('layer-quail')) return 'breed_quail_layer';
  if (n.includes('بلدرچین مادر') || k.includes('breeder-quail')) return 'breed_quail_english_white';
    if (speciesKey === 'pigeon' || n.includes(t('pigeon'))) return 'pigeon';
  if (speciesKey === 'swan_goose') return 'swan_goose';
  if (speciesKey === 'duck') return 'duck';
  if (speciesKey === 'goose') return 'goose';
  if (speciesKey === 'turkey') return 'turkey';
  if (speciesKey === 'quail') return 'quail';
  if (speciesKey === 'chicken') return 'chicken';
  return 'breed';
}



interface Props {
  breed: Breed;
  index: number;
  bird: Bird | undefined;
  isOpen: boolean;
  onToggle: () => void;
  ms: any;
  onEdit: (b: Breed) => void;
  onDelete: (id: string, item: Breed) => void;
  customStandards?: Record<string, any>;
  customOverrides?: Record<string, any>;
}

/** ردیف استاندارد label/value */
function StatRow({ icon, label, value }: { icon?: string; label: string; value: React.ReactNode }) {
  return (
    <div className="pm-brd-stat-row" style={{
      display: 'flex', justifyContent: 'space-between',
      fontSize: 'var(--fs-sm)', padding: 'var(--pad-tight)',
      background: 'var(--input-bg)', borderRadius: 'var(--r-sm)',
    }}>
      <span style={{ color: 'var(--muted)', display: 'inline-flex', alignItems: 'center', gap: 5 }}>{icon ? <OptionIcon icon={icon} size={UI_TOKENS.icon.inlineHint} moduleId="brd" /> : null}<span>{label}:</span></span>
      <span style={{ fontWeight: 600 }}>{value}</span>
    </div>
  );
}

// ═══ انتخاب فیلدهای مرتبط با هدف ═══
function getRelevantFields(stdData: any, purposes: string[]): Array<{ icon: string; label: string; value: string }> {
  if (!stdData) return [];
  const fields: Array<{ icon: string; label: string; value: string }> = [];

  const hasLayer = purposes.includes('layer') || purposes.includes('breeder');
  const hasBroiler = purposes.includes('broiler');

  // layer/breeder
  if (hasLayer) {
    if (stdData.biology?.cullDay) {
      fields.push({ icon: 'cal_all', label: 'چرخه', value: `${getGlobalFormat().count(stdData.biology.cullDay)} روز` });
    }
    if (stdData.biology?.layingStartDay) {
      fields.push({ icon: 'date', label: 'شروع تخم', value: `روز ${getGlobalFormat().count(stdData.biology.layingStartDay)}` });
    }
    if (stdData.production?.eggsPerYear) {
      fields.push({ icon: 'egg', label: 'تخم/سال', value: getGlobalFormat().count(stdData.production.eggsPerYear) });
    }
    if (stdData.production?.fertilityPct) {
      fields.push({ icon: 'fertile_egg', label: 'باروری', value: `${getGlobalFormat().num(stdData.production.fertilityPct)}٪` });
    }
  }

  // broiler
  if (hasBroiler) {
    if (stdData.biology?.cullDay && !hasLayer) {
      fields.push({ icon: 'cal_all', label: 'چرخه', value: `${getGlobalFormat().count(stdData.biology.cullDay)} روز` });
    }
    if (stdData.growth?.finalWeightG) {
      fields.push({ icon: 'weighing', label: 'وزن بلوغ', value: `${getGlobalFormat().num(stdData.growth.finalWeightG / 1000)} کیلو` });
    }
    if (stdData.growth?.weightByAge?.length) {
      const last = stdData.growth.weightByAge[stdData.growth.weightByAge.length - 1];
      if (last?.adgG) fields.push({ icon: 'profit_trend', label: 'ADG', value: `${getGlobalFormat().num(last.adgG)} گرم` });
    }
    if (stdData.mortalityTotalPct) {
      fields.push({ icon: 'mortality', label: t('mortality'), value: `${getGlobalFormat().num(stdData.mortalityTotalPct)}٪` });
    }
  }

  return fields.slice(0, 4);
}

export default function BreedCard({
  breed: b, index, bird, isOpen, onToggle, ms, onEdit, onDelete, customStandards, customOverrides,
}: Props) {
  const fmt = useFormat();
  const stdKey = (b as any).standardKey;
  const stdData = resolveStandard(stdKey, customStandards, customOverrides);
  const fcrValue = getBreedFcr(b, customStandards, customOverrides);
  const category = stdData?.category ? getCategoryInfo(stdData.category) : null;
  // 🆕 اول purposes کاربر، بعد از استاندارد
  const breedPurposes: string[] = Array.isArray((b as any).purposes) && (b as any).purposes.length > 0
    ? (b as any).purposes
    : (Array.isArray(stdData?.purposes) && stdData.purposes.length > 0
      ? stdData.purposes.filter((p: string) => p !== 'dual')
      : (stdData?.primaryPurpose && stdData.primaryPurpose !== 'dual' ? [stdData.primaryPurpose] : []));

  const relevantFields = getRelevantFields(stdData, breedPurposes);

  const handleDelete = async () => {
    const warn = getBreedDeleteWarning([b.id]);
    const ok = await showConfirmAsync(t('action_confirm_delete'), `این نژاد حذف شود؟${warn}`, { danger: true });
    if (!ok) return;
    onDelete(b.id, b);
    logAction('delete', 'brd', 'حذف از پرنده و نژاد');
    toastMsg.deleted(t('breed'));
  };

  return (
    <ExpandableCard
      id={b.id} ms={ms}
      accent="purple"
      index={fmt.count(index + 1)}
      iconEmoji={resolveBreedCardIcon(b.name, (b as any).standardKey, (bird as any)?.species || (bird as any)?.key || (b as any).species)}
      title={getBreedDisplayName(b, { customStandards, customOverrides })}
      subtitle=""
      isOpen={isOpen}
      onToggle={onToggle}
      badge={
        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
          {breedPurposes.map((p: string) => {
            const info = getPurposeInfo(p);
            return info ? <Tag key={p} tone="green">{info.label}</Tag> : null;
          })}
          {category && <Tag tone="blue">{category.label}</Tag>}
        </div>
      }
      stats={<>
        <span>پرنده: {bird ? <b><EntityLink type="bird" id={bird.id} label={getBirdDisplayName(bird, { customStandards, customOverrides })} /></b> : <b style={{ color: 'var(--text)' }}>—</b>}</span>
        {fcrValue != null && <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}><OptionIcon icon="stats" size={UI_TOKENS.icon.inlineHint} moduleId="brd" /> FCR: <b style={{ color: 'var(--text)' }}>{fmt.num(fcrValue)}</b></span>}
      </>}
    >
 {relevantFields.length >0 && (
 <>
 <div style={{ fontSize: 'var(--fs-base)', color: 'var(--text)', fontWeight: 700, letterSpacing: '.3px'}}>
 <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><OptionIcon icon="stats" size={UI_TOKENS.icon.sectionHeader} moduleId="brd" /><span>مشخصات</span></span>
 </div>
 <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 4 }}>
 {relevantFields.map((f, i) =>(
 <StatRow key={i} icon={f.icon} label={f.label} value={f.value} />
 ))}
 </div>
 </>
 )}

 {/* منبع استاندارد */}
 {stdData?.source && (
 <StandardInfoBox
 variant="inline"
 source={stdData.source}
 publishYear={stdData.publishYear}
 />
 )}

 <div style={{ display: 'flex', gap: 6, paddingTop: 4 }}>
 <CardActions actions={[
 { ...ACTION_PRESETS.EDIT, onClick: () =>onEdit(b) },
 { ...ACTION_PRESETS.DELETE, onClick: handleDelete }
 ]} />
 </div>
 </ExpandableCard>
  );
}
