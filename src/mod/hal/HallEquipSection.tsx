import { t } from '../../shr/domain/dictionary';
import { OptionIcon } from '../../shr/components/OptionIcon';
/** HallEquipSection — تجهیزات سالن (بازطراحی تک‌خطی) */
import { useState, useMemo, useEffect } from 'react';
import { useBodyScrollLock } from '../../shr/hooks/useBodyScrollLock';
import { getCategoryLabel } from './_typedLabels';
import HallEquipModals from './components/HallEquipModals';
import CategoryPicker from './components/CategoryPicker';
import HallEquipCatCard from './components/HallEquipCatCard';
import { CATEGORY_COLORS } from '../../shr/icons/equipment';
import { LITTER_LABELS, VENT_SYS_LABELS, FEEDER_LABELS, DRINKER_LABELS } from './_labels';
import {
  useHal,
  CATEGORY_LABELS,
  type Equipment,
  type EquipmentCategory } from './store';
import { toFa, toEn } from '../../shr/utils/fa';
import { useFormat } from '../../shr/units/useFormat';
import { toastMsg } from '../../cor/store/toast';
import { showConfirmAsync } from '../../cor/store/dialog';
import { NEED_CALCULATORS, type NeedInput } from './needs';
import {
  typesForCategory, unitForCategory, calcInstalled,
  ALL_CATS,
} from './_equipHelpers';
import { getEquipUnit } from './equipUnits';
import { UI_TOKENS } from '../../shr/ui/uiTokens';

interface Props {
  hallId: string;
  needInput?: NeedInput;
  legacy?: {
    ventilationSystem?: string;
    feederType?: string;
    drinkerType?: string;
    litterType?: string;
  };
}

type Tone = 'ok' | 'low' | 'very-low' | 'over' | 'none';

const TONE_COLOR: Record<Tone, string> = {
  'ok': 'var(--accent)',
  'low': 'var(--warn)',
  'very-low': 'var(--danger)',
  'over': 'var(--purple)',
  'none': 'var(--dim)',
};
const TONE_EMOJI: Record<Tone, string> = {
  'ok': 'equip_healthy',
  'low': 'equip_service',
  'very-low': 'equip_broken',
  'over': 'equip_repairing',
  'none': 'equip_retired',
};
const TONE_LABEL: Record<Tone, string> = {
  'ok': 'کافی',
  'low': 'کم',
  'very-low': 'خیلی کم',
  'over': 'اضافه',
  'none': t('not_recorded'),
};

