import { describe, it, expect } from 'vitest';

export type RollbackScenario =
  | 'clean_pass_commit_push'
  | 'fail_revert_only_touched_files'
  | 'fail_scoped_unstage_or_latest_task_commit'
  | 'fail_hold_on_preexisting_dirty_worktree';

export interface SectionExecutionPlan {
  readonly sectionName: string;
  readonly sectionTestsPassed: boolean;
  readonly touchedFiles: readonly string[];
  readonly hasPreexistingDirtyFiles: boolean;
}

export function decideSectionPostTestAction(plan: SectionExecutionPlan): {
  readonly action: RollbackScenario;
  readonly targetFiles: readonly string[];
  readonly allowDeepHistoryReset: false;
  readonly note: string;
} {
  if (plan.sectionTestsPassed) {
    return {
      action: 'clean_pass_commit_push',
      targetFiles: plan.touchedFiles,
      allowDeepHistoryReset: false,
      note: 'تست‌های بخش موفق بودند؛ فقط فایل‌های مرتبط با کار کامیت و پوش شوند.',
    };
  }

  if (plan.hasPreexistingDirtyFiles) {
    return {
      action: 'fail_hold_on_preexisting_dirty_worktree',
      targetFiles: [],
      allowDeepHistoryReset: false,
      note: 'تست‌ها ناموفق بودند و تغییرات از پیش موجود در مخزن هست؛ از رول‌بک سراسری خودداری شود تا کارهای قدیمی از بین نروند.',
    };
  }

  return {
    action: 'fail_revert_only_touched_files',
    targetFiles: plan.touchedFiles,
    allowDeepHistoryReset: false,
    note: 'تست‌ها ناموفق بودند؛ فقط فایل‌های لمس‌شده در همین کار برگردانده شوند و به حالت‌های قدیمی‌تر بازگشت نشود.',
  };
}

describe('Guard: section tests -> commit/push or safe scenario rollback', () => {
  it('chooses commit and push when section tests pass', () => {
    const res = decideSectionPostTestAction({
      sectionName: 'flk',
      sectionTestsPassed: true,
      touchedFiles: ['src/mod/flk/components/FlockCard.tsx'],
      hasPreexistingDirtyFiles: false,
    });
    expect(res.action).toBe('clean_pass_commit_push');
    expect(res.allowDeepHistoryReset).toBe(false);
    expect(res.targetFiles).toEqual(['src/mod/flk/components/FlockCard.tsx']);
  });

  it('reverts only touched files on test failure without deep history reset', () => {
    const res = decideSectionPostTestAction({
      sectionName: 'flk',
      sectionTestsPassed: false,
      touchedFiles: ['src/mod/flk/components/FlockCard.tsx'],
      hasPreexistingDirtyFiles: false,
    });
    expect(res.action).toBe('fail_revert_only_touched_files');
    expect(res.allowDeepHistoryReset).toBe(false);
  });

  it('holds instead of destructive rollback when preexisting dirty files exist', () => {
    const res = decideSectionPostTestAction({
      sectionName: 'whs',
      sectionTestsPassed: false,
      touchedFiles: ['src/mod/whs/store.ts'],
      hasPreexistingDirtyFiles: true,
    });
    expect(res.action).toBe('fail_hold_on_preexisting_dirty_worktree');
    expect(res.targetFiles).toEqual([]);
    expect(res.allowDeepHistoryReset).toBe(false);
  });
});
