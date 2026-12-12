import React, { useEffect, useRef, useState } from 'react';

export interface WindowedListProps<T> {
  items: readonly T[];
  renderItem: (item: T, index: number) => React.ReactNode;
  getKey: (item: T, index: number) => string | number;
  /** تعداد اولیه آیتم‌های رندرشده برای باز شدن آنی صفحه (پیش‌فرض: 30) */
  initialBatch?: number;
  /** تعداد آیتم‌هایی که در هر بار نزدیک شدن به انتهای اسکرول اضافه می‌شوند (پیش‌فرض: 30) */
  batchSize?: number;
  /** ارتفاع تقریبی هر کارت به پیکسل برای جلوگیری از پرش اسکرول (CLS) */
  estimatedItemHeight?: number;
  /** کلید آیتم هدف (مثلاً از جستجو یا لینک مستقیم) تا پنجره خودکار تا آن آیتم باز شود */
  focusKey?: string | number | null;
  /** غیرفعال کردن پنجره‌بندی (مثلاً برای پرینت یا خروجی کامل) */
  disableWindowing?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * لیست پایه بهینه‌شده برای داده‌های حجیم (آماده هزاران رکورد سروری):
 * ۱. رندر مرحله‌ای (Progressive Windowing) با IntersectionObserver بدون افت فریم
 * ۲. ایزوله‌سازی نقاشی کارت‌های خارج از دید با content-visibility: auto
 * ۳. پوشش سناریوهای لبه: باز شدن خودکار تا focusKey و رندر کامل هنگام پرینت (beforeprint)
 */
export function WindowedList<T>({
  items,
  renderItem,
  getKey,
  initialBatch = 30,
  batchSize = 30,
  estimatedItemHeight = 96,
  focusKey = null,
  disableWindowing = false,
  className,
  style,
}: WindowedListProps<T>) {
  const [visibleCount, setVisibleCount] = useState(() =>
    disableWindowing ? items.length : Math.min(items.length, initialBatch)
  );
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const getKeyRef = useRef(getKey);
  getKeyRef.current = getKey;

  // Sync window size when items length or disableWindowing changes
  useEffect(() => {
    if (disableWindowing) {
      setVisibleCount(items.length);
      return;
    }
    setVisibleCount((prev) => {
      if (items.length <= initialBatch) return items.length;
      return Math.min(Math.max(prev, initialBatch), items.length);
    });
  }, [items.length, initialBatch, disableWindowing]);

  // Edge Case 1: Deep-link / search focusKey — auto-expand window to include target item
  useEffect(() => {
    if (focusKey === null || focusKey === undefined || disableWindowing) return;
    const targetIdx = items.findIndex((item, idx) => getKeyRef.current(item, idx) === focusKey);
    if (targetIdx >= 0) {
      setVisibleCount((prev) => Math.max(prev, targetIdx + 1));
    }
  }, [focusKey, items, disableWindowing]);

  // Edge Case 2: Print support — render full list before browser print dialog opens
  useEffect(() => {
    if (disableWindowing || typeof window === 'undefined') return;
    const onBeforePrint = () => setVisibleCount(items.length);
    window.addEventListener('beforeprint', onBeforePrint);
    return () => window.removeEventListener('beforeprint', onBeforePrint);
  }, [items.length, disableWindowing]);

  // Progressive batch loading on scroll
  useEffect(() => {
    if (disableWindowing || visibleCount >= items.length) return;
    const node = sentinelRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setVisibleCount(items.length);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisibleCount((prev) => Math.min(prev + batchSize, items.length));
        }
      },
      { rootMargin: '320px 0px' }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [visibleCount, items.length, batchSize, disableWindowing]);

  const effectiveCount = disableWindowing ? items.length : visibleCount;
  const slice = items.slice(0, effectiveCount);
  const itemStyle: React.CSSProperties = disableWindowing
    ? {}
    : {
        contentVisibility: 'auto',
        containIntrinsicSize: `auto ${estimatedItemHeight}px`,
      };

  return (
    <div className={className} style={style}>
      {slice.map((item, idx) => (
        <div key={getKey(item, idx)} style={itemStyle}>
          {renderItem(item, idx)}
        </div>
      ))}
      {effectiveCount < items.length && (
        <div ref={sentinelRef} aria-hidden="true" style={{ height: 1, width: '100%' }} />
      )}
    </div>
  );
}
