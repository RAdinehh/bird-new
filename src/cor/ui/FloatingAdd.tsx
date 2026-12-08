/**
 * FloatingAdd — دکمه‌ی شناور دایره‌ای افزودن
 *
 * سه حالت:
 *   ۱. مخفی (config === null یا hidden)
 *   ۲. ثابت (wakeMode !== true)
 *   ۳. Wake (wakeMode === true): FAB ابتدا دیده می‌شه، با اسکرول تایمر ۳ث فعال و بعد از سکون محو می‌شه
 */
import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { useFabStore } from './fabStore';

const HIDE_DELAY_MS = 3000;
const CAPTURE_PASSIVE: AddEventListenerOptions = { capture: true, passive: true };
const CAPTURE_ONLY: EventListenerOptions = { capture: true };

export default function FloatingAdd() {
  const config = useFabStore((s) => s.config);
  const [isHidden, setIsHidden] = useState(false);
  const hasScrolled = useRef(false);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [pageScrollable, setPageScrollable] = useState(false);
  const [pageHasEmptyCTA, setPageHasEmptyCTA] = useState(false);

  useEffect(() => {
    const checkState = () => {
      const scrollable = document.documentElement.scrollHeight > window.innerHeight + 100;
      const emptyEls = Array.from(document.querySelectorAll('[data-empty-cta="true"]'));
      const hasVisibleCTA = emptyEls.some((el) => {
        if (!(el instanceof HTMLElement)) return false;
        const style = getComputedStyle(el);
        if (el.offsetParent === null && style.position !== 'fixed') return false;
        if (style.display === 'none' || style.visibility === 'hidden') return false;
        const rect = el.getBoundingClientRect();
        return (
          rect.top < window.innerHeight &&
          rect.bottom > 0 &&
          rect.left < window.innerWidth &&
          rect.right > 0 &&
          rect.width > 0 &&
          rect.height > 0
        );
      });
      setPageScrollable(scrollable);
      setPageHasEmptyCTA(hasVisibleCTA);
    };

    let rafId: number | null = null;
    const scheduleCheck = () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        rafId = null;
        checkState();
      });
    };

    checkState();
    scheduleCheck();
    window.addEventListener('resize', scheduleCheck);
    const observer = new MutationObserver(scheduleCheck);
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['style', 'class', 'hidden'],
    });

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', scheduleCheck);
      observer.disconnect();
    };
  }, [config]);

  const explicit = config?.wakeMode;
  const wakeMode =
    explicit === false
      ? false
      : explicit === true
        ? true
        : pageScrollable;

  useEffect(() => {
    hasScrolled.current = false;
    setIsHidden(false);
    if (hideTimer.current) {
      clearTimeout(hideTimer.current);
      hideTimer.current = null;
    }
  }, [wakeMode]);

  useEffect(() => {
    if (!wakeMode) return;

    const scheduleHide = () => {
      if (hideTimer.current) clearTimeout(hideTimer.current);
      hideTimer.current = setTimeout(() => setIsHidden(true), HIDE_DELAY_MS);
    };

    const onScroll = () => {
      hasScrolled.current = true;
      setIsHidden(false);
      scheduleHide();
    };

    const onTouch = () => {
      if (!hasScrolled.current) return;
      setIsHidden(false);
      scheduleHide();
    };

    document.addEventListener('scroll', onScroll, CAPTURE_PASSIVE);
    document.addEventListener('touchstart', onTouch, { passive: true });
    document.addEventListener('touchmove', onTouch, { passive: true });

    return () => {
      document.removeEventListener('scroll', onScroll, CAPTURE_ONLY);
      document.removeEventListener('touchstart', onTouch);
      document.removeEventListener('touchmove', onTouch);
      if (hideTimer.current) {
        clearTimeout(hideTimer.current);
        hideTimer.current = null;
      }
    };
  }, [wakeMode]);

  if (!config || config.hidden) return null;
  if (pageHasEmptyCTA) return null;

  const wakeStyle: CSSProperties = wakeMode
    ? {
        opacity: isHidden ? 0 : 1,
        transform: isHidden ? 'translateY(120px) scale(0.85)' : 'translateY(0) scale(1)',
        transition: 'transform .3s cubic-bezier(.4,0,.2,1), opacity .3s cubic-bezier(.4,0,.2,1)',
        pointerEvents: isHidden ? 'none' : 'auto',
      }
    : {};

  return (
    <button
      type="button"
      className="floating-add pm-fab"
      data-fab="true"
      data-hidden={isHidden ? 'true' : 'false'}
      onClick={config.onClick}
      aria-label={config.label}
      title={config.label}
      style={{
        position: 'fixed',
        bottom: 'calc(110px + env(safe-area-inset-bottom, 0px))',
        left: 16,
        zIndex: 'var(--z-fab, 30)' as unknown as number,
        width: 56,
        height: 56,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'var(--accent)',
        color: 'var(--avatar-text, #fff)',
        border: 'none',
        borderRadius: '50%',
        fontFamily: 'inherit',
        fontSize: 28,
        fontWeight: 400,
        lineHeight: 1,
        cursor: 'pointer',
        boxShadow: '0 6px 18px rgba(0,0,0,0.22), 0 2px 8px rgba(0,0,0,0.14)',
        transition: 'transform .15s, box-shadow .15s',
        padding: 0,
        boxSizing: 'border-box',
        paddingBottom: 2,
        ...wakeStyle,
      }}
    >
      +
    </button>
  );
}
