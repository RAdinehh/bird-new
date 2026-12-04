import { t as dt } from '../../../shr/domain/dictionary';
import { OptionIcon } from '../../../shr/components/OptionIcon';
/**
 * HallsFormModal — فرم افزودن/ویرایش سالن
 */
import { useFormat, getGlobalFormat } from '../../../shr/units/useFormat';

import { useState } from 'react';
import { type HallFormData } from '../_hallsHelpers';
import type { Bird, Breed } from '../../brd/store';
import type { Person } from '../../ctc/store';
import { useTempUnit } from '../../../shr/utils/temp';
import { Field, Grid2, Grid3, Input, Modal, BtnRow, Btn, NumField, Select, Textarea, ErrorBox } from '../../../shr/components/ui';
import SmartSelect from '../../../shr/components/SmartSelect';
import { useOverride } from '../../../shr/hooks/useOverride';
import OverrideHint from '../../../shr/components/OverrideHint';
import DependentSelect from '../../../shr/components/DependentSelect';
import DatePicker from '../../../shr/components/DatePicker';
import { toFa, toEn } from '../../../shr/utils/fa';
import { toastMsg } from '../../../cor/store/toast';
import { HELP } from '../../../shr/help/helpTexts';
import { UI_TOKENS } from '../../../shr/ui/uiTokens';

interface TempFormFieldProps {
  value: string;
  onChange: (v: string) => void;
  label?: string;
  placeholder?: string;
  autoFrom?: string;
  error?: string;
  noLabel?: boolean;
}
function TempFormField({ value, onChange, label, placeholder, autoFrom, error, noLabel }: TempFormFieldProps) {
  const tempUnit = useTempUnit();
  const [local, setLocal] = useState<string>('');
  const [editing, setEditing] = useState(false);

  const celsius = (() => {
    if (value === '' || value == null) return null;
    const en = String(value).replace(/[۰-۹]/g, (d: string) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))).replace(/[٫،]/g, '.');
    const n = parseFloat(en);
    return isNaN(n) ? null : n;
  })();

  const displayVal = celsius == null ? '' : (
    tempUnit === 'c'
      ? getGlobalFormat().raw.digits(String(celsius), getGlobalFormat().units.numberFormat)
      : getGlobalFormat().raw.digits(String(Math.round((celsius * 9 / 5 + 32) * 10) / 10), getGlobalFormat().units.numberFormat)
  );

  const shown = editing ? getGlobalFormat().raw.digits(local, getGlobalFormat().units.numberFormat) : displayVal;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let v = e.target.value;
    v = v.replace(/[۰-۹]/g, (d: string) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)));
    v = v.replace(/[٫،]/g, '.');
    v = v.replace(/[^\d.-]/g, '');
    setLocal(v);
    if (v === '' || v === '-' || v === '.') { onChange(''); return; }
    const n = parseFloat(v);
    if (isNaN(n)) return;
    const c = tempUnit === 'c' ? n : (n - 32) * 5 / 9;
    onChange(String(Math.round(c * 10) / 10));
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}>
      {!noLabel && (
      <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--muted)', fontWeight: 600, textAlign: 'right', display: 'inline-flex', alignItems: 'center', gap: 4, justifyContent: 'flex-end' }}>
        {autoFrom ? (
          <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--accent)', display: 'inline-block' }} />
        ) : null}
        {label}
      </span>
      )}
      <div style={{
        width: '100%', minWidth: 0, height: 38,
        background: autoFrom ? 'var(--accent-soft)' : 'var(--input-bg)',
        border: '1px solid ' + (autoFrom ? 'var(--accent-border)' : 'var(--border)'),
        borderRadius: 'var(--r-md)',
        padding: '0 12px',
        display: 'flex', alignItems: 'center', gap: 8,
        overflow: 'hidden',
      }}>
        <input
          type="text"
          inputMode="decimal"
          value={shown}
          onChange={handleChange}
          onFocus={() => { setEditing(true); setLocal(displayVal); }}
          onBlur={() => setEditing(false)}
          placeholder={placeholder}
          dir="ltr"
          style={{
            flex: '1 1 0%', width: '100%', minWidth: 0,
            background: 'none', border: 'none', outline: 'none',
            color: 'var(--text)', fontFamily: 'inherit',
            fontSize: 'var(--fs-sm)', fontWeight: 500, textAlign: 'right',
          }}
        />
        <span style={{ fontSize: 'var(--fs-sm)', color: 'var(--dim)', flexShrink: 0 }}>
          {tempUnit === 'c' ? '°C' : '°F'}
        </span>
      </div>
      {autoFrom ? (
        <div style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 4,
          fontSize: 'var(--fs-xs)',
          color: 'var(--accent)',
          background: 'var(--accent-soft)',
          border: '1px solid var(--accent-border)',
          borderRadius: 'var(--r-sm)',
          padding: '2px 8px',
          fontWeight: 700,
          alignSelf: 'flex-start',
          lineHeight: 1.6,
        }}>
          <OptionIcon icon="ui_sparkles" size={16} />
          <span>از {autoFrom}</span>
        </div>
      ) : null}
      {error ? (
        <div style={{
          fontSize: 'var(--fs-xs)',
          color: 'var(--danger)',
          fontWeight: 600,
          paddingRight: 2,
          lineHeight: 1.5,
          display: 'flex',
          alignItems: 'center',
          gap: 4,
        }}>
          <span>{error}</span>
        </div>
      ) : null}
    </div>
  );
}

