import type { AppIconKey } from '../../../shr/icons/AppIcons';
import type { SelectOption } from '../../../shr/components/selectOption';
import { t } from '../../../shr/domain/dictionary';
/**
 * UnitsTab.tsx — واحدها و قالب‌بندی (۲ ستونه)
 */
import { useSet } from '../store';
import SettingsGroup from '../SettingsGroup';
import { useFormat } from '../../../shr/units/useFormat';
import {
  UNIT_LABELS,
  type CurrencyUnit, type TempUnit, type WeightUnit, type VolumeUnit,
  type LengthUnit, type AreaUnit,
  type NumberFormat, type ThousandSep, type DateFormat,
} from '../../../shr/units/types';
import { Select } from '../../../shr/components/ui/Select';
import { OptionIcon } from '../../../shr/components/OptionIcon';
import { UI_TOKENS } from '../../../shr/ui/uiTokens';

const SEP_OPTIONS: ThousandSep[] = ['fa', 'en', 'space', 'dot', 'slash', 'none'];
const DEC_ICON_MAP: Record<number, AppIconKey> = { 0: 'dec_0', 1: 'dec_1', 2: 'dec_2', 3: 'dec_3', 4: 'dec_4' };
const SEP_ICON_MAP: Record<ThousandSep, AppIconKey> = { fa: 'sep_fa_comma', en: 'sep_comma', space: 'sep_space', dot: 'sep_dot', slash: 'sep_slash', none: 'sep_none' };
const DEC_OPTIONS = [0, 1, 2, 3, 4];

const SAMPLE = {
  money: 5000000,
  temp: 32,
  weight: 2500,
  volume: 5000,
  length: 12,
  area: 100,
  number: 12500000,
};

// ═══ کارت واحد ═══
function UnitCard({
  icon, label, value, onChange, options, preview,
}: {
  icon: AppIconKey;
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: readonly { v: string; l: string; icon?: AppIconKey }[];
  preview: string;
}) {
  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      gap: 6,
      padding: '10px 12px',
      background: 'var(--input-bg)',
      border: '1px solid var(--border)',
      borderRadius: 'var(--r-md)',
      minWidth: 0,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <OptionIcon icon={icon} prefer="svg" size={UI_TOKENS.icon.inlineHint} moduleId="set" />
        <span style={{
          fontSize: 'var(--fs-xs)',
          fontWeight: 600,
          color: 'var(--muted)',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
        }}>{label}</span>
      </div>

      <div style={{
        fontSize: 'var(--fs-base)',
        fontWeight: 700,
        color: 'var(--accent)',
        fontVariantNumeric: 'tabular-nums',
        direction: 'rtl',
        textAlign: 'right',
        whiteSpace: 'nowrap',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
      }}>{preview}</div>

      <Select
        value={value}
        onChange={e => onChange(e.target.value)}
        style={{
          width: '100%',
          height: 32,
          padding: '0 6px',
          background: 'var(--card)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--r-sm)',
          color: 'var(--text)',
          fontFamily: 'inherit',
          fontSize: 'var(--fs-xs)',
          fontWeight: 600,
          cursor: 'pointer',
          textAlign: 'right',
          boxSizing: 'border-box',
        }}
        options={options.map((o): SelectOption => ({ value: o.v, label: o.l, icon: o.icon }))}
      />
    </div>
  );
}

