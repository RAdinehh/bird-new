import { OptionIcon } from '../../shr/components/OptionIcon';
/**
 * helpers.tsx — ماژول doc
 */
import { useEffect, useState, type ReactNode } from 'react';
import {
  CATEGORY_ICON,
  CATEGORY_LABEL,
  LINKED_TYPE_LABEL,
  formatSize,
  formatDisplayFileName,
  fileURL,
  type DocFile
} from './store';
import { UI_TOKENS } from '../../shr/ui/uiTokens';

export function useSafeBlobUrl(blob: Blob | null | undefined, enabled: boolean): string | null {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!enabled || !blob) {
      setUrl(null);
      return;
    }
    const nextUrl = fileURL(blob);
    setUrl(nextUrl);
    return () => {
      try {
        URL.revokeObjectURL(nextUrl);
      } catch {
        /* ignore */
      }
    };
  }, [blob, enabled]);
  return url;
}

interface CardProps {
  file: DocFile;
  onPreview: () => void;
  selectionMode?: boolean;
  selected?: boolean;
  onToggleSelect?: () => void;
  onLongPressStart?: () => void;
  onLongPressCancel?: () => void;
  shouldSuppressClick?: () => boolean;
}

interface ShellProps {
  selectionMode: boolean;
  selected: boolean;
  onClick: () => void;
  onToggleSelect?: () => void;
  onLongPressStart?: () => void;
  onLongPressCancel?: () => void;
  children: ReactNode;
}

/** پوشش یکپارچه Multi-Select دقیقاً هم‌الگو با ExpandableCard در کل نرم‌افزار */
function SelectableDocCard({
  selectionMode,
  selected,
  onClick,
  onToggleSelect,
  onLongPressStart,
  onLongPressCancel,
  children,
}: ShellProps) {
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick();
        }
      }}
      onPointerDown={() => {
        if (selectionMode) return;
        onLongPressStart?.();
      }}
      onPointerUp={() => onLongPressCancel?.()}
      onPointerLeave={() => onLongPressCancel?.()}
      onPointerCancel={() => onLongPressCancel?.()}
      onContextMenu={(e) => e.preventDefault()}
      style={{
        position: 'relative',
        borderRadius: 'var(--r-lg)',
        background: 'var(--card)',
        border: selected ? '1.5px solid var(--info)' : '1px solid var(--border)',
        boxShadow: selected ? '0 0 0 2px rgba(59,130,246,0.22)' : undefined,
        overflow: 'hidden',
        cursor: 'pointer',
        userSelect: 'none',
        WebkitUserSelect: 'none',
        touchAction: 'pan-x pan-y',
        transition: 'border-color 150ms ease, box-shadow 150ms ease',
      }}
    >
      {selectionMode ? (
        <div
          role="checkbox"
          aria-checked={selected}
          onClick={(e) => {
            e.stopPropagation();
            onToggleSelect?.();
          }}
          style={{
            position: 'absolute',
            top: 8,
            right: 8,
            zIndex: 10,
            width: 22,
            height: 22,
            borderRadius: '50%',
            background: selected ? 'var(--info)' : 'var(--card)',
            border: '2px solid ' + (selected ? 'var(--info)' : 'var(--border)'),
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            transition: 'transform 150ms cubic-bezier(.4,0,.2,1), background-color 150ms ease, border-color 150ms ease',
            boxShadow: selected ? '0 2px 6px rgba(59,130,246,0.35)' : '0 1px 3px rgba(0,0,0,0.12)',
          }}
        >
          {selected ? (
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polyline points="20 6 9 17 4 12" />
            </svg>
          ) : null}
        </div>
      ) : null}
      {selectionMode && selected ? (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            zIndex: 5,
            background: 'rgba(59,130,246,0.12)',
            borderRadius: 'var(--r-lg)',
            pointerEvents: 'none',
          }}
        />
      ) : null}
      {children}
    </div>
  );
}

