import type { DictionaryEntry } from '../dictionary';

export const CAL_LOCALE = {
  calendar_view: { label: 'تقویم', icon: 'date', aliases: ['رویدادها'] },
  vaccine_drinking: { label: 'آشامیدنی', icon: 'water' },
  vaccine_injection: { label: 'تزریق', icon: 'vet_injection' },
  unit_dose: { label: 'دوز', icon: 'dose' },
  days_remaining: { label: 'روز مانده', icon: 'cal_today' },
  } as const satisfies Record<string, DictionaryEntry>;
