import { t } from '../../../shr/domain/dictionary';
import { OptionIcon } from '../../../shr/components/OptionIcon';
/**
 * PickHatchModal.tsx — انتخاب هچ از inc
 * auto-fill: تعداد اولیه، تاریخ هچ، پرنده، نژاد
 */
import { useFormat } from '../../../shr/units/useFormat';


import { useMemo } from 'react';
import { Modal, Btn, BtnRow } from '../../../shr/components/ui';
import { useInc } from '../../inc/store';
import type { HatchResult, EggEntry } from '../../inc/store';
import { toFa } from '../../../shr/utils/fa';
import { UI_TOKENS } from '../../../shr/ui/uiTokens';

interface Props {
  open: boolean;
  onClose: () => void;
  onSelect: (hatch: HatchResult, eggEntry: EggEntry | null) => void;
}

export default function PickHatchModal({ open, onClose, onSelect }: Props) {
  const fmt = useFormat();
  const hatches = useInc(s => s.hatches);
  const eggEntries = useInc(s => s.eggEntries);
  const devices = useInc(s => s.devices);

  // هچ‌های تبدیل‌نشده به گله
  const availableHatches = useMemo(() => {
    return (hatches || [])
      .filter((h: HatchResult) => !h.generatedFlockId && (h.hatched || 0) > 0)
      .slice()
      .sort((a: HatchResult, b: HatchResult) => (b.date || '').localeCompare(a.date || ''));
  }, [hatches]);

  const handlePick = (h: HatchResult) => {
    const entry = (eggEntries || []).find((e: EggEntry) => e.id === h.eggEntryId);
    onSelect(h, entry || null);
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title="انتخاب هچ (جوجه‌کشی)">
      {availableHatches.length === 0 ? (
        <div style={{ padding: 'var(--sp-8)', textAlign: 'center', color: 'var(--muted)', fontSize: 13 }}>
          <div style={{ marginBottom: 8, display: "flex", justifyContent: "center" }}><OptionIcon icon="bird" size={UI_TOKENS.icon.galleryCard} moduleId="flk" /></div>
          <div>هیچ هچ آماده‌ای پیدا نشد</div>
          <div style={{ fontSize: 11, marginTop: 4, opacity: 0.7 }}>ابتدا از بخش جوجه‌کشی، نتیجه هچ ثبت کنید</div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {availableHatches.map((h) => {
            const entry = (eggEntries || []).find((e: EggEntry) => e.id === h.eggEntryId);
            const device = entry ? (devices || []).find((d) => d.id === entry.deviceId) : null;
            return (
              <button
                key={h.id}
                type="button"
                onClick={() => handlePick(h)}
                style={{
                  padding: 'var(--sp-3)',
                  background: 'var(--card)',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--r-md)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'flex-start',
                  gap: 3,
                  textAlign: 'right',
                  cursor: 'pointer',
                  fontFamily: 'inherit',
                  color: 'var(--text)',
                  width: '100%',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontWeight: 700, fontSize: 13, color: 'var(--accent)' }}>
                    {fmt.count(h.hatched || 0)} جوجه
                  </span>
                  <span style={{ fontFamily: 'monospace', fontSize: 11, color: 'var(--muted)' }}>
                    {fmt.date(h.date)}
                  </span>
                </div>
                <div style={{ fontSize: 11, color: 'var(--muted)', display: 'flex', gap: 6, alignItems: 'center' }}>
                  {device && <span>· {device.name}</span>}
                  {entry && entry.count && <span>· از {fmt.count(entry.count)} {t('egg')}</span>}
                </div>
              </button>
            );
          })}
        </div>
      )}

      <BtnRow>
        <Btn variant="primary" onClick={onClose}>{t('action_close')}</Btn>
      </BtnRow>
    </Modal>
  );
}
