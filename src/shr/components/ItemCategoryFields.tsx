import { HELP } from '../help/helpTexts';
import { t } from '../domain/dictionary';
import { OptionIcon } from './OptionIcon';
import { Field, Grid2, Input, MoneyField, NumField, SectionTitle } from './ui';
import DatePicker from './DatePicker';
import SmartSelect from './SmartSelect';
import { FieldHint } from '../intelligence';
import { ToggleChip } from './itemFormHelpers';
import { VET_METHOD_OPTIONS } from '../constants/vetMethods';
import { UI_TOKENS } from '../ui/uiTokens';

interface BaseProps {
  form: any;
  update: (patch: Record<string, any>) => void;
  showError?: (field: string) => string | undefined;
  markTouched?: (field: string) => void;
  moduleId?: string;
}

export function MedicineUsageFields({ form, update, showError, markTouched, moduleId = 'whs' }: BaseProps) {
  return (
    <>
      <SectionTitle>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <OptionIcon icon="meds" size={UI_TOKENS.icon.sectionHeader} moduleId={moduleId} /> اطلاعات مصرف
        </span>
      </SectionTitle>
      <Field label="نوع مصرف">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {VET_METHOD_OPTIONS.map((o) => (
            <ToggleChip
              key={o.value}
              label={o.label}
              active={(form.usageTypes || []).includes(o.value)}
              onClick={() => {
                const arr: string[] = form.usageTypes || [];
                const next = arr.includes(o.value) ? arr.filter((v: string) => v !== o.value) : [...arr, o.value];
                update({ usageTypes: next });
              }}
            />
          ))}
        </div>
      </Field>

      {(form.usageTypes || []).some((u: string) => u === 'oral' || u === 'injection') && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 0, minWidth: 0 }}>
          <Field label="دوز هر پرنده" error={showError?.('dosePerBird')} onTouch={() => markTouched?.('dosePerBird')}>
            <NumField placeholder="۰.۵" value={form.dosePerBird} onChange={(e) => update({ dosePerBird: e.target.value })} unit="ml" min={0} />
          </Field>
          {!showError?.('dosePerBird') && <FieldHint fieldPath="whs.dosePerBird" value={form.dosePerBird} />}
        </div>
      )}

      {(form.usageTypes || []).includes('water') && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 0, minWidth: 0 }}>
          <Field label="دوز در لیتر آب" error={showError?.('dosePerLiter')} onTouch={() => markTouched?.('dosePerLiter')}>
            <NumField placeholder="۰.۵" value={form.dosePerLiter || ''} onChange={(e) => update({ dosePerLiter: e.target.value })} unit="ml/L" min={0} />
          </Field>
          {!showError?.('dosePerLiter') && <FieldHint fieldPath="whs.dosePerLiter" value={form.dosePerLiter || ''} />}
        </div>
      )}

      {(form.usageTypes || []).includes('feed') && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 0, minWidth: 0 }}>
          <Field label="دوز در کیلو دان" error={showError?.('dosePerKgFeed')} onTouch={() => markTouched?.('dosePerKgFeed')}>
            <NumField placeholder="۰.۵" value={form.dosePerKgFeed} onChange={(e) => update({ dosePerKgFeed: e.target.value })} unit={form.unit === 'g' || form.unit === 'kg' ? 'g/kg' : 'ml/kg'} min={0} />
          </Field>
        </div>
      )}

      <Field label="تاریخ تولید">
        <DatePicker value={form.productionDate} onChange={(v) => update({ productionDate: v })} />
      </Field>
    </>
  );
}

