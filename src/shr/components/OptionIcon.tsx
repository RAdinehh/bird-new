import React from 'react';
import { AppIcon, isValidIconKey } from '../icons/AppIcons';
import { CONCEPT_REGISTRY, type ConceptId } from '../icons/concepts';
import { detectConcept } from '../icons/detect';
import { EXTRA_ICON_MAP, resolveTermIcon, SEMANTIC_CONCEPTS } from '../icons/semanticConcepts';
import { resolveIconHierarchy } from '../icons/iconHierarchy';
import { toCssToneVars, type SemanticTone } from '../ui/uiTokens';

interface OptionIconProps {
  icon?: string | React.ReactNode;
  concept?: ConceptId;
  prefer?: 'emoji' | 'svg';
  size?: number;
  frameSize?: number;
  safeMargin?: number;
  hasBadge?: boolean;
  observeFrame?: boolean;
  color?: string;
  style?: React.CSSProperties;
  strict?: boolean;
  subgroup?: string;
  moduleId?: string;
  frameShape?: 'square' | 'rounded' | 'circle';
  isDark?: boolean;
  inline?: boolean;
  rtlFlip?: boolean;
  /** پس‌زمینه کپسول معنایی یکدست برای آیکون یا ایموجی */
  capsuleTone?: SemanticTone;
}

const EMOJI_FONT = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';


const BIRD_KEYS = new Set([
  'bird', 'chicken', 'adult_bird', 'chick', 'old_rooster',
  'duck', 'turkey', 'goose', 'swan_goose', 'quail', 'pigeon',
  'bird_industrial', 'bird_native', 'flock', 'flock',
]);

function isBirdOrBreedKey(key: string): boolean {
  return key.startsWith('breed_') || BIRD_KEYS.has(key);
}

const BIRD_SOFT_SHADOW =
  'drop-shadow(0 10px 14px rgba(0, 0, 0, 0.36)) drop-shadow(0 3px 5px rgba(0, 0, 0, 0.24))';

