import { t } from '../../../shr/domain/dictionary';
import { OptionIcon } from '../../../shr/components/OptionIcon';
/**
 * ItemsFormModal — فرم افزودن/ویرایش قلم انبار
 */
import { useFormat } from '../../../shr/units/useFormat';

import { toEn } from '../../../shr/utils/fa';
import { Btn, BtnRow, ErrorBox, Field, Grid2, Grid3, Input, Modal, MoneyField, NumField, SectionTitle, Select, Textarea } from '../../../shr/components/ui';
import DatePicker from '../../../shr/components/DatePicker';
import SmartSelect from '../../../shr/components/SmartSelect';
import { toFa } from '../../../shr/utils/fa';
import { FieldHint } from '../../../shr/intelligence';
import { getWhsItemIcon } from '../helpers';
import { CATEGORY_DEFAULTS, UNIT_LABEL, CATEGORY_ICON, CATEGORY_LABEL, type ItemUnit, type ItemCategory } from '../store';
import HerbalForm from '../../../shr/components/HerbalForm';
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

export default function ItemsFormModal(props: ItemsFormModalProps) {
  const fmt = useFormat();
  const { open, setOpen, form, setForm, vErrors, showError, markTouched, err, suppliers, halls, currentStockForEdit, hasMovementsForEdit = true, onOpenAdjust, save } = props;
  const extras = (CATEGORY_DEFAULTS as any)[form.category];
  const isMedicine = form.category === 'medicine' || form.category === 'vaccine';

  return (
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={form.id ? 'ویرایش قلم' : 'افزودن قلم'}
        footer={<BtnRow><Btn variant="primary" onClick={save}>{t('action_save')}</Btn><Btn onClick={() => setOpen(false)}>{t('action_cancel')}</Btn></BtnRow>}
      >
        <Grid2>
          <Field label="نام قلم" required error={showError?.('name')} onTouch={() => markTouched?.('name')}>
            <Input placeholder={t('label_name')} value={form.name} onChange={e => { const nextName = e.target.value; setForm((f: any) => ({ ...f, name: nextName, icon: f.iconManual ? f.icon : getWhsItemIcon(nextName, f.category, (CATEGORY_ICON as any)[f.category]) })); }} />
          </Field>
          <Field label="تأمین‌کننده" hint="فقط فروشنده‌ها">
            <SmartSelect
              value={form.supplierId}
              onChange={v => setForm((f: any) => ({ ...f, supplierId: v }))}
              options={suppliers.map(c => ({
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


        <Field label="آیکون کالا" hint="ثابت می‌ماند و با تغییر نام حذف نمی‌شود">
          <SmartSelect
            value={form.icon || getWhsItemIcon(form.name, form.category, (CATEGORY_ICON as any)[form.category])}
            modalTitle="انتخاب آیکون کالا"
            onChange={v => setForm((f: any) => ({ ...f, icon: v, iconManual: true }))}
            options={[
              { value: 'corn', label: 'ذرت', icon: 'corn', group: t('feed') },
              { value: 'wheat', label: 'گندم', icon: 'wheat', group: t('feed') },
              { value: 'barley', label: 'جو', icon: 'barley', group: t('feed') },
              { value: 'bran', label: 'سبوس گندم', icon: 'bran', group: t('feed') },
              { value: 'soybean_meal', label: 'کنجاله سویا', icon: 'soybean_meal', group: t('feed') },
              { value: 'canola_meal', label: 'کنجاله کلزا / کانولا', icon: 'canola_meal', group: t('feed') },
              { value: 'sunflower_meal', label: 'کنجاله آفتابگردان', icon: 'sunflower_meal', group: t('feed') },
              { value: 'sesame_meal', label: 'کنجاله کنجد', icon: 'sesame_meal', group: t('feed') },
              { value: 'fish_meal', label: 'پودر ماهی', icon: 'fish_meal', group: t('feed') },
              { value: 'alfalfa', label: 'یونجه خشک', icon: 'alfalfa', group: t('feed') },
              { value: 'oil', label: 'روغن', icon: 'oil', group: t('feed') },
              { value: 'feed', label: 'خوراک آماده / کنسانتره', icon: 'feed', group: t('feed') },
    { value: 'corn_cob_gold', label: 'ذرت دانه‌ای / بلال', icon: 'corn_cob_gold', group: t('feed') },
    { value: 'grain_sheaf_gold', label: 'غلات / خوشه گندم', icon: 'grain_sheaf_gold', group: t('feed') },
    { value: 'sack_grain_scoop', label: 'کیسه دان باز', icon: 'sack_grain_scoop', group: t('feed') },
    { value: 'sack_sealed_tag', label: 'کیسه پلمپ‌شده', icon: 'sack_sealed_tag', group: t('feed') },
    { value: 'pallet_sacks', label: 'پالت کیسه انبار', icon: 'pallet_sacks', group: t('feed') },
    { value: 'wheelbarrow_farm', label: 'فرغون / حمل مزرعه', icon: 'wheelbarrow_farm', group: t('label_other') },
    { value: 'delivery_truck_green', label: 'حمل و تحویل بار', icon: 'delivery_truck_green', group: t('label_other') },
              { value: 'premix', label: 'پرمیکس / ویتامین', icon: 'premix', group: 'مکمل و مواد معدنی' },
              { value: 'amino_acid', label: 'اسید آمینه (لیزین / متیونین)', icon: 'amino_acid', group: 'مکمل و مواد معدنی' },
              { value: 'calcium_powder', label: 'کلسیم / دی‌کلسیم فسفات', icon: 'calcium_powder', group: 'مکمل و مواد معدنی' },
              { value: 'oyster_shell', label: 'پودر صدف', icon: 'oyster_shell', group: 'مکمل و مواد معدنی' },
              { value: 'calcium_bicarbonate', label: 'جوش شیرین / بی‌کربنات', icon: 'calcium_bicarbonate', group: 'مکمل و مواد معدنی' },
              { value: 'rock_salt', label: 'سنگ نمک', icon: 'rock_salt', group: 'مکمل و مواد معدنی' },
              { value: 'salt', label: 'نمک طعام', icon: 'salt', group: 'مکمل و مواد معدنی' },
              { value: 'meds', label: 'دارو', icon: 'meds', group: 'بهداشت و درمان' },
              { value: 'vet_injection', label: 'واکسن / تزریقی', icon: 'syringe_vaccine', group: 'بهداشت و درمان' },
    { value: 'syringe_blue', label: 'سرنگ تزریق', icon: 'syringe_blue', group: 'بهداشت و درمان' },
    { value: 'syringe_dose', label: 'دوز تزریقی', icon: 'syringe_dose', group: 'بهداشت و درمان' },
    { value: 'syringe_vial_combo', label: 'واکسن و ویال', icon: 'syringe_vial_combo', group: 'بهداشت و درمان' },
    { value: 'vial_ampoule', label: 'ویال / آمپول', icon: 'vial_ampoule', group: 'بهداشت و درمان' },
    { value: 'pill_blister', label: 'قرص / بلیستر', icon: 'pill_blister', group: 'بهداشت و درمان' },
    { value: 'medicine_bottle_green', label: 'شیشه دارو', icon: 'medicine_bottle_green', group: 'بهداشت و درمان' },
    { value: 'syrup_dropper', label: 'قطره / شربت خوراکی', icon: 'syrup_dropper', group: 'بهداشت و درمان' },
    { value: 'first_aid_kit', label: 'جعبه کمک‌های اولیه', icon: 'first_aid_kit', group: 'بهداشت و درمان' },
    { value: 'biohazard_disinfect', label: 'ضدعفونی‌کننده / امنیت زیستی', icon: 'biohazard_disinfect', group: 'بهداشت و درمان' },
    { value: 'lab_test_tubes', label: 'کیت آزمایشگاهی', icon: 'lab_test_tubes', group: 'بهداشت و درمان' },
              { value: 'herbal', label: 'گیاه دارویی', icon: 'herbal', group: 'بهداشت و درمان' },
              { value: 'equipment', label: t('equipment'), icon: 'equipment', group: t('label_other') },
              { value: 'consumable', label: 'مصرفی / عمومی', icon: 'consumable', group: t('label_other') },
              { value: 'egg', label: 'تخم مرغ / نطفه‌دار', icon: 'egg', group: t('label_other') },
              { value: 'manure', label: t('manure'), icon: 'manure', group: t('label_other') },
            ]}
          />
        </Field>

        <Grid2>
          <Field label={t('label_category')} required error={showError?.('category')} onTouch={() => markTouched?.('category')}>
            <SmartSelect
              value={form.category}
              modalTitle="دسته بندی کالا"
              options={(Object.keys(CATEGORY_LABEL) as ItemCategory[]).map(c => {
                const catIcons: Record<string, string> = {
                  egg: 'egg', feed: 'feed', medicine: 'meds', vaccine: 'vet_injection',
                  herbal: 'herbal', equipment: 'equipment', consumable: 'consumable',
                  manure: 'manure', broken: 'broken_egg'
                };
                return { value: c, label: CATEGORY_LABEL[c], icon: catIcons[c] || (CATEGORY_ICON as any)[c] || 'inventory' };
              })}
              onChange={v => {
                const newCat = v as ItemCategory;
                const def = CATEGORY_DEFAULTS[newCat];
                setForm((f: any) => ({
                  ...f,
                  category: newCat,
                  unit: def.unit,
                  storage: def.storage,
                  expireDate: def.needsExpiry ? f.expireDate : '',
                  withdrawalDays: def.needsWithdrawal ? f.withdrawalDays : '',
                }));
              }}
            />
          </Field>
          <Field label={t('label_unit')} error={showError?.('unit')} onTouch={() => markTouched?.('unit')}>
            <SmartSelect
              value={form.unit}
              modalTitle="واحد اندازه‌گیری"
              options={(Object.keys(UNIT_LABEL) as ItemUnit[]).filter(u => u !== 'L').map(u => {
                const unitIcons: Record<string, string> = {
                  kg: 'kg', g: 'unit_g', ton: 'unit_ton', l: 'liquid', ml: 'unit_ml',
                  pcs: 'pcs', pack: 'pack', bag: 'sack_sealed_tag', vial: 'vial', dose: 'dose'
                };
                return { value: u, label: UNIT_LABEL[u], icon: unitIcons[u] || 'scale' };
              })}
              onChange={v => setForm({ ...form, unit: v as ItemUnit })}
            />
          </Field>
        </Grid2>

        <Field label="واحدهای فرعی" hint="تعریف واحد فرعی و ضریب تبدیل به واحد پایه">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {(form.subUnits || []).map((su: any, idx: number) => (
              <div key={idx} style={{ display: 'flex', flexDirection: 'column', gap: 6, paddingBottom: 8, borderBottom: '1px dashed var(--border)' }}>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <div style={{ flex: 1 }}>
                    <Input placeholder={t('label_name')} value={su.name} onChange={e => {
                      const newSubs = (form.subUnits || []).map((s: any, i: number) => i === idx ? { ...s, name: e.target.value } : s);
                      setForm({ ...form, subUnits: newSubs });
                    }} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <NumField placeholder="معادل" value={String(su.factor || '')} onChange={e => {
                      const newSubs = (form.subUnits || []).map((s: any, i: number) => i === idx ? { ...s, factor: parseFloat(toEn(e.target.value)) || 0 } : s);
                      setForm({ ...form, subUnits: newSubs });
                    }} unit={(UNIT_LABEL as any)[form.unit]} min={0} />
                  </div>
                  <Btn variant="danger-outline" onClick={() => {
                    const newSubs = (form.subUnits || []).filter((_: any, i: number) => i !== idx);
                    setForm({ ...form, subUnits: newSubs });
                  }}>×</Btn>
                </div>
                {/* کادر هوشمند پیش‌نمایش */}
                <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--accent)', fontWeight: 600 }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><OptionIcon icon="alert_info" size={UI_TOKENS.icon.inlineHint} moduleId="whs" /> ۱ {su.name || 'واحد فرعی'} = {su.factor || '؟'} {(UNIT_LABEL as any)[form.unit] || ''}</span>
                </div>
              </div>
            ))}
            <Btn onClick={() => setForm({ ...form, subUnits: [...(form.subUnits || []), { name: '', factor: 0 }] })}>
              + افزودن واحد فرعی
            </Btn>
          </div>
        </Field>

        {!form.id || !hasMovementsForEdit ? (
          <>
            <Grid2>
              <Field label="موجودی اولیه" hint="فقط هنگام ایجاد" error={showError?.('currentStock')} onTouch={() => markTouched?.('currentStock')}>
                <NumField placeholder="۰" value={form.initialStock} onChange={e => setForm({ ...form, initialStock: e.target.value })} unit={(UNIT_LABEL as any)[form.unit]} min={0} />
              </Field>
              <Field label="حداقل موجودی" hint="هشدار کمبود" error={showError?.('minStock')} onTouch={() => markTouched?.('minStock')}>
                <NumField placeholder="۰" unit={(UNIT_LABEL as any)[form.unit] || t('unit_pcs')} value={form.minStock} onChange={e => setForm({ ...form, minStock: e.target.value })} min={0} />
              </Field>
            </Grid2>
            <Field label="قیمت اولیه" hint="اختیاری — برای محاسبه قیمت میانگین" error={showError?.('lastPrice')} onTouch={() => markTouched?.('lastPrice')}>
              <MoneyField placeholder="۰" value={form.initialPrice} onChange={e => setForm({ ...form, initialPrice: e.target.value })} />
            </Field>
          </>
        ) : (
          <Grid2>
            <Field label="موجودی فعلی" hint="از طریق اصلاح موجودی یا ورود/خروج تغییر می‌یابد">
              <div style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                padding: '8px 12px', background: 'var(--input-bg)',
                border: '1px dashed var(--border)', borderRadius: 'var(--r-sm)',
                fontFamily: 'inherit', fontSize: 'var(--fs-base)',
                color: 'var(--text)', fontWeight: 700, minHeight: 38,
              }}>
                <span>{fmt.num(currentStockForEdit)}</span>
                <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--muted)', fontWeight: 500 }}>
                  {(UNIT_LABEL as any)[form.unit] || t('unit_pcs')}
                </span>
              </div>
            </Field>
            <Field label="حداقل موجودی" hint="هشدار کمبود" error={showError?.('minStock')} onTouch={() => markTouched?.('minStock')}>
              <NumField placeholder="۰" unit={(UNIT_LABEL as any)[form.unit] || t('unit_pcs')} value={form.minStock} onChange={e => setForm({ ...form, minStock: e.target.value })} min={0} />
            </Field>
          </Grid2>
        )}

        {!!extras && (
          <>
            <SectionTitle>{extras.title}</SectionTitle>
            {extras.needsExpiry && (
              <Grid2>
                <Field label="تاریخ انقضا" error={showError?.('expireDate')} onTouch={() => markTouched?.('expireDate')}>
                  <DatePicker value={form.expireDate} onChange={v => setForm({ ...form, expireDate: v })}  autoToday />
                </Field>
              </Grid2>
            )}
            {(extras.needsWithdrawal || extras.needsStorage) && (
              <Grid2>
                {extras.needsWithdrawal && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 0, minWidth: 0 }}>
                    <Field label="دوره منع مصرف" error={showError?.('withdrawalDays')} onTouch={() => markTouched?.('withdrawalDays')}>
                    <NumField placeholder="۰" value={form.withdrawalDays} onChange={e => setForm({ ...form, withdrawalDays: e.target.value })} unit={t('unit_day')} min={0} />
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
                      onChange={v => setForm({ ...form, storage: v })}
                    />
                  </Field>
                )}
              </Grid2>
            )}
            {isMedicine && (
            <MedicineUsageFields form={form} update={(patch) => setForm({ ...form, ...patch })} showError={showError} markTouched={markTouched} />
          )}
          </>
        )}

        {form.category === 'herbal' && (
        <div style={{ marginTop: 12, marginBottom: 12 }}>
          <SectionTitle><span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><OptionIcon icon="herbal" size={UI_TOKENS.icon.sectionHeader} moduleId="whs" /> اطلاعات گیاهی (طب سنتی)</span></SectionTitle>
          <HerbalForm item={form} updateItem={(patch: any) => setForm({ ...form, ...patch })} />
        </div>
      )}

      {form.category === 'feed' && (
          <FeedNutritionFields form={form} update={(patch) => setForm({ ...form, ...patch })} />
        )}

        {form.category === 'equipment' && (
          <EquipmentInfoFields form={form} update={(patch) => setForm({ ...form, ...patch })} halls={halls} />
        )}

        <Field label={t('label_notes')} error={showError?.('notes')} onTouch={() => markTouched?.('notes')}>
            <Textarea placeholder={t('label_description')} value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} />
          </Field>

        {err && <ErrorBox>{err}</ErrorBox>}
      </Modal>
  );
}
