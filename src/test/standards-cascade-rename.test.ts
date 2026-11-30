import { describe, it, expect, beforeEach } from 'vitest';
import { useSet } from '../mod/set/store';
import { useBrd } from '../mod/brd/store';
import { useFlk, type Flock } from '../mod/flk/store';
import { useInc, type Device } from '../mod/inc/store';
import { DEFAULT_STANDARDS, getStandardsGroupedByBird, getStandardFor } from '../mod/set/standards';
import {
  cascadeBreedNameChange,
  cascadeBirdNameChange,
  cascadeStandardKeyChange,
} from '../mod/set/standards/_cascadeRename';

describe('Cascading rename, collision isolation & round-trip key migration', () => {
  beforeEach(() => {
    useSet.setState({
      customStandards: {},
      customOverrides: {},
      migratedStandardKeys: {},
      customSpecies: [{ kind: 'pigeon', nameFa: 'کبوتر', icon: 'pigeon', builtIn: false }],
    });
    useBrd.setState({
      birds: [
        { id: 'bird-1', name: 'کبوتر', birdKind: 'pigeon', standardKey: 'pigeon-mondain', createdAt: '2026-01-01', updatedAt: '2026-01-01' },
      ],
      breeds: [
        { id: 'breed-1', birdId: 'bird-1', name: 'مونداین', fcr: 2.8, standardKey: 'pigeon-mondain', purposes: ['broiler', 'breeder'], createdAt: '2026-01-01', updatedAt: '2026-01-01' },
      ],
    });
    useFlk.setState({
      flocks: [
        { id: 'flk-1', name: 'گله ۱', type: 'broiler', birdId: 'bird-1', breedId: 'breed-1', breedLabel: 'مونداین', status: 'active' } as Flock,
      ],
    });
    useInc.setState({
      devices: [
        {
          id: 'dev-1',
          name: 'دستگاه ۱',
          code: 'D1',
          mode: 'setter+hatcher',
          status: 'active',
          capacity: 500,
          capacityByBird: [{ birdName: 'کبوتر', capacity: 400 }],
          maintenanceLogs: [],
          readings: [],
          createdAt: '2026-01-01',
          updatedAt: '2026-01-01',
        } as Device,
      ],
    });
  });

  it('isolates same-named breeds ("مرندی") with different standardKeys on round-trip rename', () => {
    useBrd.setState({
      birds: [
        { id: 'b-chicken', name: 'مرغ', birdKind: 'chicken', standardKey: 'marandi', createdAt: '2026-01-01', updatedAt: '2026-01-01' },
        { id: 'b-pigeon', name: 'کبوتر', birdKind: 'pigeon', standardKey: 'pigeon-tehrani', createdAt: '2026-01-01', updatedAt: '2026-01-01' },
      ],
      breeds: [
        { id: 'br-marandi-real', birdId: 'b-chicken', name: 'مرندی', fcr: 3.1, standardKey: 'marandi', purposes: ['dual'], createdAt: '2026-01-01', updatedAt: '2026-01-01' },
        { id: 'br-marandi-copy', birdId: 'b-pigeon', name: 'مرندی', fcr: null, standardKey: 'pigeon-tehrani', purposes: ['high_flying'], createdAt: '2026-01-01', updatedAt: '2026-01-01' },
      ],
    });

    // تغییر نام نژاد دوم که هم‌نام «مرندی» بوده به «تهرانی اصیل» نباید روی مرندی واقعی اثر بگذارد
    cascadeBreedNameChange('pigeon-tehrani', 'تهرانی اصیل');

    const breeds = useBrd.getState().breeds;
    expect(breeds.find((b) => b.id === 'br-marandi-real')?.name).toBe('مرندی');
    expect(breeds.find((b) => b.id === 'br-marandi-copy')?.name).toBe('تهرانی اصیل');
  });

  it('prevents duplicate entries when renaming a built-in key and supports round-trip (A -> B -> A) and chain (A -> B -> C)', () => {
    const marandiStd = DEFAULT_STANDARDS['marandi'];

    // A -> B
    const step1 = cascadeStandardKeyChange('marandi', 'marandi-line-1', marandiStd);
    expect(step1.ok).toBe(true);
    expect(useSet.getState().migratedStandardKeys).toEqual({ marandi: 'marandi-line-1' });

    // بررسی اینکه «مرندی» در لیست گروه‌بندی استانداردها تکراری نیست
    const groupedAfterStep1 = getStandardsGroupedByBird(
      useSet.getState().customStandards,
      useSet.getState().migratedStandardKeys,
    );
    const allKeys1 = Object.values(groupedAfterStep1).flat().map((s) => s.key);
    expect(allKeys1).toContain('marandi-line-1');
    expect(allKeys1).not.toContain('marandi');

    // رزولوشن با کلید قدیمی A باید به B برسد
    expect(getStandardFor('marandi', {
      customStandards: useSet.getState().customStandards,
      migratedStandardKeys: useSet.getState().migratedStandardKeys,
    })?.key).toBe('marandi-line-1');

    // B -> C (زنجیره)
    const step2 = cascadeStandardKeyChange('marandi-line-1', 'marandi-line-2', useSet.getState().customStandards!['marandi-line-1']);
    expect(step2.ok).toBe(true);
    expect(useSet.getState().migratedStandardKeys).toEqual({ marandi: 'marandi-line-2' });

    // C -> A (رفت‌وبرگشت به کلید اولیه)
    const step3 = cascadeStandardKeyChange('marandi-line-2', 'marandi', useSet.getState().customStandards!['marandi-line-2']);
    expect(step3.ok).toBe(true);
    expect(useSet.getState().migratedStandardKeys).toEqual({});
    const groupedAfterReturn = getStandardsGroupedByBird(
      useSet.getState().customStandards,
      useSet.getState().migratedStandardKeys,
    );
    const marandiMatches = Object.values(groupedAfterReturn).flat().filter((s) => s.key === 'marandi');
    expect(marandiMatches).toHaveLength(1);
  });

  it('isolates device capacity entries by standardKey so round-trip bird renames never corrupt other species', () => {
    useInc.setState({
      devices: [
        {
          id: 'dev-1',
          name: 'دستگاه ۱',
          code: 'D1',
          mode: 'setter+hatcher',
          status: 'active',
          capacity: 500,
          capacityByBird: [
            { birdName: 'مرندی', standardKey: 'marandi', capacity: 200 },
            { birdName: 'مرندی', standardKey: 'pigeon-tehrani', capacity: 100 },
          ],
          maintenanceLogs: [],
          readings: [],
          createdAt: '2026-01-01',
          updatedAt: '2026-01-01',
        } as Device,
      ],
    });

    cascadeBirdNameChange('pigeon-tehrani', 'مرندی', 'کبوتر', 'pigeon');

    const caps = useInc.getState().devices[0].capacityByBird || [];
    expect(caps.find((c) => c.standardKey === 'marandi')?.birdName).toBe('مرندی');
    expect(caps.find((c) => c.standardKey === 'pigeon-tehrani')?.birdName).toBe('کبوتر');
  });
});
