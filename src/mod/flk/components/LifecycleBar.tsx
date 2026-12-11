/**
 * LifecycleBar — نوار چرخه زندگی گله
 * Progress Fill: پس‌زمینه سفید + فیلد رنگی تا موقعیت فعلی
 * رنگ فیلد = رنگ مرحله فعلی • خط تیره = موقعیت
 */
import type { FlockType } from '../store';

interface Props {
  type: FlockType;
  ageDays: number;
  endOfCycleDay: number | null;
  layingStartDay?: number | null;
}

export default function LifecycleBar({ type, ageDays, endOfCycleDay, layingStartDay }: Props) {
  const cycle = endOfCycleDay && endOfCycleDay > 0
    ? endOfCycleDay
    : (type === 'broiler' ? 42 : 700);

  const start = layingStartDay && layingStartDay > 0 ? layingStartDay : 140;
  const stages = type === 'broiler'
    ? [
        { color: 'var(--info)',   endDay: 7 },
        { color: 'var(--warn)',   endDay: 21 },
        { color: 'var(--accent)', endDay: 42 },
      ]
    : [
        { color: 'var(--accent)', endDay: 28 },          // جوجه: سبز
        { color: 'var(--info)',   endDay: start - 14 },  // نیمچه: آبی
        { color: 'var(--warn)',   endDay: start },       // پیش‌تخم‌گذار: نارنجی
        { color: 'var(--accent)', endDay: cycle },       // تخم‌گذار: سبز
      ];

  // مرحله فعلی
  let currentIdx = 0;
  for (let i = 0; i < stages.length; i++) {
    if (ageDays <= stages[i].endDay) {
      currentIdx = i;
      break;
    }
    currentIdx = i;
  }

  const currentColor = stages[currentIdx].color;

  // طیف تدریجی و ملایم سبز در مرحله تخم‌گذاری: با نزدیک شدن به پایان چرخه کمی عمیق‌تر می‌شود
  const isLayingStage = type !== 'broiler' && currentIdx === 3;
  const layingProgress = isLayingStage
    ? Math.min(1, Math.max(0, (ageDays - start) / Math.max(1, cycle - start)))
    : 0;
  const deepMix = Math.round(layingProgress * 22);
  const fillBackground = isLayingStage
    ? `linear-gradient(270deg, color-mix(in srgb, var(--accent) 72%, var(--card-solid)) 0%, color-mix(in srgb, var(--accent) ${100 - deepMix}%, color-mix(in srgb, var(--accent) 55%, black)) 100%)`
    : currentColor;

  // موقعیت دقیق بر اساس سن (نه مرکز مرحله)
  const pos = Math.min(100, Math.max(0, (ageDays / cycle) * 100));

  return (
    <div
      className="pm-ui-lifecycle"
      role="progressbar"
      aria-valuenow={Math.round(pos)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={`سن گله: روز ${ageDays} از ${cycle}`}
      style={{
        position: 'relative',
        height: 16,
        background: 'var(--bg)',
        borderRadius: 'var(--r-sm)',
        overflow: 'hidden',
        border: '1px solid var(--border)',
      }}
    >
      {/* فیلد رنگی — از راست تا موقعیت فعلی (RTL) */}
      <div
        className="pm-ui-lifecycle-fill"
        style={{
          position: 'absolute',
          top: 0,
          bottom: 0,
          right: 0,
          width: `${pos}%`,
          background: fillBackground,
          transition: 'width 200ms ease-out',
        }}
      />

      {/* خط نشانگر موقعیت — نازک و تیره */}
      <div
        className="pm-ui-lifecycle-marker"
        aria-hidden="true"
        style={{
          position: 'absolute',
          top: 0,
          bottom: 0,
          right: `${pos}%`,
          width: 2,
          background: 'var(--text)',
          transform: 'translateX(50%)',
          pointerEvents: 'none',
        }}
      />
    </div>
  );
}
