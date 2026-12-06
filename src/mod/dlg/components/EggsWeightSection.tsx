import { t } from '../../../shr/domain/dictionary';
import { OptionIcon } from '../../../shr/components/OptionIcon';
import { useFormat } from '../../../shr/units/useFormat';
import SmartSelect from '../../../shr/components/SmartSelect';
import { useState } from 'react';
import ExpandableCard from '../../../shr/components/ExpandableCard';
/**
 * EggsWeightSection — تخم و وزن‌کشی
 */
import { Btn, Field, Grid2, NumField } from '../../../shr/components/ui';
import { HelpIcon } from '../../../shr/components/ui/HelpIcon';
import { toEn } from '../../../shr/utils/fa';
import { cvText } from '../../../shr/utils/weightHelpers';
import { avgWeight, cvWeight } from '../store';
import { calculateWeightMetrics } from '../../../shr/calc/formulas/weight';
import type { F } from '../types';
import { useFlk, getAgeDays } from '../../flk/store';
import { UI_TOKENS } from '../../../shr/ui/uiTokens';

interface Props {
 form: F;
 setForm: React.Dispatch<React.SetStateAction<F>>;
 vErrors: Record<string, string>;
 flockAliveCount: number;
 showError: (field: string) => string | undefined;
 markTouched: (field: string) => void;
}

