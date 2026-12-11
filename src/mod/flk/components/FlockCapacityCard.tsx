import { t } from '../../../shr/domain/dictionary';
import { OptionIcon } from '../../../shr/components/OptionIcon';
/**
 * FlockCapacityCard.tsx — کارت ظرفیت سالن + breakdown بخش‌ها
 */
import { useFormat } from '../../../shr/units/useFormat';

import { toFa } from '../../../shr/utils/fa';
import type { HallCapacityResult, ZoneBreakdown } from '../api/hallCapacity';
import { UI_TOKENS, getDomainSemantic, toCssToneVars } from '../../../shr/ui/uiTokens';

interface Props {
  hallCapacity: HallCapacityResult | null | undefined;
}

export default function FlockCapacityCard({ hallCapacity }: Props) {
  const fmt = useFormat();
  if (!hallCapacity) return null;

  return (
    <div className="pm-ui-callout" data-tone={hallCapacity.ok ? 'ok' : 'warn'} style={{
      padding: 'var(--pad-normal)',
      background: toCssToneVars(hallCapacity.ok ? getDomainSemantic('hal.healthy').tone : getDomainSemantic('hal.near_capacity').tone).soft,
      border: '1px solid ' + toCssToneVars(hallCapacity.ok ? getDomainSemantic('hal.healthy').tone : getDomainSemantic('hal.near_capacity').tone).border,
      borderRadius: 'var(--r-md)',
      fontSize: 'var(--fs-xs)',
      color: toCssToneVars(hallCapacity.ok ? getDomainSemantic('hal.healthy').tone : getDomainSemantic('hal.near_capacity').tone).fg,
      fontWeight: 600,
      lineHeight: 1.7,
      direction: 'rtl',
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 'var(--sp-2)', marginBottom: 6, flexWrap: 'wrap' }}>
        <span style={{ fontWeight: 700, fontSize: 'var(--fs-sm)' }}>
          {hallCapacity.ok ? 'ظرفیت کافیه' : 'اضافه‌بار ' + fmt.count(hallCapacity.over) + ' پرنده'}
        </span>
        <span style={{ opacity: 0.85 }}>{t('hall')} {hallCapacity.scopeName} · {fmt.count(hallCapacity.capacity)} {t('hall_capacity')}</span>
      </div>

      {hallCapacity.breakdown && (
        <div style={{ paddingTop: 6, borderTop: '1px dashed currentColor', display: 'flex', flexDirection: 'column', gap: 4 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 'var(--sp-2)', fontWeight: hallCapacity.breakdown.noZone.isCurrent ? 700 : 500 }}>
            <span>{'بدون بخش'}</span>
            <span style={{ display: 'flex', gap: 'var(--sp-3)', flexShrink: 0 }}>
              {hallCapacity.breakdown.noZone.used > 0 ? (
                <>
                  <span>{fmt.count(hallCapacity.breakdown.noZone.used)} {t('bird')}</span>
                  <span style={{ opacity: 0.75, minWidth: 60, textAlign: 'left' }}>({fmt.count(hallCapacity.breakdown.noZone.remaining)} خالی)</span>
                </>
              ) : (
                <>
                  <span style={{ opacity: 0.6 }}>خالی</span>
                  <span style={{ opacity: 0.75, minWidth: 60, textAlign: 'left' }}>({fmt.count(hallCapacity.breakdown.noZone.capacity)} ظرفیت)</span>
                </>
              )}
            </span>
          </div>

          {hallCapacity.breakdown.zones.map((z: ZoneBreakdown) => {
            const isOccupied = z.used > 0 || z.isCurrent;
            return (
              <div key={z.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 'var(--sp-2)', fontWeight: z.isCurrent ? 700 : 500 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><OptionIcon icon="hall_zones" size={UI_TOKENS.icon.inlineHint} moduleId="flk" /> {z.name}{isOccupied ? ' (اشغال)' : ''}</span>
                <span style={{ display: 'flex', gap: 'var(--sp-3)', flexShrink: 0 }}>
                  {z.used > 0 ? (
                    <>
                      <span>{fmt.count(z.used)} از {fmt.count(z.capacity)}</span>
                      <span style={{ opacity: 0.75, minWidth: 60, textAlign: 'left' }}>({fmt.count(z.remaining)} خالی)</span>
                    </>
                  ) : z.isCurrent ? (
                    <>
                      <span>این گله اینجا</span>
                      <span style={{ opacity: 0.75, minWidth: 60, textAlign: 'left' }}>({fmt.count(z.capacity)} ظرفیت)</span>
                    </>
                  ) : (
                    <>
                      <span style={{ opacity: 0.6 }}>خالی</span>
                      <span style={{ opacity: 0.75, minWidth: 60, textAlign: 'left' }}>({fmt.count(z.capacity)} ظرفیت)</span>
                    </>
                  )}
                </span>
              </div>
            );
          })}
        </div>
      )}

      <div style={{ paddingTop: 6, marginTop: 6, borderTop: '1px dashed currentColor', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 'var(--sp-2)', flexWrap: 'wrap' }}>
        <span>این گله: <b>{fmt.count(hallCapacity.total - hallCapacity.current)}</b> {t('bird')}</span>
        <span style={{ fontWeight: 700 }}>
          مجموع {fmt.count(hallCapacity.total)} از {fmt.count(hallCapacity.capacity)}
          {' · '}
          {hallCapacity.over > 0
            ? <span style={{ color: 'var(--danger)' }}>اضافه {fmt.count(hallCapacity.over)}</span>
            : <span>{fmt.count(hallCapacity.remaining)} خالی</span>}
        </span>
      </div>
    </div>
  );
}
