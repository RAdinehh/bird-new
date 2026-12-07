import { t } from '../../../shr/domain/dictionary';
import { OptionIcon } from '../../../shr/components/OptionIcon';
/**
 * ItemsFormModal — فرم افزودن/ویرایش قلم انبار
 * فاز ۳: سلسله‌مراتب منطقی (دسته ← واحد ← نام ← واحدهای فرعی ← موجودی/قیمت ← فیلدهای تخصصی)
 * با اتصال مستقیم به CATEGORY_SPEC (SSOT)
 */
import { useFormat } from '../../../shr/units/useFormat';
import { toEn } from '../../../shr/utils/fa';
import { Btn, BtnRow, ErrorBox, Field, Grid2, Input, Modal, MoneyField, NumField, SectionTitle, Textarea } from '../../../shr/components/ui';
import DatePicker from '../../../shr/components/DatePicker';
import SmartSelect from '../../../shr/components/SmartSelect';
import { FieldHint } from '../../../shr/intelligence';
import { getWhsItemIcon } from '../helpers';
import {
  CATEGORY_DEFAULTS,
  UNIT_LABEL,
  CATEGORY_ICON,
  CATEGORY_LABEL,
  getCategorySpec,
  type ItemUnit,
  type ItemCategory,
} from '../store';
import HerbalForm from '../../../shr/components/HerbalForm';
import SubUnitEditor from '../../../shr/components/SubUnitEditor';
import { getItemIconOptions } from '../iconCatalog';
import { MedicineUsageFields, FeedNutritionFields, EquipmentInfoFields } from '../../../shr/components/ItemCategoryFields';
import { UI_TOKENS } from '../../../shr/ui/uiTokens';

export interface ItemsFormModalProps {
  open: boolean;
  setOpen: (v: boolean) => void;
  form: any;
  setForm: any;
  vErrors: Record<string, string>;
  showError?: (field: string) => string | undefined;
  markTouched?: (field: string) => void;
  err: string;
  suppliers: any[];
  halls: any[];
  currentStockForEdit: number;
  hasMovementsForEdit?: boolean;
  onOpenAdjust?: () => void;
  save: () => void;
}

const unitIcons: Record<string, string> = {
  kg: 'kg',
  g: 'unit_g',
  ton: 'unit_ton',
  l: 'liquid',
  ml: 'unit_ml',
  pcs: 'pcs',
  pack: 'pack',
  bag: 'sack_sealed_tag',
  vial: 'vial',
  dose: 'dose',
};

