import { t } from '../../../shr/domain/dictionary';
import { OptionIcon } from '../../../shr/components/OptionIcon';
/**
 * ZoneCard — کارت بخش (استخراج‌شده از ZonesPage طبق FOUNDATION ۳.۳)
 */
import { useFormat } from '../../../shr/units/useFormat';

import ExpandableCard from '../../../shr/components/ExpandableCard';
import EntityLink from '../../../shr/components/EntityLink';
import { Btn, Tag } from '../../../shr/components/ui';
import { Row, RowGrid } from '../helpers';
import { toFa } from '../../../shr/utils/fa';
import type { Zone, Hall } from '../store';
import type { Flock } from '../../flk/store';
import type { MultiSelectState } from '../../../shr/multiSelect/useMultiSelect';
import { CardActions } from '../../../shr/components/ui';
import { ACTION_PRESETS } from '../../../shr/constants/cardActions';
import { UI_TOKENS } from '../../../shr/ui/uiTokens';

interface Props {
  zone: Zone;
  index: number;
  hall?: Hall;
  flocks: Flock[];
  isOpen: boolean;
  onToggle: () => void;
  ms: MultiSelectState<Zone>;
  onEdit: () => void;
  onDelete: () => void;
}

export default function ZoneCard({
  zone: z, index, hall, flocks, isOpen, onToggle, ms, onEdit, onDelete,
}: Props) {
  const fmt = useFormat();
  return (
    <ExpandableCard
      id={z.id}
      ms={ms}
      accent="purple"
      index={fmt.count(index + 1)}
      iconEmoji="hall_zones"
      title={z.name}
      subtitle=""
      isOpen={isOpen}
      onToggle={onToggle}
      badge={z.capacity ? <Tag tone="purple">{fmt.count(z.capacity)} {t('bird')}</Tag> : undefined}
      stats={<>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><OptionIcon icon="hall" size={UI_TOKENS.icon.inlineHint} moduleId="hal" /> سالن: {hall ? <b><EntityLink type="hall" id={hall.id} label={hall.name} /></b> : <b style={{ color: 'var(--text)' }}>—</b>}</span>
        {z.capacity && <span>ظرفیت: <b style={{ color: 'var(--text)' }}>{fmt.count(z.capacity)}</b></span>}
      </>}
    >
 <div style={{ fontSize: 'var(--fs-base)', color: 'var(--text)', fontWeight: 700, letterSpacing: '.3px'}}>مشخصات بخش</div>
 <RowGrid>
 <Row l={t('hall')}v={hall ? <EntityLink type="hall"id={hall.id} label={hall.name} />: '—'} />
 <Row l={t('hall_capacity')}v={z.capacity ? `${fmt.count(z.capacity)} پرنده`: '—'} />
 </RowGrid>
 {flocks.length >0 && (
 <>
 <div style={{ fontSize: 'var(--fs-base)', color: 'var(--text)', fontWeight: 700, letterSpacing: '.3px'}}>گله‌های این بخش ({fmt.count(flocks.length)})</div>
 <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-1)'}}>
 {flocks.map((fl) =>(
 <div key={fl.id} style={{ display: 'flex', justifyContent: 'space-between',
 fontSize: 'var(--fs-sm)', padding: 'var(--pad-tight)', background: 'var(--input-bg)',
 borderRadius: 'var(--r-sm)'}}>
 <span style={{ fontWeight: 600 }}>
 <EntityLink type="flock"id={fl.id} label={fl.name} />
 </span>
 <span style={{ color: 'var(--muted)'}}>{fmt.count(fl.currentCount || fl.initialCount || 0)} {t('bird')}</span>
 </div>
 ))}
 </div>
 </>
 )}
 {z.notes && (
 <>
 <div style={{ fontSize: 'var(--fs-base)', color: 'var(--text)', fontWeight: 700, letterSpacing: '.3px'}}>{t('label_notes')}</div>
 <div style={{ fontSize: 'var(--fs-sm)', lineHeight: 1.7,
 padding: 'var(--pad-normal)', background: 'var(--input-bg)',
 borderRadius: 'var(--r-sm)'}}>{z.notes}</div>
 </>
 )}
 <div style={{ display: 'flex', gap: 'var(--sp-2)', paddingTop: 'var(--sp-1)'}}>
 <CardActions actions={[
 { ...ACTION_PRESETS.EDIT, onClick: onEdit },
 { ...ACTION_PRESETS.DELETE, onClick: onDelete }
 ]} />
 </div>
 </ExpandableCard>
  );
}
