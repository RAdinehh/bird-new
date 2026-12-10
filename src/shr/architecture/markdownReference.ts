export interface MarkdownSectionSummary {
  readonly heading: string;
  readonly startLine: number;
  readonly endLine: number;
  readonly keyPoints: readonly string[];
}

export interface MarkdownDocumentSummary {
  readonly filePath: string;
  readonly exists: boolean;
  readonly totalLines: number;
  readonly sections: readonly MarkdownSectionSummary[];
}

const CONSTRAINT_HINTS = [
  'نباید',
  'ممنوع',
  'فقط',
  'اگر',
  'در صورت',
  'به‌جز',
  'صفر',
  'خطا',
  'اتمی',
  'rollback',
  'must',
  'never',
  'only',
] as const;

function preservesConstraint(text: string): boolean {
  const lower = text.toLowerCase();
  return CONSTRAINT_HINTS.some((hint) => lower.includes(hint.toLowerCase()));
}

export function summarizeMarkdownContent(
  filePath: string,
  markdownText: string,
  maxPointsPerSection = 4,
): MarkdownDocumentSummary {
  const normalizedPath = filePath.trim() || 'unknown.md';
  if (!markdownText || markdownText.trim().length === 0) {
    return {
      filePath: normalizedPath,
      exists: false,
      totalLines: 0,
      sections: [],
    };
  }

  const lines = markdownText.split(/\r?\n/);
  const rawSections: Array<{
    heading: string;
    startLine: number;
    endLine: number;
    candidates: string[];
  }> = [];

  let current = {
    heading: 'مقدمه و کلیات',
    startLine: 1,
    endLine: lines.length,
    candidates: [] as string[],
  };

  const safeLimit = Math.max(1, maxPointsPerSection);

  for (let i = 0; i < lines.length; i++) {
    const lineNo = i + 1;
    const trimmed = lines[i].trim();

    const headingMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      if (current.candidates.length > 0 || rawSections.length > 0) {
        current.endLine = lineNo - 1;
        rawSections.push(current);
      }
      current = {
        heading: headingMatch[2].trim(),
        startLine: lineNo,
        endLine: lines.length,
        candidates: [],
      };
      continue;
    }

    if (!trimmed || trimmed.startsWith('`'.repeat(3)) || trimmed.startsWith('|---')) {
      continue;
    }

    const cleanedBullet = trimmed.replace(/^(?:[-*]|\d+[.)])\s+/, '').trim();
    if (cleanedBullet.length >= 12) {
      if (preservesConstraint(cleanedBullet) || current.candidates.length < safeLimit) {
        current.candidates.push(cleanedBullet);
      }
    }
  }

  current.endLine = lines.length;
  rawSections.push(current);

  const sections: MarkdownSectionSummary[] = rawSections
    .filter((s) => s.candidates.length > 0)
    .map((s) => {
      const constrained = s.candidates.filter(preservesConstraint);
      const picked =
        constrained.length >= safeLimit
          ? constrained.slice(0, safeLimit)
          : [
              ...constrained,
              ...s.candidates.filter((c) => !constrained.includes(c)).slice(0, safeLimit - constrained.length),
            ];
      return {
        heading: s.heading,
        startLine: s.startLine,
        endLine: s.endLine,
        keyPoints: picked,
      };
    });

  return {
    filePath: normalizedPath,
    exists: true,
    totalLines: lines.length,
    sections,
  };
}
