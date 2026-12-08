import { t } from '../../../shr/domain/dictionary';
import { OptionIcon } from '../../../shr/components/OptionIcon';
/**
 * UpcomingFlocks — گله‌های نزدیک به شروع تخم‌گذاری
 * طراحی: رینگ دایره‌ای + responsive (۱-۳ تک‌ستونه • ۴+ دو‌ستونه)
 * الگو: FOUNDATION-PATTERNS ب۲۲ + Bento+ (حذف Box-in-Box)
 */
import { useFormat } from '../../../shr/units/useFormat';
import { DEFAULT_LAYING_START, getAgeDays, getLayingStartDay } from '../store';
import type { Flock } from '../store';
import type { TabId } from '../types-flocks';
import type { useBreedStandard } from '../../../shr/hooks/useBreedStandard';
import { UI_TOKENS } from '../../../shr/ui/uiTokens';

type BreedStd = ReturnType<typeof useBreedStandard>;
type Fmt = ReturnType<typeof useFormat>;

export interface UpcomingFlocksProps {
  flocks: Flock[];
  breedStd: BreedStd;
  fmt: Fmt;
  tab?: TabId;
}

interface RingProps {
  pct: number;
  color: string;
  size?: number;
}

function Ring({ pct, color, size = 40 }: RingProps) {
  const fmt = useFormat();
  const r = (size / 2) - 4;
  const c = 2 * Math.PI * r;
  const offset = c - (Math.min(100, pct) / 100) * c;
  return (
    <svg className="pm-ui-upcoming-ring" width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ flexShrink: 0 }}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--border)" strokeWidth={4} />
      <circle
        cx={size / 2} cy={size / 2} r={r} fill="none"
        stroke={color} strokeWidth={4}
        strokeDasharray={c} strokeDashoffset={offset}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
        strokeLinecap="round"
      />
      <text x={size / 2} y={size / 2 + size * 0.09} textAnchor="middle"
        fontSize={size * 0.26} fontWeight="700" fill={color}>
        {fmt.count(Math.round(pct))}٪
      </text>
    </svg>
  );
}

export default function UpcomingFlocks({ flocks, breedStd, fmt, tab }: UpcomingFlocksProps) {
  const upcoming = flocks
    .filter(f => {
      if (f.status !== 'active') return false;
      if (f.paused) return false;
      if (f.type !== 'layer' && f.type !== 'breeder') return false;
      if (tab === 'layer' && f.type !== 'layer') return false;
      if (tab === 'breeder' && f.type !== 'breeder') return false;
      const std = breedStd.byBreedId(f.breedId);
      const startDay = getLayingStartDay(f, std?.biology?.layingStartDay ?? DEFAULT_LAYING_START);
      const age = getAgeDays(f);
      return age < startDay && age >= startDay - 60;
    })
    .sort((a, b) => getAgeDays(b) - getAgeDays(a))
    .slice(0, 12);

  if (upcoming.length === 0) return null;

  const isMulti = upcoming.length >= 4;

  const items = upcoming.map(f => {
    const age = getAgeDays(f);
    const std = breedStd.byBreedId(f.breedId);
    const startDay = getLayingStartDay(f, std?.biology?.layingStartDay ?? DEFAULT_LAYING_START);
    const remain = startDay - age;
    const pct = Math.min(100, (age / startDay) * 100);
    return { f, age, startDay, remain, pct };
  });

  return (
    <div className="pm-ui-upcoming" style={{
      background: 'var(--accent-soft)',
      border: '1px solid var(--accent-border)',
      borderRadius: 'var(--r-lg)',
      padding: '8px 10px',
    }}>
      {/* Header */}
      <div className="pm-ui-upcoming-header" style={{ display: 'flex', alignItems: 'center', gap: '4px', marginBottom: '6px' }}>
        <OptionIcon icon="expiring_soon" size={UI_TOKENS.icon.inlineHint} moduleId="flk" />
        <span className="pm-ui-upcoming-title" style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--accent)', flex: 1 }}>
          نزدیک به شروع تخم‌گذاری
        </span>
        <span className="pm-ui-upcoming-badge" style={{
          fontSize: 'var(--fs-2xs)', fontWeight: 700,
          background: 'var(--accent)', color: 'var(--avatar-text, #fff)',
          padding: '1px 7px', borderRadius: 'var(--r-sm)',
        }}>{fmt.count(items.length)}</span>
      </div>

      {/* Grid / List */}
      <div className="pm-ui-upcoming-list" data-multi={isMulti ? 'true' : 'false'} style={{
        display: isMulti ? 'grid' : 'flex',
        gridTemplateColumns: isMulti ? '1fr 1fr' : undefined,
        flexDirection: isMulti ? undefined : 'column',
        gap: '6px',
      }}>
        {items.map(({ f, age, startDay, remain, pct }) => {
          const isWarn = remain <= 14;
          const color = isWarn ? 'var(--warn)' : 'var(--accent)';

          if (isMulti) {
            return (
              <div key={f.id} className="pm-ui-upcoming-item" data-warn={isWarn ? 'true' : 'false'} style={{
                background: 'var(--card)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--r-md)',
                padding: '6px 8px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '4px',
                minWidth: 0,
                textAlign: 'center',
              }}>
                <Ring pct={pct} color={color} size={36} />
                <div style={{
                  fontSize: 'var(--fs-sm)', fontWeight: 700,
                  whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                  width: '100%',
                }}>{f.name}</div>
                <div className="pm-ui-upcoming-remain" style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color, lineHeight: 1.1 }}>
                  {fmt.int(remain)}
                  <div style={{ fontSize: 'var(--fs-2xs)', fontWeight: 500, color: 'var(--muted)', marginTop: 1 }}>{t('days_remaining')}</div>
                </div>
              </div>
            );
          }

          return (
            <div key={f.id} className="pm-ui-upcoming-item" data-warn={isWarn ? 'true' : 'false'} style={{
              background: 'var(--card)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--r-md)',
              padding: '8px 10px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              minWidth: 0,
            }}>
              <Ring pct={pct} color={color} size={36} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{
                  fontSize: 'var(--fs-base)', fontWeight: 700, marginBottom: 4,
                  whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                }}>{f.name}</div>
                <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--muted)', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <span>سن: <b style={{ color: 'var(--text)' }}>{fmt.count(age)}</b> {t('unit_day')}</span>
                  <span aria-hidden>·</span>
                  <span>شروع: <b style={{ color: 'var(--text)' }}>{fmt.count(startDay)}</b> {t('unit_day')}</span>
                </div>
              </div>
              <div className="pm-ui-upcoming-remain" style={{
                flexShrink: 0, textAlign: 'center', lineHeight: 1.1, color,
              }}>
                <div style={{ fontSize: 'var(--fs-xl)', fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>{fmt.int(remain)}</div>
                <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--muted)', marginTop: 2 }}>{t('days_remaining')}</div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
