import { t } from '../../../shr/domain/dictionary';
import { OptionIcon } from '../../../shr/components/OptionIcon';
import { CATEGORY_ICON } from '../store';
import { getSmartFeedIcon, type AppIconKey } from '../../../shr/icons/AppIcons';
import { useFormat } from '../../../shr/units/useFormat';
import { useState } from 'react';
/**
 * FormulaFormModal — فرم ساخت/ویرایش جیره
 */
import { Field, Grid2, Input, Modal, NumField, Select, Textarea, ErrorBox, BtnRow, Btn } from '../../../shr/components/ui';
import DatePicker from '../../../shr/components/DatePicker';
import SmartSelect from '../../../shr/components/SmartSelect';
import { toFa, toEn } from '../../../shr/utils/fa';
import { NutrientRow, SectionTitle } from '../helpers';
import { type FormulaLine } from '../store';
import type { F } from '../types-formulas';
import { UI_TOKENS } from '../../../shr/ui/uiTokens';

interface Props {
 open: boolean;
 setOpen: (v: boolean) => void;
 form: F;
 setForm: React.Dispatch<React.SetStateAction<F>>;
 err: string;
 vErrors: Record<string, string>;
 ingredients: any[];
 requirements: any[];
 total: number;
 nutrients: any;
 selectedReq: any;
 addLine: () => void;
 updateLine: (id: string, patch: Partial<FormulaLine>) => void;
 removeLine: (id: string) => void;
 autoBalance: () => void;
 save: () => void;
}

