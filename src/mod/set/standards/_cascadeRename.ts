/**
 * _cascadeRename.ts — همگام‌سازی آبشاری نام نژاد، نام پرنده و شناسه نژاد (standardKey)
 * مقاوم در برابر برخورد نام‌های تکراری (مثل «مرندی») و سناریوهای رفت‌وبرگشت (A -> B -> A و A -> B -> C)
 */
import type { BirdStandard } from './types';
import { DEFAULT_STANDARDS } from './data';
import { useSet } from '../store';
import { useBrd } from '../../brd/store';
import { useFlk } from '../../flk/store';
import { useInc } from '../../inc/store';

function norm(s: string | null | undefined): string {
  return (s || '').trim().toLowerCase();
}

/** همگام‌سازی تغییر نام فارسی نژاد فقط بر اساس standardKey یکتا */
export function cascadeBreedNameChange(standardKey: string, newNameFa: string): void {
  const cleanName = newNameFa.trim();
  if (!standardKey || !cleanName) return;

  const brdState = useBrd.getState();
  const matchedBreedIds = new Set<string>();
  let brdChanged = false;

  const nextBreeds = brdState.breeds.map((b) => {
    if (b.standardKey === standardKey) {
      matchedBreedIds.add(b.id);
      if (b.name !== cleanName) {
        brdChanged = true;
        return { ...b, name: cleanName, updatedAt: new Date().toISOString() };
      }
    }
    return b;
  });

  if (brdChanged) {
    useBrd.setState({ breeds: nextBreeds });
  }

  if (matchedBreedIds.size > 0) {
    const flkState = useFlk.getState();
    let flkChanged = false;
    const nextFlocks = flkState.flocks.map((f) => {
      if (f.breedId && matchedBreedIds.has(f.breedId) && f.breedLabel && f.breedLabel !== cleanName) {
        flkChanged = true;
        return { ...f, breedLabel: cleanName };
      }
      return f;
    });
    if (flkChanged) {
      useFlk.setState({ flocks: nextFlocks });
    }
  }
}

/** همگام‌سازی تغییر نام پرنده مادر بدون برخورد با رکوردهای دارای شناسه یا گونه متفاوت */
export function cascadeBirdNameChange(
  standardKey: string,
  oldBirdName: string,
  newBirdName: string,
  birdKind?: string,
): void {
  const cleanNew = newBirdName.trim();
  const cleanOld = oldBirdName.trim();
  if (!cleanNew || cleanNew === cleanOld) return;

  const brdState = useBrd.getState();
  const matchedBirdIds = new Set<string>();
  let brdChanged = false;

  const nextBirds = brdState.birds.map((b) => {
    // اولویت ۱: تطابق صریح standardKey
    if (standardKey && b.standardKey === standardKey) {
      matchedBirdIds.add(b.id);
      if (b.name !== cleanNew) {
        brdChanged = true;
        return { ...b, name: cleanNew, updatedAt: new Date().toISOString() };
      }
      return b;
    }
    // اولویت ۲: فقط اگر standardKey دیگری ندارد و هم نام و هم گونه (birdKind) مطابقت دارند
    const hasDifferentKey = Boolean(b.standardKey && standardKey && b.standardKey !== standardKey);
    const sameKind = !birdKind || !b.birdKind || b.birdKind === birdKind;
    if (!hasDifferentKey && sameKind && cleanOld && norm(b.name) === norm(cleanOld)) {
      matchedBirdIds.add(b.id);
      if (b.name !== cleanNew) {
        brdChanged = true;
        return { ...b, name: cleanNew, updatedAt: new Date().toISOString() };
      }
    }
    return b;
  });

  if (brdChanged) {
    useBrd.setState({ birds: nextBirds });
  }

  // به‌روزرسانی customSpecies فقط با تطابق دقیق گونه (kind) یا نام بدون تعارض
  const setState = useSet.getState();
  const speciesList = setState.customSpecies || [];
  let speciesChanged = false;
  const nextSpecies = speciesList.map((sp) => {
    const matchKind = Boolean(birdKind && sp.kind === birdKind);
    const matchNameWithoutKindConflict = Boolean(!birdKind && cleanOld && norm(sp.nameFa) === norm(cleanOld));
    if ((matchKind || matchNameWithoutKindConflict) && sp.nameFa !== cleanNew) {
      speciesChanged = true;
      return { ...sp, nameFa: cleanNew };
    }
    return sp;
  });
  if (speciesChanged) {
    useSet.setState({ customSpecies: nextSpecies });
  }

  // به‌روزرسانی ظرفیت پرنده‌ها در دستگاه‌های جوجه‌کشی با حفظ ایزوله‌سازی شناسه
  if (cleanOld || standardKey || matchedBirdIds.size > 0) {
    const incState = useInc.getState();
    let incChanged = false;
    const nextDevices = incState.devices.map((dev) => {
      if (!Array.isArray(dev.capacityByBird)) return dev;
      let devDirty = false;
      const nextCaps = dev.capacityByBird.map((cap) => {
        if (cap.standardKey && standardKey && cap.standardKey !== standardKey) {
          return cap;
        }
        if (cap.birdId && matchedBirdIds.size > 0 && !matchedBirdIds.has(cap.birdId)) {
          return cap;
        }
        const matchedById =
          Boolean(cap.standardKey && standardKey && cap.standardKey === standardKey) ||
          Boolean(cap.birdId && matchedBirdIds.has(cap.birdId));
        const matchedLegacyByName =
          !cap.standardKey && !cap.birdId && Boolean(cleanOld && norm(cap.birdName) === norm(cleanOld));

        if ((matchedById || matchedLegacyByName) && cap.birdName !== cleanNew) {
          devDirty = true;
          return {
            ...cap,
            birdName: cleanNew,
            standardKey: cap.standardKey || standardKey || undefined,
          };
        }
        return cap;
      });
      if (devDirty) {
        incChanged = true;
        return { ...dev, capacityByBird: nextCaps };
      }
      return dev;
    });
    if (incChanged) {
      useInc.setState({ devices: nextDevices });
    }
  }
}

