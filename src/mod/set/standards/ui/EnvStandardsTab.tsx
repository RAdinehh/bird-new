import { t } from '../../../../shr/domain/dictionary';
import { OptionIcon } from '../../../../shr/components/OptionIcon';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Btn, PageContainer } from '../../../../shr/components/ui';
import SettingsGroup from '../../SettingsGroup';
import { toastMsg } from '../../../../cor/store/toast';
import { showConfirmAsync } from '../../../../cor/store/dialog';
import { useBrd } from '../../../brd/store';
import { useFlk } from '../../../flk/store';
import { getStandardsGroupedByBird, type BirdStandard } from '../index';
import { useSet } from '../../store';
import { AddBirdModal } from './AddBirdModal';

// تشخیص birdKind از نام پرنده
function detectKind(name: string): string {
  const n = name.trim().toLowerCase();
  if (n.includes(t('chicken')) || n.includes('جوجه')) return 'chicken';
  if (n.includes('اردک')) return 'duck';
  if (n.includes('بوقلمون')) return 'turkey';
  if (n.includes('بلدرچین')) return 'quail';
  if (n.includes('غاز')) return 'goose';
  return 'custom';
}
import { useFormat } from '../../../../shr/units/useFormat';
import ImportExportPanel from './ImportExportPanel';
import { UI_TOKENS } from '../../../../shr/ui/uiTokens';

// ═══ کارت نژاد — ۲ ستونه جمع‌وجور ═══
function BreedCard({
  name, icon, isNative, isCustom, flockCount, onClick,
}: {
  name: string;
  icon?: string;
  isNative: boolean;
  isCustom: boolean;
  flockCount: number;
  onClick: () => void;
}) {
  const fmt = useFormat();
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        padding: '8px 10px',
        background: 'var(--input-bg)',
        border: '1px solid var(--border)',
        borderRadius: 'var(--r-md)',
        cursor: 'pointer',
        fontFamily: 'inherit',
        textAlign: 'right',
        minWidth: 0,
        minHeight: 46,
      }}
    >
      <span style={{
        width: 24, height: 24,
        borderRadius: 6,
        background: isNative ? 'var(--success)' : 'var(--purple)',
        color: 'var(--on-solid)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 12, flexShrink: 0,
      }}>{isNative ? <OptionIcon icon="iran" size={UI_TOKENS.icon.inlineHint} moduleId="set" /> : <OptionIcon icon={icon || "breed"} size={UI_TOKENS.icon.inlineHint} moduleId="set" />}</span>

      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{
          fontSize: 'var(--fs-sm)',
          fontWeight: 700,
          color: 'var(--text)',
          display: 'flex',
          alignItems: 'center',
          gap: 4,
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
        }}>
          {name}
          {isCustom ? (
            <span style={{
              width: 5, height: 5, borderRadius: '50%',
              background: 'var(--accent)', display: 'inline-block',
              flexShrink: 0,
            }} />
          ) : null}
        </div>
        <div style={{
          fontSize: 10,
          color: 'var(--muted)',
          marginTop: 1,
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
        }}>
          {isNative ? 'بومی' : 'صنعتی'}
          {flockCount > 0 ? ` • ${fmt.int(flockCount)} گله` : ''}
        </div>
      </div>
    </button>
  );
}

const EMPTY_STANDARDS: Record<string, BirdStandard> = {};
const EMPTY_ALIASES: Record<string, string> = {};

function getBirdGroupIcon(name: string): string {
  const n = name.trim();
  if (n.includes('بوقلمون')) return 'turkey';
  if (n.includes('قوغاز')) return 'swan_goose';
  if (n.includes('غاز')) return 'goose';
  if (n.includes('اردک')) return 'duck';
  if (n.includes('بلدرچین')) return 'quail';
  if (n.includes('کبوتر')) return 'pigeon';
  return 'chicken';
}

