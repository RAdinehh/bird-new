import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {
  ENGINEERING_STANDARDS,
  getRulesByDomain,
  getStrictRules,
  getWarningRules,
  type EngineeringDomain,
} from '../shr/architecture/engineeringStandards';

describe('Exploratory guard & root-cause code hygiene on engineering standards', () => {
  const targetRel = 'src/shr/architecture/engineeringStandards.ts';
  const targetAbs = path.resolve(process.cwd(), targetRel);

  it('has clean source without empty catch blocks, ts-ignore, or unsafe any casts', () => {
    const src = fs.readFileSync(targetAbs, 'utf8');
    expect(src.trim().length).toBeGreaterThan(100);
    expect(/catchs*(?:([^)]*))?s*{s*}/.test(src)).toBe(false);
    expect(/@ts-(?:ignore|nocheck)/.test(src)).toBe(false);
    expect(/ass+any|:s*any/.test(src)).toBe(false);
  });

  it('partitions rules into strict and warning sets with zero overlap and full coverage', () => {
    const strictList = getStrictRules();
    const warnList = getWarningRules();
    const strictIds = new Set(strictList.map((r) => r.id));

    for (const w of warnList) {
      expect(strictIds.has(w.id)).toBe(false);
    }
    expect(strictList.length + warnList.length).toBe(ENGINEERING_STANDARDS.length);
  });

  it('handles domain lookups safely across all known domains', () => {
    const domains: readonly EngineeringDomain[] = [
      'planning_and_phasing',
      'discovery_and_scope',
      'architecture_and_ssot',
      'code_quality_and_types',
      'data_and_transactions',
      'debugging_and_resilience',
      'ui_ux_and_rtl',
      'security_and_verification',
    ];

    const seenRuleIds = new Set<string>();
    for (const d of domains) {
      const matched = getRulesByDomain(d);
      expect(matched.length).toBeGreaterThanOrEqual(1);
      for (const rule of matched) {
        seenRuleIds.add(rule.id);
      }
    }
    expect(seenRuleIds.size).toBe(ENGINEERING_STANDARDS.length);
  });
});
