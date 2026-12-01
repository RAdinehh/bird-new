import type { DictionaryEntry } from '../dictionary';

export const CAL_LOCALE = {
  calendar_view: { label: 'تقویم', icon: 'date', aliases: ['رویدادها'] },
  vaccine_drinking: { label: 'آشامیدنی', icon: 'tag' },
  vaccine_injection: { label: 'تزریق', icon: 'tag' },
  unit_dose: { label: 'دوز', icon: 'tag' },
  days_remaining: { label: 'روز مانده', icon: 'date' },
  } as const satisfies Record<string, DictionaryEntry>;
