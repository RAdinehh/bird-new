import { describe, it, expect } from 'vitest';
import { extractSmartContext, type TaskFocusIntent } from '../shr/architecture/smartContextExtractor';

describe('Exploratory test: smartContextExtractor by section and intent', () => {
  it('prioritizes debugging rules when intent is debugging and attaches 10-dimension checklist', () => {
    const ctx = extractSmartContext('flk', 'debugging', 4);

    expect(ctx.sectionName).toBe('flk');
    expect(ctx.intent).toBe('debugging');
    expect(ctx.matchedRules).toHaveLength(4);
    expect(
      ctx.matchedRules.some((r) => r.practice === 'root_cause_debugging' || r.domain === 'debugging_and_resilience'),
    ).toBe(true);
    expect(ctx.checklist).toHaveLength(10);
    expect(ctx.checklist.every((item) => item.sectionName === 'flk')).toBe(true);
    expect(ctx.antiForgetReminders.length).toBeGreaterThan(0);
  });

  it('adapts rule ranking across intents and normalizes blank section names safely', () => {
    const testingCtx = extractSmartContext('   ', 'testing', 3);
    expect(testingCtx.sectionName).toBe('بخش عمومی');
    expect(testingCtx.matchedRules).toHaveLength(3);
    expect(
      testingCtx.matchedRules.some((r) => r.domain === 'security_and_verification' || r.practice === 'complex_scenarios'),
    ).toBe(true);

    const phasingCtx = extractSmartContext('whs', 'phasing_and_rework', 5);
    expect(phasingCtx.sectionName).toBe('whs');
    expect(
      phasingCtx.matchedRules.some((r) => r.domain === 'planning_and_phasing' || r.practice === 'feature_and_pattern_growth'),
    ).toBe(true);

    const intents: readonly TaskFocusIntent[] = ['discovery', 'debugging', 'testing', 'phasing_and_rework', 'general'];
    for (const intent of intents) {
      const res = extractSmartContext('sample-section', intent, 2);
      expect(res.matchedRules).toHaveLength(2);
      expect(res.checklist).toHaveLength(10);
    }
  });
});
