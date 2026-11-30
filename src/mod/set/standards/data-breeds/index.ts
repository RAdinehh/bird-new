/**
 * data-breeds/index.ts — تجمیع کامل استانداردهای ۷ گونه پرنده
 * منابع: Aviagen (Ross 308, Indian River, Arbor Acres Plus), Cobb 500, Lohmann, Hy-Line,
 * مرغ اجداد زربال ۱۴۰۵، موسسه تحقیقات علوم دامی کشور و کتابچه تأسیسات طیور
 */

import type { BirdStandard } from '../types';

export * from './broilers';
export * from './breeders';
export * from './layers';
export * from './native';
export * from './ornamental';
export * from './quail';
export * from './ducks';
export * from './turkeys';
export * from './geese';
export * from './swan-geese';
export * from './pigeons';

import { ROSS_308, COBB_500, INDIAN_RIVER, ARBOR_ACRES_PLUS, IRAN_BROILER } from './broilers';
import { ROSS_308_BREEDER, INDIAN_RIVER_BREEDER, ARBOR_ACRES_PLUS_BREEDER, COBB_500_BREEDER, HY_LINE_BROWN_BREEDER } from './breeders';
import { LOHMANN, HY_LINE_W36, IRAN_LAYER, BOVANS_BROWN, LSL, LEGHORN, ISA_BROWN } from './layers';
import { MARANDI, GOLPAYGANI, GOLIN, CHICKEN_NATIVE } from './native';
import { LARI, BRAHMA, COCHIN, AUSTRALORP, ORPINGTON, SULTAN, SILKIE, POLISH, MINIATURE, AYAM_CEMANI, PHOENIX } from './ornamental';
import { QUAIL_BROILER, QUAIL_LAYER, QUAIL_ENGLISH_WHITE, QUAIL_MANCHURIAN, QUAIL_BREEDER, QUAIL_NATIVE, QUAIL_BOBWHITE, QUAIL_CALIFORNIA } from './quail';
import { DUCK_PEKIN, DUCK_MUSCOVY, DUCK_UKRAINIAN, DUCK_INDIAN_RUNNER, DUCK_MANDARIN, DUCK_NATIVE, DUCK_PEKIN_BREEDER, DUCK_MUSCOVY_BREEDER } from './ducks';
import { TURKEY_WHITE, TURKEY_BRONZE, TURKEY_BOURBON, TURKEY_OCELLATED, TURKEY_NATIVE, TURKEY_BREEDER } from './turkeys';
import { GOOSE_EMDEN, GOOSE_TOULOUSE, GOOSE_LINDA, GOOSE_UKRAINIAN, GOOSE_NATIVE, GOOSE_SEBASTOPOL, GOOSE_CANADA, GOOSE_EGYPTIAN } from './geese';
import { SWAN_GOOSE_WHITE_CHINESE, SWAN_GOOSE_BROWN_CHINESE, SWAN_GOOSE_AFRICAN, SWAN_GOOSE_NATIVE } from './swan-geese';
import {
  PIGEON_TEXAN, PIGEON_KING, PIGEON_MONDAIN, PIGEON_GIANT_HOMER, PIGEON_STRASSER,
  PIGEON_HOMING, PIGEON_JAN_AARDEN, PIGEON_WANROY, PIGEON_MULLER,
  PIGEON_TEHRANI, PIGEON_KASHANI, PIGEON_QAZVINI, PIGEON_SHEMIRANI, PIGEON_NATIVE,
  PIGEON_TOUGHI, PIGEON_FANTAIL, PIGEON_BOKHARA, PIGEON_YEKAT, PIGEON_SINEH, PIGEON_KALEDOMSABZ, PIGEON_CHAP, PIGEON_LAHORE,
} from './pigeons';

