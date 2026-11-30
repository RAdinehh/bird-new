import type { BirdPurpose, BirdStandard } from '../types';
import { GOOSE_LINDA } from './geese';

function makeSwanGoose(
  key: string, tier: 'official' | 'derived', nameFa: string, nameEn: string, category: 'industrial' | 'native',
  purposes: readonly BirdPurpose[], primary: BirdPurpose, maleW: number, femaleW: number, fcr: number, eggs: number, eggW: number, notes: string
): BirdStandard {
  const avgW = Math.round((maleW + femaleW) / 2);
  return {
    ...GOOSE_LINDA,
    key, standardTier: tier, derivedFromKey: 'goose-linda',
    birdName: 'قوغاز', birdKind: 'swan_goose', purposes: [...purposes], primaryPurpose: primary,
    nameFa, nameEn, category,
    growth: {
      weightByAge: [
        { dayFrom: 1,  dayTo: 28,   weightG: Math.round(avgW * 0.30), adgG: 50, fcr: 1.9, maleWeightG: Math.round(maleW * 0.31), femaleWeightG: Math.round(femaleW * 0.29) },
        { dayFrom: 29, dayTo: 56,   weightG: Math.round(avgW * 0.70), adgG: 72, fcr: 2.6, maleWeightG: Math.round(maleW * 0.72), femaleWeightG: Math.round(femaleW * 0.68) },
        { dayFrom: 57, dayTo: 9999, weightG: avgW,                    adgG: 42, fcr,      maleWeightG: maleW,                   femaleWeightG: femaleW },
      ],
      finalWeightG: avgW, finalMaleWeightG: maleW, finalFemaleWeightG: femaleW,
    },
    production: { layingStartDay: 245, peakLayingPct: 62, eggsPerYear: eggs, eggWeightG: eggW, cycleDays: 365, fertilityPct: 86, hatchabilityPct: 78 },
    notes,
  };
}

export const SWAN_GOOSE_WHITE_CHINESE = makeSwanGoose('swan-goose-white-chinese', 'official', 'سفید چینی',        'White Chinese',  'industrial', ['dual', 'layer', 'broiler', 'breeder'], 'layer',   5500, 4500, 2.85, 75, 145, 'استاندارد قوغاز سفید چینی — پربازده‌ترین نژاد تخم‌گذار خانواده غاز و قوغاز');
export const SWAN_GOOSE_BROWN_CHINESE = makeSwanGoose('swan-goose-brown-chinese', 'derived',  'قهوه‌ای چینی',     'Brown Chinese',  'industrial', ['dual', 'layer', 'breeder'],            'layer',   5400, 4400, 2.90, 70, 145, 'الگوی پایه (قابل ویرایش) — قوغاز قهوه‌ای/خاکستری چینی');
export const SWAN_GOOSE_AFRICAN       = makeSwanGoose('swan-goose-african',       'official', 'خاکستری آفریقایی', 'African Goose',  'industrial', ['dual', 'broiler', 'layer', 'breeder'], 'broiler', 8500, 7200, 2.80, 50, 165, 'استاندارد قوغاز سنگین‌وزن خاکستری آفریقایی (غالب گوشتی و دومنظوره)');
export const SWAN_GOOSE_NATIVE        = makeSwanGoose('swan-goose-native',        'derived',  'بومی',             'Native Swan Goose', 'native',  ['dual', 'broiler', 'layer', 'breeder'], 'dual',    5800, 4800, 3.05, 55, 145, 'الگوی پایه (قابل ویرایش) — قوغاز بومی ایران (دومنظوره)');