export function GridCard({
  file,
  onPreview,
  selectionMode = false,
  selected = false,
  onToggleSelect,
  onLongPressStart,
  onLongPressCancel,
  shouldSuppressClick,
}: CardProps) {
  const isImg = file.category === 'image';
  const imgUrl = useSafeBlobUrl(file.blob, isImg);

  const handleClick = () => {
    if (shouldSuppressClick?.()) return;
    if (selectionMode && onToggleSelect) {
      onToggleSelect();
      return;
    }
    onPreview();
  };

  return (
    <SelectableDocCard
      selectionMode={selectionMode}
      selected={selected}
      onClick={handleClick}
      onToggleSelect={onToggleSelect}
      onLongPressStart={onLongPressStart}
      onLongPressCancel={onLongPressCancel}
    >
      <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <div
          style={{
            height: 112,
            background: 'var(--input-bg)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
          }}
        >
          {isImg && imgUrl ? (
            <img
              src={imgUrl}
              alt={file.name}
              draggable={false}
              style={{ width: '100%', height: '100%', objectFit: 'cover', pointerEvents: 'none' }}
            />
          ) : (
            <OptionIcon icon={CATEGORY_ICON[file.category]} size={UI_TOKENS.icon.galleryCard} moduleId="doc" />
          )}
        </div>
        <div style={{ padding: 'var(--pad-normal)', minWidth: 0 }}>
          <div
            title={file.name}
            style={{
              fontSize: 'var(--fs-xs)',
              fontWeight: 700,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {formatDisplayFileName(file.name, 22)}
          </div>
          <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 3, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            <span dir="ltr" style={{ unicodeBidi: 'isolate', fontVariantNumeric: 'tabular-nums' }}>{formatSize(file.size)}</span>
            {file.linkedType && file.linkedType !== 'none' ? ' • ' + (LINKED_TYPE_LABEL[file.linkedType] || file.linkedType) : ''}
          </div>
        </div>
      </div>
    </SelectableDocCard>
  );
}

export function ListCard({
  file,
  onPreview,
  selectionMode = false,
  selected = false,
  onToggleSelect,
  onLongPressStart,
  onLongPressCancel,
  shouldSuppressClick,
}: CardProps) {
  const isImg = file.category === 'image';
  const imgUrl = useSafeBlobUrl(file.blob, isImg);

  const handleClick = () => {
    if (shouldSuppressClick?.()) return;
    if (selectionMode && onToggleSelect) {
      onToggleSelect();
      return;
    }
    onPreview();
  };

  return (
    <SelectableDocCard
      selectionMode={selectionMode}
      selected={selected}
      onClick={handleClick}
      onToggleSelect={onToggleSelect}
      onLongPressStart={onLongPressStart}
      onLongPressCancel={onLongPressCancel}
    >
      <div
        style={{
          padding: 'var(--pad-normal)',
          paddingRight: selectionMode ? 38 : 'var(--pad-normal)',
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          minWidth: 0,
          transition: 'padding-right 150ms ease',
        }}
      >
        <div
          style={{
            width: 48,
            height: 48,
            borderRadius: 'var(--r-md)',
            background: 'var(--input-bg)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            overflow: 'hidden',
          }}
        >
          {isImg && imgUrl ? (
            <img
              src={imgUrl}
              alt={file.name}
              draggable={false}
              style={{ width: '100%', height: '100%', objectFit: 'cover', pointerEvents: 'none' }}
            />
          ) : (
            <OptionIcon icon={CATEGORY_ICON[file.category]} size={UI_TOKENS.icon.modalOption} moduleId="doc" />
          )}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div
            title={file.name}
            style={{
              fontSize: 'var(--fs-sm)',
              fontWeight: 700,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {formatDisplayFileName(file.name, 34)}
          </div>
          <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--muted)', marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            <span dir="ltr" style={{ unicodeBidi: 'isolate', fontVariantNumeric: 'tabular-nums' }}>{formatSize(file.size)}</span>
            {' • ' + CATEGORY_LABEL[file.category]}
            {file.linkedType && file.linkedType !== 'none' ? ' • ' + (LINKED_TYPE_LABEL[file.linkedType] || file.linkedType) : ''}
          </div>
        </div>
      </div>
    </SelectableDocCard>
  );
}
