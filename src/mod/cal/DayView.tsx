import { IconPin, IconBell } from '../../shr/icons';
import { useFormat } from '../../shr/units/useFormat';
import { eventsOfDay, type CalEvent } from './store';
import { useManual } from './manual';
import ManualEventCard from './ManualEventCard';
import { toFa } from '../../shr/utils/fa';
import { AutoEventCard } from './helpers';
import { OptionIcon } from '../../shr/components/OptionIcon';
import { UI_TOKENS } from '../../shr/ui/uiTokens';

interface Props {
  date: string;
  events: CalEvent[];
  onBack: () => void;
  onChanged?: () => void;
}

export default function DayView({ date, events, onBack, onChanged }: Props) {
  const fmt = useFormat();
  const manualAll = useManual(s => s.events);
  const manualDay = manualAll.filter(e => e.date === date);
  const autoEvents = eventsOfDay(events, date).filter(e => !e.id.startsWith('manual-'));

  const parts = date.split('/');
  const monthNames = ['فروردین','اردیبهشت','خرداد','تیر','مرداد','شهریور','مهر','آبان','آذر','دی','بهمن','اسفند'];
  const monthName = monthNames[parseInt(parts[1]) - 1] || '';

  const totalCount = manualDay.length + autoEvents.length;

  return (
    <div style={{ padding: 'var(--sp-3)', display: 'flex', flexDirection: 'column', gap: 'var(--sp-3)' }}>
      {/* هدر */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 10,
        background: 'var(--card)',
        border: '1px solid var(--border)',
        borderRadius: 'var(--r-lg)',
        padding: 'var(--pad-comfy)'
      }}>
        <button type="button" onClick={onBack} style={{
          width: 34, height: 34, borderRadius: 10,
          background: 'var(--btn-bg)', border: '1px solid var(--border)',
          color: 'var(--muted)', cursor: 'pointer',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          padding: 0, flexShrink: 0
        }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
            <path d="m9 18 6-6-6-6" />
          </svg>
        </button>

        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 'var(--fs-lg)', fontWeight: 700 }}>
            {fmt.code(parts[2])} {monthName} {fmt.code(parts[0])}
          </div>
          <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--muted)', marginTop: 2 }}>
            {fmt.count(totalCount)} رویداد
          </div>
        </div>
      </div>

      {/* رویدادهای دستی (اول — چون قابل ویرایش هستند) */}
      {manualDay.length > 0 ? (
        <div>
          <div style={{
            fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'var(--muted)',
            padding: '4px 4px 8px', display: 'flex', alignItems: 'center', gap: 6
          }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><IconPin size={13} /> رویدادهای شما</span>
            <span style={{ color: 'var(--dim)' }}>({fmt.count(manualDay.length)})</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {manualDay.map(m => (
              <ManualEventCard key={m.id} event={m} onChanged={onChanged || (() => {})} />
            ))}
          </div>
        </div>
      ) : null}

      {/* رویدادهای خودکار */}
      {autoEvents.length > 0 ? (
        <div>
          <div style={{
            fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'var(--muted)',
            padding: '4px 4px 8px', display: 'flex', alignItems: 'center', gap: 6
          }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><IconBell size={13} /> رویدادهای سیستم</span>
            <span style={{ color: 'var(--dim)' }}>({fmt.count(autoEvents.length)})</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {autoEvents.map(e => (
              <AutoEventCard key={e.id} event={e} />
            ))}
          </div>
        </div>
      ) : null}

      {/* خالی */}
      {totalCount === 0 ? (
        <div style={{
          padding: '40px 20px', textAlign: 'center',
          background: 'var(--card)', border: '1px solid var(--border)',
          borderRadius: 'var(--r-lg)'
        }}>
          <div style={{ marginBottom: 12, display: 'flex', justifyContent: 'center' }}><OptionIcon icon="date" size={UI_TOKENS.icon.heroEmpty} moduleId="cal" /></div>
          <div style={{ fontSize: 'var(--fs-base)', fontWeight: 700, marginBottom: 6 }}>
            رویدادی در این روز نیست
          </div>
          <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--muted)' }}>
            برای افزودن رویداد، از دکمه‌ی + استفاده کنید
          </div>
        </div>
      ) : null}
    </div>
  );
}

/** کارت رویدادهای سیستمی (بدون ویرایش) */