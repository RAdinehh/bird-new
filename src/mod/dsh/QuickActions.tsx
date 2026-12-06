import { t } from '../../shr/domain/dictionary';
// QuickActions.tsx - بخش 9: دسترسی سریع
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { SectionTitle } from './cards';
import { OptionIcon } from '../../shr/components/OptionIcon';
import { isValidIconKey } from '../../shr/icons/AppIcons';
import { resolveSemanticIconKey } from '../../shr/icons/semanticConcepts';
import { UI_TOKENS } from '../../shr/ui/uiTokens';

function QuickAction({ icon, label, onClick }: { icon: React.ReactNode; label: string; onClick: () => void }) {
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onClick}
      style={{
        background: 'var(--card)',
        border: '1px solid var(--border)',
        borderRadius: 'var(--r-md)',
        padding: '8px 6px',
        textAlign: 'center',
        cursor: 'pointer'
      }}
    >
      <OptionIcon icon={typeof icon === 'string' ? (isValidIconKey(icon) ? icon : resolveSemanticIconKey(icon)) : icon} size={UI_TOKENS.icon.sectionHeader} moduleId="dsh" />
      <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text)', marginTop: 4, fontWeight: 600 }}>
        {label}
      </div>
    </div>
  );
}

export default function QuickActions() {
  const nav = useNavigate();
  return (
    <>
      <SectionTitle icon="ui_modules_grid">دسترسی سریع</SectionTitle>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 4 }}>
        <QuickAction icon="breed" label="پرنده و نژاد" onClick={() => nav('/brd')} />
        <QuickAction icon="hall" label="سالن‌ها" onClick={() => nav('/hal')} />
        <QuickAction icon="flock" label="گله‌ها" onClick={() => nav('/flk')} />
        <QuickAction icon="inventory" label={t('inventory')} onClick={() => nav('/whs')} />
        <QuickAction icon="daily_log" label={t('action_daily_log')} onClick={() => nav('/dlg')} />
        <QuickAction icon="deal_partnership" label={t('trades')} onClick={() => nav('/tra')} />
      </div>
    </>
  );
}