export default function EnvStandardsTab() {
  const fmt = useFormat();
  const navigate = useNavigate();
  const custom = useSet(state => state.customStandards) ?? EMPTY_STANDARDS;
  const migratedKeys = useSet(state => state.migratedStandardKeys) ?? EMPTY_ALIASES;
  const updateStandard = useSet(state => state.updateStandard);
  const resetStandard = useSet(state => state.resetStandard);
  const customSpecies = useSet((state: any) => state.customSpecies || []);
  const addSpecies = useSet((state: any) => state.addSpecies);

  const { flocks } = useFlk();
  const { birds: brdBirds, breeds: brdBreeds } = useBrd();

  const [showAddModal, setShowAddModal] = useState(false);
  const [onlyActive, setOnlyActive] = useState(true);

  const grouped = getStandardsGroupedByBird(custom, migratedKeys);

  const activeBirdNames = new Set<string>();
  // ۱. از گله‌های فعال
  (flocks || [])
    .filter((f) => f.status === 'active')
    .forEach((f) => {
      const brd = (brdBirds || []).find((b) => b.id === f.birdId);
      if (brd?.name) activeBirdNames.add(brd.name.trim());
    });
  // ۲. از پرنده‌های تعریف‌شده در brd
  (brdBirds || []).forEach((b) => {
    if (b?.name) activeBirdNames.add(b.name.trim());
  });

  const customBirdNames = new Set<string>();
  // فقط نژادهایی که از brd انتخاب شدن
  const brdBirdIdsWithBreed = new Set<string>();
  (brdBreeds || []).forEach((b) => {
    if (b.standardKey) brdBirdIdsWithBreed.add(b.birdId);
  });
  (brdBirds || []).forEach((b) => {
    if (brdBirdIdsWithBreed.has(b.id) && b.name) {
      customBirdNames.add(b.name.trim());
    }
  });
  // حذف شد: اضافه کردن از custom (ویرایش‌ها) — چون باعث می‌شد هر ویرایش، گروه رو اضافه کنه

  // نژادهایی که کاربر در بخش «پرنده‌ها و نژادها» انتخاب کرده (standardKey)
  const selectedBreedKeys = new Set<string>();
  (brdBreeds || []).forEach((b) => {
    if (b.standardKey) selectedBreedKeys.add(b.standardKey);
  });

  const visibleGroups = onlyActive
    ? Object.entries(grouped).filter(([birdName]) =>
        activeBirdNames.has(birdName) || customBirdNames.has(birdName)
      )
    : Object.entries(grouped);

  const handleAddBreed = (
    key: string, nameFa: string, nameEn: string, birdName: string, template: BirdStandard,
  ) => {
    const detectedKind = detectKind(birdName);

    // 🆕 اگه species جدید ئه، خودکار ساخته شه
    const allSpecies = [...(customSpecies || [])];
    const existingSpecies = allSpecies.find(
      (s: any) => s.nameFa.trim().toLowerCase() === birdName.trim().toLowerCase()
    );

    let finalKind: string;

    if (existingSpecies) {
      finalKind = existingSpecies.kind;
    } else if (detectedKind === 'custom') {
      // species جدید — با kind یکتا
      const slug = birdName.trim().toLowerCase().replace(/\s+/g, '-');
      finalKind = 'custom-' + slug + '-' + Date.now().toString(36);
      addSpecies({ kind: finalKind, nameFa: birdName.trim(), icon: 'chicken' });
    } else {
      finalKind = detectedKind;
    }

    const newStd: BirdStandard = {
      ...template,
      key,
      nameFa,
      nameEn,
      birdName,
      source: undefined,
      publishYear: undefined,
      version: 1,
      lastUpdated: undefined,
      birdKind: finalKind as any,
      purposes: [],
      primaryPurpose: undefined,
    };
    updateStandard(key, newStd);
    toastMsg.added(nameFa + ' — توی بخش نژادها قابل انتخابه');
    setOnlyActive(false);
  };

  const resetAll = async () => {
    const ok = await showConfirmAsync('بازگشت همه', 'همه ویرایش‌های استانداردها حذف شود؟', { danger: true });
    if (!ok) return;
    Object.keys(custom).forEach(k => resetStandard(k));
    toastMsg.info('همه به پیش‌فرض برگشتند')
  };

  const totalBreeds = Object.values(grouped).reduce((sum, arr) => sum + arr.length, 0);

  return (
    <PageContainer>

      {/* ═══ فیلتر فعال ═══ */}
      <button
        type="button"
        onClick={() => setOnlyActive(!onlyActive)}
        aria-label={onlyActive ? 'نمایش فقط پرنده‌های فعال' : 'نمایش همه پرنده‌ها'}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '10px 14px',
          background: onlyActive ? 'var(--accent-soft)' : 'var(--input-bg)',
          border: '1px solid ' + (onlyActive ? 'var(--accent-border)' : 'var(--border)'),
          borderRadius: 'var(--r-md)',
          cursor: 'pointer',
          fontFamily: 'inherit',
          fontSize: 'var(--fs-sm)',
          fontWeight: 600,
          color: onlyActive ? 'var(--accent)' : 'var(--muted)',
        }}
      >
        <span>{onlyActive ?'فقط پرنده‌های فعال':'همه پرنده‌ها'}</span>
        <span style={{
          width: 36, height: 20, borderRadius: 10,
          background: onlyActive ? 'var(--accent)' : 'var(--border)',
          position: 'relative',
          transition: 'background 200ms',
        }}>
          <span style={{
            position: 'absolute', top: 2,
            [onlyActive ? 'right' : 'left']: 2,
            width: 16, height: 16,
            borderRadius: '50%',
            background: 'var(--card-solid)',
            transition: 'all 200ms',
          }} />
        </span>
      </button>

      {visibleGroups.length === 0 ? (
        <div style={{
          padding: 'var(--pad-comfy)',
          textAlign: 'center',
          fontSize: 'var(--fs-sm)',
          color: 'var(--muted)',
          lineHeight: 2,
          background: 'var(--input-bg)',
          borderRadius: 'var(--r-md)',
        }}>
          <div style={{ marginBottom: 8 }}><OptionIcon icon="chicken" size={UI_TOKENS.icon.galleryCard} moduleId="set" /></div>
          <div style={{ fontWeight: 700, color: 'var(--text)' }}>هنوز گله فعالی ندارید</div>
          <div style={{ fontSize: 'var(--fs-xs)', marginTop: 4 }}>
            ابتدا در ماژول «گله» یک گله بسازید
          </div>
          <button
            type="button"
            onClick={() => setOnlyActive(false)}
            style={{
              marginTop: 10,
              padding: '6px 12px',
              background: 'var(--card)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--r-md)',
              color: 'var(--text)',
              cursor: 'pointer',
              fontFamily: 'inherit',
              fontSize: 'var(--fs-xs)',
            }}
          >
            نمایش همه پرنده‌ها
          </button>
        </div>
      ) : (
        visibleGroups.map(([birdName, breedsRaw]) => {
          const breeds = (onlyActive && selectedBreedKeys.size > 0) ? breedsRaw.filter((std) => selectedBreedKeys.has(std.key)) : breedsRaw;
          if (breeds.length === 0) return null;
          return (
          <SettingsGroup
            key={birdName}
            icon={getBirdGroupIcon(birdName)}
            title={birdName}
            subtitle={`${fmt.int(breeds.length)} نژاد`}
            tone="accent"
          >
            <div style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 6,
            }}>
              {breeds.map((std) => {
                const isCustom = !!custom[std.key];
                const isNative = std.category === 'native';
                const flockCount = (flocks || []).filter((f) => {
                  if (f.status !== 'active') return false;
                  const brd = (brdBirds || []).find((b) => b.id === f.birdId);
                  return brd?.name?.trim() === birdName;
                }).length;

                return (
                  <BreedCard
                    key={std.key}
                    name={std.nameFa}
                    icon={(std as { icon?: string }).icon || getBirdGroupIcon(birdName)}
                    isNative={isNative}
                    isCustom={isCustom}
                    flockCount={flockCount}
                    onClick={() => navigate(`/set/standards/${std.key}`)}
                  />
                );
              })}
            </div>
          </SettingsGroup>
          );
        }).filter(Boolean)
        )}

      {/* نمایش کل */}
      <div style={{
        fontSize: 'var(--fs-xs)',
        color: 'var(--muted)',
        textAlign: 'center',
        padding: '4px 0',
      }}>
        {fmt.int(totalBreeds)} نژاد در {fmt.int(Object.keys(grouped).length)} {t('bird')}
      </div>

      <Btn onClick={() => setShowAddModal(true)} full>+ افزودن نژاد جدید</Btn>

      {Object.keys(custom).length > 0 ? (
        <Btn onClick={resetAll} full>بازگشت همه به پیش‌فرض</Btn>
      ) : null}

      {/*  صادرات/واردات */}
      <ImportExportPanel />

      <AddBirdModal
        open={showAddModal}
        onClose={() => setShowAddModal(false)}
        existingCustom={custom}
        customSpecies={customSpecies}
        onAdd={handleAddBreed}
      />
    </PageContainer>
  );
}
