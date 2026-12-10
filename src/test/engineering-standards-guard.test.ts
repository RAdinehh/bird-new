import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {
  ENGINEERING_STANDARDS,
  getRulesByDomain,
  getStrictRules,
  type EngineeringDomain,
} from '../shr/architecture/engineeringStandards';

const ALL_DOMAINS: readonly EngineeringDomain[] = [
  'discovery_and_scope',
  'planning_and_phasing',
  'architecture_and_ssot',
  'code_quality_and_types',
  'data_and_transactions',
  'debugging_and_resilience',
  'ui_ux_and_rtl',
  'security_and_verification',
];

describe('Engineering standards registry guard (exploratory & root-cause)', () => {
  it('defines non-empty rules with unique IDs and distinct check methods', () => {
    expect(ENGINEERING_STANDARDS.length).toBeGreaterThanOrEqual(8);
    const ids = new Set(ENGINEERING_STANDARDS.map((r) => r.id));
    expect(ids.size).toBe(ENGINEERING_STANDARDS.length);

    for (const rule of ENGINEERING_STANDARDS) {
      expect(rule.title.trim().length).toBeGreaterThan(3);
      expect(rule.rule.trim().length).toBeGreaterThan(15);
      expect(rule.checkMethod.trim().length).toBeGreaterThan(5);
      expect(rule.checkMethod.trim()).not.toBe(rule.title.trim());
    }
  });

  it('covers every defined domain without missing rules or mutating source registry', () => {
    const initialLength = ENGINEERING_STANDARDS.length;
    for (const domain of ALL_DOMAINS) {
      const rules = getRulesByDomain(domain);
      expect(rules.length).toBeGreaterThanOrEqual(1);
      for (const r of rules) {
        expect(r.domain).toBe(domain);
      }
    }
    expect(ENGINEERING_STANDARDS.length).toBe(initialLength);
  });

  it('separates strict error rules from warning-level rules accurately', () => {
    const strictRules = getStrictRules();
    const errorRulesFromAll = ENGINEERING_STANDARDS.filter((r) => r.severity === 'error');
    const warnRulesFromAll = ENGINEERING_STANDARDS.filter((r) => r.severity === 'warn');

    expect(strictRules.length).toBe(errorRulesFromAll.length);
    expect(strictRules.every((r) => r.severity === 'error')).toBe(true);
    expect(warnRulesFromAll.length).toBeGreaterThanOrEqual(1);
    expect(strictRules.length + warnRulesFromAll.length).toBe(ENGINEERING_STANDARDS.length);
  });

  it('keeps engineeringStandards.ts free of unsafe type casts and empty catch blocks', () => {
    const modulePath = path.resolve(process.cwd(), 'src/shr/architecture/engineeringStandards.ts');
    const source = fs.readFileSync(modulePath, 'utf8');
    expect(/ass+any/.test(source)).toBe(false);
    expect(/catchs*([^)]*)s*{s*}/.test(source)).toBe(false);
  });
});
