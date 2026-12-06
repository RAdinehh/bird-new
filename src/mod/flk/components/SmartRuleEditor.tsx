import { t } from '../../../shr/domain/dictionary';
import { OptionIcon } from '../../../shr/components/OptionIcon';
/**
 * SmartRuleEditor.tsx — ویرایشگر قانون گروه هوشمند
 * چیدمان ۲ ستونه + مرحله زندگی (preset) + hint هوشمند
 */
import { useFormat } from '../../../shr/units/useFormat';

import { useState } from 'react';
import { Select, Field, Input, Grid2 } from '../../../shr/components/ui';
import type { FlockGroupRule, FlockGroupType, FlockStatus } from '../store';
import { toEn, toFa } from '../../../shr/utils/fa';
import SmartSelect from '../../../shr/components/SmartSelect';
import { UI_TOKENS } from '../../../shr/ui/uiTokens';

function resolveBreedOptionIcon(breed: { id?: string | number; standardKey?: string; name?: string; birdKind?: string }): string {
  const name = String(breed.name || '').trim();
  const key = String(breed.standardKey || breed.id || '').toLowerCase();
  const kind = String(breed.birdKind || '').toLowerCase();

  // Exact breed WebP keys from iconManifest.ts
  if (name.includes('مرندی') || key.includes('marandi')) return 'breed_marandi';
  if (name.includes('تکسن') || key.includes('texan')) return 'breed_pigeon_texan';
  if (name.includes('ماندارین') || key.includes('mandarin')) return 'breed_mandarin_d';
  if (name.includes('سفید چینی') || key.includes('white-chinese') || key.includes('white_chinese')) return 'breed_swan_goose_white_chinese';
  if (name.includes('قهوه‌ای چینی') || key.includes('brown-chinese') || key.includes('brown_chinese')) return 'breed_swan_goose_brown_chinese';
  if (name.includes('برنز') || key.includes('bronze')) return 'breed_turkey_bronze';
  if (name.includes('ژاپنی تخم') || key.includes('quail-layer') || key.includes('quail_layer')) return 'breed_quail_layer';
  if (name.includes('ژاپنی') || key.includes('quail') || kind === 'quail') return 'quail';

  // Species fallback keys from iconManifest.ts
  if (kind === 'duck') return 'duck';
  if (kind === 'turkey') return 'turkey';
  if (kind === 'goose') return 'goose';
  if (kind === 'swan_goose') return 'swan_goose';
  if (kind === 'pigeon') return 'pigeon';
  if (kind === 'chicken') return 'chicken';

  return 'breed';
}

function resolveStatusFieldIcon(status?: string): string {
  if (status === 'active') return 'status_active';
  if (status === 'archived') return 'archive_box';
  if (status === 'sold') return 'coin_stack_gold';
  return 'tag';
}

function resolveSourceFieldIcon(source?: string): string {
  if (source === 'purchase') return 'coin_stack_gold';
  if (source === 'hatch') return 'day_old_chick';
  if (source === 'gift') return 'tag';
  return 'tag';
}

function resolveStageFieldIcon(stage: string): string {
  if (stage === 'chick') return 'day_old_chick';
  if (stage === 'pullet') return 'chick';
  if (stage === 'adult') return 'adult_bird';
  if (stage === 'old') return 'old_rooster';
  if (stage === 'custom') return 'config_sliders';
  return 'clock';
}

export interface SmartRuleEditorProps {
  rule: FlockGroupRule;
  onChange: (rule: FlockGroupRule) => void;
  breeds: Array<{ id: string; name: string; birdId: string }>;
  halls: Array<{ id: string; name: string }>;
}

