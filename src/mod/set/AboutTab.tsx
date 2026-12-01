import { t } from '../../shr/domain/dictionary';
import { OptionIcon } from '../../shr/components/OptionIcon';
import { useFormat } from '../../shr/units/useFormat';
import { useSet } from './store';
import { safeStorage } from '../../shr/utils/storage';
import { StatCard, LinkRow } from './components/AboutCards';
import FaqModal from './components/FaqModal';
import GuideModal from './components/GuideModal';
import { FAQS } from './data-about';
import { useState } from 'react';
import { Btn, Modal, Tag } from '../../shr/components/ui';
import { showConfirmAsync, showAlert, showSuccess } from '../../cor/store/dialog';
import { toFa } from '../../shr/utils/fa';
import { Section, SubSection } from './helpers';
import { showToast } from '../../cor/store/toast';
import { UI_TOKENS } from '../../shr/ui/uiTokens';
import { AppIcon } from '../../shr/icons/AppIcons';

export default function AboutTab() {
  const fmt = useFormat();
  const resetHelpBanners = () => {
    try {
      const keys = Object.keys(localStorage).filter(k => k.startsWith('help-banner-'));
      keys.forEach(k => localStorage.removeItem(k));
      showSuccess('همه راهنماها دوباره فعال شدند. اکنون در صفحات مربوطه نمایش داده می‌شوند.');
    } catch {
      /* silent */
    }
  };

  const reset = useSet(s => s.reset);
  const [openFaq, setOpenFaq] = useState(false);
  const [openGuide, setOpenGuide] = useState(false);
      
  const counts = {
    birds: (safeStorage.getJSON('pm-brd', {}) as { state?: { birds?: unknown[] } })?.state?.birds?.length || 0,
    breeds: (safeStorage.getJSON('pm-brd', {}) as { state?: { breeds?: unknown[] } })?.state?.breeds?.length || 0,
    suppliers: (safeStorage.getJSON('pm-pur', {}) as { state?: { suppliers?: unknown[] } })?.state?.suppliers?.length || 0,
    purchases: (safeStorage.getJSON('pm-pur', {}) as { state?: { purchases?: unknown[] } })?.state?.purchases?.length || 0,
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-4)' }}>

      {/* ═══ ۱. درباره برنامه ═══ */}
      <Section title="درباره‌ی برنامه">
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          padding: '4px 0',
        }}>
          <div style={{
            width: 56, height: 56, borderRadius: 'var(--r-lg)',
            background: 'linear-gradient(135deg, var(--accent), color-mix(in srgb, var(--accent) 70%, black))',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 28, color: '#fff', fontWeight: 700,
            flexShrink: 0,
          }} aria-hidden="true"><OptionIcon icon="chicken" prefer="svg" size={UI_TOKENS.icon.galleryCard} /></div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 'var(--fs-md)', fontWeight: 700 }}>
              مدیریت مرغداری
            </div>
            <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--muted)', marginTop: 2 }}>
              نسخه ۰.۹.۱ • PWA آفلاین
            </div>
          </div>
          <Tag tone="green">آخرین</Tag>
        </div>
      </Section>

      {/* ═══ ۲. آمار شما (بصری) ═══ */}
      <Section title="آمار شما">
        <div style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: 8,
        }}>
          <StatCard icon="chicken" value={counts.birds} label={t('bird')} tone="accent" />
          <StatCard icon="tag" value={counts.breeds} label={t('breed')} tone="info" />
          <StatCard icon="contact_user" value={counts.suppliers} label={t('seller')} tone="purple" />
          <StatCard icon="monthly_purchase" value={counts.purchases} label={t('purchase')} tone="warn" />
        </div>
      </Section>

      {/* ═══ ۳. راهنما و آموزش ═══ */}
      <Section title="راهنما و آموزش">
        <LinkRow icon="alert_info" label={`سؤالات متداول (${fmt.count(FAQS.length)})`} onClick={() => setOpenFaq(true)} />
        <LinkRow icon="ui_guide_book" label="راهنمای کاربری" onClick={() => setOpenGuide(true)} />
        <LinkRow icon="reminder" label="نمایش مجدد راهنماهای صفحه‌ها" onClick={resetHelpBanners} />
        <LinkRow
          icon="other"
          label="بازنشانی آموزش اولیه"
          onClick={() => {
            safeStorage.remove('pm-onboarding-done');
            showToast('آموزش اولیه بازنشانی شد — صفحه را رفرش کنید', 'info');
          }}
        />
      </Section>


      {/* ═══ ۴. ارتباط و اطلاعات ═══ */}
      <Section title="ارتباط و اطلاعات">
        <LinkRow icon="ui_feedback_mail" label="ارسال بازخورد" onClick={() => showToast('ارسال بازخورد — در گام بعدی', 'info')} />
        <LinkRow icon="ui_update_sync" label="بررسی بروزرسانی" onClick={() => showToast('بررسی بروزرسانی — در گام بعدی', 'info')} />
        <LinkRow icon="ui_terms_doc" label="شرایط استفاده" onClick={() => showToast('شرایط استفاده — در گام بعدی', 'info')} />
        <LinkRow icon="ui_privacy_lock" label="سیاست حریم خصوصی" onClick={() => showToast('حریم خصوصی — در گام بعدی', 'info')} />
      </Section>

      {/* ═══ ۵. عملیات حساس ═══ */}
      <Section title="عملیات حساس">
        <SubSection label="بازنشانی" icon="alert_critical" />
        <Btn
          full
          variant="danger"
          onClick={async () => {
            if (await showConfirmAsync(t('action_confirm'), 'بازنشانی تنظیمات به حالت اولیه؟', { danger: true, confirmText: t('label_yes') })) {
              reset();
              location.reload();
            }
          }}
        >
          بازنشانی تنظیمات به پیش‌فرض
        </Btn>
      </Section>

      {/* فوتر */}
      <div style={{
        textAlign: 'center',
        fontSize: 'var(--fs-xs)',
        color: 'var(--dim)',
        padding: '10px 0',
      }}>
        ساخته‌شده برای مرغداری ایران 🇮🇷
        <br />
        با <AppIcon name="ui_sparkles" size="1em" /> برای کسب‌وکار شما
      </div>

    </div>
  );
}