export function OptionIcon({
  icon,
  concept,
  prefer = 'svg',
  size = 26,
  frameSize,
  safeMargin,
  hasBadge,
  frameShape,
  isDark,
  inline,
  rtlFlip,
  observeFrame,
  color = 'currentColor',
  style,
  strict = false,
  subgroup,
  moduleId,
  capsuleTone,
}: OptionIconProps) {
  const explicitConceptDef = concept ? CONCEPT_REGISTRY[concept] : undefined;

  if (!icon && !explicitConceptDef && !subgroup && !moduleId) return null;
  if (!icon && !explicitConceptDef && (subgroup || moduleId)) {
    const inherited = resolveIconHierarchy({ subgroup, moduleId });
    if (inherited && inherited !== 'unknown' && isValidIconKey(inherited)) {
      return (
        <span aria-hidden="true" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', minWidth: size, height: size, overflow: 'visible', verticalAlign: 'middle', flexShrink: 0, userSelect: 'none', ...style }}>
          <AppIcon name={inherited} size={size} frameSize={frameSize} safeMargin={safeMargin} hasBadge={hasBadge} observeFrame={observeFrame} frameShape={frameShape} isDark={isDark} inline={inline} rtlFlip={rtlFlip} />
        </span>
      );
    }
    return null;
  }

  const capsuleStyle: React.CSSProperties | undefined = capsuleTone ? (() => {
    const tv = toCssToneVars(capsuleTone);
    const pad = Math.max(4, Math.round(size * 0.22));
    return {
      padding: pad,
      borderRadius: frameShape === 'circle' ? '50%' : 'var(--r-sm)',
      background: tv.soft,
      border: `1px solid color-mix(in srgb, ${tv.border} 35%, transparent)`,
      color: tv.fg,
      boxSizing: 'content-box',
    };
  })() : undefined;

  const baseSpanStyle: React.CSSProperties = {
    ...capsuleStyle,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: size,
    height: size,
    overflow: 'visible',
    verticalAlign: 'middle',
    flexShrink: 0,
    userSelect: 'none',
    ...style,
  };

  const emojiSpanStyle: React.CSSProperties = {
    ...baseSpanStyle,
    fontSize: Math.round(size * 0.85),
    fontFamily: EMOJI_FONT,
    lineHeight: 1.25,
  };

  if (explicitConceptDef && !icon) {
    const svgKey = explicitConceptDef.icon;
    if (prefer === 'svg' && isValidIconKey(svgKey)) {
      return (
        <span aria-hidden="true" style={baseSpanStyle}>
          <AppIcon name={svgKey} size={size} frameSize={frameSize} safeMargin={safeMargin} hasBadge={hasBadge} observeFrame={observeFrame} frameShape={frameShape} isDark={isDark} inline={inline} rtlFlip={rtlFlip} />
        </span>
      );
    }
    return (
      <span aria-hidden="true" style={emojiSpanStyle}>
        {explicitConceptDef.emoji}
      </span>
    );
  }

  if (typeof icon === 'string') {
    const trimmed = icon.trim();
    if (!trimmed) return null;

    // اولویت ۱: کلید مستقیم یا alias معتبر در رجیستری آیکون‌ها
    if (isValidIconKey(trimmed)) {
      return (
        <span aria-hidden="true" style={baseSpanStyle}>
          <AppIcon name={trimmed} size={size} frameSize={frameSize} safeMargin={safeMargin} hasBadge={hasBadge} observeFrame={observeFrame} frameShape={frameShape} isDark={isDark} inline={inline} rtlFlip={rtlFlip} />
        </span>
      );
    }

    // اولویت ۱.۵: نگاشت مستقیم ایموجی خام یونیکد به آیکون پروژه (EXTRA_ICON_MAP)
    const bareTrimmed = trimmed.replace(/\uFE0F/g, '');
    const mappedEmojiKey = EXTRA_ICON_MAP[trimmed] || EXTRA_ICON_MAP[bareTrimmed];
    if (mappedEmojiKey && isValidIconKey(mappedEmojiKey) && prefer === 'svg') {
      return (
        <span aria-hidden="true" style={baseSpanStyle}>
          <AppIcon name={mappedEmojiKey} size={size} frameSize={frameSize} safeMargin={safeMargin} hasBadge={hasBadge} observeFrame={observeFrame} frameShape={frameShape} isDark={isDark} inline={inline} rtlFlip={rtlFlip} />
        </span>
      );
    }

    // اولویت ۲: تطابق دقیق واژگان استاندارد فارسی در EXACT_TERM_ICON_MAP
    const exactTermKey = resolveTermIcon(trimmed);
    if (exactTermKey && isValidIconKey(exactTermKey) && prefer === 'svg') {
      return (
        <span aria-hidden="true" style={baseSpanStyle}>
          <AppIcon name={exactTermKey} size={size} frameSize={frameSize} safeMargin={safeMargin} hasBadge={hasBadge} observeFrame={observeFrame} frameShape={frameShape} isDark={isDark} inline={inline} rtlFlip={rtlFlip} />
        </span>
      );
    }

    // اولویت ۳: تشخیص مفهوم وزن‌دار از متن (concepts.ts)
    const matched = detectConcept(trimmed);
    if (matched) {
      if (prefer === 'svg' && isValidIconKey(matched.definition.icon)) {
        return (
          <span aria-hidden="true" style={baseSpanStyle}>
            <AppIcon name={matched.definition.icon} size={size} frameSize={frameSize} safeMargin={safeMargin} hasBadge={hasBadge} observeFrame={observeFrame} frameShape={frameShape} isDark={isDark} inline={inline} rtlFlip={rtlFlip} />
          </span>
        );
      }
      return (
        <span aria-hidden="true" style={emojiSpanStyle}>
          {matched.definition.emoji}
        </span>
      );
    }

    // اولویت ۴: تطابق مفهومی گسترده از SEMANTIC_CONCEPTS
    if (prefer === 'svg') {
      const lower = trimmed.toLowerCase();
      const semMatch = SEMANTIC_CONCEPTS.find((sc) =>
        sc.keywords.some((kw) => lower.includes(kw.toLowerCase()))
      );
      if (semMatch && isValidIconKey(semMatch.iconKey)) {
        return (
          <span aria-hidden="true" style={baseSpanStyle}>
            <AppIcon name={semMatch.iconKey} size={size} frameSize={frameSize} safeMargin={safeMargin} hasBadge={hasBadge} observeFrame={observeFrame} frameShape={frameShape} isDark={isDark} inline={inline} rtlFlip={rtlFlip} />
          </span>
        );
      }
    }

    // اولویت ۵: ارث‌بری سلسله‌مراتبی (زیرمجموعه -> ماژول) پیش از علامت سؤال
    if (subgroup || moduleId) {
      const inheritedFallback = resolveIconHierarchy({ subgroup, moduleId });
      if (inheritedFallback && inheritedFallback !== 'unknown' && isValidIconKey(inheritedFallback)) {
        return (
          <span aria-hidden="true" style={baseSpanStyle}>
            <AppIcon name={inheritedFallback} size={size} frameSize={frameSize} safeMargin={safeMargin} hasBadge={hasBadge} observeFrame={observeFrame} frameShape={frameShape} isDark={isDark} inline={inline} rtlFlip={rtlFlip} />
          </span>
        );
      }
    }

    if (strict || /^[a-zA-Z0-9_-]+$/.test(trimmed)) {
      if (import.meta.env?.DEV && import.meta.env?.MODE !== "test") {
        return (
          <span
            title={`[OptionIcon] Unresolved icon key: "${trimmed}"`}
            data-unresolved-icon={trimmed}
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              width: size,
              height: size,
              borderRadius: 4,
              border: "1px dashed var(--danger)",
              color: "var(--danger)",
              fontSize: Math.max(10, Math.round(size * 0.6)),
              fontWeight: 800,
              flexShrink: 0,
            }}
          >
            ?
          </span>
        );
      }
      return null;
    }
    return (
      <span aria-hidden="true" style={emojiSpanStyle}>
        {trimmed}
      </span>
    );
  }

  return (
    <span
      aria-hidden="true"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: size,
        height: size,
        overflow: 'visible',
        color,
        flexShrink: 0,
        ...style,
      }}
    >
      {icon}
    </span>
  );
}

export function renderMaybeIcon(icon: React.ReactNode, size = 18): React.ReactNode {
  if (!icon) return null;
  if (typeof icon === 'string') {
    const trimmed = icon.trim();
    if (!trimmed) return null;
    return <OptionIcon icon={trimmed} size={size} />;
  }
  return icon;
}
