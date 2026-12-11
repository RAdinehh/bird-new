import { toTagTone } from '../../../shr/ui/uiTokens';
import { OptionIcon } from '../../../shr/components/OptionIcon';
import { resolveAlertIcon } from '../../alt/resolveAlertIcon';
/**
 * AlertList — لیست هشدارهای فعال Dashboard
 */
import { useFormat } from '../../../shr/units/useFormat';

import { Tag } from '../../../shr/components/ui';
import { toFa } from '../../../shr/utils/fa';
import { LEVEL_ICON, LEVEL_LABEL } from '../../alt/store';
import type { AlertLevel } from '../../alt/store';
import { UI_TOKENS } from '../../../shr/ui/uiTokens';

interface Props {
  active: Array<{ level: AlertLevel; [k: string]: any }>;
  counts: Record<string, number>;
  nav: (p: string) => void;
}

export default function AlertList({ active, counts, nav }: Props) {
  const fmt = useFormat();
  if (active.length === 0) return null;
  return (
    <>
{/* ============ ۵. هشدارها ============ */}
            {active.length > 0 ? (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '4px 4px 8px' }}>
                  <span style={{ fontSize: 'var(--fs-base)', fontWeight: 700, color: 'var(--text)' }}>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><OptionIcon icon="alert_bell" size={UI_TOKENS.icon.sectionHeader} moduleId="dsh" /><span>هشدارهای فعال</span></span> ({fmt.count(counts.total)})
                  </span>
                  <span onClick={() => nav('/alt')} style={{ fontSize: 'var(--fs-xs)', color: 'var(--accent)', cursor: 'pointer' }}>
                    مشاهده همه ←
                  </span>
                </div>
                <div style={{
                  background: 'var(--card)',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--r-lg)',
                  overflow: 'hidden'
                }}>
                  {active.map((a, i) => (
                    <div
                      key={a.id}
                      onClick={() => nav('/alt')}
                      style={{
                        padding: 'var(--pad-card)',
                        borderBottom: i < active.length - 1 ? '1px solid var(--border)' : 'none',
                        display: 'flex', alignItems: 'center', gap: 10,
                        cursor: 'pointer'
                      }}
                    >
                      <OptionIcon icon={resolveAlertIcon(a)} size={UI_TOKENS.icon.fieldControl} moduleId="dsh" />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{
                          fontSize: 'var(--fs-sm)', fontWeight: 600,
                          whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'
                        }}>
                          {a.title}
                        </div>
                        <div style={{
                          fontSize: 'var(--fs-xs)', color: 'var(--muted)', marginTop: 2,
                          whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'
                        }}>
                          {a.message}
                        </div>
                      </div>
                      <Tag tone={toTagTone(a.level === 'critical' ? 'danger' : a.level === 'important' ? 'warn' : 'info')}>
                        {LEVEL_LABEL[a.level]}
                      </Tag>
                    </div>
                  ))}
                </div>
              </>
            ) : null}
    </>
  );
}
