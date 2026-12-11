/** StatBox — نمایش آمار کوچک و inline (مثلاً: تعداد نژاد: ۵) */
import { OptionIcon } from '../OptionIcon';
import { UI_TOKENS, toCssToneVars } from '../../../shr/ui/uiTokens';
export function StatBox({ icon, value, label, tone = 'default' }: { icon?: string; value: string; label: string; tone?: 'default' | 'accent' | 'warn' | 'danger' | 'info' | 'purple' }) {
  const fg = tone === 'default' ? 'var(--text)' : toCssToneVars(tone).fg;
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, whiteSpace: 'nowrap', maxWidth: '40%', overflow: 'hidden' }}>
      {icon && <OptionIcon icon={icon} size={UI_TOKENS.icon.fieldControl} capsuleTone={tone === 'default' ? undefined : tone} />}
      <span style={{ color: 'var(--muted)', overflow: 'hidden', textOverflow: 'ellipsis' }}>{label}:</span>
      <b style={{ color: fg, fontWeight: 700, direction: 'ltr', overflow: 'hidden', textOverflow: 'ellipsis' }}>{value}</b>
    </span>
  );
}