export function HallEquipSection({ hallId, needInput, legacy }: Props) {
  const fmt = useFormat();
  const { equipment, addEquip, updateEquip, deleteEquip } = useHal();

  const [open, setOpen] = useState(false);
  const [detailCat, setDetailCat] = useState<string | null>(null);
  const [catPicker, setCatPicker] = useState(false);

  // Picker state
  const [picker, setPicker] = useState(false);
  const [pickerCat, setPickerCat] = useState<string>('ventilation');
  const [pickerType, setPickerType] = useState<string>('fan_tunnel');
  const [pickerCount, setPickerCount] = useState<string>('');
  const [pickerCap, setPickerCap] = useState<string>('');
  const [pickerName, setPickerName] = useState<string>('');
  const [err, setErr] = useState('');

  // Edit state
  const [editId, setEditId] = useState<string | null>(null);
  const [editCount, setEditCount] = useState<string>('');
  const [editCap, setEditCap] = useState<string>('');

  // 🆕 قفل کامل scroll بدن وقتی هر modal بازه
  useBodyScrollLock(catPicker || picker || detailCat !== null || editId !== null);

  // ═══ محاسبات ═══
  const hallEquips = useMemo(
    () => equipment.filter(e => e.hallId === hallId),
    [equipment, hallId],
  );

  const grouped = useMemo(() => {
    const g: Record<string, Equipment[]> = {};
    hallEquips.forEach(e => {
      const cat = e.category || 'auxiliary';
      if (!g[cat]) g[cat] = [];
      g[cat].push(e);
    });
    return g;
  }, [hallEquips]);

  const needByCategory = useMemo(() => {
    const m: Record<string, { value: number; unit: string } | null> = {};
    if (needInput) {
      Object.entries(NEED_CALCULATORS).forEach(([cat, calc]) => {
        try { m[cat] = calc(needInput); } catch { m[cat] = null; }
      });
    }
    return m;
  }, [needInput]);

  function toneFor(cat: string): Tone {
    const installed = calcInstalled(cat, grouped[cat] || []);
    const need = needByCategory[cat]?.value || 0;
    if (installed === 0 && need === 0) return 'none';
    if (installed === 0 && need > 0) return 'very-low';
    if (need === 0) return 'ok';
    const pct = (installed / need) * 100;
    if (pct < 50) return 'very-low';
    if (pct < 90) return 'low';
    if (pct <= 150) return 'ok';
    return 'over';
  }

  function pctFor(cat: string): number | null {
    const installed = calcInstalled(cat, grouped[cat] || []);
    const need = needByCategory[cat]?.value || 0;
    if (installed === 0 || need === 0) return null;
    return (installed / need) * 100;
  }

  // ═══ دسته‌های قابل نمایش (فقط اونایی که تجهیز دارن یا نیاز دارن) ═══
  const displayCats = useMemo(() => {
    return ALL_CATS.filter(cat => {
      const hasItems = (grouped[cat] || []).length > 0;
      const hasNeed = (needByCategory[cat]?.value || 0) > 0;
      return hasItems || hasNeed;
    });
  }, [grouped, needByCategory]);

  const issueCount = useMemo(() => {
    return displayCats.filter(cat => {
      const t = toneFor(cat);
      return t === 'very-low' || t === 'low';
    }).length;
  }, [displayCats, grouped, needByCategory]);

  const headerDots = useMemo(() => {
    return displayCats.map(cat => toneFor(cat)).slice(0, 5);
  }, [displayCats, grouped, needByCategory]);

  // ═══ Handlers ═══
  const openPicker = (cat: string) => {
    setCatPicker(false);  // 🆕
    setDetailCat(null);   // 🆕
    const types = typesForCategory(cat);
    setPickerCat(cat);
    setPickerType(types[0] || 'other');
    setPickerCount('');
    setPickerCap('');
    setPickerName('');
    setErr('');
    setPicker(true);
  };

  const saveNewEquip = () => {
    if (!pickerName.trim()) { setErr('نام تجهیز را وارد کنید'); return; }
    const name = pickerName.trim();
    const dup = hallEquips.find((x) => x.type === pickerType && x.name.trim() === name);
    if (dup) { setErr('این تجهیز قبلاً در همین سالن ثبت شده'); return; }
    const def = getEquipUnit(pickerType);
    const capValue = pickerCap
      ? parseFloat(toEn(pickerCap).replace('٫', '.')) || null
      : (def.secondary?.defaultValue || null);
    addEquip({
      hallId,
      category: pickerCat as EquipmentCategory,
      type: pickerType,
      name,
      count: pickerCount ? parseInt(toEn(pickerCount)) || null : null,
      unit: 'pcs',
      unitPrice: null,
      purchasedAt: '',
      warranty: null,
      notes: '',
      capacity: capValue,
      efficiency: null,
      consumeRate: undefined,
    });
    toastMsg.added(name);
    setPicker(false);
  };

  const openEdit = (e: Equipment) => {
    setEditId(e.id);
    setEditCount(e.count ? fmt.raw.digits(String(e.count), fmt.units.numberFormat) : '');
    setEditCap(e.capacity ? fmt.raw.digits(String(e.capacity), fmt.units.numberFormat) : '');
  };

  const saveEdit = () => {
    if (!editId) return;
    const cur = hallEquips.find(x => x.id === editId);
    if (!cur) return;
    const newCount = editCount ? parseInt(toEn(editCount)) || null : null;
    const newCap = editCap ? parseFloat(toEn(editCap).replace('٫', '.')) || null : null;
    updateEquip(editId, { count: newCount, capacity: newCap } as Partial<Equipment>);
    toastMsg.saved(cur.name);
    setEditId(null);
  };

  const removeEquip = async (id: string, name: string) => {
    const ok = await showConfirmAsync('حذف تجهیز', '«' + name + '» از این سالن حذف شود؟', { danger: true });
    if (!ok) return;
    deleteEquip(id);
    toastMsg.deleted(name);
    setDetailCat(null);
  };

  // 🆕 Escape key
  useEffect(() => {
    if (!catPicker) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setCatPicker(false); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [catPicker]);

  // ═══ Detail modal data ═══
  const detailList = detailCat ? (grouped[detailCat] || []) : [];
  const detailCatLabel = detailCat ? (getCategoryLabel(detailCat)?.name || detailCat) : '';
  const detailColor = detailCat ? (CATEGORY_COLORS[detailCat] || 'var(--cat-auxiliary)') : 'var(--cat-auxiliary)';
  const detailInstalled = detailCat ? calcInstalled(detailCat, detailList) : 0;
  const detailNeed = detailCat ? (needByCategory[detailCat]?.value || 0) : 0;
  const detailTone = detailCat ? toneFor(detailCat) : 'none';
  const detailPct = detailCat ? pctFor(detailCat) : null;
  const detailNeedUnit = detailCat ? (needByCategory[detailCat]?.unit || unitForCategory(detailCat, detailList)) : '';
  const detailUnit = detailCat ? unitForCategory(detailCat, detailList) : '';
  const currentEdit = editId ? hallEquips.find(e => e.id === editId) : null;

  return (
    <>
      <div style={{ borderRadius: 'var(--r-md)', overflow: 'hidden', border: '1px solid var(--border)' }}>
        {/* ═══ هدر ═══ */}
        <button
          type="button"
          onClick={() => setOpen(o => !o)}
          aria-expanded={open}
          style={{
            width: '100%', padding: '10px 12px',
            background: 'var(--bg)', border: 'none',
            display: 'flex', alignItems: 'center', gap: 10,
            fontFamily: 'inherit', cursor: 'pointer', textAlign: 'right',
          }}
        >
          <OptionIcon icon="equipment" size={UI_TOKENS.icon.fieldControl} moduleId="hal" />
          <span style={{ fontSize: 'var(--fs-base)', fontWeight: 700, color: 'var(--text)' }}>
            تجهیزات سالن
          </span>
          <span style={{
            fontSize: 'var(--fs-2xs)', fontWeight: 600, padding: 'var(--pad-chip-xs)',
            borderRadius: 'var(--r-sm)', background: 'var(--card-solid)', color: 'var(--muted)',
          }}>{fmt.count(hallEquips.length)} {t('label_item_count')}</span>
          <div style={{ display: 'flex', gap: 4, marginRight: 'auto' }}>
            {headerDots.map((t, i) => (
              <span key={i} style={{
                width: 8, height: 8, borderRadius: '50%',
                background: TONE_COLOR[t],
              }} />
            ))}
          </div>
          <span style={{
            color: 'var(--muted)', fontSize: 'var(--fs-sm)',
            transform: open ? 'rotate(180deg)' : 'none',
            transition: 'transform .25s',
          }}>▾</span>
        </button>

        {/* ═══ خلاصه (بسته) ═══ */}
        {!open && (
          <div style={{
            padding: '0 12px 10px', background: 'var(--bg)',
            fontSize: 'var(--fs-sm)', color: 'var(--muted)',
          }}>
            {issueCount > 0 ? (
              <>
                <OptionIcon icon="alert_important" size={UI_TOKENS.icon.inlineHint} moduleId="hal" /> <span style={{ fontWeight: 700, color: 'var(--warn)' }}>
                  {fmt.count(issueCount)} {t('label_category')}
                </span>{' '}
                نیاز به توجه داره
              </>
            ) : displayCats.length > 0 ? (
              <span style={{ color: 'var(--accent)', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 4 }}><OptionIcon icon="equip_healthy" size={UI_TOKENS.icon.inlineHint} moduleId="hal" /> همه تجهیزات کافی هستن</span>
            ) : (
              <span style={{ color: 'var(--muted)' }}>تجهیزی ثبت نشده</span>
            )}
          </div>
        )}

        {/* ═══ محتوای باز — تک‌خطی ═══ */}
        {open && (
          <div>
            {displayCats.length === 0 ? (
              <div style={{
                padding: 'var(--sp-6)', textAlign: 'center',
                fontSize: 'var(--fs-sm)', color: 'var(--muted)',
                background: 'var(--card-solid)',
              }}>
                تجهیزی ثبت نشده — با دکمه پایین اضافه کن
              </div>
            ) : (
              <div style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: 'var(--sp-2)',
                padding: 'var(--sp-3)',
                background: 'var(--card-solid)',
              }}>
                {displayCats.map(cat => (
                  <HallEquipCatCard
                    key={cat}
                    cat={cat}
                    count={(grouped[cat] || []).length}
                    tone={toneFor(cat)}
                    pct={pctFor(cat)}
                    onClick={() => setDetailCat(cat)}
                  />
                ))}
              </div>
            )}

            <div style={{ padding: 'var(--sp-3)', background: 'var(--card-solid)' }}>
              <button
                type="button"
                onClick={() => setCatPicker(true)}
                style={{
                  width: '100%', padding: 'var(--sp-3)', minHeight: 40,
                  borderRadius: 'var(--r-sm)', border: '1px dashed var(--accent-border)',
                  background: 'var(--accent-soft)', color: 'var(--accent)',
                  fontFamily: 'inherit', fontSize: 'var(--fs-sm)',
                  fontWeight: 700, cursor: 'pointer',
                }}
              >+ افزودن دسته‌ی تجهیز</button>
            </div>

            {/* legacy pills */}
            {legacy && (legacy.ventilationSystem || legacy.feederType || legacy.drinkerType || legacy.litterType) && (
              <div style={{
                padding: '0 12px 10px',
                background: 'var(--card-solid)',
                display: 'flex', flexWrap: 'wrap', gap: 4,
              }}>
                {legacy.ventilationSystem && <span style={{ fontSize: 'var(--fs-2xs)', color: 'var(--muted)', padding: 'var(--pad-chip)', background: 'var(--input-bg)', borderRadius: 'var(--r-sm)' }}>تهویه: {VENT_SYS_LABELS[legacy.ventilationSystem] || legacy.ventilationSystem}</span>}
                {legacy.feederType && <span style={{ fontSize: 'var(--fs-2xs)', color: 'var(--muted)', padding: 'var(--pad-chip)', background: 'var(--input-bg)', borderRadius: 'var(--r-sm)' }}>دان: {FEEDER_LABELS[legacy.feederType] || legacy.feederType}</span>}
                {legacy.drinkerType && <span style={{ fontSize: 'var(--fs-2xs)', color: 'var(--muted)', padding: 'var(--pad-chip)', background: 'var(--input-bg)', borderRadius: 'var(--r-sm)' }}>آب: {DRINKER_LABELS[legacy.drinkerType] || legacy.drinkerType}</span>}
                {legacy.litterType && <span style={{ fontSize: 'var(--fs-2xs)', color: 'var(--muted)', padding: 'var(--pad-chip)', background: 'var(--input-bg)', borderRadius: 'var(--r-sm)' }}>بستر: {LITTER_LABELS[legacy.litterType] || legacy.litterType}</span>}
              </div>
            )}
          </div>
        )}
      </div>

      <CategoryPicker
        open={catPicker}
        onClose={() => setCatPicker(false)}
        onPick={openPicker}
        grouped={grouped}
      />

      <HallEquipModals
        detailCat={detailCat} setDetailCat={setDetailCat}
        detailCatLabel={detailCatLabel} detailInstalled={detailInstalled}
        detailTone={detailTone} detailPct={detailPct}
        detailNeed={detailNeed} detailUnit={detailUnit} detailNeedUnit={detailNeedUnit}
        detailList={detailList} detailColor={detailColor}
        openPicker={openPicker} openEdit={openEdit} removeEquip={removeEquip}
        picker={picker} setPicker={setPicker} pickerCat={pickerCat}
        pickerType={pickerType} setPickerType={setPickerType}
        pickerName={pickerName} setPickerName={setPickerName}
        err={err} setErr={setErr}
        pickerCount={pickerCount} setPickerCount={setPickerCount}
        pickerCap={pickerCap} setPickerCap={setPickerCap}
        saveNewEquip={saveNewEquip} typesForCategory={typesForCategory}
        equipment={equipment}
        editId={editId} setEditId={setEditId} currentEdit={currentEdit}
        editCount={editCount} setEditCount={setEditCount}
        editCap={editCap} setEditCap={setEditCap}
        saveEdit={saveEdit}
      />
    </>
  );
}