export function SmartRuleEditor({ rule, onChange, breeds, halls }: SmartRuleEditorProps) {
  const fmt = useFormat();
  const update = (patch: Partial<FlockGroupRule>) => {
    const next: FlockGroupRule = { ...rule, ...patch };
    Object.keys(next).forEach(k => {
      const v = (next as Record<string, unknown>)[k];
      if (v === '' || v === undefined || v === null || (typeof v === 'number' && isNaN(v))) {
        delete (next as Record<string, unknown>)[k];
      }
    });
    onChange(next);
  };

  const parseAge = (s: string): number | undefined => {
    if (!s) return undefined;
    const n = parseInt(toEn(s).replace(/[^0-9-]/g, ''), 10);
    if (isNaN(n)) return undefined;
    // 🆕 حداکثر ۶۰۰ روز (سن واقعی مرغ)
    return Math.min(600, Math.max(0, n));
  };

  const ageConflict =
    typeof rule.minAge === 'number' &&
    typeof rule.maxAge === 'number' &&
    rule.minAge >= rule.maxAge;

  type AgeStage = 'all' | 'chick' | 'pullet' | 'adult' | 'old' | 'custom';
  const STAGES: Array<{ key: AgeStage; label: string; min?: number; max?: number; icon?: string }> = [
    { key: 'all', label: t('label_all') },
    { key: 'chick', label: 'جوجه (۰-۶۰ روز)', min: 0, max: 60, icon: 'age_chick' },
    { key: 'pullet', label: 'نیمچه (۶۰-۱۴۰ روز)', min: 60, max: 140, icon: 'age_pullet' },
    { key: 'adult', label: 'بالغ (۱۴۰-۵۰۰ روز)', min: 140, max: 500, icon: 'age_adult' },
    { key: 'old', label: 'پیر (۵۰۰+ روز)', min: 500, icon: 'age_old' },
    { key: 'custom', label: 'سفارشی' },
  ];

  const detectStage = (): AgeStage => {
    if (forceCustom) return 'custom';
    const { minAge, maxAge } = rule;
    if (typeof minAge !== 'number' && typeof maxAge !== 'number') return 'all';
    if (minAge === 0 && maxAge === 60) return 'chick';
    if (minAge === 60 && maxAge === 140) return 'pullet';
    if (minAge === 140 && maxAge === 500) return 'adult';
    if (minAge === 500 && typeof maxAge !== 'number') return 'old';
    return 'custom';
  };

  const [forceCustom, setForceCustom] = useState(false);

  const currentStage = detectStage();

  const applyStage = (stageKey: AgeStage) => {
    if (stageKey === 'custom') {
      setForceCustom(true);
      return;
    }
    setForceCustom(false);
    if (stageKey === 'all') {
      update({ minAge: undefined, maxAge: undefined });
      return;
    }
    const st = STAGES.find(x => x.key === stageKey);
    if (!st) return;
    update({ minAge: st.min, maxAge: st.max });
  };

  return (
    <div style={{
      padding: 'var(--pad-normal)',
      background: 'var(--card)',
      border: '1px solid var(--border)',
      borderRight: '4px solid var(--purple)',
      borderRadius: 'var(--r-md)',
      display: 'flex',
      flexDirection: 'column',
      gap: 10,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--purple)' }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><OptionIcon icon="ui_update_sync" size={UI_TOKENS.icon.sectionHeader} moduleId="flk" /> قوانین خودکار</span>
        <span style={{ fontSize: 10, fontWeight: 400, opacity: 0.7 }}>
          (فقط گله‌های منطبق عضو می‌شن)
        </span>
      </div>

      <Grid2>
        <Field label="نوع گله" hint={!rule.type ? 'خالی = همه انواع گله' : undefined}>
          <Select value={rule.type || ''} onChange={e => update({ type: e.target.value as FlockGroupRule['type'] || undefined })}>
            <option value="">{t('label_all')}</option>
            <option value="layer">{t('farm_layer')}</option>
            <option value="broiler">{t('farm_broiler')}</option>
            <option value="breeder">{t('farm_breeder')}</option>
          </Select>
        </Field>
        <Field label={t('breed')} hint={!rule.breedId ? 'نژاد خاص — خالی = همه' : undefined}>
          <SmartSelect
            value={rule.breedId || ''}
            placeholder={t('label_all')}
            modalTitle="انتخاب نژاد"
            options={breeds.map((b) => {
              const purposeMap: Record<string, string> = {
                layer: t('farm_layer'),
                breeder: t('farm_breeder'),
                broiler: t('farm_broiler'),
                ornamental: "زینتی",
              };
              const rawPurposes = Array.isArray(Reflect.get(b, "purposes"))
                ? (Reflect.get(b, "purposes") as unknown[]).filter((x): x is string => typeof x === "string")
                : [];
              const purposeLabels = rawPurposes.map((p) => purposeMap[p] || p);
              return {
                value: String(b.id),
                label: String(b.name),
                icon: resolveBreedOptionIcon(b),
                subtitle: purposeLabels.length > 0 ? purposeLabels.join("، ") : undefined,
              };
            })}
            onChange={(val: string) => update({ breedId: val || undefined })}
          />
        </Field>
      </Grid2>

      <Grid2>
        <Field label={t('hall')} hint={!rule.hallId ? 'محل نگهداری — خالی = همه' : undefined}>
          <SmartSelect
            value={rule.hallId || ''}
            placeholder={t('label_all')}
            modalTitle="انتخاب سالن"
            options={halls.map((h) => ({ value: String(h.id), label: String(h.name), icon: 'hall' }))}
            onChange={(val: string) => update({ hallId: val || undefined })}
          />
        </Field>
        <Field label={
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <OptionIcon icon={resolveStatusFieldIcon(rule.status)} size={UI_TOKENS.icon.inlineHint} moduleId="flk" />
            {t('label_status')}
          </span>
        } hint={!rule.status ? 'وضعیت گله — خالی = همه' : undefined}>
          <Select value={rule.status || ''} onChange={e => update({ status: e.target.value as FlockGroupRule['status'] || undefined })}>
            <option value="">{t('label_all')}</option>
            <option value="active">{t('status_active')}</option>
            <option value="archived">{t('action_archive')}</option>
            <option value="sold" data-icon="status_sold">فروخته‌شده</option>
          </Select>
        </Field>
      </Grid2>

      <Grid2>
        <Field label={
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <OptionIcon icon={resolveSourceFieldIcon(rule.source)} size={UI_TOKENS.icon.inlineHint} moduleId="flk" />
            منبع
          </span>
        } hint={!rule.source ? 'گله‌ها از کجا اومدن — خالی = همه' : undefined}>
          <Select value={rule.source || ''} onChange={e => update({ source: e.target.value || undefined })}>
            <option value="">{t('label_all')}</option>
            <option value="purchase" data-icon="purchase">خریداری</option>
            <option value="hatch" data-icon="hatch">جوجه‌کشی خودم</option>
            <option value="gift" data-icon="gift">اهدا</option>
          </Select>
        </Field>
        <Field label={
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <OptionIcon icon={resolveStageFieldIcon(currentStage)} size={UI_TOKENS.icon.inlineHint} moduleId="flk" />
            مرحله زندگی
          </span>
        } hint={currentStage === 'all' ? 'بدون محدودیت سنی — همه گله‌ها' : undefined}>
          <Select value={currentStage} onChange={e => applyStage(e.target.value as AgeStage)}>
            {STAGES.map(s => (
              <option key={s.key} value={s.key} data-icon={s.icon}>{s.label}</option>
            ))}
          </Select>
        </Field>
      </Grid2>

      {currentStage === 'custom' && (
        <Grid2>
          <Field label="سن از (روز)" hint={!rule.minAge ? 'حداقل سن به روز (حداکثر ۶۰۰)' : undefined}>
            <Input
              value={typeof rule.minAge === 'number' ? fmt.raw.digits(String(rule.minAge), fmt.units.numberFormat) : ''}
              onChange={e => update({ minAge: parseAge(e.target.value) })}
              placeholder="—"
              inputMode="numeric"
              min={0}
              max={600}
              showWords={false}
            />
          </Field>
          <Field label="سن تا (روز)" hint={!rule.maxAge ? 'حداکثر سن به روز (حداکثر ۶۰۰)' : undefined}>
            <Input
              value={typeof rule.maxAge === 'number' ? fmt.raw.digits(String(rule.maxAge), fmt.units.numberFormat) : ''}
              onChange={e => update({ maxAge: parseAge(e.target.value) })}
              placeholder="—"
              inputMode="numeric"
              min={0}
              max={600}
              showWords={false}
            />
          </Field>
        </Grid2>
      )}

      {ageConflict && (
        <div style={{
          padding: '6px 10px',
          background: 'var(--danger-soft)',
          border: '1px solid var(--danger)',
          borderRadius: 'var(--r-sm)',
          fontSize: 'var(--fs-xs)',
          color: 'var(--danger)',
          fontWeight: 600,
        }}>
          سن از ({rule.minAge}) باید کمتر از سن تا ({rule.maxAge}) باشه
        </div>
      )}

      <div style={{ fontSize: 10, color: 'var(--purple)', fontStyle: 'italic' }}>
        {Object.keys(rule).length === 0
          ? 'هیچ شرطی تعریف نشده — همه گله‌ها عضو می‌شن'
          : ageConflict
            ? 'بازه سنی نامعتبر است (سن از باید کمتر از سن تا باشه)'
            : 'گله‌هایی که با همه شرط‌های بالا منطبق باشن، خودکار عضو می‌شن'}
      </div>
    </div>
  );
}
