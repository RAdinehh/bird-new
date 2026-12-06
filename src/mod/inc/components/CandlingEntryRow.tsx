import { t } from '../../../shr/domain/dictionary';
import { OptionIcon } from '../../../shr/components/OptionIcon';
/**
 * CandlingEntryRow.tsx — ردیف انتخاب یک ورودی تخم در فرم کندلینگ
 */
import { useFormat } from '../../../shr/units/useFormat';

import { toFa, toEn } from '../../../shr/utils/fa';
import { Field, Grid2, NumField, Select } from '../../../shr/components/ui';
import SmartSelect from '../../../shr/components/SmartSelect';
import { UI_TOKENS } from '../../../shr/ui/uiTokens';
import { AppIcon } from '../../../shr/icons/AppIcons';

export interface EntryData {
  alive: string;
  infertile: string;
  dead: string;
  broken: string;
  infertileReason: string;
  deadReason: string;
  notes: string;
}

export const INFERTILE_REASONS: [string, string][] = [
  ['', '—'], ['season', 'فصل'], ['rooster_age', 'سن خروس'],
  ['nutrition', 'تغذیه'], ['genetics', 'ژنتیک'], ['storage', 'نگهداری تخم'],
];

export const DEAD_REASONS: [string, string][] = [
  ['', '—'], ['temp_fluctuation', 'نوسان دما'], ['humidity', 'رطوبت نامناسب'],
  ['ventilation', 'تهویه ضعیف'], ['genetics', 'ژنتیک'], ['infection', 'عفونت'],
];

export interface CandlingEntryRowProps {
  entryId: string;
  birdName?: string;
  count: number;
  entryDate: string;
  isSelected: boolean;
  data: EntryData;
  baseInfo: { base: number; source: string };
  alreadyAgg: { alive: number; infertile: number; dead: number; broken: number };
  onToggle: () => void;
  onUpdate: (patch: Partial<EntryData>) => void;
}