export const NEW_BREEDS: Record<string, BirdStandard> = {
  // مرغ گوشتی
  'ross-308': ROSS_308,
  'cobb-500': COBB_500,
  'indian-river': INDIAN_RIVER,
  'arbor-acres-plus': ARBOR_ACRES_PLUS,
  'iran-broiler': IRAN_BROILER,

  // مرغ تخم‌گذار
  'lohmann': LOHMANN,
  'hy-line-w36': HY_LINE_W36,
  'iran-layer': IRAN_LAYER,
  'bovans-brown': BOVANS_BROWN,
  'lsl': LSL,
  'leghorn': LEGHORN,
  'isa-brown': ISA_BROWN,

  // مرغ مولد (گله مادر)
  'ross-308-breeder': ROSS_308_BREEDER,
  'indian-river-breeder': INDIAN_RIVER_BREEDER,
  'arbor-acres-plus-breeder': ARBOR_ACRES_PLUS_BREEDER,
  'cobb-500-breeder': COBB_500_BREEDER,
  'hy-line-brown-breeder': HY_LINE_BROWN_BREEDER,

  // مرغ بومی ایران (چندمنظوره)
  'marandi': MARANDI,
  'golpaygani': GOLPAYGANI,
  'golin': GOLIN,
  'chicken-native': CHICKEN_NATIVE,

  // مرغ زینتی
  'lari': LARI,
  'brahma': BRAHMA,
  'cochin': COCHIN,
  'australorp': AUSTRALORP,
  'orpington': ORPINGTON,
  'sultan': SULTAN,
  'silkie': SILKIE,
  'polish': POLISH,
  'miniature': MINIATURE,
  'ayam-cemani': AYAM_CEMANI,
  'phoenix': PHOENIX,

  // بوقلمون
  'turkey-white': TURKEY_WHITE,
  'turkey-bronze': TURKEY_BRONZE,
  'turkey-bourbon': TURKEY_BOURBON,
  'turkey-ocellated': TURKEY_OCELLATED,
  'turkey-native': TURKEY_NATIVE,
  'turkey-breeder': TURKEY_BREEDER,

  // اردک
  'duck-pekin': DUCK_PEKIN,
  'duck-muscovy': DUCK_MUSCOVY,
  'duck-ukrainian': DUCK_UKRAINIAN,
  'duck-indian-runner': DUCK_INDIAN_RUNNER,
  'duck-mandarin': DUCK_MANDARIN,
  'duck-native': DUCK_NATIVE,
  'duck-pekin-breeder': DUCK_PEKIN_BREEDER,
  'duck-muscovy-breeder': DUCK_MUSCOVY_BREEDER,

  // غاز
  'goose-emden': GOOSE_EMDEN,
  'goose-toulouse': GOOSE_TOULOUSE,
  'goose-linda': GOOSE_LINDA,
  'goose-ukrainian': GOOSE_UKRAINIAN,
  'goose-native': GOOSE_NATIVE,
  'goose-sebastopol': GOOSE_SEBASTOPOL,
  'goose-canada': GOOSE_CANADA,
  'goose-egyptian': GOOSE_EGYPTIAN,

  // قوغاز
  'swan-goose-white-chinese': SWAN_GOOSE_WHITE_CHINESE,
  'swan-goose-brown-chinese': SWAN_GOOSE_BROWN_CHINESE,
  'swan-goose-african': SWAN_GOOSE_AFRICAN,
  'swan-goose-native': SWAN_GOOSE_NATIVE,

  // بلدرچین
  'quail-broiler': QUAIL_BROILER,
  'quail-layer': QUAIL_LAYER,
  'quail-english-white': QUAIL_ENGLISH_WHITE,
  'quail-manchurian': QUAIL_MANCHURIAN,
  'quail-breeder': QUAIL_BREEDER,
  'quail-native': QUAIL_NATIVE,
  'quail-bobwhite': QUAIL_BOBWHITE,
  'quail-california': QUAIL_CALIFORNIA,

  // کبوتر
  'pigeon-texan': PIGEON_TEXAN,
  'pigeon-king': PIGEON_KING,
  'pigeon-mondain': PIGEON_MONDAIN,
  'pigeon-giant-homer': PIGEON_GIANT_HOMER,
  'pigeon-strasser': PIGEON_STRASSER,
  'pigeon-homing': PIGEON_HOMING,
  'pigeon-jan-aarden': PIGEON_JAN_AARDEN,
  'pigeon-wanroy': PIGEON_WANROY,
  'pigeon-muller': PIGEON_MULLER,
  'pigeon-tehrani': PIGEON_TEHRANI,
  'pigeon-kashani': PIGEON_KASHANI,
  'pigeon-qazvini': PIGEON_QAZVINI,
  'pigeon-shemirani': PIGEON_SHEMIRANI,
  'pigeon-native': PIGEON_NATIVE,
  'pigeon-toughi': PIGEON_TOUGHI,
  'pigeon-fantail': PIGEON_FANTAIL,
  'pigeon-bokhara': PIGEON_BOKHARA,
  'pigeon-yekat': PIGEON_YEKAT,
  'pigeon-sineh': PIGEON_SINEH,
  'pigeon-kaledomsabz': PIGEON_KALEDOMSABZ,
  'pigeon-chap': PIGEON_CHAP,
  'pigeon-lahore': PIGEON_LAHORE,
};
