import { t } from '../../../shr/domain/dictionary';
import { OptionIcon } from '../../../shr/components/OptionIcon';
import { getWhsItemIcon } from '../../whs/helpers';
import { getSmartFeedIcon, type AppIconKey } from '../../../shr/icons/AppIcons';
/**
 * IngredientFormModal — فرم افزودن/ویرایش ماده اولیه
 */
import { Field, Grid2, Input, Modal, MoneyField, NumField, Select, Textarea, ErrorBox, BtnRow, Btn } from '../../../shr/components/ui';
import SmartSelect from '../../../shr/components/SmartSelect';
import { CATEGORY_LABEL, CATEGORY_ICON, type IngredientCategory } from '../store';
import { INGREDIENT_STANDARDS } from '../standards';
import { SectionTitle } from '../helpers';
import type { F } from '../types-ingredients';
import { UI_TOKENS } from '../../../shr/ui/uiTokens';

interface Props {
  open: boolean;
  setOpen: (v: boolean) => void;
  form: F;
  setForm: React.Dispatch<React.SetStateAction<F>>;
  err: string;
  vErrors: Record<string, string>;
  items: any[];
  pickFromLibrary: (key: string) => void;
  save: () => void;
}

export default function IngredientFormModal(props: Props) {
  const { open, setOpen, form, setForm, err, vErrors, items, pickFromLibrary, save } = props;

  return (
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={form.id ? 'ویرایش ماده' : 'افزودن ماده اولیه'}
        footer={<BtnRow><Btn variant="primary" onClick={save} disabled={Object.keys(vErrors).length > 0}>{t('action_save')}</Btn><Btn onClick={() => setOpen(false)}>{t('action_cancel')}</Btn></BtnRow>}
      >
        {!form.id && (
          <Field label="انتخاب از کتابخانه" hint="یکی از مواد پیش‌فرض را انتخاب کنید">
            <SmartSelect
              value={form.standardKey}
              onChange={v => pickFromLibrary(String(v || ""))}
              options={INGREDIENT_STANDARDS.map(st => ({
                value: st.key,
                label: st.name,
                icon: getSmartFeedIcon(st.name, (CATEGORY_ICON[st.category] || 'feed') as AppIconKey),
              }))}
              placeholder="— انتخاب از کتابخانه (اختیاری) —"
              modalTitle="انتخاب از کتابخانه"
            />
          </Field>
        )}

        <Field label="نام ماده" required>
          <Input placeholder={t('label_name')} value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
        </Field>

        <Grid2>
          <Field label={t('label_category')} required>
            <SmartSelect
              value={form.category}
              onChange={v => v && setForm({ ...form, category: v as IngredientCategory })}
              options={(Object.keys(CATEGORY_LABEL) as IngredientCategory[]).map(c => ({
                value: c,
                label: CATEGORY_LABEL[c],
                icon: CATEGORY_ICON[c],
              }))}
              modalTitle="انتخاب دسته"
            />
          </Field>
          <Field label="قیمت دستی" hint="اگر پر شود، بر قیمت انبار اولویت دارد">
            <MoneyField placeholder="۰" value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} />
          </Field>
        </Grid2>

        <SectionTitle><span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><OptionIcon icon="feed" size={UI_TOKENS.icon.sectionHeader} moduleId="fed" /> ترکیبات</span></SectionTitle>
        <Grid2>
          <Field label="پروتئین خام"><NumField value={form.protein} onChange={e => setForm({ ...form, protein: e.target.value })} unit="٪" min={0} /></Field>
          <Field label="انرژی (kcal/kg)"><NumField value={form.energy} onChange={e => setForm({ ...form, energy: e.target.value })} min={0} unit="kcal" /></Field>
        </Grid2>
        <Grid2>
          <Field label="چربی"><NumField value={form.fat} onChange={e => setForm({ ...form, fat: e.target.value })} unit="٪" min={0} /></Field>
          <Field label="فیبر"><NumField value={form.fiber} onChange={e => setForm({ ...form, fiber: e.target.value })} unit="٪" min={0} /></Field>
        </Grid2>
        <Grid2>
          <Field label={t('calcium')}><NumField value={form.calcium} onChange={e => setForm({ ...form, calcium: e.target.value })} unit="٪" min={0} /></Field>
          <Field label={t('nutrient_phosphorus')}><NumField value={form.phosphorus} onChange={e => setForm({ ...form, phosphorus: e.target.value })} unit="٪" min={0} /></Field>
        </Grid2>
        <Grid2>
          <Field label={t('nutrient_methionine')}><NumField value={form.methionine} onChange={e => setForm({ ...form, methionine: e.target.value })} unit="٪" min={0} /></Field>
          <Field label={t('nutrient_lysine')}><NumField value={form.lysine} onChange={e => setForm({ ...form, lysine: e.target.value })} unit="٪" min={0} /></Field>
        </Grid2>

        <SectionTitle><span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><OptionIcon icon="scale" size={UI_TOKENS.icon.sectionHeader} moduleId="fed" /> محدوده استفاده در جیره</span></SectionTitle>
        <Grid2>
          <Field label="حداقل" hint="۰ = بدون محدودیت"><NumField value={form.minPercent} onChange={e => setForm({ ...form, minPercent: e.target.value })} unit="٪" min={0} /></Field>
          <Field label="حداکثر" hint="۰ = بدون محدودیت"><NumField value={form.maxPercent} onChange={e => setForm({ ...form, maxPercent: e.target.value })} unit="٪" max={100} min={0} /></Field>
        </Grid2>

        <SectionTitle><span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><OptionIcon icon="inventory" size={UI_TOKENS.icon.sectionHeader} moduleId="fed" /> اتصال به انبار</span></SectionTitle>
        <Field label="کالای مرتبط" hint="اگر وصل شود، موجودی خودکار کم و قیمت از انبار خونده می‌شود">
<SmartSelect
              value={form.stockItemId}
              onChange={v => setForm(f => ({ ...f, stockItemId: v }))}
              options={items.map(c => ({
                value: c.id,
                label: c.name,
                subtitle: (i => i.name)(c),
                icon: c.icon || getWhsItemIcon(c.name, c.category),
              }))}
              placeholder={t('label_select_placeholder')}
              modalTitle="انتخاب کالا"
            />
        </Field>

        <Field label={t('label_notes')}>
            <Textarea placeholder={t('label_description')} value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} />
          </Field>

        <ErrorBox>{err}</ErrorBox>
      </Modal>
  );
}
