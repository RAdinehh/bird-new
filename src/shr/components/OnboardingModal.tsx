import { t } from '../domain/dictionary';
import { renderMaybeIcon } from './OptionIcon';
import { OptionIcon } from './OptionIcon';
import { useState } from 'react';
import { Btn } from './ui';

const TYPES = [
  { id: 'layer', label: t('farm_layer'), icon: undefined },
  { id: 'broiler', label: t('farm_broiler'), icon: undefined },
  { id: 'breeder', label: t('farm_breeder'), icon: undefined },
  { id: 'hatchery', label: 'جوجه‌کشی', icon: undefined },
];

export default function OnboardingModal({ onClose, onFinish }: { onClose: () => void; onFinish: (t: string) => void }) {
  const [step, setStep] = useState(0);
  const [ft, setFt] = useState('layer');
  const total = 3;
  const titles = ['خوش آمدید', 'نوع فعالیت', 'آماده شروع'];
  const bodies = [
    'این نرم‌افزار برای مدیریت گله‌ها، سالن‌ها، معاملات، انبار و گزارش‌های پرورش پرندگان طراحی شده است. تمام اطلاعات روی دستگاه شما و به صورت کاملاً آفلاین ذخیره می‌شود.',
    'نوع پرورش اصلی خود را انتخاب کنید تا نقطه شروع و تنظیمات پایه متناسب با کار شما در نظر گرفته شود. هر زمان بخواهید می‌توانید در تنظیمات آن را تغییر دهید.',
    'ترتیب پیشنهادی برای شروع بدون خطا: ۱) تعریف نوع پرنده و نژاد ۲) ساخت سالن‌ها ۳) ثبت مخاطبین (فروشنده، مشتری، کارگر) ۴) ثبت معاملات یا ساخت گله. دکمه «؟» در هر صفحه راهنمای همان بخش را نشان می‌دهد.',
  ];

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 200, background: 'var(--overlay)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div style={{ background: 'var(--card-solid)', border: '1px solid var(--border)', borderRadius: 'var(--r-2xl)', width: '100%', maxWidth: 420, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', borderBottom: '1px solid var(--border)' }}>
          <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--muted)', fontWeight: 700 }}>{t('growth_stage')} {step + 1} از {total}</div>
          <button onClick={onClose} aria-label={t('action_close')} style={{ width: 36, height: 36, borderRadius: 'var(--r-md)', background: 'var(--btn-bg)', border: '1px solid var(--border)', color: 'var(--muted)', cursor: 'pointer', fontSize: 15, padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, fontFamily: 'inherit' }}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" style={{ display: 'block' }}><path d="M18 6 6 18M6 6l12 12" /></svg></button>
        </div>
        <div style={{ padding: '24px 20px', display: 'flex', flexDirection: 'column', gap: 16, alignItems: 'center' }}>
          <div style={{ fontSize: 56, width: 100, height: 100, background: 'var(--accent-soft)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><OptionIcon icon={step === 0 ? 'ui_wave' : step === 1 ? 'chicken' : 'ui_sparkles'} size={52} /></div>
          <div style={{ fontSize: 'var(--fs-xl)', fontWeight: 700, textAlign: 'center' }}>{titles[step]}</div>
          <div style={{ fontSize: 'var(--fs-sm)', color: 'var(--muted)', textAlign: 'center', lineHeight: 1.9 }}>{bodies[step]}</div>
          {step === 1 && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, width: '100%' }}>
              {TYPES.map(t => (
                <button key={t.id} onClick={() => setFt(t.id)} style={{ padding: '10px', background: ft === t.id ? 'var(--accent-soft)' : 'var(--input-bg)', border: '1.5px solid ' + (ft === t.id ? 'var(--accent-border)' : 'var(--border)'), borderRadius: 'var(--r-md)', cursor: 'pointer', fontFamily: 'inherit', color: ft === t.id ? 'var(--accent)' : 'var(--text)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                  <span style={{ fontSize: 20 }}>{renderMaybeIcon(t.icon, 20)}</span>
                  <span style={{ fontSize: 'var(--fs-sm)', fontWeight: 700 }}>{t.label}</span>
                </button>
              ))}
            </div>
          )}
        </div>
        <div style={{ display: 'flex', gap: 6, justifyContent: 'center', padding: '4px 20px' }}>
          {[0, 1, 2].map(i => (
            <div key={i} style={{ width: i === step ? 20 : 8, height: 8, borderRadius: 4, background: i === step ? 'var(--accent)' : 'var(--dim)' }} />
          ))}
        </div>
        <div style={{ padding: '16px 20px 20px', display: 'flex', gap: 8, borderTop: '1px solid var(--border)' }}>
          {step > 0 && <Btn onClick={() => setStep(s => s - 1)} style={{ flex: 1 }}>قبلی</Btn>}
          {step < 2 ? <Btn variant="primary" onClick={() => setStep(s => s + 1)} style={{ flex: 1 }}>بعدی</Btn> : <Btn variant="primary" onClick={() => onFinish(ft)} style={{ flex: 1 }}>شروع کار</Btn>}
        </div>
      </div>
    </div>
  );
}
