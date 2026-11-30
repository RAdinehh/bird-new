/**
 * BreedDetailPage.tsx — صفحه جزئیات نژاد (جایگزین Sheet)
 *
 * طبق طرح پیشنهادی گزینه ۱:
 *   - Back button (راست)
 *   - Breadcrumb (تنظیمات → استانداردها → نژاد)
 *   - منوی ⋮ (تنظیمات)
 *   - صفحه کامل (نه Sheet)
 *
 * محتوا فعلاً از StandardSections استفاده می‌کنه
 * (در فاز ۲ به ۶ گروه تبدیل می‌شه)
 */
import { useNavigate, useParams } from 'react-router-dom';
import { PageContainer } from '../../../../shr/components/ui';
import SettingsGroup from '../../SettingsGroup';
import StandardSections from './StandardSections';
import { showToast, toastMsg } from '../../../../cor/store/toast';
import { showConfirmAsync } from '../../../../cor/store/dialog';
import { DEFAULT_STANDARDS, type BirdStandard } from '../index';
import { getEffectiveStandard } from '../_override';
import { useSet } from '../../store';
import { cascadeBreedNameChange, cascadeBirdNameChange } from '../_cascadeRename';

export default function BreedDetailPage() {
  const navigate = useNavigate();
  const { key } = useParams<{ key: string }>();
  const birdKey = key || '';

  const s = useSet();
  const custom = (s as any).customStandards || {};
  const allOverrides = s.customOverrides || {};
  const migratedKeys = s.migratedStandardKeys || {};
  const overrides = allOverrides[birdKey];
  const setOverride = (s as any).setOverride;
  const clearOverride = (s as any).clearOverride;
  const clearAllOverrides = (s as any).clearAllOverrides;
  const isCustom = !!custom[birdKey] || !!overrides;

  // 🆕 اعمال Override روی استاندارد پایه
  const std: BirdStandard = (getEffectiveStandard(birdKey, overrides, custom[birdKey]) as BirdStandard) || (
    (DEFAULT_STANDARDS as any).marandi
      ? { ...(DEFAULT_STANDARDS as any).marandi, key: birdKey }
      : ({} as BirdStandard)
  );
  const originKey = Object.entries(migratedKeys).find(([, dst]) => dst === birdKey)?.[0] || birdKey;
  const def = DEFAULT_STANDARDS[birdKey] || DEFAULT_STANDARDS[originKey] || DEFAULT_STANDARDS.marandi;

  if (!std || !std.key) {
    return (
      <PageContainer>
        <div style={{
          padding: 20, textAlign: 'center',
          color: 'var(--muted)', fontSize: 'var(--fs-sm)',
        }}>
          نژاد پیدا نشد
          <button
            onClick={() => navigate(-1)}
            style={{
              display: 'block', margin: '16px auto 0',
              padding: '10px 20px',
              background: 'var(--accent)', color: '#fff',
              border: 'none', borderRadius: 'var(--r-md)',
              fontFamily: 'inherit', fontWeight: 700, cursor: 'pointer',
            }}
          >
            بازگشت
          </button>
        </div>
      </PageContainer>
    );
  }

  const updateBird = (patch: Partial<BirdStandard>) => {
    const prevBirdName = std.birdName;
    const prevNameFa = std.nameFa;
    (s as any).updateStandard(birdKey, { ...std, ...patch });
    if (patch.nameFa && patch.nameFa.trim() && patch.nameFa.trim() !== prevNameFa) {
      cascadeBreedNameChange(birdKey, patch.nameFa);
    }
    if (patch.birdName && patch.birdName.trim() && patch.birdName.trim() !== prevBirdName) {
      cascadeBirdNameChange(birdKey, prevBirdName, patch.birdName, std.birdKind);
    }
  };

  const resetBird = async () => {
    const ok = await showConfirmAsync('بازگشت به پیش‌فرض', 'همه ویرایش‌های این نژاد حذف شود؟', { danger: true });
    if (!ok) return;
    if (clearAllOverrides) clearAllOverrides(birdKey);
    const prevBirdName = std.birdName;
    if (clearAllOverrides) clearAllOverrides(birdKey);
    (s as any).resetStandard(birdKey);
    if (def?.nameFa) cascadeBreedNameChange(birdKey, def.nameFa);
    if (def?.birdName && def.birdName !== prevBirdName) {
      cascadeBirdNameChange(birdKey, prevBirdName, def.birdName, def.birdKind);
    }
    toastMsg.info('بازگشت به پیش‌فرض انجام شد');
  };

  return (
    <>
      {/* هدر ثابت با Back + Breadcrumb + منو */}
      <div style={{
        position: 'sticky', top: 0, zIndex: 50,
        background: 'var(--bg)',
        borderBottom: '1px solid var(--border)',
      }}>
        {/* Breadcrumb */}
        <div style={{
          padding: '6px 14px 0',
          fontSize: 10.5,
          color: 'var(--dim)',
        }}>
          تنظیمات › استانداردها › <b style={{ color: 'var(--accent)' }}>{std.nameFa}</b>
        </div>

        {/* هدر */}
        <div style={{
          display: 'flex', alignItems: 'center', gap: 10,
          padding: '8px 14px 12px',
          flexDirection: 'row-reverse',
        }}>
          <button
            type="button"
            onClick={() => navigate(-1)}
            aria-label="بازگشت"
            style={{
              width: 40, height: 38, borderRadius: 10,
              background: 'var(--input-bg)',
              border: '1px solid var(--border)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 18, cursor: 'pointer',
              color: 'var(--text)', flexShrink: 0,
              fontFamily: 'inherit',
            }}
          >←</button>
          <div style={{ flex: 1, minWidth: 0, textAlign: 'right' }}>
            <div style={{
              fontSize: 15, fontWeight: 800,
              color: 'var(--text)',
              overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
            }}>{std.nameFa}</div>
            <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 1 }}>
              {std.birdName} • {std.category === 'native' ? 'بومی' : std.category === 'fancy' ? 'تزئینی' : 'صنعتی'}
              {isCustom ? ' • ویرایش شده' : ''}
            </div>
          </div>
        </div>
      </div>

      <PageContainer>
        <StandardSections
          std={std}
          def={def}
          isCustom={isCustom}
          updateBird={updateBird}
          overrides={overrides}
          setOverride={setOverride ? (path: string, value: any) => setOverride(birdKey, path, value) : undefined}
          clearOverride={clearOverride ? (path: string) => clearOverride(birdKey, path) : undefined}
        />

        {isCustom ? (
          <button
            type="button"
            onClick={resetBird}
            style={{
              width: '100%',
              padding: '12px',
              background: 'var(--card)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--r-lg)',
              color: 'var(--danger)',
              fontFamily: 'inherit',
              fontSize: 'var(--fs-base)',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            بازگشت به پیش‌فرض
          </button>
        ) : null}
      </PageContainer>
    </>
  );
}