export default function CandlingEntryRow(props: CandlingEntryRowProps) {
  const fmt = useFormat();
  const {
    birdName, count, entryDate, isSelected, data: d,
    baseInfo, alreadyAgg, onToggle, onUpdate,
  } = props;

  const _inf = parseInt(toEn(d.infertile)) || 0;
  const _dead = parseInt(toEn(d.dead)) || 0;
  const _brk = parseInt(toEn(d.broken)) || 0;
  const _base = baseInfo.base || 0;
  const sum = _inf + _dead + _brk;
  const _alive = Math.max(0, _base - sum);
  const _over = sum > _base;
  const remaining = _base - sum;

  return (
    <div style={{
      border: '1px solid ' + (isSelected ? 'var(--accent-border)' : 'var(--border)'),
      background: isSelected ? 'var(--accent-soft)' : 'var(--card)',
      borderRadius: 'var(--r-md)',
      padding: 10,
      display: 'flex',
      flexDirection: 'column',
      gap: 8,
    }}>
      <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
        <input
          type="checkbox"
          checked={isSelected}
          onChange={onToggle}
          aria-label="انتخاب این ورودی"
          style={{
            width: 20, height: 20,
            accentColor: 'var(--accent)',
            cursor: 'pointer', flexShrink: 0,
          }}
        />
        <span style={{ flex: 1, fontSize: 'var(--fs-sm)', fontWeight: 700 }}>
          {birdName || '—'} • {fmt.count(count)} {t('egg')}
        </span>
        <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--muted)' }}>{fmt.date(entryDate)}</span>
      </label>

      {alreadyAgg.alive + alreadyAgg.infertile + alreadyAgg.dead + alreadyAgg.broken > 0 && (
        <div style={{
          fontSize: 'var(--fs-xs)', color: 'var(--muted)',
          padding: '4px 8px', background: 'var(--input-bg)', borderRadius: 'var(--r-sm)',
        }}>
          تجمیع قبلی: سالم {fmt.count(alreadyAgg.alive)} • بی‌نطفه {fmt.count(alreadyAgg.infertile)} • مرده {fmt.count(alreadyAgg.dead)}
        </div>
      )}

      {/* مبنا */}
      <div style={{
        fontSize: 'var(--fs-xs)',
        padding: 'var(--pad-tight)',
        background: 'var(--accent-soft)',
        border: '1px solid var(--accent-border)',
        borderRadius: 'var(--r-sm)',
        color: 'var(--accent)',
        fontWeight: 700,
        display: 'flex',
        justifyContent: 'space-between',
      }}>
        <span><AppIcon name="target" size={UI_TOKENS.icon.inlineHint} style={{ marginLeft: 4 }} />مبنای این کندلینگ:</span>
        <span>{fmt.count(baseInfo.base)} تخم ({baseInfo.source})</span>
      </div>

      {isSelected && (
        <>
          <Grid2>
            <Field label="بی‌نطفه">
              <NumField
                placeholder="۰"
                value={d.infertile}
                onChange={ev => onUpdate({ infertile: ev.target.value })}
                max={count || 0} min={0} unit={t('unit_pcs')}
              />
            </Field>
            <Field label={t('status_healthy')} hint="خودکار">
              <div style={{
                height: 38, display: 'flex', alignItems: 'center', justifyContent: 'flex-end',
                padding: '0 12px',
                background: _over ? 'var(--danger-soft)' : 'var(--accent-soft)',
                border: '1px solid ' + (_over ? 'var(--danger)' : 'var(--accent-border)'),
                borderRadius: 'var(--r-md)',
                fontSize: 'var(--fs-base)', fontWeight: 700,
                color: _over ? 'var(--danger)' : 'var(--accent)',
              }}>{fmt.count(_alive)} {t('unit_pcs')}</div>
            </Field>
          </Grid2>
          <Grid2>
            <Field label="مرده">
              <NumField
                placeholder="۰" value={d.dead}
                onChange={ev => onUpdate({ dead: ev.target.value })}
                max={count || 0} min={0} unit={t('unit_pcs')}
              />
            </Field>
            <Field label="شکسته">
              <NumField
                placeholder="۰" value={d.broken}
                onChange={ev => onUpdate({ broken: ev.target.value })}
                max={count || 0} min={0} unit={t('unit_pcs')}
              />
            </Field>
          </Grid2>

          <div style={{
            padding: 'var(--pad-tight)',
            background: remaining < 0 ? 'var(--danger-soft)' : remaining === 0 ? 'var(--accent-soft)' : 'var(--input-bg)',
            border: '1px solid ' + (remaining < 0 ? 'var(--danger)' : remaining === 0 ? 'var(--accent-border)' : 'var(--border)'),
            borderRadius: 'var(--r-sm)',
            fontSize: 'var(--fs-xs)',
            color: remaining < 0 ? 'var(--danger)' : remaining === 0 ? 'var(--accent)' : 'var(--text)',
            fontWeight: 700,
            textAlign: 'center',
          }}>
            مجموع تلفات: {fmt.count(sum)} از {fmt.count(baseInfo.base)}
            {remaining > 0 && ' • باقی — ' + fmt.count(remaining)}
            {remaining < 0 && ' — بیشتر از مبنای مرحله قبل!'}
            {remaining === 0 && <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, marginRight: 4 }}><OptionIcon icon="equip_healthy" size={UI_TOKENS.icon.inlineHint} moduleId="inc" /> کامل</span>}
          </div>

          <Grid2>
            <Field label="دلیل بی‌نطفه">
              <SmartSelect
                value={d.infertileReason}
                placeholder={t('label_select_placeholder')}
                modalTitle="دلیل بی‌نطفه"
                options={INFERTILE_REASONS.filter(([v]) => !!v).map(([v, l]) => {
                  const t = String(v + " " + l);
                  const icon = /فصل|season/i.test(t) ? 'season' : /خروس|نر|male/i.test(t) ? 'old_rooster' : /تغذیه|nutr/i.test(t) ? 'feed' : /ژنتیک|gene/i.test(t) ? 'breed' : /نگهداری|انبار|stor/i.test(t) ? 'egg_tray' : 'candling';
                  return { value: v, label: l, icon: icon || undefined };
                })}
                onChange={v => onUpdate({ infertileReason: v })}
              />
            </Field>
            <Field label="دلیل مرگ">
              <SmartSelect
                value={d.deadReason}
                placeholder={t('label_select_placeholder')}
                modalTitle="دلیل مرگ جنین"
                options={DEAD_REASONS.filter(([v]) => !!v).map(([v, l]) => {
                  const t = String(v + " " + l);
                  const icon = /دما|temp/i.test(t) ? 'climate' : /رطوبت|humid/i.test(t) ? 'water' : /تهویه|vent/i.test(t) ? 'ventilation' : /ژنتیک|gene/i.test(t) ? 'breed' : /عفونت|بیماری|infect/i.test(t) ? 'cause_disease' : /چرخش|turn/i.test(t) ? 'turn_auto' : 'cause_weakness';
                  return { value: v, label: l, icon: icon || undefined };
                })}
                onChange={v => onUpdate({ deadReason: v })}
              />
            </Field>
          </Grid2>
        </>
      )}
    </div>
  );
}
