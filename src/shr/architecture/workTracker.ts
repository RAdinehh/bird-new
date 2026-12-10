export type TrackedItemStatus = 'pending' | 'done' | 'remaining_review';

export interface TrackedWorkItem {
  readonly id: string;
  readonly title: string;
  readonly status: TrackedItemStatus;
  readonly evidence?: string;
}

export function markWorkItemDone(
  items: readonly TrackedWorkItem[],
  id: string,
  evidence?: string,
): readonly TrackedWorkItem[] {
  return items.map((item) => {
    if (item.id !== id) return item;
    const trimmedEvidence = evidence?.trim();
    return {
      ...item,
      status: 'done',
      ...(trimmedEvidence ? { evidence: trimmedEvidence } : {}),
    };
  });
}

export function getRemainingWorkItems(
  items: readonly TrackedWorkItem[],
): readonly TrackedWorkItem[] {
  return items.filter((item) => item.status !== 'done');
}

export function summarizeWorkProgress(items: readonly TrackedWorkItem[]): {
  total: number;
  done: number;
  remaining: number;
} {
  const done = items.filter((item) => item.status === "done").length;
  return {
    total: items.length,
    done,
    remaining: items.length - done,
  };
}
