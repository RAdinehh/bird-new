import { OptionIcon } from '../../../shr/components/OptionIcon';
/**
 * StockAlertCard — کارت هشدار انبار
 */
import { useFormat } from '../../../shr/units/useFormat';

import { toFa } from '../../../shr/utils/fa';
import { UI_TOKENS } from '../../../shr/ui/uiTokens';

interface Props {
  stockAlerts: number;
  nav: (p: string) => void;
}

export default function StockAlertCard({ stockAlerts, nav }: Props) {
  const fmt = useFormat();
  if (stockAlerts === 0) return null;
  return (
    <>
{/* ============ ۸. هشدار انبار ============ */}
            {stockAlerts > 0 ? (
              <div role="button" tabIndex={0}
                onClick={() => nav('/whs')}
                style={{
                  padding: 'var(--pad-card)',
                  background: 'var(--warn-soft)',
                  border: '1px solid var(--warn)',
                  borderRadius: 'var(--r-md)',
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  cursor: 'pointer'
                }}
              >
                <span style={{ fontSize: 'var(--fs-sm)', color: 'var(--warn)', fontWeight: 700 }}>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><OptionIcon icon="inventory" size={UI_TOKENS.icon.inlineHint} moduleId="dsh" /><span>هشدار انبار</span></span>
                </span>
                <span style={{ fontSize: 'var(--fs-md)', color: 'var(--warn)', fontWeight: 700 }}>
                  {fmt.count(stockAlerts)} قلم
                </span>
              </div>
            ) : null}
    </>
  );
}