export interface HallsFormModalProps {
  open: boolean;
  setOpen: (v: boolean) => void;
  form: HallFormData;
  setForm: React.Dispatch<React.SetStateAction<HallFormData>>;
  err: string;
  vErrors: Record<string, string>;
  birds: Bird[];
  breeds: Breed[];
  breedStd: ReturnType<typeof import('../../../shr/hooks/useBreedStandard').useBreedStandard>;
  autoFields: Set<string>;
  clearAuto: (k: string) => void;
  save: () => void;
  stdCapacity?: number | null;
  stdTemp?: number | null;
  stdHumidity?: number | null;
  workers?: Person[];
  /** 🆕 پاک کردن خطا هنگام تایپ */
  onErrorClear?: () => void;
  markAuto?: (keys: string[]) => void;
}

export default function HallsFormModal(props: HallsFormModalProps) {
  const fmt = useFormat();
  const breedsForBird = (props.breeds || []).filter((b: Breed) => b.birdId === props.form.birdId);
  const currentBreedName = breedsForBird.find((b: Breed) => b.id === props.form.breedId)?.name || '';
  const { open, setOpen, form, setForm, err, vErrors, birds, breeds, breedStd, autoFields, clearAuto, save, stdCapacity, stdTemp, stdHumidity, workers, onErrorClear } = props;
  const markAuto = (props as HallsFormModalProps).markAuto;

  const capCurrent = form.capacity ? parseInt(toEn(form.capacity)) || null : null;
  const { hint: capHint } = useOverride({
    current: capCurrent, stdValue: stdCapacity ?? null,
    onReset: () => setForm((f: HallFormData) => ({ ...f, capacity: stdCapacity != null ? String(stdCapacity) : '' })),
    unit: dt('bird'), decimals: 0,
  });

  const tempCurrent = form.targetTemp ? parseFloat(toEn(form.targetTemp)) || null : null;
  const { hint: tempHint } = useOverride({
    current: tempCurrent, stdValue: stdTemp ?? null,
    onReset: () => setForm((f: HallFormData) => ({ ...f, targetTemp: stdTemp != null ? String(stdTemp) : '' })),
    unit: '°C', decimals: 1,
  });

  const humCurrent = form.targetHumidity ? parseFloat(toEn(form.targetHumidity)) || null : null;
  const { hint: humHint } = useOverride({
    current: humCurrent, stdValue: stdHumidity ?? null,
    onReset: () => setForm((f: HallFormData) => ({ ...f, targetHumidity: stdHumidity != null ? String(stdHumidity) : '' })),
    unit: '٪', decimals: 0,
  });
  const tempAtStandard = stdTemp != null && tempCurrent != null && tempCurrent === stdTemp;
  const humAtStandard = stdHumidity != null && humCurrent != null && humCurrent === stdHumidity;
  return (
      <Modal open={open} onClose={() => setOpen(false)} title={form.id ? 'ویرایش سالن' : 'افزودن سالن'}
        footer={<BtnRow><Btn variant="primary" onClick={save}>{dt('action_save')}</Btn><Btn onClick={() => setOpen(false)}>{dt('action_cancel')}</Btn></BtnRow>}>
        <div style={{ fontSize: 'var(--fs-base)', fontWeight: 700, color: 'var(--text)', letterSpacing: '.3px', marginBottom: 8 }}><span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><OptionIcon icon="tag" size={UI_TOKENS.icon.sectionHeader} /><span>هویت و مدیریت</span></span></div>
        <Grid2>
          <Field label="نام سالن" required error={vErrors.name}>
            <Input placeholder={dt('label_name')} value={form.name} onChange={e => { onErrorClear?.(); setForm({...form, name: e.target.value}); }} />
          </Field>
          <Field label="وضعیت سالن" help={HELP.hal.status}>
            <SmartSelect
              value={form.status || 'empty'}
              modalTitle="وضعیت سالن"
              options={[
                { value: 'active', label: dt('status_active'), icon: 'hall_active' },
                { value: 'empty', label: 'خالی', icon: 'hall_empty' },
                { value: 'sanitizing', label: 'در حال ضدعفونی', icon: 'hall_sanitizing' },
                { value: 'maintenance', label: 'تعمیر', icon: 'hall_maintenance' },
                { value: 'inactive', label: dt('status_inactive'), icon: 'hall_inactive' },
              ]}
              onChange={v => setForm({...form, status: v})}
            />
          </Field>
        </Grid2>
        {(workers && workers.length > 0) && (
          <Field label="مسئول سالن">
            <SmartSelect
              value={form.responsibleId || ''}
              onChange={v => setForm({...form, responsibleId: v})}
              options={workers.map((w: Person) => ({ value: w.id, label: w.name, subtitle: w.phone, icon: 'contact_user' }))}
              placeholder={dt('label_select_placeholder')}
              modalTitle="انتخاب مسئول"
            />
          </Field>
        )}
        <Grid2>
            <Field label={dt('bird')} required error={vErrors.birdId}>
              <SmartSelect
                value={form.birdId || ''}
                onChange={v => setForm({...form, birdId: v, breedId: ''})}
                options={birds.map((b: Bird) => {
                  const t = `${b.name || ''} ${(b as any).birdKind || ''}`.toLowerCase();
                  let emoji = 'chicken';
                  if (t.includes(dt('duck')) || t.includes('duck')) emoji = 'duck';
                  else if (t.includes(dt('turkey')) || t.includes('turkey')) emoji = 'turkey';
                  else if (t.includes(dt('quail')) || t.includes('quail')) emoji = 'quail';
                  else if (t.includes(dt('goose')) || t.includes('goose')) emoji = 'goose';
                  return { value: b.id, label: b.name, icon: emoji };
                })}
                placeholder={dt('label_select_placeholder')}
                modalTitle="انتخاب پرنده"
              />
            </Field>
            <Field label={dt('breed')} required error={vErrors.breedId}>
              <DependentSelect
                value={form.breedId}
                onChange={v => setForm({...form, breedId: v})}
                parentValue={form.birdId || ''}
                parentLabel={dt('bird')}
                options={breedsForBird.map((b: Breed) => {
                  const purposeMap: Record<string, string> = {
                    layer: dt('farm_layer'),
                    breeder: dt('farm_breeder'),
                    broiler: dt('farm_broiler'),
                    ornamental: 'زینتی',
                  };
                  const purposeLabels = (b.purposes || []).map((p: string) => purposeMap[p] || p);
                  return {
                    value: b.id,
                    label: b.name,
                    subtitle: purposeLabels.length > 0 ? purposeLabels.join('، ') : undefined,
                    icon: (() => {
                    const parentBird = birds.find((pb: Bird) => pb.id === form.birdId);
                    const t = `${parentBird?.name || ''} ${(parentBird as any)?.birdKind || ''}`.toLowerCase();
                    if (t.includes(dt('duck')) || t.includes('duck')) return 'duck';
                    if (t.includes(dt('turkey')) || t.includes('turkey')) return 'turkey';
                    if (t.includes(dt('quail')) || t.includes('quail')) return 'quail';
                    if (t.includes(dt('goose')) || t.includes('goose')) return 'goose';
                    if (parentBird) return 'chicken';
                    return 'breed';
                  })(),
                  };
                })}
                emptyMode="select"
                placeholder={dt('label_select_placeholder')}
                modalTitle="انتخاب نژاد"
                hideInternalError
              />
            </Field>
        </Grid2>
        <div style={{ paddingTop: 8, fontSize: 'var(--fs-base)', fontWeight: 700, color: 'var(--text)', letterSpacing: '.3px', borderTop: '1px dashed var(--border)' }}><span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><OptionIcon icon="hall" size={UI_TOKENS.icon.sectionHeader} /><span>ابعاد و ظرفیت</span></span></div>
        <Grid3>
          <Field label="طول" required error={vErrors.length}><NumField placeholder="۰" value={form.length} onChange={e => setForm({...form, length: e.target.value})} unit="m" min={1} max={500} /></Field>
          <Field label="عرض" required error={vErrors.width}><NumField placeholder="۰" value={form.width} onChange={e => setForm({...form, width: e.target.value})} unit="m" min={1} max={200} /></Field>
          <Field label="ارتفاع" required error={vErrors.height}><NumField placeholder="۰" value={form.height} onChange={e => setForm({...form, height: e.target.value})} unit="m" min={1} max={20} /></Field>
        </Grid3>
        {(() => {
          const cap = parseFloat(toEn(form.capacity)) || 0;
          const stdW = form.breedId ? breedStd.byBreedId(form.breedId) : null;
          const density = stdW?.space?.densityMax;
          const L = parseFloat(toEn(form.length)) || 0;
          const W = parseFloat(toEn(form.width)) || 0;
          const area = L * W;
          const suggested = area > 0 && density ? Math.floor(area * density) : null;
          const warnMsg = cap && suggested && cap > suggested
            ? `ظرفیت ${fmt.count(cap)} بیشتر از پیشنهاد ${fmt.count(suggested)} است`
            : undefined;
          const calcCap = suggested;
          return (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--sp-2)', alignItems: 'start' }}>
              <Field label={dt('hall_capacity')} autoFrom={autoFields.has("capacity") ? "استاندارد" : undefined} error={vErrors.capacity} warning={warnMsg} autoHideMs={0}>
                <NumField placeholder="۰" value={form.capacity} onChange={e => { setForm({...form, capacity: e.target.value}); clearAuto("capacity"); }} unit={dt('bird')} min={0} />
              </Field>
              <Field label={<span style={{ visibility: 'hidden' }}>محاسبه</span>}>
                {calcCap != null ? (
                  <div dir="ltr" style={{ width: '100%', padding: '0 10px', height: 38, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--input-bg)', border: '1px dashed var(--border)', borderRadius: 'var(--r-md)', fontSize: 'var(--fs-xs)', color: 'var(--muted)', fontVariantNumeric: 'tabular-nums', fontWeight: 600, whiteSpace: 'nowrap' }}>
                    {fmt.num(area)} × {fmt.num(density)} = {fmt.count(calcCap)}
                  </div>
                ) : <div style={{ height: 38 }} />}
              </Field>
            </div>
          );
        })()}
            <OverrideHint {...capHint} />
          {form.breedId && (
            <button
              type="button"
              onClick={() => {
                const std = breedStd.byBreedId(form.breedId);
                if (!std) return;
                const area = (parseFloat(toEn(form.length)) || 0) * (parseFloat(toEn(form.width)) || 0);
                const density = std.space?.densityMax;
                const cap = stdCapacity ?? (area > 0 && density ? Math.floor(area * density) : null);
                const env = std.env?.[0];
                const nextTemp = stdTemp ?? env?.temp?.target ?? null;
                const nextHum = stdHumidity ?? env?.humidity?.target ?? env?.humidity?.min ?? null;
                const patch: Partial<HallFormData> = {};
                const filledKeys: string[] = [];
                if (cap != null && cap > 0) { patch.capacity = fmt.raw.digits(String(cap), fmt.units.numberFormat); filledKeys.push('capacity'); }
                if (nextTemp != null) { patch.targetTemp = fmt.raw.digits(String(nextTemp), fmt.units.numberFormat); filledKeys.push('targetTemp'); }
                if (nextHum != null) { patch.targetHumidity = fmt.raw.digits(String(nextHum), fmt.units.numberFormat); filledKeys.push('targetHumidity'); }
                if (env?.light?.lux != null) { patch.light = fmt.raw.digits(String(env.light.lux), fmt.units.numberFormat); filledKeys.push('light'); }
                setForm((f: HallFormData) => ({ ...f, ...patch }));
                markAuto?.(filledKeys);
                toastMsg.info('مقادیر از استاندارد پر شد');
              }}
              style={{
                marginTop: 6,
                width: '100%',
                padding: '8px',
                background: 'var(--accent-soft)',
                border: '1px solid var(--accent-border)',
                borderRadius: 'var(--r-md)',
                color: 'var(--accent)',
                cursor: 'pointer',
                fontFamily: 'inherit',
                fontSize: 'var(--fs-sm)',
                fontWeight: 700,
                textAlign: 'center',
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}><OptionIcon icon="stats" size={UI_TOKENS.icon.inlineHint} /><span>پر کردن خودکار از استاندارد</span></span>
            </button>
          )}
        

        <div style={{ paddingTop: 8, fontSize: 'var(--fs-base)', fontWeight: 700, color: 'var(--text)', letterSpacing: '.3px', borderTop: '1px dashed var(--border)' }}><span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><OptionIcon icon="climate" size={UI_TOKENS.icon.sectionHeader} /><span>شرایط محیطی</span></span></div>
          <Grid2>
          <Field label="دمای هدف" autoFrom={autoFields.has("targetTemp") ? (currentBreedName ? `استاندارد «${currentBreedName}»` : 'استاندارد') : undefined} help={HELP.hal.targetTemp} error={vErrors.targetTemp}>
            <TempFormField noLabel placeholder="۰" value={form.targetTemp} onChange={(v: string) => { setForm({...form, targetTemp: v}); clearAuto("targetTemp"); }} />
            <OverrideHint {...tempHint} />
          </Field>
          <Field label="رطوبت هدف" autoFrom={autoFields.has("targetHumidity") ? (currentBreedName ? `استاندارد «${currentBreedName}»` : 'استاندارد') : undefined} help={HELP.hal.targetHumidity} error={vErrors.targetHumidity}>
            <NumField placeholder="۰" value={form.targetHumidity} onChange={e => { setForm({...form, targetHumidity: e.target.value}); clearAuto("targetHumidity"); }} unit="٪" min={0} max={100} />
            <OverrideHint {...humHint} />
          </Field>
        </Grid2>
        <div style={{ paddingTop: 8, fontSize: 'var(--fs-base)', fontWeight: 700, color: 'var(--text)', letterSpacing: '.3px', borderTop: '1px dashed var(--border)' }}><span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><OptionIcon icon="date" size={UI_TOKENS.icon.sectionHeader} /><span>زمان‌ها و ضدعفونی</span></span></div>
        <Grid2>
          <Field label="تاریخ ساخت"><DatePicker value={form.builtAt} onChange={v => setForm({...form, builtAt: v})} placeholder={dt('label_select_date')} /></Field>
          <Field label="آخرین ضدعفونی"><DatePicker value={form.lastSanitizedAt} onChange={v => setForm({...form, lastSanitizedAt: v})} placeholder={dt('label_select_date')} /></Field>
        </Grid2>
        <Field label="یادداشت ضدعفونی">
          <Input placeholder="سرکه سیب ۵٪" value={form.sanitizeNotes || ''} onChange={e => setForm({...form, sanitizeNotes: e.target.value})} />
        </Field>
        <div style={{ paddingTop: 8, fontSize: 'var(--fs-base)', fontWeight: 700, color: 'var(--text)', letterSpacing: '.3px', borderTop: '1px dashed var(--border)', marginTop: 4 }}><span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><OptionIcon icon="daily_log" size={UI_TOKENS.icon.sectionHeader} /><span>یادداشت و آدرس</span></span></div>
        <Field label="آدرس سالن"><Input placeholder="آدرس" value={form.address} onChange={e => setForm({...form, address: e.target.value})} /></Field>
        <Field label={dt('label_notes')}>
            <Textarea placeholder={dt('label_description')} value={form.notes} onChange={e => setForm({...form, notes: e.target.value})} />
          </Field>
        <ErrorBox>{err}</ErrorBox>
      </Modal>
  );
}