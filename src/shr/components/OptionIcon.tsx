import React from 'react';
import { AppIcon, isValidIconKey } from '../icons/AppIcons';
import { CONCEPT_REGISTRY, type ConceptId } from '../icons/concepts';
import { detectConcept } from '../icons/detect';

interface OptionIconProps {
  icon?: string | React.ReactNode;
  concept?: ConceptId;
  prefer?: 'emoji' | 'svg';
  size?: number;
  color?: string;
  style?: React.CSSProperties;
}

const EMOJI_FONT = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';

export function OptionIcon({
  icon,
  concept,
  prefer = 'svg',
  size = 26,
  color = 'currentColor',
  style,
}: OptionIconProps) {
  const explicitConceptDef = concept ? CONCEPT_REGISTRY[concept] : undefined;

  if (!icon && !explicitConceptDef) return null;

  if (explicitConceptDef && !icon) {
    const svgKey = explicitConceptDef.icon;
    if (prefer === 'svg' && isValidIconKey(svgKey)) {
      return (
        <span
          aria-hidden="true"
          style={{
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
          }}
        >
          <AppIcon name={svgKey} size={/^(bird|chicken|duck|goose|turkey|quail|breed_|bird_native|bird_industrial)/.test(String(icon)) ? Math.round(size * 1.25) : size} />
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
          minWidth: size,
          height: size,
            overflow: 'visible',
          fontSize: Math.round(size * 0.85),
          fontFamily: EMOJI_FONT,
          lineHeight: 1.25,
          verticalAlign: 'middle',
          flexShrink: 0,
          userSelect: 'none',
          ...style,
        }}
      >
        {explicitConceptDef.emoji}
      </span>
    );
  }

  if (typeof icon === 'string') {
    const trimmed = icon.trim();
    if (!trimmed) return null;

    const isRawKeyLike = isValidIconKey(trimmed);

    // اگر کلید مستقیم SVG وجود دارد و ترجیح روی SVG است یا ایموجی مستقیم تعریف نشده
    if (((prefer === 'svg' && isValidIconKey(trimmed)) || isRawKeyLike)) {
      return (
        <span
          aria-hidden="true"
          style={{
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
          }}
        >
          <AppIcon name={trimmed} size={/^(bird|chicken|duck|goose|turkey|quail|breed_|bird_native|bird_industrial)/.test(String(icon)) ? Math.round(size * 1.25) : size} />
        </span>
      );
    }

    // اگر کلید مستقیم نبود، تلاش برای تشخیص مفهوم از متن (به‌ویژه عبارت‌های فارسی/ترکیبی)
    const matched = detectConcept(trimmed);
    if (matched) {
      if (prefer === 'svg' && isValidIconKey(matched.definition.icon)) {
        return (
          <span
            aria-hidden="true"
            style={{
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
            }}
          >
            <AppIcon name={matched.definition.icon} size={/^(bird|chicken|duck|goose|turkey|quail|breed_|bird_native|bird_industrial)/.test(String(icon)) ? Math.round(size * 1.25) : size} />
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
            minWidth: size,
            height: size,
            overflow: 'visible',
            fontSize: Math.round(size * 0.85),
            fontFamily: EMOJI_FONT,
            lineHeight: 1.25,
            verticalAlign: 'middle',
            flexShrink: 0,
            userSelect: 'none',
            ...style,
          }}
        >
          {matched.definition.emoji}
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
          minWidth: size,
          height: size,
            overflow: 'visible',
          fontSize: Math.round(size * 0.85),
          fontFamily: EMOJI_FONT,
          lineHeight: 1.25,
          verticalAlign: 'middle',
          flexShrink: 0,
          userSelect: 'none',
          ...style,
        }}
      >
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