export default function UnitsTab() {
  const units = useSet(s => s.units);
  const update = (patch: Partial<typeof units>) => {
    useSet.setState({ units: { ...units, ...patch } });
  };
  const fmt = useFormat();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-3)' }}>

      {/* ═══ کارت ۱: واحدهای اندازه‌گیری ═══ */}
      <SettingsGroup icon="weighing" title="واحدهای اندازه‌گیری" subtitle="با پیش‌نمایش زنده" tone="accent">
        <div style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: 8,
        }}>
          <UnitCard
            icon="coin_stack_gold" label="ارز"
            value={units.currency}
            onChange={v => update({ currency: v as CurrencyUnit })}
            options={[
              { v: 'toman', l: t('unit_toman'), icon: 'unit_toman' },
              { v: 'rial', l: 'ریال', icon: 'unit_rial' },
              { v: 'usd', l: t('unit_usd'), icon: 'pay_cash' },
            ]}
            preview={fmt.money(SAMPLE.money)}
          />
          <UnitCard
            icon="climate" label="دما"
            value={units.temperature}
            onChange={v => update({ temperature: v as TempUnit })}
            options={[
              { v: 'c', l: t('unit_celsius') },
              { v: 'f', l: t('unit_fahrenheit') },
            ]}
            preview={fmt.temp(SAMPLE.temp)}
          />
          <UnitCard
            icon="weighing" label="وزن"
            value={units.weight}
            onChange={v => update({ weight: v as WeightUnit })}
            options={[
              { v: 'mg', l: t('unit_mg') },
              { v: 'g', l: t('unit_gram') },
              { v: 'kg', l: t('unit_kg') },
              { v: 'ton', l: t('unit_ton') },
            ]}
            preview={fmt.weight(SAMPLE.weight)}
          />
          <UnitCard
            icon="water" label="حجم"
            value={units.volume}
            onChange={v => update({ volume: v as VolumeUnit })}
            options={[
              { v: 'cc', l: 'سی‌سی' },
              { v: 'ml', l: t('unit_ml') },
              { v: 'L', l: t('unit_liter') },
            ]}
            preview={fmt.volume(SAMPLE.volume)}
          />
          <UnitCard
            icon="scale" label="طول"
            value={units.length}
            onChange={v => update({ length: v as LengthUnit })}
            options={[
              { v: 'mm', l: t('unit_mm') },
              { v: 'cm', l: t('unit_cm') },
              { v: 'm', l: t('unit_m') },
              { v: 'km', l: t('unit_km') },
            ]}
            preview={fmt.length(SAMPLE.length)}
          />
          <UnitCard
            icon="hall_zones" label="مساحت"
            value={units.area}
            onChange={v => update({ area: v as AreaUnit })}
            options={[
              { v: 'm2', l: t('unit_m2') },
              { v: 'ha', l: t('unit_ha') },
            ]}
            preview={fmt.area(SAMPLE.area)}
          />
        </div>

        {/* نرخ دلار — فقط وقتی واحد دلار انتخاب شده */}
        {units.currency === 'usd' && (
          <div style={{
            display: 'grid',
            gridTemplateColumns: '1fr auto',
            gap: 10,
            alignItems: 'center',
            padding: '10px 12px',
            background: 'var(--accent-soft)',
            border: '1px solid var(--accent-border)',
            borderRadius: 'var(--r-md)',
          }}>
            <span style={{ fontSize: 'var(--fs-sm)', fontWeight: 600, color: 'var(--accent)' }}>
              نرخ دلار (تومان)
            </span>
            <input
              type="text"
              inputMode="numeric"
              value={fmt.int(units.usdRate)}
              onChange={e => {
                const cleaned = String(e.target.value)
                  .replace(/[۰-۹]/g, d => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
                  .replace(/[^\d]/g, '');
                const n = Number(cleaned);
                if (!isNaN(n) && n > 0) update({ usdRate: n });
              }}
              style={{
                width: 110,
                height: 32,
                padding: '0 8px',
                background: 'var(--card)',
                border: '1px solid var(--accent-border)',
                borderRadius: 'var(--r-sm)',
                color: 'var(--accent)',
                fontFamily: 'inherit',
                fontSize: 'var(--fs-sm)',
                fontWeight: 700,
                textAlign: 'center',
                direction: 'rtl',
                fontVariantNumeric: 'tabular-nums',
              }}
            />
          </div>
        )}
      </SettingsGroup>

      {/* ═══ کارت ۲: نمایش اعداد و تاریخ ═══ */}
      <SettingsGroup icon="ui_numbers" title="نمایش اعداد و تاریخ" subtitle="فرمت سراسری کل نرم‌افزار" tone="purple">
        <div style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: 8,
        }}>
          <UnitCard
            icon="ui_numbers" label="فرمت اعداد"
            value={units.numberFormat}
            onChange={v => update({ numberFormat: v as NumberFormat })}
            options={[
              { v: 'fa', l: 'فارسی', icon: 'num_fa' },
              { v: 'en', l: 'انگلیسی', icon: 'num_en' },
            ]}
            preview={fmt.int(SAMPLE.number)}
          />
          <UnitCard
            icon="ui_numbers" label="تعداد اعشار"
            value={String(units.decimals)}
            onChange={v => update({ decimals: Number(v) })}
            options={DEC_OPTIONS.map(n => ({ v: String(n), l: `${n} رقم`, icon: DEC_ICON_MAP[n] }))}
            preview={fmt.num(1234.5678)}
          />
          <UnitCard
            icon="ui_separator" label="جداکننده هزار"
            value={units.thousandSep}
            onChange={v => update({ thousandSep: v as ThousandSep })}
            options={SEP_OPTIONS.map(k => ({ v: k, l: UNIT_LABELS.thousandSep[k], icon: SEP_ICON_MAP[k] }))}
            preview={fmt.int(SAMPLE.number)}
          />
          <UnitCard
            icon="date" label={t('calendar_view')}
            value={units.dateFormat}
            onChange={v => update({ dateFormat: v as DateFormat })}
            options={[
              { v: 'jalali', l: 'شمسی', icon: 'cal_jalali' },
              { v: 'gregorian', l: 'میلادی', icon: 'cal_gregorian' },
            ]}
            preview={units.dateFormat === 'jalali' ? '۱۴۰۴/۰۷/۱۲' : '2025/10/04'}
          />
        </div>
      </SettingsGroup>

    </div>
  );
}
