import { OptionIcon } from '../../shr/components/OptionIcon';
/**
 * cards.tsx — helperهای مشترک: SectionTitle، KpiCard، MiniStat، MiniEmpty
 */
import type { ReactNode } from 'react';import { isValidIconKey } from '../../shr/icons/AppIcons';
import { resolveSemanticIconKey } from '../../shr/icons/semanticConcepts';
import { UI_TOKENS, type SemanticTone } from '../../shr/ui/uiTokens';

export function SectionTitle({ children, icon }: { children: ReactNode; icon?: string }) {
  return (
    <div style={{
      paddingTop: 12, marginTop: 4,
      borderTop: '1px dashed var(--border)',
      fontSize: 'var(--fs-base)', fontWeight: 600,
      color: 'var(--text)', letterSpacing: '.3px',
      display: 'flex', alignItems: 'center', gap: 6
    }}>
      {icon ? <OptionIcon icon={isValidIconKey(icon) ? icon : resolveSemanticIconKey(icon)} size={UI_TOKENS.icon.sectionHeader} moduleId="dsh" /> : null}
      <span>{children}</span>
    </div>
  );
}

export { KpiCard } from '../../shr/components/ui/KpiCard';

export { MiniStat } from '../../shr/components/ui/MiniStat';


export { MiniEmpty } from '../../shr/components/ui/MiniEmpty';

export { formatKpiMoney } from '../../shr/components/ui/KpiCard';
