/**
 * ============================================================================
 * [MANDATORY GOVERNANCE GATE — READ BEFORE EDITING ANY FILE]
 * 1. Executable Laws (Zero Duplicate Rules [LAW-DEDUP]):
 *    - src/test/constitution-laws.test.ts ([LAW-L1..L14], [LAW-DEL], [LAW-SEAL])
 *    - src/test/icon-integrity.test.ts ([U1..U5], [A4..A6])
 *    - src/test/domain-dictionary-guard.test.ts
 * 2. Engineering & Research Protocol (Zero-Guesswork + Global Benchmark):
 *    - Before building or fixing any feature: inspect actual codebase files first
 *      (NEVER guess), compare against global industry standards (list Strengths
 *      to preserve & Weaknesses to fix), and deliver a complete root-cause fix.
 *    - Use TypeScript AST (ts.createSourceFile) for structural edits — NO multi-line regex.
 * 3. Mandatory Ship Gate: bash scripts/ship.sh "<commit message>"
 * ============================================================================
 */
import { t } from './shr/domain/dictionary';
import {useEffect, useState, useLayoutEffect } from 'react';
import { safeStorage } from './shr/utils/storage';
import { BrowserRouter, useLocation } from 'react-router-dom';
import { useSet } from './mod/set/store';
import { useDlg } from './mod/dlg/store';
import { useFlk } from './mod/flk/store';
import { useWhs } from './mod/whs/store';
import { useTra } from './mod/tra/store';
import { useEgg } from './mod/egg/store';
import { useBrd } from './mod/brd/store';
import { useHal } from './mod/hal/store';
import { useCtc } from './mod/ctc/store';
import { useFed } from './mod/fed/store';
import { useInc } from './mod/inc/store';
import { applyTheme } from './cor/theme/applyTheme';
import { useUI } from './cor/store/ui';
import Header from './shr/components/Header';
import BottomNav from './shr/components/BottomNav';
import MenuDrawer from './shr/components/MenuDrawer';
import HelpModal from './shr/components/HelpModal';
import ShortcutsModal from './shr/components/ShortcutsModal';
import DialogHost from './shr/components/DialogHost';
import ToastHost from './shr/components/ToastHost';
import AppRouter from './cor/router/AppRouter';
import ErrorBoundary from './shr/components/ErrorBoundary';
import { useKeyboard } from './shr/hooks/useKeyboard';
import { OptionIcon } from './shr/components/OptionIcon';
import { useKeyboardSafeFocus } from './shr/hooks/useKeyboardSafeFocus';
import { useAutoBackup } from './shr/hooks/useAutoBackup';
import OnboardingModal from './shr/components/OnboardingModal';
import LockScreen from './shr/components/LockScreen';
import { UI_TOKENS } from './shr/ui/uiTokens';
import { useAutoLock } from './shr/hooks/useAutoLock';
import DebugPanel from './cor/events/DebugPanel';
import FloatingAdd from './cor/ui/FloatingAdd';

const TITLES: Record<string, string> = {
  '/': t('dashboard_overview'), '/brd': 'پرنده‌ها و نژادها', '/hal': 'سالن‌ها', '/flk': 'گله‌ها',
  '/inc': 'جوجه‌کشی', '/egg': 'تخم‌ها', '/dlg': t('action_daily_log'), '/whs': t('inventory'),
  '/fed': 'جیره‌نویسی', '/rep': 'گزارش‌ها', '/ctc': 'مخاطبین',
  '/alt': 'هشدارها',
  '/cal': t('calendar_view'),
  '/doc': 'اسناد و فایل‌ها', '/arc': t('action_archive'), '/set': t('settings'), '/tra': t('trades')
};

const FIRST_VISIT_KEY = 'pm-onboarding-done';

function Layout() {
  const loc = useLocation();
  const title = TITLES[loc.pathname] ?? 'مدیریت مرغداری';
  // پنهان کردن هدر اصلی در صفحه‌های detail (خودشون Back دارن)
  const isDetailPage = /^\/set\/standards\/.+/.test(loc.pathname);
  useKeyboard();
  useKeyboardSafeFocus();
  useAutoBackup();

  // اسکرول به بالا موقع ناوبری (بجای remount کردن main)
  useLayoutEffect(() => {
    window.scrollTo(0, 0);
  }, [loc.pathname]);

  return (
    <div style={{
      maxWidth: 480, margin: '0 auto', minHeight: '100svh', paddingBottom: 80, boxSizing: 'border-box'
    }}>
      {!isDetailPage && <Header title={title} />}
      <MenuDrawer />
      <HelpModal />
      <ShortcutsModal />
      <FloatingAdd />
      <ToastHost />
      <DialogHost />
      <main>
        <ErrorBoundary key={loc.pathname}>
          <AppRouter />
        </ErrorBoundary>
      </main>
      <BottomNav />
      <DebugPanel />
    </div>
  );
}


