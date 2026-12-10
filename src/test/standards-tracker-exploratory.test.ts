import { describe, it, expect } from 'vitest';
import { summarizeMarkdownContent } from '../shr/architecture/markdownReference';
import {
  markWorkItemDone,
  getRemainingWorkItems,
  summarizeWorkProgress,
  type TrackedWorkItem,
} from '../shr/architecture/workTracker';

describe('Exploratory tests: markdownReference & workTracker', () => {
  it('handles empty or whitespace-only markdown safely without crashing', () => {
    const emptyRes = summarizeMarkdownContent('docs/empty.md', '   \n  ');
    expect(emptyRes.exists).toBe(false);
    expect(emptyRes.totalLines).toBe(0);
    expect(emptyRes.sections).toEqual([]);
  });

  it('preserves constraint/rule lines and accurate line ranges across sections', () => {
    const sampleMd = [
      '# قواعد ماژول',
      'توضیح مقدماتی کوتاه برای شروع کار در این بخش.',
      'نباید خطاها با catch خالی بلعیده شوند.',
      'مقدار صفر نباید با مقدار نامشخص یکی گرفته شود.',
      '## سناریوی تراکنش',
      'در صورت خطای مرحله دوم، عملیات باید اتمی و rollback شود.',
      'نمایش گزارش فقط برای رکوردهای تاییدشده مجاز است.',
      'توضیح عمومی تکمیلی که قید خاصی ندارد.',
    ].join('\n');

    const summary = summarizeMarkdownContent('docs/sample.md', sampleMd, 2);
    expect(summary.exists).toBe(true);
    expect(summary.sections.length).toBe(2);

    const first = summary.sections[0];
    expect(first.heading).toBe('قواعد ماژول');
    expect(first.startLine).toBe(1);
    expect(first.endLine).toBe(4);
    expect(first.keyPoints.some((p) => p.includes('catch خالی'))).toBe(true);
    expect(first.keyPoints.some((p) => p.includes('مقدار نامشخص'))).toBe(true);

    const second = summary.sections[1];
    expect(second.heading).toBe('سناریوی تراکنش');
    expect(second.startLine).toBe(5);
    expect(second.endLine).toBe(8);
    expect(second.keyPoints.some((p) => p.includes('اتمی و rollback'))).toBe(true);
  });

  it('tracks completed vs remaining work items without mutating original list', () => {
    const initial: readonly TrackedWorkItem[] = [
      { id: 'step-1', title: 'بررسی وضعیت موجود', status: 'pending' },
      { id: 'step-2', title: 'تست سناریوی خطای زنجیره‌ای', status: 'remaining_review' },
      { id: 'step-3', title: 'راستی‌آزمایی نهایی', status: 'pending' },
    ];

    const updatedOnce = markWorkItemDone(initial, 'step-1', 'تایید شد با tsc');
    expect(initial[0].status).toBe('pending');
    expect(updatedOnce[0].status).toBe('done');
    expect(updatedOnce[0].evidence).toBe('تایید شد با tsc');

    const updatedTwice = markWorkItemDone(updatedOnce, 'step-1');
    expect(updatedTwice[0].evidence).toBe('تایید شد با tsc');

    const remaining = getRemainingWorkItems(updatedTwice);
    expect(remaining.map((r) => r.id)).toEqual(['step-2', 'step-3']);

    const progress = summarizeWorkProgress(updatedTwice);
    expect(progress).toEqual({ total: 3, done: 1, remaining: 2 });
  });

  it('handles unknown item ids safely in workTracker', () => {
    const initial: readonly TrackedWorkItem[] = [
      { id: 'a', title: 'آیتم اول', status: 'pending' },
    ];
    const next = markWorkItemDone(initial, 'non-existent-id');
    expect(next).toEqual(initial);
    expect(getRemainingWorkItems(next)).toHaveLength(1);
  });
});