export default function EggsWeightSection({ form, setForm, vErrors, flockAliveCount, showError, markTouched }: Props) {
  const fmt = useFormat();
 const [expandedId, setExpandedId] = useState<string | null>(null);
 const num = (s: string) => s ? parseFloat(toEn(s).replace('٫','.')) || null : null;

 const { flocks } = useFlk();
 const selectedFlock = flocks.find(f => f.id === form.flockId);
 const flockAge = selectedFlock ? getAgeDays(selectedFlock) : null;

 const renderSummary = () => {
  const samples = form.weightSamples
   .map(w => ({ id: w.id, weight: num(w.weight) || 0 }))
   .filter(w => w.weight > 0);

  if (samples.length >= 3) {
   const result = calculateWeightMetrics({
    samples,
    previousAvgWeightG: null,
    ageDays: flockAge ?? 0,
    standardWeightG: null,
   });
   if (result.hasData) {
    const avgG = Math.round(result.avgWeightG * 10) / 10;
    const lbl = cvText(result.cvPct);
    return (
     <div style={{ fontSize: 'var(--fs-xs)', lineHeight: 1.7 }}>
      <div>میانگین: <b>{fmt.num(avgG)} {t('unit_gram')}</b> • یکنواختی: <b>{fmt.num(result.uniformityPct)}٪</b></div>
      <div style={{ color: lbl.color, fontWeight: 700 }}>CV {fmt.num(result.cvPct)}٪ — {lbl.text}</div>
     </div>
    );
   }
  }

  if (samples.length >= 2) {
   const avg = avgWeight(form.weightSamples.map(w => ({ id: w.id, weight: num(w.weight) || 0 })));
   const cv = cvWeight(form.weightSamples.map(w => ({ id: w.id, weight: num(w.weight) || 0 })));
   const lbl = cvText(cv);
   return (
    <div style={{ fontSize: 'var(--fs-xs)', lineHeight: 1.7 }}>
     <div>میانگین: <b>{fmt.num(avg)} {t('unit_gram')}</b></div>
     <div style={{ color: lbl.color, fontWeight: 700 }}>CV {fmt.num(cv)}٪ — {lbl.text}</div>
    </div>
   );
  }

  return <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--muted)' }}><span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><OptionIcon icon="alert_info" size={UI_TOKENS.icon.inlineHint} moduleId="dlg" /> حداقل ۲ نمونه اضافه کن تا میانگین محاسبه شود</span></div>;
 };

 return (
  <>
     <Grid2>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 0, minWidth: 0 }}>
       <Field label={t('table_egg')} error={showError('eatingEggs')}>
        <NumField placeholder="۰" value={form.eatingEggs} onChange={e => setForm({...form, eatingEggs: e.target.value})} unit={t('unit_pcs')} min={0} max={flockAliveCount || undefined} />
       </Field>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 0, minWidth: 0 }}>
       <Field label={t('fertile_egg')} error={showError('fertileEggs')}>
        <NumField placeholder="۰" value={form.fertileEggs} onChange={e => setForm({...form, fertileEggs: e.target.value})} unit={t('unit_pcs')} min={0} />
       </Field>
      </div>
     </Grid2>
     <Grid2>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 0, minWidth: 0 }}>
       <Field label={<span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}><OptionIcon icon="broken_egg" size={UI_TOKENS.icon.inlineHint} moduleId="dlg" /><span>شکسته</span></span>} error={showError('brokenEggs')}>
        <NumField placeholder="۰" value={form.brokenEggs} onChange={e => setForm({...form, brokenEggs: e.target.value})} unit={t('unit_pcs')} min={0} />
       </Field>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 0, minWidth: 0 }}>
       <Field label={t('label_other')} help="همه تخم‌های غیرسالم را اینجا وارد کنید: نرم، کثیف، ترک‌خورده یا هر مورد دیگر. تفکیک دقیق در صفحه «تخم‌گذاری» موجود است." error={showError('otherEggs')}>
        <NumField placeholder="۰" value={form.otherEggs} onChange={e => setForm({...form, otherEggs: e.target.value})} unit={t('unit_pcs')} min={0} />
       </Field>
      </div>
     </Grid2>
   <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 'var(--fs-base)', fontWeight: 800, color: 'var(--text)' }}><OptionIcon icon="scale" size={UI_TOKENS.icon.inlineHint} moduleId="dlg" /> وزن‌کشی تخم <HelpIcon text={`**محاسبه میانگین و یکنواختی:**
با ثبت حداقل ۲ نمونه وزن، میانگین محاسبه می‌شود. برای محاسبه دقیق‌تر (CV و یکنواختی) حداقل به ۳ نمونه نیاز است.
**راهنمای CV (ضریب تغییرات):**
- **CV ≤ ۸٪:** عالی (گله همگن)
- **۸٪ < CV ≤ ۱۰٪:** خوب (مطلوب صنعت)
- **۱۰٪ < CV ≤ ۱۲٪:** متوسط (نیاز به پایش)
- **CV > ۱۲٪:** ضعیف (مشکل غذایی یا بیماری)`} /></div>

    <Btn full onClick={() => {
     const newId = crypto.randomUUID();
     setForm(f => ({ ...f, weightSamples: [...f.weightSamples, { id: newId, weight: '' }] }));
     setExpandedId(newId);
    setTimeout(() => {
      const el = document.querySelector(`[data-focus-id="egg-weight-${newId}"]`);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 150);
    }}>
     + افزودن نمونه وزن
    </Btn>

   {form.weightSamples.map((w, i) => (
     <ExpandableCard
       key={w.id}
       data-focus-id={'egg-weight-' + w.id}
       variant="inner"
       accent="accent"
       title={`نمونه ${fmt.count(i + 1)}`}
       subtitle={num(w.weight) ? `${fmt.num(Number(num(w.weight)))} گرم` : 'بدون وزن'}
       isOpen={expandedId === w.id}
       onToggle={() => setExpandedId(expandedId === w.id ? null : w.id)}
       onDelete={() => { setForm(f => ({ ...f, weightSamples: f.weightSamples.filter(x => x.id !== w.id) })); if (expandedId === w.id) setExpandedId(null); }}
      >
 
 {expandedId === w.id && (<>
 <Grid2>
 <Field label="وزن (گرم)"error={showError(`weightSamples.${i}.weight`)}>
 <NumField placeholder="۰"value={w.weight} onBlur={() =>markTouched(`weightSamples.${i}.weight`)} onChange={e =>setForm(f =>({ ...f, weightSamples: f.weightSamples.map(x =>x.id === w.id ? { ...x, weight: e.target.value } : x) }))} unit={t('unit_gram')}min={0} />
 </Field>
 <Field label={t('label_gender')}>
 <SmartSelect
            value={form.weightGender}
            onChange={v => setForm({ ...form, weightGender: v as any })}
            options={[
              { value: '', label: t('status_unknown'), icon: 'alert_info' },
              { value: 'male', label: t('sex_male'), icon: 'sex_male' },
              { value: 'female', label: t('sex_female'), icon: 'sex_female' },
              { value: 'mixed', label: 'مخلوط', icon: 'sex_mixed' },
            ]}
            placeholder={t('status_unknown')}
            modalTitle="جنسیت وزن‌کشی"
          />
 </Field>
 </Grid2>
 <div style={{ padding: 'var(--pad-normal)', background: 'var(--input-bg)', borderRadius: 'var(--r-sm)'}}>
 {renderSummary()}
 </div>
 </>)}
 </ExpandableCard>
    ))}

    
   </div>
  </>
 );
}