function LoadingScreen() {
  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: '100svh',
      gap: 16,
      padding: 24,
    }}>
      <div><OptionIcon icon="chicken" size={UI_TOKENS.icon.heroEmpty} /></div>
      <div style={{ fontSize: 'var(--fs-md)', fontWeight: 700, color: 'var(--text)' }}>
        مدیریت مرغداری
      </div>
      <div style={{ fontSize: 'var(--fs-sm)', color: 'var(--muted)' }}>
        در حال بارگذاری...
      </div>
    </div>
  );
}

export default function App() {
  const settings = useSet();
  const dlgLoading = useDlg((s) => s.isLoading);
  const flkLoading = useFlk((s) => s.isLoading);
  const whsLoading = useWhs((s) => s.isLoading);
  const traLoading = useTra((s) => s.isLoading);
  const eggLoading = useEgg((s) => s.isLoading);
  const brdLoading = useBrd((s) => s.isLoading);
  const halLoading = useHal((s) => s.isLoading);
  const ctcLoading = useCtc((s) => s.isLoading);
  const fedLoading = useFed((s) => s.isLoading);
  const incLoading = useInc((s) => s.isLoading);
  const isLoading =
    dlgLoading || flkLoading || whsLoading || traLoading || eggLoading ||
    brdLoading || halLoading || ctcLoading || fedLoading || incLoading;
  const [showLoading, setShowLoading] = useState(false);
  const theme = settings.theme;  // single source of truth
  const { locked, unlock } = useAutoLock();

  const openHelp = useUI((s) => s.openHelp);
  const flocksCount = useFlk((s) => s.flocks?.length || 0);
  const birdsCount = useBrd((s) => s.birds?.length || 0);
  const hallsCount = useHal((s) => s.halls?.length || 0);
  const contactsCount = useCtc((s) => s.contacts?.length || 0);
  const invoicesCount = useTra((s) => s.invoices?.length || 0);

  useEffect(() => {
    if (isLoading) return;
    const isFreshApp =
      flocksCount === 0 &&
      birdsCount === 0 &&
      hallsCount === 0 &&
      contactsCount === 0 &&
      invoicesCount === 0;
    const dontShow = safeStorage.get("pm-help-dont-show") === "1";
    if (isFreshApp && !dontShow) {
      openHelp();
    }
  }, [isLoading, flocksCount, birdsCount, hallsCount, contactsCount, invoicesCount, openHelp]);

  // اعمال تم
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  // اعمال تنظیمات ظاهر — رنگ اصلی، فونت، انیمیشن، کنتراست
  useEffect(() => {
    applyTheme(
      theme,
      settings.accentColor,
      settings.fontSizePercent || 100,
      settings.animations,
      settings.lowPowerMode,
      settings.highContrast,
      settings.density,
      settings.uiStyle || 'classic'
    );
  }, [
    theme,
    settings.accentColor,
    settings.fontSizePercent,
    settings.animations,
    settings.lowPowerMode,
    settings.highContrast,
    settings.density,
    settings.uiStyle
  ]);

  // 🆕 نشان دادن صفحه لودینگ فقط اگر بارگذاری > ۲۰۰ms طول بکشد (ضد فلیکر)
  useEffect(() => {
    if (!isLoading) {
      setShowLoading(false);
      return;
    }
    const timer = setTimeout(() => setShowLoading(true), 200);
    return () => clearTimeout(timer);
  }, [isLoading]);

  // 🆕 شبکه ایمنی: اگر بارگذاری > ۵ ثانیه طول کشید، اجباراً خارج شو
  useEffect(() => {
    const timer = setTimeout(() => {
      if (useDlg.getState().isLoading) {
        console.warn('[App] dlg hydration timeout — forcing isLoading=false');
        useDlg.setState({ isLoading: false });
      }
      if (useFlk.getState().isLoading) {
        console.warn('[App] flk hydration timeout — forcing isLoading=false');
        useFlk.setState({ isLoading: false });
      }
      if (useWhs.getState().isLoading) {
        console.warn('[App] whs hydration timeout — forcing isLoading=false');
        useWhs.setState({ isLoading: false });
      }
      if (useTra.getState().isLoading) {
        console.warn('[App] tra hydration timeout — forcing isLoading=false');
        useTra.setState({ isLoading: false });
      }
      if (useEgg.getState().isLoading) {
        console.warn('[App] egg hydration timeout — forcing isLoading=false');
        useEgg.setState({ isLoading: false });
      }
      for (const [name, store] of [
        ['brd', useBrd], ['hal', useHal], ['ctc', useCtc], ['fed', useFed], ['inc', useInc],
      ] as const) {
        if ((store.getState() as any).isLoading) {
          console.warn(`[App] ${name} hydration timeout — forcing isLoading=false`);
          (store.setState as any)({ isLoading: false });
        }
      }
    }, 5000);
    return () => clearTimeout(timer);
  }, []);

  // 🆕 دروازه لودینگ
  if (isLoading) {
    if (showLoading) return <LoadingScreen />;
    return <div style={{ minHeight: '100svh' }} />;
  }

  // قفل خودکار
  if (locked) return <LockScreen onUnlock={unlock} />;
  return (
    <BrowserRouter>
      <Layout />
    </BrowserRouter>
  );
}
