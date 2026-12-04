import { normalizePersianText } from '../domain/normalizeFa';
import { lookupByTerm } from '../domain/dictionary';
import {
  CONCEPT_LIST,
  CONCEPT_REGISTRY,
  type ConceptDefinition,
  type ConceptId,
} from './concepts';

export interface ConceptMatch {
  primary: ConceptId;
  secondary: ConceptId[];
  definition: ConceptDefinition;
}

const LETTER_CHAR_RE = /[\p{L}\p{M}]/u;

export function normalizeConceptText(input: string): string {
  input = normalizePersianText(input);
  return input
    .toLowerCase()
    .replace(/[\u200c\u200b\u200d\ufeff]/g, ' ')
    .replace(/[\u064b-\u065f\u0670]/g, '')
    .replace(/\u0640+/g, '')
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/ة/g, 'ه')
    .replace(/[.,،;؛:!?؟()[\]{}"'«»/\\\-_|+=*&^%$#@~`]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function isLetterChar(ch: string | undefined): boolean {
  if (!ch) return false;
  return LETTER_CHAR_RE.test(ch);
}

function hasSafePhraseBoundary(text: string, phrase: string): boolean {
  if (!phrase || phrase.length > text.length) return false;
  let fromIndex = 0;

  while (fromIndex <= text.length - phrase.length) {
    const idx = text.indexOf(phrase, fromIndex);
    if (idx === -1) return false;

    const prevChar = idx > 0 ? text[idx - 1] : undefined;
    const nextChar = idx + phrase.length < text.length ? text[idx + phrase.length] : undefined;

    // اگر دقیقاً قبل یا بعد از عبارت، حرف دیگری چسبیده باشد، زیررشته داخل کلمه محسوب می‌شود
    const validStart = !isLetterChar(prevChar);
    const validEnd = !isLetterChar(nextChar);

    if (validStart && validEnd) {
      return true;
    }

    fromIndex = idx + 1;
  }

  return false;
}

interface CompiledKeyword {
  conceptId: ConceptId;
  phrase: string;
  length: number;
  weight: number;
}

const COMPILED_KEYWORDS: readonly CompiledKeyword[] = CONCEPT_LIST.flatMap((def) => {
  const rawPhrases = [...def.fa, ...def.en];
  const seen = new Set<string>();
  const items: CompiledKeyword[] = [];

  for (const raw of rawPhrases) {
    const norm = normalizeConceptText(raw);
    if (!norm || seen.has(norm)) continue;
    seen.add(norm);
    items.push({
      conceptId: def.id,
      phrase: norm,
      length: norm.length,
      weight: def.weight,
    });
  }

  return items;
}).sort((a, b) => b.length - a.length || b.weight - a.weight);

export function detectConcept(input: string | null | undefined): ConceptMatch | null {
  if (typeof input !== 'string' || !input.trim()) return null;

  const normalized = normalizeConceptText(input);
  if (!normalized) return null;

  const bestByConcept = new Map<ConceptId, { score: number; length: number; weight: number }>();

  for (const kw of COMPILED_KEYWORDS) {
    if (!hasSafePhraseBoundary(normalized, kw.phrase)) continue;

    // ترکیب وزن مفهوم و طول عبارت برای اولویت دادن به عبارات دقیق‌تر و مفاهیم بحرانی
    const score = kw.weight * 10 + kw.length * 18;
    const existing = bestByConcept.get(kw.conceptId);

    if (!existing || score > existing.score) {
      bestByConcept.set(kw.conceptId, {
        score,
        length: kw.length,
        weight: kw.weight,
      });
    }
  }

  if (bestByConcept.size === 0) return null;

  const ranked = Array.from(bestByConcept.entries()).sort(
    (a, b) => b[1].score - a[1].score || b[1].weight - a[1].weight
  );

  const primary = ranked[0][0];
  const secondary = ranked.slice(1).map(([id]) => id);

  return {
    primary,
    secondary,
    definition: CONCEPT_REGISTRY[primary],
  };
}

export function detectConceptId(input: string | null | undefined): ConceptId | null {
  return detectConcept(input)?.primary ?? null;
}

export function resolveConceptVisual(
  input: string | null | undefined,
  prefer: 'emoji' | 'svg' = 'svg'
): string | null {
  if (prefer === 'svg') {
    const dictMatch = lookupByTerm(input);
    if (dictMatch && dictMatch.icon !== 'unknown') return dictMatch.icon;
  }
  const match = detectConcept(input);
  if (!match) return null;
  return prefer === 'svg' ? match.definition.icon : match.definition.emoji;
}
