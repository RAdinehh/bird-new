import { t } from '../../shr/domain/dictionary';
import { useMemo } from 'react';
import type { Bird } from './store';
import BirdNameField, { type BirdPresetPick } from './BirdNameField';
import { Btn, BtnRow, Field, Modal, ErrorBox } from '../../shr/components/ui';
import { OptionIcon } from '../../shr/components/OptionIcon';
import { toFa } from '../../shr/utils/fa';
import { DEFAULT_STANDARDS } from '../set/standards/data';
import { resolveStandard } from './_display-values';
import { DEFAULT_SPECIES } from './species';
import { useSet } from '../set/store';
import { UI_TOKENS } from '../../shr/ui/uiTokens';

export interface BirdFormData {
  id?: string;
  name: string;
  standardKey?: string;
  birdKind?: string;
}

export const EMPTY_BIRD_FORM: BirdFormData = {
  name: '', standardKey: '',
};

interface Props {
  open: boolean;
  onClose: () => void;
  form: BirdFormData;
  setForm: React.Dispatch<React.SetStateAction<BirdFormData>>;
  error: string;
  showError?: (f: string) => string | undefined;
  markTouched?: (f: string) => void;
  birds: Bird[];
  onSave: () => void;
  onErrorClear?: () => void;
  openManageSignal?: number;
}

// ═══ کارت اطلاعات (2 ستونه) ═══
function StatBox({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <div className="pm-brd-stat-box" style={{
      padding: 'var(--pad-tight)',
      background: 'var(--input-bg)',
      borderRadius: 'var(--r-sm)',
      display: 'flex',
      alignItems: 'center',
      gap: 6,
    }}>
      <OptionIcon icon={icon} size={UI_TOKENS.icon.sectionHeader} moduleId="brd" />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 'var(--fs-2xs)', color: 'var(--muted)', fontWeight: 600 }}>
          {label}
        </div>
        <div className="pm-brd-stat-val" style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--text)' }}>
          {value}
        </div>
      </div>
    </div>
  );
}

export default function BirdForm({ open, onClose, form, setForm, error, showError, markTouched, birds, onSave, onErrorClear, openManageSignal }: Props) {
  const customSpecies = useSet((st: any) => st.customSpecies || []);
  const customStandards = useSet((st: any) => st.customStandards || {});
  const customOverrides = useSet((st: any) => st.customOverrides || {});

  // آمار runtime — بر اساس نام فعلی (نه birdKind قدیمی)
  const stats = useMemo(() => {
    const trimmed = form.name.trim();
    if (!trimmed) return null;

    // نام فعلی رو با species ها match کن
    const allSpecies = [...DEFAULT_SPECIES, ...customSpecies];
    const matched = allSpecies.find(
      (s: any) => s.nameFa.trim().toLowerCase() === trimmed.toLowerCase()
    );
    if (!matched) return null;

    const allKeys = [
      ...Object.keys(DEFAULT_STANDARDS),
      ...Object.keys(customStandards),
    ];
    const matching = allKeys
      .map(k => resolveStandard(k, customStandards, customOverrides))
      .filter((s) => s?.birdKind === matched.kind);

    if (matching.length === 0) return null;

    const native = matching.filter((s) => s.category === 'native').length;
    const industrial = matching.filter((s) => s.category === 'industrial').length;
    const fancy = matching.filter((s) => s.category === 'fancy').length;

    // بازه سن (cullDay)
    const culls = matching
      .map((s) => s.biology?.cullDay)
      .filter((c) => typeof c === 'number' && c > 0) as number[];

    const minAge = culls.length > 0 ? Math.min(...culls) : null;
    const maxAge = culls.length > 0 ? Math.max(...culls) : null;

    return {
      total: matching.length,
      native,
      industrial,
      fancy,
      minAge,
      maxAge,
    };
  }, [form.name, customSpecies]);

  return (
    <Modal open={open} onClose={onClose} title={form.id ? 'ویرایش پرنده' : 'افزودن پرنده'} contentGap={14}
      footer={<BtnRow><Btn variant="primary" onClick={onSave}>{t('action_save')}</Btn><Btn onClick={onClose}>{t('action_cancel')}</Btn></BtnRow>}>
      <Field label="نام پرنده" required hint="انتخاب یا تایپ" error={showError?.('name')} onTouch={() => markTouched?.('name')}>
        <BirdNameField
          value={form.name}
          onChange={v => {
            onErrorClear?.();
            setForm(f => ({ ...f, name: v }));
          }}
          onPick={(pick: BirdPresetPick) => {
            onErrorClear?.();
            setForm(f => ({
              ...f,
              name: pick.name,
              standardKey: pick.standardKey || f.standardKey,
              birdKind: pick.birdKind || f.birdKind,
            }));
          }}
          error={error || undefined}
          openManageSignal={openManageSignal}
        />
      </Field>

      {/* 🆕 کارت اطلاعات (پویا — فقط بعد از انتخاب پرنده) */}
      {stats && (
        <div className="pm-brd-info-section" style={{ marginTop: 8 }}>
          <div style={{
            fontSize: 'var(--fs-xs)',
            fontWeight: 700,
            color: 'var(--muted)',
            marginBottom: 6,
            display: 'flex',
            alignItems: 'center',
            gap: 4,
          }}>
            <OptionIcon icon="stats" size={UI_TOKENS.icon.inlineHint} moduleId="brd" /> اطلاعات {form.name}
          </div>
          <div className="pm-brd-stats-grid" style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 6,
          }}>
            <StatBox icon="breed" label="تعداد نژاد" value={toFa(`${stats.total} نژاد`)} />
            <StatBox
              icon="date"
              label="بازه سن"
              value={
                stats.minAge != null
                  ? toFa(`${stats.minAge}–${stats.maxAge} روز`)
                  : '—'
              }
            />
            <StatBox icon="bird_native" label={t('breed_native')} value={toFa(`${stats.native} نژاد`)} />
            <StatBox icon="bird_industrial" label="صنعتی" value={toFa(`${stats.industrial} نژاد`)} />
            {stats.fancy > 0 && (
              <StatBox icon="ornamental" label={t('breed_ornamental')} value={toFa(`${stats.fancy} نژاد`)} />
            )}
          </div>
        </div>
      )}

      <div className="pm-brd-tip-box" style={{
        fontSize: 'var(--fs-xs)',
        color: 'var(--muted)',
        lineHeight: 1.7,
        padding: 'var(--pad-normal)',
        background: 'var(--input-bg)',
        borderRadius: 'var(--r-sm)',
        marginTop: 8,
      }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><OptionIcon icon="alert_info" size={UI_TOKENS.icon.inlineHint} moduleId="brd" /><span>بعد از ذخیره، برو تب <b>نژادها</b> تا نژادهای این پرنده رو اضافه کنی.</span></span>
      </div>
      <ErrorBox>{error}</ErrorBox>
    </Modal>
  );
}