export default function ItemsFormModal(props: ItemsFormModalProps) {
  const fmt = useFormat();
  const {
    open,
    setOpen,
    form,
    setForm,
    showError,
    markTouched,
    err,
    suppliers,
    halls,
    currentStockForEdit,
    hasMovementsForEdit = true,
    save,
  } = props;

  const spec = getCategorySpec((form.category || 'consumable') as ItemCategory);
  const extras = (CATEGORY_DEFAULTS as any)[form.category];
  const isMedicine = form.category === 'medicine' || form.category === 'vaccine';
  const unitLabel = (UNIT_LABEL as any)[form.unit] || t('unit_pcs');

  // واحدهای مجاز همین دسته (+ واحد فعلی برای سازگاری با داده‌های قدیمی)
  const allowedUnitSet = new Set<ItemUnit>(spec.allowedUnits.filter((u) => u !== 'L'));
  if (form.unit && form.unit !== 'L') {
    allowedUnitSet.add(form.unit as ItemUnit);
  }
  const unitOptions = Array.from(allowedUnitSet).map((u) => ({
    value: u,
    label: UNIT_LABEL[u],
    icon: unitIcons[u] || 'scale',
  }));

  // محاسبه زنده ارزش کل موجودی اولیه برای رفع ابهام قیمت واحد
  const initStockNum = parseFloat(toEn(String(form.initialStock || ''))) || 0;
  const initPriceNum = parseFloat(toEn(String(form.initialPrice || ''))) || 0;
  const initTotalValue = initStockNum > 0 && initPriceNum > 0 ? Math.round(initStockNum * initPriceNum) : 0;

  return (
    <Modal
      open={open}
      onClose={() => setOpen(false)}
      title={form.id ? 'ویرایش قلم' : 'افزودن قلم'}
      footer={
        <BtnRow>
          <Btn variant="primary" onClick={save}>{t('action_save')}</Btn>
          <Btn onClick={() => setOpen(false)}>{t('action_cancel')}</Btn>
        </BtnRow>
      }
    >
      {/* ─── گروه ۱: طبقه‌بندی و واحد پایه (شروع آبشار) ─── */}
      <Grid2>
        <Field label={t('label_category')} required error={showError?.('category')} onTouch={() => markTouched?.('category')}>
          <SmartSelect
            value={form.category}
            modalTitle="دسته بندی قلم"
            options={(Object.keys(CATEGORY_LABEL) as ItemCategory[]).map((c) => {
              const cSpec = getCategorySpec(c);
              return {
                value: c,
                label: CATEGORY_LABEL[c],
                icon: cSpec.icon || (CATEGORY_ICON as any)[c] || 'inventory',
              };
            })}
            onChange={(v) => {
              const newCat = v as ItemCategory;
              const nextSpec = getCategorySpec(newCat);
              const def = CATEGORY_DEFAULTS[newCat];
              setForm((f: any) => ({
                ...f,
                category: newCat,
                unit: nextSpec.defaultUnit,
                storage: nextSpec.storageDefault,
                icon: f.iconManual ? f.icon : getWhsItemIcon(f.name, newCat, nextSpec.icon),
                expireDate: def.needsExpiry ? f.expireDate : '',
                withdrawalDays: def.needsWithdrawal ? f.withdrawalDays : '',
              }));
            }}
          />
        </Field>

        <Field label={t('label_unit')} required error={showError?.('unit')} onTouch={() => markTouched?.('unit')}>
          <SmartSelect
            value={form.unit}
            modalTitle="واحد اندازه‌گیری"
            options={unitOptions}
            onChange={(v) => setForm({ ...form, unit: v as ItemUnit })}
          />
        </Field>
      </Grid2>

      {/* ─── گروه ۲: هویت قلم و تأمین‌کننده ─── */}
      <Grid2>
        <Field label="نام قلم" required error={showError?.('name')} onTouch={() => markTouched?.('name')}>
          <Input
            placeholder={spec.namePlaceholder}
            value={form.name}
            onChange={(e) => {
              const nextName = e.target.value;
              setForm((f: any) => ({
                ...f,
                name: nextName,
                icon: f.iconManual ? f.icon : getWhsItemIcon(nextName, f.category, spec.icon),
              }));
            }}
          />
        </Field>
        <Field label="تأمین‌کننده" hint="فقط فروشنده‌ها">
          <SmartSelect
            value={form.supplierId}
            onChange={(v) => setForm((f: any) => ({ ...f, supplierId: v }))}
            options={suppliers.map((c) => ({
              value: c.id,
              label: c.name,
              subtitle: (s => s.phone || undefined)(c),
              icon: 'contact_user',
            }))}
            placeholder={t('label_select_placeholder')}
            modalTitle="انتخاب فروشنده"
          />
        </Field>
      </Grid2>

      <Field label="آیکون قلم" hint="خودکار از دسته و نام — با انتخاب دستی ثابت می‌ماند">
        <SmartSelect
          value={form.icon || getWhsItemIcon(form.name, form.category, spec.icon)}
          modalTitle="انتخاب آیکون قلم"
          onChange={(v) => setForm((f: any) => ({ ...f, icon: v, iconManual: true }))}
          options={getItemIconOptions(form.category)}
        />
      </Field>

      {/* ─── گروه ۳: واحدهای فرعی (کامپوننت مشترک) ─── */}
      <SubUnitEditor
        subUnits={form.subUnits || []}
        onChange={(next) => setForm({ ...form, subUnits: next })}
        unitLabel={unitLabel}
        presets={spec.suggestedSubUnits}
      />

      {/* ─── گروه ۴: موجودی، آستانه هشدار و قیمت‌گذاری شفاف ─── */}
      {!form.id || !hasMovementsForEdit ? (
        <>
          <Grid2>
            <Field label="موجودی اولیه" hint="فقط هنگام ایجاد" error={showError?.('currentStock')} onTouch={() => markTouched?.('currentStock')}>
              <NumField
                placeholder="۰"
                value={form.initialStock}
                onChange={(e) => setForm({ ...form, initialStock: e.target.value })}
                unit={unitLabel}
                min={0}
              />
            </Field>
            <Field label="حداقل موجودی" hint="هشدار کمبود" error={showError?.('minStock')} onTouch={() => markTouched?.('minStock')}>
              <NumField
                placeholder="۰"
                unit={unitLabel}
                value={form.minStock}
                onChange={(e) => setForm({ ...form, minStock: e.target.value })}
                min={0}
              />
            </Field>
          </Grid2>
          <Field
            label={`قیمت هر ${unitLabel}`}
            hint="اختیاری — پایه محاسبه میانگین موزون"
            error={showError?.('lastPrice')}
            onTouch={() => markTouched?.('lastPrice')}
          >
            <MoneyField placeholder="۰" value={form.initialPrice} onChange={(e) => setForm({ ...form, initialPrice: e.target.value })} />
          </Field>
          {initTotalValue > 0 && (
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: 'var(--pad-tight) var(--pad-normal)',
                background: 'var(--accent-soft)',
                color: 'var(--accent)',
                borderRadius: 'var(--r-sm)',
                fontSize: 'var(--fs-xs)',
                fontWeight: 700,
              }}
            >
              <span>ارزش کل موجودی اولیه:</span>
              <span>{fmt.money(initTotalValue, { withUnit: false })} {t('unit_toman')}</span>
            </div>
          )}
        </>
      ) : (
        <Grid2>
          <Field label="موجودی فعلی" hint="از طریق اصلاح موجودی یا ورود/خروج تغییر می‌یابد">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '8px 12px',
                background: 'var(--input-bg)',
                border: '1px dashed var(--border)',
                borderRadius: 'var(--r-sm)',
                fontFamily: 'inherit',
                fontSize: 'var(--fs-base)',
                color: 'var(--text)',
                fontWeight: 700,
                minHeight: 38,
              }}
            >
              <span>{fmt.num(currentStockForEdit)}</span>
              <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--muted)', fontWeight: 500 }}>{unitLabel}</span>
            </div>
          </Field>
          <Field label="حداقل موجودی" hint="هشدار کمبود" error={showError?.('minStock')} onTouch={() => markTouched?.('minStock')}>
            <NumField
              placeholder="۰"
              unit={unitLabel}
              value={form.minStock}
              onChange={(e) => setForm({ ...form, minStock: e.target.value })}
              min={0}
            />
          </Field>
        </Grid2>
      )}

      {/* ─── گروه ۵: مشخصات تخصصی دسته ─── */}
      {!!extras && (
        <>
          {extras.title && <SectionTitle>{extras.title}</SectionTitle>}
          {extras.needsExpiry && (
            <Grid2>
              <Field label="تاریخ انقضا" error={showError?.('expireDate')} onTouch={() => markTouched?.('expireDate')}>
                <DatePicker value={form.expireDate} onChange={(v) => setForm({ ...form, expireDate: v })} autoToday />
              </Field>
            </Grid2>
          )}
          {(extras.needsWithdrawal || extras.needsStorage) && (
            <Grid2>
              {extras.needsWithdrawal && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 0, minWidth: 0 }}>
                  <Field label="دوره منع مصرف" error={showError?.('withdrawalDays')} onTouch={() => markTouched?.('withdrawalDays')}>
                    <NumField
                      placeholder="۰"
                      value={form.withdrawalDays}
                      onChange={(e) => setForm({ ...form, withdrawalDays: e.target.value })}
                      unit={t('unit_day')}
                      min={0}
                    />
                  </Field>
                  {!showError?.('withdrawalDays') && <FieldHint fieldPath="whs.withdrawalDays" value={form.withdrawalDays} />}
                </div>
              )}
              {extras.needsStorage && (
                <Field label="نگهداری" error={showError?.('storage')} onTouch={() => markTouched?.('storage')}>
                  <SmartSelect
                    value={form.storage}
                    modalTitle="شرایط نگهداری"
                    options={[
                      { value: 'room', label: 'دمای اتاق', icon: 'climate' },
                      { value: 'fridge', label: 'یخچال (۲-۸°)', icon: 'cooling_snow' },
                      { value: 'freezer', label: 'فریزر', icon: 'cooling' },
                    ]}
                    onChange={(v) => setForm({ ...form, storage: v })}
                  />
                </Field>
              )}
            </Grid2>
          )}
          {isMedicine && (
            <MedicineUsageFields
              form={form}
              update={(patch) => setForm({ ...form, ...patch })}
              showError={showError}
              markTouched={markTouched}
            />
          )}
        </>
      )}

      {form.category === 'herbal' && (
        <div style={{ marginTop: 12, marginBottom: 12 }}>
          <SectionTitle>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <OptionIcon icon="herbal" size={UI_TOKENS.icon.sectionHeader} moduleId="whs" /> اطلاعات گیاهی (طب سنتی)
            </span>
          </SectionTitle>
          <HerbalForm item={form} updateItem={(patch: any) => setForm({ ...form, ...patch })} />
        </div>
      )}

      {form.category === 'feed' && <FeedNutritionFields form={form} update={(patch) => setForm({ ...form, ...patch })} />}

      {form.category === 'equipment' && (
        <EquipmentInfoFields form={form} update={(patch) => setForm({ ...form, ...patch })} halls={halls} />
      )}

      {/* ─── گروه ۶: یادداشت‌ها ─── */}
      <Field label={t('label_notes')} error={showError?.('notes')} onTouch={() => markTouched?.('notes')}>
        <Textarea placeholder={t('label_description')} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
      </Field>

      {err && <ErrorBox>{err}</ErrorBox>}
    </Modal>
  );
}