export default function FormulaFormModal(props: Props) {
  const fmt = useFormat();
 const [expandedId, setExpandedId] = useState<string | null>(null);
 const {
  open, setOpen, form, setForm, err, vErrors,
  ingredients, requirements, total, nutrients, selectedReq,
  addLine, updateLine, removeLine, autoBalance, save,
 } = props;

 return (
   <Modal
    open={open}
    onClose={() => setOpen(false)}
    title={form.id ? 'ویرایش جیره' : 'ساخت جیره جدید'}
    footer={<BtnRow><Btn variant="primary" onClick={save} disabled={Object.keys(vErrors).length > 0}>{t('action_save')}</Btn><Btn onClick={() => setOpen(false)}>{t('action_cancel')}</Btn></BtnRow>}
   >
    <Field label="نام جیره" required>
     <Input placeholder={t('label_name')} value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
    </Field>

    <Grid2>
     <Field label="نیاز مرجع" hint="برای مقایسه">
<SmartSelect
       value={form.requirementId}
       onChange={v => setForm(f => ({ ...f, requirementId: v }))}
       options={requirements.map(c => ({
        value: c.id,
        label: c.name,
        subtitle: (r => r.name)(c),
       }))}
       placeholder={t('label_select_placeholder')}
       modalTitle="انتخاب نیاز"
      />
     </Field>
     <Field label={t('label_date')}>
      <DatePicker value={form.date} onChange={v => setForm({ ...form, date: v })} autoToday />
     </Field>
    </Grid2>

    <SectionTitle>
     <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><OptionIcon icon="feed" size={UI_TOKENS.icon.sectionHeader} moduleId="fed" /> مواد تشکیل‌دهنده — مجموع: {fmt.num(total)}٪</span>
    </SectionTitle>

    {total !== 100 && form.lines.length > 0 ? (
     <div style={{
      padding: 'var(--pad-normal)',
      background: total > 100 ? 'var(--danger-soft)' : 'var(--warn-soft)',
      border: '1px solid ' + (total > 100 ? 'var(--danger)' : 'var(--warn)'),
      borderRadius: 'var(--r-md)',
      fontSize: 'var(--fs-xs)',
      color: total > 100 ? 'var(--danger)' : 'var(--warn)',
      fontWeight: 700,
      textAlign: 'center'
     }}>
      {total > 100 ? <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><OptionIcon icon="alert_critical" size={UI_TOKENS.icon.inlineHint} moduleId="fed" /> مجموع بیشتر از ۱۰۰ است</span> : <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><OptionIcon icon="alert_important" size={UI_TOKENS.icon.inlineHint} moduleId="fed" /> مجموع باید ۱۰۰ باشد</span>}
     </div>
    ) : null}

    {form.lines.length > 1 ? (
     <Btn full onClick={autoBalance}><span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><OptionIcon icon="scale" size={UI_TOKENS.icon.inlineHint} moduleId="fed" /> تقسیم مساوی (کمک)</span></Btn>
    ) : null}
     {form.lines.map((line, idx) => {
      const ing = ingredients.find(x => x.id === line.ingredientId);
      if (ing === undefined) return null;
      const usedIds = form.lines.filter(l => l.id !== line.id).map(l => l.ingredientId);
      const available = ingredients.filter(i => !usedIds.includes(i.id));
      return (
       <div key={line.id} style={{ padding: 'var(--pad-normal)', background: 'var(--card-solid)', border: `1px solid ${expandedId === line.id ? 'var(--accent)' : 'var(--border)'}`, borderRadius: 'var(--r-md)', display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 8 }}>
        <div onClick={() => setExpandedId(expandedId === line.id ? null : line.id)} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', cursor: expandedId === line.id ? 'default' : 'pointer' }}>
         <div style={{ display: 'flex', flexDirection: 'column', gap: 2, flex: 1, minWidth: 0 }}>
          <span style={{ fontSize: 'var(--fs-base)', fontWeight: 800, color: 'var(--text)' }}>{ing.name || 'ماده ' + fmt.count(idx + 1)}</span>
          <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--muted)' }}>{line.percent ? `${fmt.num(line.percent)}٪` : 'بدون درصد'}</span>
         </div>
         <button type="button"onClick={(e) =>{ e.stopPropagation(); removeLine(line.id); }} style={{ background:'var(--danger-soft)', border:'1px solid var(--danger)', color:'var(--danger)', cursor:'pointer', borderRadius:'var(--r-sm)', width: 28, height: 28, padding: 0, fontFamily:'inherit', fontWeight: 700, display:'flex', alignItems:'center', justifyContent:'center'}}><OptionIcon icon="close_x" size={UI_TOKENS.icon.inlineHint} moduleId="fed" /></button>
        </div>
        {expandedId === line.id && (
         <>
         <SmartSelect
         value={line.ingredientId}
         placeholder={t('label_select_placeholder')}
         modalTitle="انتخاب ماده اولیه"
         options={available.map((i) => ({ value: String(i.id), label: String(i.name), subtitle: fmt.num(i.protein) + "٪ پروتئین", icon: getSmartFeedIcon(i.name, ((CATEGORY_ICON as Record<string, string>)[String(i.category)] || 'feed') as AppIconKey) }))}
         onChange={(val: string) => updateLine(line.id, { ingredientId: val })}
       />
         <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
          <div style={{ flex: 1 }}>
           <Field label="درصد در جیره">
            <NumField placeholder="۰"
             value={String(line.percent)}
             onChange={e => updateLine(line.id, { percent: parseFloat(toEn(e.target.value).replace('٫','.')) || 0 })}
             unit="٪"
             max={100}
             min={0}
            />
           </Field>
          </div>
          <div style={{
           paddingBottom: 12,
           fontSize: 'var(--fs-xs)',
           fontWeight: 600,
           color: (100 - total) < 0 ? 'var(--danger)' : 'var(--muted)',
           whiteSpace: 'nowrap'
          }}>
           {fmt.num(100 - total)}٪ مانده
          </div>
         </div>
         {ing.maxPercent > 0 && line.percent > ing.maxPercent ? (
          <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--danger)', display: 'flex', alignItems: 'center', gap: 4 }}><OptionIcon icon="alert_important" size={UI_TOKENS.icon.inlineHint} moduleId="fed" /> حداکثر {fmt.num(ing.maxPercent)}٪ برای این ماده</div>
         ) : null}
         {ing.minPercent > 0 && line.percent < ing.minPercent && line.percent > 0 ? (
          <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--warn)', display: 'flex', alignItems: 'center', gap: 4 }}><OptionIcon icon="alert_important" size={UI_TOKENS.icon.inlineHint} moduleId="fed" /> حداقل {fmt.num(ing.minPercent)}٪ برای این ماده</div>
         ) : null}
         </>
        )}
       </div>
      );
     })}

    <Btn full onClick={addLine}>+ افزودن ماده</Btn>

    <SectionTitle><span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><OptionIcon icon="export_report" size={UI_TOKENS.icon.sectionHeader} moduleId="fed" /> مواد مغذی محاسبه‌شده</span></SectionTitle>
    <Grid2>
     <NutrientRow l={t('nutrient_protein')} value={nutrients.protein} target={selectedReq ? selectedReq.protein : undefined} unit="٪" />
     <NutrientRow l={t('nutrient_energy')} value={nutrients.energy} target={selectedReq ? selectedReq.energy : undefined} unit="kcal" />
    </Grid2>
    <Grid2>
     <NutrientRow l={t('calcium')} value={nutrients.calcium} target={selectedReq ? selectedReq.calcium : undefined} unit="٪" />
     <NutrientRow l={t('nutrient_phosphorus')} value={nutrients.phosphorus} target={selectedReq ? selectedReq.phosphorus : undefined} unit="٪" />
    </Grid2>
    <Grid2>
     <NutrientRow l={t('nutrient_methionine')} value={nutrients.methionine} target={selectedReq ? selectedReq.methionine : undefined} unit="٪" />
     <NutrientRow l={t('nutrient_lysine')} value={nutrients.lysine} target={selectedReq ? selectedReq.lysine : undefined} unit="٪" />
    </Grid2>

    {nutrients.price > 0 ? (
     <div style={{ display: 'flex', justifyContent: 'space-between',
       fontSize: 'var(--fs-sm)', padding: 'var(--pad-normal)', background: 'var(--accent-soft)',
       color: 'var(--accent)', borderRadius: 'var(--r-sm)', fontWeight: 700 }}>
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><OptionIcon icon="cash" size={UI_TOKENS.icon.sectionHeader} moduleId="fed" /> هزینه هر کیلوگرم:</span>
      <span>{fmt.money(nutrients.price)} ت</span>
     </div>
    ) : null}

    <SectionTitle><span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><OptionIcon icon="gear_config" size={UI_TOKENS.icon.sectionHeader} moduleId="fed" /> {t('label_status')}</span></SectionTitle>
    <Select value={form.status} onChange={e => setForm({ ...form, status: e.target.value as 'draft' | 'active' | 'archived' })}>
     <option value="draft">پیش‌نویس</option>
     <option value="active">{t('status_active')}</option>
     <option value="archived">{t('action_archive')}</option>
    </Select>

    <Field label={t('label_notes')}>
      <Textarea placeholder={t('label_description')} value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} />
     </Field>

    <ErrorBox>{err}</ErrorBox>
   </Modal>
 );
}