export function FeedNutritionFields({ form, update, moduleId = 'whs' }: BaseProps) {
  return (
    <>
      <SectionTitle>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <OptionIcon icon="feed" size={UI_TOKENS.icon.sectionHeader} moduleId={moduleId} /> ترکیبات تغذیه‌ای
        </span>
      </SectionTitle>
      <Grid2>
        <Field label="نوع دان" help={HELP.whs.item.feedRation}>
          <SmartSelect
            value={form.feedType || ''}
            placeholder={t('label_select_placeholder')}
            modalTitle="نوع دان"
            options={[
              { value: 'prestarter', label: 'پیش‌آغازین (Pre-starter)', icon: 'chick' },
              { value: 'starter', label: 'آغازین (Starter)', icon: 'fed_stage_starter' },
              { value: 'grower', label: 'میانی / رشد (Grower)', icon: 'fed_stage_grower' },
              { value: 'finisher', label: 'پایانی (Finisher)', icon: 'fed_stage_finisher' },
              { value: 'layer', label: 'تخم‌گذار (Layer)', icon: 'egg' },
              { value: 'breeder', label: 'مادر (Breeder)', icon: 'adult_bird' },
              { value: 'raw_material', label: 'ماده خام جیره', icon: 'corn' },
              { value: 'supplement', label: 'مکمل و پرمیکس', icon: 'premix' },
            ]}
            onChange={(v) => update({ feedType: v })}
          />
        </Field>
        <Field label="برند">
          <Input value={form.brand || ''} onChange={(e) => update({ brand: e.target.value })} placeholder="برند" />
        </Field>
      </Grid2>
      <Grid2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 0, minWidth: 0 }}>
          <Field label="درصد پروتئین">
            <NumField value={form.protein || ''} onChange={(e) => update({ protein: e.target.value })} unit="٪" min={0} max={100} />
          </Field>
          <FieldHint fieldPath="feed.protein" value={form.protein} />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 0, minWidth: 0 }}>
          <Field label="انرژی (Kcal)">
            <NumField value={form.energy || ''} onChange={(e) => update({ energy: e.target.value })} unit="Kcal" min={0} />
          </Field>
          <FieldHint fieldPath="feed.energy" value={form.energy} />
        </div>
      </Grid2>
      <Grid2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 0, minWidth: 0 }}>
          <Field label="چربی">
            <NumField value={form.fat || ''} onChange={(e) => update({ fat: e.target.value })} unit="٪" min={0} />
          </Field>
          <FieldHint fieldPath="feed.fat" value={form.fat} />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 0, minWidth: 0 }}>
          <Field label="فیبر">
            <NumField value={form.fiber || ''} onChange={(e) => update({ fiber: e.target.value })} unit="٪" min={0} />
          </Field>
          <FieldHint fieldPath="feed.fiber" value={form.fiber} />
        </div>
      </Grid2>
      <Grid2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 0, minWidth: 0 }}>
          <Field label={t('calcium')}>
            <NumField value={form.calcium || ''} onChange={(e) => update({ calcium: e.target.value })} unit="٪" min={0} />
          </Field>
          <FieldHint fieldPath="feed.calcium" value={form.calcium} />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 0, minWidth: 0 }}>
          <Field label={t('nutrient_phosphorus')}>
            <NumField value={form.phosphorus || ''} onChange={(e) => update({ phosphorus: e.target.value })} unit="٪" min={0} />
          </Field>
          <FieldHint fieldPath="feed.phosphorus" value={form.phosphorus} />
        </div>
      </Grid2>
      <Grid2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 0, minWidth: 0 }}>
          <Field label={t('nutrient_methionine')}>
            <NumField value={form.methionine || ''} onChange={(e) => update({ methionine: e.target.value })} unit="٪" min={0} />
          </Field>
          <FieldHint fieldPath="feed.methionine" value={form.methionine} />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 0, minWidth: 0 }}>
          <Field label={t('nutrient_lysine')}>
            <NumField value={form.lysine || ''} onChange={(e) => update({ lysine: e.target.value })} unit="٪" min={0} />
          </Field>
          <FieldHint fieldPath="feed.lysine" value={form.lysine} />
        </div>
      </Grid2>
    </>
  );
}

export function EquipmentInfoFields({ form, update, halls, moduleId = 'whs' }: BaseProps & { halls: Array<{ id: string | number; name: string }> }) {
  return (
    <>
      <SectionTitle>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <OptionIcon icon="equipment" size={UI_TOKENS.icon.sectionHeader} moduleId={moduleId} /> اطلاعات تجهیزات
        </span>
      </SectionTitle>
      <Grid2>
        <Field label={t('flock_purchase_date')}>
          <DatePicker value={form.purchaseDate} onChange={(v) => update({ purchaseDate: v })} />
        </Field>
        <Field label="گارانتی تا">
          <DatePicker value={form.warrantyUntil} onChange={(v) => update({ warrantyUntil: v })} />
        </Field>
      </Grid2>
      <Grid2>
        <Field label="سالن استقرار">
          <SmartSelect
            value={form.hallId}
            placeholder="— بدون سالن —"
            modalTitle="انتخاب سالن استقرار"
            options={halls.map((h) => ({ value: String(h.id), label: String(h.name), icon: 'hall' }))}
            onChange={(val: string) => update({ hallId: val })}
          />
        </Field>
        <Field label={t('label_status')}>
          <SmartSelect
            value={form.equipmentStatus}
            modalTitle="وضعیت تجهیز"
            options={[
              { value: 'active', label: t('status_active'), icon: 'equip_healthy' },
              { value: 'repair', label: 'در تعمیر', icon: 'equip_repairing' },
              { value: 'scrapped', label: 'اسقاط', icon: 'equip_broken' },
            ]}
            onChange={(v) => update({ equipmentStatus: v })}
          />
        </Field>
      </Grid2>
      <Field label="قیمت خرید (کل)">
        <MoneyField placeholder="۰" value={form.purchasePrice} onChange={(e) => update({ purchasePrice: e.target.value })} />
      </Field>
    </>
  );
}
