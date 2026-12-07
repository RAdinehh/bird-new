import { t } from '../../../shr/domain/dictionary';
/**
 * ItemsFormModal — فرم افزودن/ویرایش قلم انبار (فاز D)
 * - ردیف ۱ (۲ ستونه هم‌معنا): دسته + زیردسته
 * - ردیف ۲ (تمام‌عرض): نام قلم با placeholder پویا متناسب با دسته و زیردسته
 * - ردیف ۳ (۲ ستونه هم‌معنا): واحد پایه + آیکون قلم (با پشتیبانی از قفل ایمن در ویرایش اقلام دارای گردش)
 * - ردیف ۴ (تمام‌عرض): SubUnitEditor مشترک
 * - ردیف ۵ (۲ ستونه هم‌معنا): موجودی اولیه/فعلی + حداقل موجودی (با راهنمای ?)
 * - ردیف ۶ (۲ ستونه هم‌معنا): قیمت هر واحد پایه (با راهنمای ?) + تأمین‌کننده + نوار زنده ارزش کل
 * - بدون hint ایستا زیر کادرها؛ توضیحات تخصصی از طریق علامت سؤال مشترک (HELP.whs.item.*)
 */
import { useFormat } from '../../../shr/units/useFormat';
import { toEn } from '../../../shr/utils/fa';
import {
  Btn, BtnRow, ErrorBox, Field, Grid2, Input, Modal,
  MoneyField, NumField, SectionTitle, Textarea,
} from '../../../shr/components/ui';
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
  getDynamicPlaceholder,
  type ItemUnit,
  type ItemCategory,
} from '../store';
import HerbalForm from '../../../shr/components/HerbalForm';
import {
  MedicineUsageFields,
  FeedNutritionFields,
  EquipmentInfoFields,
} from '../../../shr/components/ItemCategoryFields';
import SubUnitEditor from '../../../shr/components/SubUnitEditor';
import { getItemIconOptions } from '../iconCatalog';
import { OptionIcon } from '../../../shr/components/OptionIcon';
import { UI_TOKENS } from '../../../shr/ui/uiTokens';
import { HELP } from '../../../shr/help/helpTexts';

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
    hasMovementsForEdit = false,
    save,
  } = props;

  const isEditingWithHistory = Boolean(form.id) && hasMovementsForEdit;
  const spec = getCategorySpec((form.category || 'consumable') as ItemCategory);
  const extras = (CATEGORY_DEFAULTS as any)[form.category];
  const isMedicine = form.category === 'medicine' || form.category === 'vaccine';
  const unitLabel = (UNIT_LABEL as any)[form.unit] || t('unit_pcs');
  const dynamicNamePlaceholder = getDynamicPlaceholder(
    (form.category || 'consumable') as ItemCategory,
    form.subCategory
  );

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

  // محاسبه زنده ارزش کل موجودی اولیه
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
      {/* ─── ردیف ۱ (۲ ستونه هم‌معنا): دسته + زیردسته ─── */}
      <Grid2>
        <Field
          label={t('label_category')}
          required
          locked={isEditingWithHistory}
          help={isEditingWithHistory ? HELP.whs.item.categoryLocked : undefined}
          error={showError?.('category')}
          onTouch={() => markTouched?.('category')}
        >
          <SmartSelect
            value={form.category}
            disabled={isEditingWithHistory}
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
              if (isEditingWithHistory) return;
              const newCat = v as ItemCategory;
              const nextSpec = getCategorySpec(newCat);
              const def = CATEGORY_DEFAULTS[newCat];
              const firstSub = nextSpec.subcategories[0];
              setForm((f: any) => {
                const manual = f._manual || {};
                const nextSub = manual.subCategory ? f.subCategory : (firstSub?.id || '');
                const subSpec = nextSpec.subcategories.find((s) => s.id === nextSub);
                return {
                  ...f,
                  category: newCat,
                  subCategory: nextSub,
                  unit: manual.unit ? f.unit : (subSpec?.defaultUnit || nextSpec.defaultUnit),
                  storage: manual.storage ? f.storage : (subSpec?.storageDefault || nextSpec.storageDefault),
                  icon: (manual.icon || f.iconManual)
                    ? f.icon
                    : getWhsItemIcon(f.name, newCat, nextSpec.icon),
                  expireDate: def.needsExpiry ? f.expireDate : '',
                  withdrawalDays: def.needsWithdrawal ? f.withdrawalDays : '',
                };
              });
            }}
          />
        </Field>

        <Field label="زیردسته" error={showError?.('subCategory')} onTouch={() => markTouched?.('subCategory')}>
          <SmartSelect
            value={form.subCategory || ''}
            modalTitle="انتخاب زیردسته"
            placeholder="انتخاب زیردسته"
            options={spec.subcategories.map((s) => ({
              value: s.id,
              label: s.label,
              icon: spec.icon,
            }))}
            onChange={(v) => {
              const subId = String(v || '');
              const subSpec = spec.subcategories.find((s) => s.id === subId);
              setForm((f: any) => {
                const manual = f._manual || {};
                return {
                  ...f,
                  subCategory: subId,
                  _manual: { ...manual, subCategory: true },
                  unit: !manual.unit && subSpec?.defaultUnit ? subSpec.defaultUnit : f.unit,
                  storage: !manual.storage && subSpec?.storageDefault ? subSpec.storageDefault : f.storage,
                };
              });
            }}
          />
        </Field>
      </Grid2>

      {/* ─── ردیف ۲ (تمام‌عرض): نام قلم با placeholder پویا ─── */}
      <Field label="نام قلم" required error={showError?.('name')} onTouch={() => markTouched?.('name')}>
        <Input
          placeholder={dynamicNamePlaceholder}
          value={form.name}
          onChange={(e) => {
            const nextName = e.target.value;
            setForm((f: any) => {
              const manual = f._manual || {};
              return {
                ...f,
                name: nextName,
                _manual: { ...manual, name: true },
                icon: (manual.icon || f.iconManual)
                  ? f.icon
                  : getWhsItemIcon(nextName, f.category, spec.icon),
              };
            });
          }}
        />
      </Field>

      {/* ─── ردیف ۳ (۲ ستونه هم‌معنا): واحد پایه + آیکون قلم ─── */}
      <Grid2>
        <Field
          label={t('label_unit')}
          required
          locked={isEditingWithHistory}
          help={isEditingWithHistory ? HELP.whs.item.categoryLocked : undefined}
          error={showError?.('unit')}
          onTouch={() => markTouched?.('unit')}
        >
          <SmartSelect
            value={form.unit}
            disabled={isEditingWithHistory}
            modalTitle="واحد اندازه‌گیری"
            options={unitOptions}
            onChange={(v) => {
              if (isEditingWithHistory) return;
              setForm((f: any) => ({
                ...f,
                unit: v as ItemUnit,
                _manual: { ...(f._manual || {}), unit: true },
              }));
            }}
          />
        </Field>

        <Field label="آیکون قلم" help={HELP.whs.item.icon}>
          <SmartSelect
            value={form.icon || getWhsItemIcon(form.name, form.category, spec.icon)}
            modalTitle="انتخاب آیکون قلم"
            onChange={(v) =>
              setForm((f: any) => ({
                ...f,
                icon: v,
                iconManual: true,
                _manual: { ...(f._manual || {}), icon: true },
              }))
            }
            options={getItemIconOptions(form.category)}
          />
        </Field>
      </Grid2>

      {/* ─── ردیف ۴ (تمام‌عرض): واحدهای فرعی مشترک ─── */}
      <SubUnitEditor
        subUnits={form.subUnits || []}
        onChange={(next) => setForm({ ...form, subUnits: next })}
        unitLabel={unitLabel}
        presets={spec.suggestedSubUnits}
      />

      {/* ─── ردیف ۵ (۲ ستونه هم‌معنا): موجودی + حداقل موجودی ─── */}
      {!form.id || !hasMovementsForEdit ? (
        <Grid2>
          <Field
            label="موجودی اولیه"
            help={HELP.whs.item.initialStock}
            error={showError?.('currentStock')}
            onTouch={() => markTouched?.('currentStock')}
          >
            <NumField
              placeholder="۰"
              value={form.initialStock}
              onChange={(e) => setForm({ ...form, initialStock: e.target.value })}
              unit={unitLabel}
              min={0}
            />
          </Field>
          <Field
            label="حداقل موجودی"
            help={HELP.whs.item.minStock}
            error={showError?.('minStock')}
            onTouch={() => markTouched?.('minStock')}
          >
            <NumField
              placeholder="۰"
              unit={unitLabel}
              value={form.minStock}
              onChange={(e) => setForm({ ...form, minStock: e.target.value })}
              min={0}
            />
          </Field>
        </Grid2>
      ) : (
        <Grid2>
          <Field label="موجودی فعلی" help={HELP.whs.item.initialStock}>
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
          <Field
            label="حداقل موجودی"
            help={HELP.whs.item.minStock}
            error={showError?.('minStock')}
            onTouch={() => markTouched?.('minStock')}
          >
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

      {/* ─── ردیف ۶ (۲ ستونه هم‌معنا): قیمت هر واحد پایه + تأمین‌کننده ─── */}
      <Grid2>
        {(!form.id || !hasMovementsForEdit) && (
          <Field
            label={`قیمت هر ${unitLabel}`}
            help={HELP.whs.item.initialPrice}
            error={showError?.('lastPrice')}
            onTouch={() => markTouched?.('lastPrice')}
          >
            <MoneyField
              placeholder="۰"
              value={form.initialPrice}
              onChange={(e) => setForm({ ...form, initialPrice: e.target.value })}
            />
          </Field>
        )}
        <Field label="تأمین‌کننده" help={HELP.whs.item.supplier}>
          <SmartSelect
            value={form.supplierId}
            onChange={(v) => setForm((f: any) => ({ ...f, supplierId: v }))}
            options={suppliers.map((c) => ({
              value: c.id,
              label: c.name,
              subtitle: (s => s.phone || undefined)(c),
              icon: 'contact_user',
            }))}
            placeholder="انتخاب فروشنده"
            modalTitle="انتخاب فروشنده"
          />
        </Field>
      </Grid2>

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

      {/* ─── بخش تخصصی پویا بر اساس دسته ─── */}
      {!!extras && (
        <>
          {extras.title && <SectionTitle>{extras.title}</SectionTitle>}
          {extras.needsExpiry && initStockNum > 0 && (
            <Grid2>
              <Field label="تاریخ انقضا" error={showError?.('expireDate')} onTouch={() => markTouched?.('expireDate')}>
                <DatePicker value={form.expireDate} onChange={(v) => setForm({ ...form, expireDate: v })} />
              </Field>
            </Grid2>
          )}
          {(extras.needsWithdrawal || extras.needsStorage) && (
            <Grid2>
              {extras.needsWithdrawal && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 0, minWidth: 0 }}>
                  <Field
                    label="دوره منع مصرف"
                    help={HELP.whs.item.withdrawalDays}
                    error={showError?.('withdrawalDays')}
                    onTouch={() => markTouched?.('withdrawalDays')}
                  >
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
                <Field label="نگهداری" help={HELP.whs.item.storage} error={showError?.('storage')} onTouch={() => markTouched?.('storage')}>
                  <SmartSelect
                    value={form.storage}
                    modalTitle="شرایط نگهداری"
                    options={[
                      { value: 'room', label: 'دمای اتاق', icon: 'climate' },
                      { value: 'fridge', label: 'یخچال (۲-۸°)', icon: 'cooling_snow' },
                      { value: 'freezer', label: 'فریزر', icon: 'cooling' },
                    ]}
                    onChange={(v) =>
                      setForm((f: any) => ({
                        ...f,
                        storage: v,
                        _manual: { ...(f._manual || {}), storage: true },
                      }))
                    }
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

      <Field label={t('label_notes')} error={showError?.('notes')} onTouch={() => markTouched?.('notes')}>
        <Textarea placeholder="مثلاً یادداشت یا توضیح تکمیلی" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
      </Field>

      {err && <ErrorBox>{err}</ErrorBox>}
    </Modal>
  );
}
