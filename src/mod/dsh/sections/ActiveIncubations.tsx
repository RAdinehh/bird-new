import { t } from '../../../shr/domain/dictionary';
import { OptionIcon } from '../../../shr/components/OptionIcon';
/**
 * ActiveIncubations — لیست جوجه‌کشی‌های فعال
 */
import { useFormat } from '../../../shr/units/useFormat';

import { Tag } from '../../../shr/components/ui';
import { toFa } from '../../../shr/utils/fa';
import { daysToHatch, isLockdown, isHatchWindow } from '../../inc/store';
import { UI_TOKENS, getDomainSemantic, toCssToneVars, toTagTone } from '../../../shr/ui/uiTokens';

interface Props {
  activeEntries: any[];
  birds: any[];
  nav: (p: string) => void;
}

export default function ActiveIncubations({ activeEntries, birds, nav }: Props) {
  const fmt = useFormat();
  if (activeEntries.length === 0) return null;
  return (
    <>
{/* ============ ۷. جوجه‌کشی فعال ============ */}
            {activeEntries.length > 0 ? (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '4px 4px 8px' }}>
                  <span style={{ fontSize: 'var(--fs-base)', fontWeight: 700, color: 'var(--text)' }}>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><OptionIcon icon="incubator" size={UI_TOKENS.icon.inlineHint} moduleId="dsh" /><span>جوجه‌کشی فعال</span></span> ({fmt.count(activeEntries.length)})
                  </span>
                  <span onClick={() => nav('/inc')} style={{ fontSize: 'var(--fs-xs)', color: 'var(--accent)', cursor: 'pointer' }}>
                    مشاهده ←
                  </span>
                </div>
                <div style={{
                  background: 'var(--card)',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--r-lg)',
                  overflow: 'hidden'
                }}>
                  {activeEntries.slice(0, 2).map((e, i) => {
                    const days = daysToHatch(e.expectedHatchDate);
                    const locked = isLockdown(e);
                    const window = isHatchWindow(e);
                    const bird = birds.find(b => b.id === e.birdId);

                    return (
                      <div
                        key={e.id}
                        onClick={() => nav('/inc')}
                        style={{
                          padding: 'var(--pad-card)',
                          borderBottom: i < Math.min(activeEntries.length, 2) - 1 ? '1px solid var(--border)' : 'none',
                          display: 'flex', alignItems: 'center', gap: 10,
                          cursor: 'pointer'
                        }}
                      >
                        <div style={{
                          width: 36, height: 36, borderRadius: 'var(--r-md)',
                          background: toCssToneVars(window ? getDomainSemantic('inc.lockdown').tone : locked ? 'warn' : getDomainSemantic('inc.fertile').tone).soft,
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          fontSize: 'var(--fs-md)', flexShrink: 0
                        }}><OptionIcon icon="fertile_egg" size={UI_TOKENS.icon.sectionHeader} moduleId="dsh" /></div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{
                            fontSize: 'var(--fs-sm)', fontWeight: 600,
                            whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'
                          }}>
                            {fmt.count(e.count || 0)} تخم — {bird?.name || '—'}
                          </div>
                          <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--muted)', marginTop: 2 }}>
                            {window ? <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><OptionIcon icon="hatch" size={UI_TOKENS.icon.inlineHint} moduleId="dsh" /> پنجره هچ</span> : locked ? <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><OptionIcon icon="ui_privacy_lock" size={UI_TOKENS.icon.inlineHint} moduleId="dsh" /> قرنطینه هچ</span> : fmt.day(days) + ' روز مانده'}
                          </div>
                        </div>
                        {window ? <Tag tone={toTagTone(getDomainSemantic('inc.lockdown').tone)}>{t('hatch')}</Tag> : locked ? <Tag tone={toTagTone('warn')}>قفل</Tag> : <Tag tone={toTagTone(getDomainSemantic('inc.near_hatch').tone)}>{fmt.day(days)} {t('unit_day')}</Tag>}
                      </div>
                    );
                  })}
                </div>
              </>
            ) : null}
    </>
  );
}
