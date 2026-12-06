import { t } from '../../../shr/domain/dictionary';
import { resolveCategoryIconKey } from '../../../shr/components/uiIconRegistry';
import { OptionIcon } from '../../../shr/components/OptionIcon';
import { useFormat } from "../../../shr/units/useFormat";
/**
 * ArchivePage — تب آرشیو hal (سالن + بخش + تجهیز)
 * الگو: Material 3 Segmented Control
 */
import { useState, useMemo } from 'react';
import { useHal, type Hall, type Zone, type Equipment } from '../store';
import { useFlk } from '../../flk/store';
import { Btn, Empty, PageContainer, Tag } from '../../../shr/components/ui';
import { toastMsg } from '../../../cor/store/toast';
import { showConfirmAsync } from '../../../cor/store/dialog';
import { logAction } from '../../../cor/logger/auditLog';
import { toFa } from '../../../shr/utils/fa';
import { TabButton } from '../../../shr/components/ui';
import HelpBanner from '../../../shr/components/HelpBanner';
import { UI_TOKENS } from '../../../shr/ui/uiTokens';

type Seg = 'halls' | 'zones' | 'equip';

interface Props { active?: boolean }

export default function ArchivePage({ active = true }: Props = {}) {
  const fmt = useFormat();
  const { halls, zones, equipment, updateHall, updateZone, updateEquip, deleteHall, deleteZone, deleteEquip } = useHal();
  const { flocks, update: updateFlock } = useFlk();
  const [seg, setSeg] = useState<Seg>('halls');

  const archivedHalls = useMemo(() => halls.filter(h => h.archived), [halls]);
  const archivedZones = useMemo(() => zones.filter(z => z.archived), [zones]);
  const archivedEquip = useMemo(() => equipment.filter(e => e.status === 'archived'), [equipment]);

  if (!active) return null;

  const total = archivedHalls.length + archivedZones.length + archivedEquip.length;

  const restoreHall = async (h: Hall) => {
    const ok = await showConfirmAsync(t('action_restore'), `سالن «${h.name}» بازگردانی شود؟`);
    if (!ok) return;
    updateHall(h.id, { archived: false });
    toastMsg.restoredBulk(1, t('hall'));
    logAction('update', 'hal', 'بازگردانی سالن: ' + h.name);
  };

  const restoreZone = async (z: Zone) => {
    const ok = await showConfirmAsync(t('action_restore'), `بخش «${z.name}» بازگردانی شود؟`);
    if (!ok) return;
    updateZone(z.id, { archived: false });
    toastMsg.restoredBulk(1, t('hall_section'));
  };

  const restoreEquip = async (e: Equipment) => {
    const ok = await showConfirmAsync(t('action_restore'), `تجهیز «${e.name}» بازگردانی شود؟`);
    if (!ok) return;
    updateEquip(e.id, { status: 'active' });
    toastMsg.restoredBulk(1, t('equipment_item'));
  };

  const permDeleteHall = async (h: Hall) => {
    const hasFlocks = flocks.some((f) => f.hallId === h.id && f.status === 'active');
    if (hasFlocks) {
      toastMsg.error('این سالن گله فعال دارد — ابتدا گله را منتقل کنید');
      return;
    }
    const ok = await showConfirmAsync('حذف دائمی', `سالن «${h.name}» برای همیشه حذف شود؟`, { danger: true });
    if (!ok) return;
    deleteHall(h.id);
    toastMsg.deleted(t('hall'));
  };

  const permDeleteZone = async (z: Zone) => {
    const hasFlocks = flocks.some((f) => f.zoneId === z.id);
    if (hasFlocks) {
      toastMsg.error('این بخش گله دارد — ابتدا گله را منتقل کنید');
      return;
    }
    const ok = await showConfirmAsync('حذف دائمی', `بخش «${z.name}» برای همیشه حذف شود؟`, { danger: true });
    if (!ok) return;
    deleteZone(z.id);
    toastMsg.deleted(t('hall_section'));
  };

  const permDeleteEquip = async (e: Equipment) => {
    const ok = await showConfirmAsync('حذف دائمی', `تجهیز «${e.name}» برای همیشه حذف شود؟`, { danger: true });
    if (!ok) return;
    deleteEquip(e.id);
    toastMsg.deleted(t('equipment_item'));
  };

  const segmented: { id: Seg; label: string; count: number }[] = [
    { id: 'halls', label: 'سالن‌ها', count: archivedHalls.length },
    { id: 'zones', label: 'بخش‌ها', count: archivedZones.length },
    { id: 'equip', label: t('equipment'), count: archivedEquip.length },
  ];

  return (
    <PageContainer>
      <HelpBanner
        id="hal-archive-guide"
        icon="storage_disk"
        title="راهنمای آرشیو سالن‌ها و تجهیزات"
        description="سالن‌ها، بخش‌ها و تجهیزات بایگانی‌شده را بر اساس تب انتخابی مرور و در صورت نیاز بازیابی یا مدیریت کنید."
        tone="info"
      />
      {total === 0 ? (
        <Empty
          icon={<OptionIcon icon={resolveCategoryIconKey('inventory')} size={UI_TOKENS.icon.heroEmpty} moduleId="hal" />}
          title="آرشیو خالی است"
          desc="سالن، بخش یا تجهیز آرشیو شده‌ای وجود ندارد."
        />
      ) : (
        <>
          {/* Segmented Control */}
          <div style={{
            display: 'flex',
            gap: 0,
            background: 'var(--input-bg)',
            borderRadius: 'var(--r-md)',
            padding: 3,
            border: '1px solid var(--border)',
          }}>
            {segmented.map(s => (
              <TabButton key={s.id} active={seg === s.id} onClick={() => setSeg(s.id)}>
                {s.label} ({fmt.count(s.count)})
              </TabButton>
            ))}
          </div>

          {/* halls */}
          {seg === 'halls' && (
            archivedHalls.length === 0 ? (
              <div style={{ textAlign: 'center', padding: 'var(--pad-loose)', color: 'var(--muted)', fontSize: 'var(--fs-sm)' }}>
                سالن آرشیوی نیست
              </div>
            ) : (
              archivedHalls.map(h => (
                <div key={h.id} style={{
                  padding: 'var(--pad-tight)',
                  background: 'var(--card-solid)',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--r-md)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 'var(--sp-2)',
                  flexWrap: 'wrap',
                }}>
                  <Tag tone="gray">{t('action_archive')}</Tag>
                  <span style={{ flex: 1, fontWeight: 700 }}>{h.name}</span>
                  <Btn size="sm" variant="primary" onClick={() => restoreHall(h)}>{t('action_restore')}</Btn>
                  <Btn size="sm" onClick={() => permDeleteHall(h)}>{t('action_delete')}</Btn>
                </div>
              ))
            )
          )}

          {/* zones */}
          {seg === 'zones' && (
            archivedZones.length === 0 ? (
              <div style={{ textAlign: 'center', padding: 'var(--pad-loose)', color: 'var(--muted)', fontSize: 'var(--fs-sm)' }}>
                بخش آرشیوی نیست
              </div>
            ) : (
              archivedZones.map(z => (
                <div key={z.id} style={{
                  padding: 'var(--pad-tight)',
                  background: 'var(--card-solid)',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--r-md)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 'var(--sp-2)',
                  flexWrap: 'wrap',
                }}>
                  <Tag tone="gray">{t('action_archive')}</Tag>
                  <span style={{ flex: 1, fontWeight: 700 }}>{z.name}</span>
                  <Btn size="sm" variant="primary" onClick={() => restoreZone(z)}>{t('action_restore')}</Btn>
                  <Btn size="sm" onClick={() => permDeleteZone(z)}>{t('action_delete')}</Btn>
                </div>
              ))
            )
          )}

          {/* equip */}
          {seg === 'equip' && (
            archivedEquip.length === 0 ? (
              <div style={{ textAlign: 'center', padding: 'var(--pad-loose)', color: 'var(--muted)', fontSize: 'var(--fs-sm)' }}>
                تجهیز آرشیوی نیست
              </div>
            ) : (
              archivedEquip.map(e => (
                <div key={e.id} style={{
                  padding: 'var(--pad-tight)',
                  background: 'var(--card-solid)',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--r-md)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 'var(--sp-2)',
                  flexWrap: 'wrap',
                }}>
                  <Tag tone="gray">{t('action_archive')}</Tag>
                  <span style={{ flex: 1, fontWeight: 700 }}>{e.name}</span>
                  <Btn size="sm" variant="primary" onClick={() => restoreEquip(e)}>{t('action_restore')}</Btn>
                  <Btn size="sm" onClick={() => permDeleteEquip(e)}>{t('action_delete')}</Btn>
                </div>
              ))
            )
          )}
        </>
      )}
    </PageContainer>
  );
}
