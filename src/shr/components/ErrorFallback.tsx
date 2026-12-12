interface Props {
  error: Error;
  errorInfo: { componentStack?: string };
  onReset: () => void;
  onReload: () => void;
  onGoHome: () => void;
}

export default function ErrorFallback({ onReset, onReload, onGoHome }: Props) {
  return (
    <div
      role="alert"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        background: 'color-mix(in srgb, var(--bg) 72%, transparent)',
        backdropFilter: 'blur(10px)',
        WebkitBackdropFilter: 'blur(10px)',
        color: 'var(--text)',
        padding: '24px 20px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 380,
          background: 'color-mix(in srgb, var(--card-solid) 88%, transparent)',
          border: '1px solid color-mix(in srgb, var(--border) 85%, transparent)',
          borderRadius: 'var(--r-lg, 20px)',
          boxShadow: '0 16px 40px color-mix(in srgb, var(--text) 10%, transparent)',
          padding: '28px 22px 24px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 12,
          textAlign: 'center',
        }}
      >
        <div
          aria-hidden="true"
          style={{
            width: 56,
            height: 56,
            borderRadius: '50%',
            background: 'var(--accent-soft, var(--input-bg))',
            color: 'var(--accent)',
            border: '1px solid color-mix(in srgb, var(--accent) 22%, transparent)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 24,
            fontWeight: 700,
          }}
        >
          ↻
        </div>

        <div
          style={{
            fontSize: 'var(--fs-lg, 17px)',
            fontWeight: 700,
            color: 'var(--text)',
          }}
        >
          امکان نمایش این بخش وجود نداشت
        </div>

        <div
          style={{
            fontSize: 'var(--fs-sm, 13.5px)',
            color: 'var(--muted)',
            lineHeight: 1.75,
          }}
        >
          دوباره تلاش کنید یا به صفحهٔ اصلی بازگردید.
        </div>

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
            width: '100%',
            marginTop: 8,
          }}
        >
          <button
            type="button"
            onClick={onReset}
            style={{
              width: '100%',
              padding: '12px 16px',
              background: 'var(--accent)',
              color: 'var(--avatar-text)',
              border: 'none',
              borderRadius: 'var(--r-md, 12px)',
              fontFamily: 'inherit',
              fontSize: 'var(--fs-base, 14.5px)',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            تلاش مجدد
          </button>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <button
              type="button"
              onClick={onGoHome}
              style={{
                padding: '10px 12px',
                background: 'var(--btn-bg)',
                color: 'var(--text)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--r-md, 12px)',
                fontFamily: 'inherit',
                fontSize: 'var(--fs-sm, 13px)',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              بازگشت به داشبورد
            </button>

            <button
              type="button"
              onClick={onReload}
              style={{
                padding: '10px 12px',
                background: 'transparent',
                color: 'var(--muted)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--r-md, 12px)',
                fontFamily: 'inherit',
                fontSize: 'var(--fs-sm, 13px)',
                fontWeight: 500,
                cursor: 'pointer',
              }}
            >
              بارگذاری مجدد
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
