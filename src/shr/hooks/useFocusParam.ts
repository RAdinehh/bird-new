import { useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  HIGHLIGHT_CLASS,
  HIGHLIGHT_DURATION_MS,
  findScrollContainer,
  pickActiveFocusElement,
  scrollElementIntoSmartView,
} from '../utils/smartScroll';

const MAX_LOOKUP_FRAMES = 90;
const MAX_SETTLE_FRAMES = 24;
const HEIGHT_RECHECK_DELAY_MS = 350;
const CLEAR_PARAM_DELAY_MS = 650;

export function useFocusParam(autoClear = true): string | null {
  const [params, setParams] = useSearchParams();
  const focusId = params.get('focus');

  const highlightElRef = useRef<HTMLElement | null>(null);
  const highlightTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const followupTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const clearUrlTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const handledIdRef = useRef<string | null>(null);

  const clearHighlight = () => {
    if (highlightTimerRef.current) {
      clearTimeout(highlightTimerRef.current);
      highlightTimerRef.current = null;
    }
    if (highlightElRef.current) {
      highlightElRef.current.classList.remove(HIGHLIGHT_CLASS);
      highlightElRef.current = null;
    }
  };

  const clearTimers = () => {
    if (followupTimerRef.current) {
      clearTimeout(followupTimerRef.current);
      followupTimerRef.current = null;
    }
    if (clearUrlTimerRef.current) {
      clearTimeout(clearUrlTimerRef.current);
      clearUrlTimerRef.current = null;
    }
  };

  const applyHighlight = (el: HTMLElement) => {
    clearHighlight();
    el.classList.remove(HIGHLIGHT_CLASS);
    void el.offsetWidth;
    el.classList.add(HIGHLIGHT_CLASS);
    highlightElRef.current = el;

    highlightTimerRef.current = setTimeout(() => {
      if (highlightElRef.current === el) {
        el.classList.remove(HIGHLIGHT_CLASS);
        highlightElRef.current = null;
      }
      highlightTimerRef.current = null;
    }, HIGHLIGHT_DURATION_MS);
  };

  useEffect(() => {
    return () => {
      clearHighlight();
      clearTimers();
    };
  }, []);

  useEffect(() => {
    if (!focusId) {
      handledIdRef.current = null;
      return;
    }
    if (handledIdRef.current === focusId) {
      return;
    }

    let cancelled = false;
    let rafId = 0;
    let lookupFrames = 0;
    let settleFrames = 0;
    let prevTop: number | null = null;
    let prevHeight: number | null = null;
    let prevScrollHeight: number | null = null;

    const scheduleParamCleanup = () => {
      if (!autoClear) return;
      if (clearUrlTimerRef.current) clearTimeout(clearUrlTimerRef.current);
      clearUrlTimerRef.current = setTimeout(() => {
        if (cancelled) return;
        setParams(
          (prev) => {
            if (!prev.has('focus')) return prev;
            const next = new URLSearchParams(prev);
            next.delete('focus');
            return next;
          },
          { replace: true }
        );
      }, CLEAR_PARAM_DELAY_MS);
    };

    const tick = () => {
      if (cancelled) return;

      const found = pickActiveFocusElement(focusId);
      if (!found) {
        lookupFrames++;
        if (lookupFrames < MAX_LOOKUP_FRAMES) {
          rafId = requestAnimationFrame(tick);
        }
        return;
      }

      const scrollContainer = findScrollContainer(found);
      const currentScrollHeight = scrollContainer ? scrollContainer.scrollHeight : 0;
      const rect = found.getBoundingClientRect();

      const isSettled =
        prevTop !== null &&
        prevHeight !== null &&
        prevScrollHeight !== null &&
        Math.abs(rect.top - prevTop) < 1 &&
        Math.abs(rect.height - prevHeight) < 1 &&
        Math.abs(currentScrollHeight - prevScrollHeight) < 2;

      prevTop = rect.top;
      prevHeight = rect.height;
      prevScrollHeight = currentScrollHeight;
      settleFrames++;

      if (!isSettled && settleFrames < MAX_SETTLE_FRAMES) {
        rafId = requestAnimationFrame(tick);
        return;
      }

      handledIdRef.current = focusId;
      const heightAtScroll = currentScrollHeight;
      scrollElementIntoSmartView(found);
      applyHighlight(found);

      // فقط اگر ارتفاع کانتینر پس از رندر مجدد تغییر کرد، یک‌بار بی‌صدا اصلاح کن
      if (followupTimerRef.current) clearTimeout(followupTimerRef.current);
      followupTimerRef.current = setTimeout(() => {
        if (cancelled || !found.isConnected) return;
        const c = findScrollContainer(found);
        const nowHeight = c ? c.scrollHeight : 0;
        if (Math.abs(nowHeight - heightAtScroll) > 4) {
          scrollElementIntoSmartView(found);
        }
      }, HEIGHT_RECHECK_DELAY_MS);

      scheduleParamCleanup();
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
    };
  }, [focusId, autoClear, setParams]);

  return focusId;
}
