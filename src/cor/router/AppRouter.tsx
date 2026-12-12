import { lazy, Suspense, useEffect } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';

// ─── Lazy loading برای هر ماژول ───
const Dashboard = lazy(() => import('../../mod/dsh/Dashboard'));
const Settings = lazy(() => import('../../mod/set'));
const Brd = lazy(() => import('../../mod/brd'));
const Hal = lazy(() => import('../../mod/hal'));
const Flk = lazy(() => import('../../mod/flk'));
const Inc = lazy(() => import('../../mod/inc'));
const Egg = lazy(() => import('../../mod/egg'));
const Dlg = lazy(() => import('../../mod/dlg'));
const Whs = lazy(() => import('../../mod/whs'));
const Fed = lazy(() => import('../../mod/fed'));
const Cus = lazy(() => import('../../mod/ctc'));
const Rep = lazy(() => import('../../mod/rep'));
const Alt = lazy(() => import('../../mod/alt'));
const Cal = lazy(() => import('../../mod/cal'));
const Doc = lazy(() => import('../../mod/doc'));
const Arc = lazy(() => import('../../mod/arc'));
const Tra = lazy(() => import('../../mod/tra'));
const BreedDetailPage = lazy(() => import('../../mod/set/standards/ui/BreedDetailPage'));

function PageLoader() {
  return (
    <div
      role="status"
      aria-label="در حال بارگذاری"
      style={{
        position: 'relative',
        minHeight: 'calc(100dvh - 160px)',
        width: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        animation: 'pmLoaderReveal 180ms ease-out 250ms both',
      }}
    >
      <style>{`
        @keyframes pmLoaderReveal {
          from { opacity: 0; transform: scale(0.95); }
          to   { opacity: 1; transform: scale(1); }
        }
        @keyframes pmOrbitCw {
          from { transform: rotate(0deg); }
          to   { transform: rotate(360deg); }
        }
        @keyframes pmOrbitCcw {
          from { transform: rotate(360deg); }
          to   { transform: rotate(0deg); }
        }
        @keyframes pmEggFloat {
          0%, 100% { transform: translateY(2.5px) rotate(-7deg) scale(0.97); }
          50%      { transform: translateY(-3.5px) rotate(7deg) scale(1.04); }
        }
        .pm-loader-stage {
          position: relative;
          width: 56px;
          height: 56px;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .pm-loader-orbit-outer {
          position: absolute;
          inset: 0;
          box-sizing: border-box;
          border-radius: 50%;
          border: 2px solid transparent;
          border-top-color: var(--accent);
          border-right-color: color-mix(in srgb, var(--accent) 42%, transparent);
          animation: pmOrbitCw 1.35s cubic-bezier(0.55, 0.15, 0.45, 0.85) infinite;
          will-change: transform;
        }
        .pm-loader-orbit-inner {
          position: absolute;
          inset: 8px;
          box-sizing: border-box;
          border-radius: 50%;
          border: 1.75px solid transparent;
          border-bottom-color: color-mix(in srgb, var(--accent) 75%, transparent);
          border-left-color: color-mix(in srgb, var(--accent) 28%, transparent);
          animation: pmOrbitCcw 1.65s linear infinite;
          will-change: transform;
        }
        .pm-loader-egg {
          position: relative;
          width: 15px;
          height: 20px;
          box-sizing: border-box;
          border-radius: 50% 50% 47% 47% / 64% 64% 36% 36%;
          background: radial-gradient(
            circle at 34% 28%,
            color-mix(in srgb, var(--card-solid) 42%, var(--accent)) 0%,
            color-mix(in srgb, var(--accent) 62%, var(--card-solid)) 48%,
            var(--accent) 100%
          );
          box-shadow:
            inset -1.5px -2.5px 4px color-mix(in srgb, var(--text) 14%, transparent),
            inset 1px 1px 2px color-mix(in srgb, var(--card-solid) 26%, transparent),
            0 2px 6px color-mix(in srgb, var(--accent) 22%, transparent);
          animation: pmEggFloat 1.45s ease-in-out infinite;
          transform-origin: 50% 65%;
          will-change: transform;
        }
        .pm-loader-egg::after {
          content: '';
          position: absolute;
          top: 3.5px;
          left: 3.5px;
          width: 3px;
          height: 5px;
          border-radius: 50%;
          background: color-mix(in srgb, var(--card-solid) 28%, transparent);
          transform: rotate(-18deg);
          pointer-events: none;
        }
        @media (prefers-reduced-motion: reduce) {
          .pm-loader-orbit-outer,
          .pm-loader-orbit-inner,
          .pm-loader-egg {
            animation: none !important;
          }
        }
`}</style>
      <div className="pm-loader-stage" aria-hidden="true">
        <span className="pm-loader-orbit-outer" />
        <span className="pm-loader-orbit-inner" />
        <span className="pm-loader-egg" />
      </div>
    </div>
  );
}


// ─── پیش‌بارگذاری بی‌صدا برای باز شدن آنی تب‌های اصلی ───
const CORE_PREFETCHERS = [
  () => import('../../mod/dlg'),
  () => import('../../mod/flk'),
  () => import('../../mod/whs'),
  () => import('../../mod/tra'),
  () => import('../../mod/set'),
];
let corePrefetched = false;
function prefetchCoreRoutes() {
  if (corePrefetched) return;
  corePrefetched = true;
  CORE_PREFETCHERS.forEach((load, idx) => {
    setTimeout(() => { void Promise.allSettled([load()]); }, idx * 180);
  });
}

export default function AppRouter() {
  useEffect(() => {
    const timer = setTimeout(() => {
      if ('requestIdleCallback' in window && typeof window.requestIdleCallback === 'function') {
        window.requestIdleCallback(prefetchCoreRoutes, { timeout: 2500 });
      } else {
        prefetchCoreRoutes();
      }
    }, 1200);
    return () => clearTimeout(timer);
  }, []);
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/set" element={<Settings />} />
        <Route path="/set/standards/:key" element={<BreedDetailPage />} />
        <Route path="/brd" element={<Brd />} />
        <Route path="/hal" element={<Hal />} />
        <Route path="/flk" element={<Flk />} />
        <Route path="/inc" element={<Inc />} />
        <Route path="/egg" element={<Egg />} />
        <Route path="/dlg" element={<Dlg />} />
        <Route path="/whs" element={<Whs />} />
        <Route path="/fed" element={<Fed />} />
        <Route path="/med" element={<Navigate to="/whs?tab=medicines" replace />} />
        <Route path="/tmd" element={<Navigate to="/whs/items" replace />} />
        <Route path="/sal" element={<Navigate to="/set?tab=about" replace />} />
        <Route path="/dea" element={<Navigate to="/tra?tab=deals" replace />} />
        <Route path="/tra" element={<Tra />} />
        <Route path="/ctc" element={<Cus />} />
        <Route path="/cus" element={<Navigate to="/ctc" replace />} />
        <Route path="/wrk" element={<Navigate to="/ctc?tab=worker" replace />} />
        <Route path="/rep" element={<Rep />} />
        <Route path="/alt" element={<Alt />} />
        <Route path="/cal" element={<Cal />} />
        <Route path="/doc" element={<Doc />} />
        <Route path="/arc" element={<Arc />} />
      </Routes>
    </Suspense>
  );
}
