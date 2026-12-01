import type { DictionaryEntry } from '../dictionary';

export const EGG_DICTIONARY = {
  egg: { label: 'تخم', icon: 'egg', aliases: ['تخم‌مرغ'] },
  table_egg: { label: 'تخم خوراکی', icon: 'egg', aliases: ['تخم‌مرغ خوراکی', 'تخم خوراکی'] },
  fertile_egg: { label: 'تخم نطفه‌دار', icon: 'fertile_egg', aliases: ['تخم قابل جوجه‌کشی', 'تخم نطفه‌دار'] },
  broken_egg: { label: 'تخم شکسته', icon: 'broken_egg', aliases: ['تخم ترک‌خورده'] },
  soft_egg: { label: 'تخم پوسته‌نرم', icon: 'soft_egg', aliases: ['تخم بدون پوسته'] },
  dirty_egg: { label: 'تخم کثیف', icon: 'dirty_egg', aliases: ['تخم آلوده'] },
  rotten_egg: { label: 'تخم فاسد', icon: 'rotten_egg', aliases: ['تخم گندیده'] },
} as const satisfies Record<string, DictionaryEntry>;
