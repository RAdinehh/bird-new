import React from 'react';
import { OptionIcon } from './OptionIcon';
import type { ConceptId } from '../icons/concepts';
import { UI_TOKENS } from '../ui/uiTokens';

export interface SectionHeaderProps {
  /** عنوان سرتیتر (می‌تواند متن ساده یا JSX سفارشی برای سناریوهای پیچیده باشد) */
  title: React.ReactNode;
  /** کلید آیکون یا ایموجی */
  icon?: string | React.ReactNode;
  /** شناسه مفهوم مرکزی (در صورت استفاده از تشخیص مفهوم خودکار) */
  concept?: ConceptId;
  /** آیا خط‌چین جداکننده در بالای سرتیتر نمایش داده شود؟ (پیش‌فرض: true) */
  divided?: boolean;
  /** المان اضافی در سمت مقابل تیتر (مثل دکمه، بج یا شمارنده در سناریوهای پیچیده) */
  extra?: React.ReactNode;
  /** بازنویسی سایز آیکون فقط برای موارد نادر و خاص (در حالت عادی از UI_TOKENS.icon.sectionHeader می‌خواند) */
  iconSize?: number;
  /** استایل سفارشی اضافی در صورت نیاز */
  style?: React.CSSProperties;
}

export function SectionHeader({
  title,
  icon,
  concept,
  divided = true,
  extra,
  iconSize = UI_TOKENS.icon.sectionHeader,
  style,
}: SectionHeaderProps) {
  return (
    <div
      className="pm-ui-sec-head"
      data-divided={divided ? 'true' : 'false'}
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 8,
        paddingTop: divided ? UI_TOKENS.sectionHeader.paddingTop : 0,
        marginBottom: UI_TOKENS.sectionHeader.marginBottom,
        borderTop: divided ? '1px dashed var(--border)' : 'none',
        fontSize: UI_TOKENS.sectionHeader.fontSize,
        fontWeight: UI_TOKENS.sectionHeader.fontWeight,
        color: 'var(--text)',
        letterSpacing: '.3px',
        ...style,
      }}
    >
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: UI_TOKENS.sectionHeader.gap,
          minWidth: 0,
        }}
      >
        {(icon || concept) && (
          <span className="pm-ui-sec-ico" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}><OptionIcon icon={icon} concept={concept} size={iconSize} /></span>
        )}
        <span>{title}</span>
      </span>
      {extra && <div style={{ flexShrink: 0 }}>{extra}</div>}
    </div>
  );
}
