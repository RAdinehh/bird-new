import { describe, it, expect } from 'vitest';
import {
  DEFAULT_SECTION_DIMENSIONS,
  createSectionChecklist,
  tickSectionDimension,
  getRemainingSectionChecklist,
  summarizeWorkProgress,
} from '../shr/architecture/moduleChecklist';

describe('Exploratory check: flk module scope & checklist tracking', () => {
  it('tracks all 10 engineering dimensions for flk and keeps unverified items explicit', () => {
    const flkChecklist = createSectionChecklist('flk');
    expect(flkChecklist).toHaveLength(DEFAULT_SECTION_DIMENSIONS.length);
    expect(flkChecklist).toHaveLength(10);

    const afterDiscovery = tickSectionDimension(
      flkChecklist,
      'identity_and_name',
      '57 فایل کد (12190 خط) و 18 تست مرتبط در اسکن کشف ثبت شد',
    );
    const afterRelations = tickSectionDimension(
      afterDiscovery,
      'relations_and_coupling',
      '69 فایل بیرونی وابسته به flk و ارتباط با dictionary/intelligence/storeها شناسایی شد',
    );

    const summary = summarizeWorkProgress(afterRelations);
    expect(summary).toEqual({ total: 10, done: 2, remaining: 8 });

    const remaining = getRemainingSectionChecklist(afterRelations);
    expect(remaining.some((item) => item.dimension === 'root_cause_bugs')).toBe(true);
    expect(remaining.some((item) => item.dimension === 'phasing_rework_and_dedup')).toBe(true);
  });
});