export interface RenameKeyResult {
  ok: boolean;
  error?: string;
  newKey?: string;
}

/** تغییر شناسه استاندارد (key / standardKey) با پشتیبانی کامل از رفت‌وبرگشت (A -> B -> A) و زنجیره (A -> B -> C) */
export function cascadeStandardKeyChange(
  oldKey: string,
  rawNewKey: string,
  currentStd: BirdStandard,
): RenameKeyResult {
  const newKey = rawNewKey.trim().toLowerCase().replace(/\s+/g, '-');
  if (!newKey) {
    return { ok: false, error: 'شناسه نژاد نمی‌تواند خالی باشد' };
  }
  if (!/^[a-z0-9_-]+$/.test(newKey)) {
    return { ok: false, error: 'شناسه فقط می‌تواند شامل حروف انگلیسی کوچک، عدد، خط تیره (-) و زیرخط (_) باشد' };
  }
  if (newKey === oldKey) {
    return { ok: true, newKey };
  }

  const setState = useSet.getState();
  const customStandards = { ...(setState.customStandards || {}) };
  const customOverrides = { ...(setState.customOverrides || {}) };
  const migratedKeys = { ...(setState.migratedStandardKeys || {}) };

  const existsInDefault = Object.prototype.hasOwnProperty.call(DEFAULT_STANDARDS, newKey);
  const existsInCustom = Object.prototype.hasOwnProperty.call(customStandards, newKey);
  const isReturningToMigratedOldKey = Object.prototype.hasOwnProperty.call(migratedKeys, newKey);

  // اگر کلید مقصد فعال است و جزو کلیدهای مهاجرت‌یافته قدیمی نیست، اجازه تکرار نده
  if ((existsInDefault || existsInCustom) && !isReturningToMigratedOldKey) {
    return { ok: false, error: 'این شناسه قبلاً برای نژاد دیگری ثبت شده است' };
  }

  // ۱. به‌روزرسانی جدول مهاجرت (فشرده‌سازی زنجیره و حذف چرخه‌ها)
  delete migratedKeys[newKey];
  for (const [src, dst] of Object.entries(migratedKeys)) {
    if (dst === oldKey) {
      if (src === newKey) {
        delete migratedKeys[src];
      } else {
        migratedKeys[src] = newKey;
      }
    }
  }
  // اگر oldKey در DEFAULT_STANDARDS وجود دارد (یا قبلاً به آن اشاره می‌شد)، آن را در migratedKeys نگه دار تا مخفی بماند
  if (Object.prototype.hasOwnProperty.call(DEFAULT_STANDARDS, oldKey)) {
    migratedKeys[oldKey] = newKey;
  }

  // ۲. ذخیره استاندارد با کلید جدید و حذف کلید قبلی از customStandards
  const migratedStd: BirdStandard = {
    ...currentStd,
    key: newKey,
  };
  delete customStandards[oldKey];
  customStandards[newKey] = migratedStd;

  // ۳. به‌روزرسانی derivedFromKey در سایر استانداردهای سفارشی
  for (const [k, s] of Object.entries(customStandards)) {
    if (s && s.derivedFromKey === oldKey) {
      customStandards[k] = { ...s, derivedFromKey: newKey };
    }
  }

  // ۴. انتقال overrideهای کلید قبلی به کلید جدید
  if (customOverrides[oldKey]) {
    customOverrides[newKey] = customOverrides[oldKey];
    delete customOverrides[oldKey];
  }

  useSet.setState({ customStandards, customOverrides, migratedStandardKeys: migratedKeys });

  // ۵. انتقال standardKey در پرنده‌ها و نژادهای ثبت‌شده (useBrd) و ظرفیت دستگاه‌های جوجه‌کشی (useInc)
  const brdState = useBrd.getState();
  const nowIso = new Date().toISOString();
  let birdsChanged = false;
  let breedsChanged = false;

  const nextBirds = brdState.birds.map((b) => {
    if (b.standardKey === oldKey) {
      birdsChanged = true;
      return { ...b, standardKey: newKey, updatedAt: nowIso };
    }
    return b;
  });

  const nextBreeds = brdState.breeds.map((b) => {
    if (b.standardKey === oldKey) {
      breedsChanged = true;
      return { ...b, standardKey: newKey, updatedAt: nowIso };
    }
    return b;
  });

  if (birdsChanged || breedsChanged) {
    useBrd.setState({
      birds: birdsChanged ? nextBirds : brdState.birds,
      breeds: breedsChanged ? nextBreeds : brdState.breeds,
    });
  }

  const incState = useInc.getState();
  let incChanged = false;
  const nextDevices = incState.devices.map((dev) => {
    if (!Array.isArray(dev.capacityByBird)) return dev;
    let devDirty = false;
    const nextCaps = dev.capacityByBird.map((cap) => {
      if (cap.standardKey === oldKey) {
        devDirty = true;
        return { ...cap, standardKey: newKey };
      }
      return cap;
    });
    if (devDirty) {
      incChanged = true;
      return { ...dev, capacityByBird: nextCaps };
    }
    return dev;
  });
  if (incChanged) {
    useInc.setState({ devices: nextDevices });
  }

  return { ok: true, newKey };
}
