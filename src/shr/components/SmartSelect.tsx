import { t } from '../domain/dictionary';
import { resolveTermIcon } from '../icons/semanticConcepts';
/**
 * SmartSelect.tsx — انتخاب‌گر یکپارچه روی SelectSheetShell (بدون منوی بومی اندروید)
 *
 * هر دو حالت از یک پوسته واحد (SelectSheetShell) استفاده می‌کنند:
 *   - ۱ تا ۴ گزینه (options.length <= autoThreshold) → placement="center" (وسط صفحه)
 *   - ۵ گزینه و بالاتر → placement="bottom" (شیت از پایین با اسکرول روان)
 */
import { useState, useMemo } from 'react';
import { Input, ModalFooter } from './ui';
import { getGlobalFormat } from '../units/useFormat';
import SelectSheetShell, { SheetGroup, SheetItem } from './SelectSheetShell';
import { OptionIcon } from './OptionIcon';
import type { SelectOption } from './selectOption';
import type { AppIconKey } from '../icons/AppIcons';
import { UI_TOKENS } from '../../shr/ui/uiTokens';

export interface SmartOption extends Omit<SelectOption<string>, 'icon'> {
  icon?: AppIconKey | (string & {});
}

interface Props {
  value?: string;
  onChange?: (value: string) => void;
  multiple?: boolean;
  confirmFooter?: boolean;
  values?: string[];
  onMultiChange?: (values: string[]) => void;
  options: SmartOption[];
  placeholder?: string;
  groupLabels?: Record<string, string>;
  groupIcons?: Record<string, string>;
  hierarchical?: boolean;
  autoThreshold?: number;
  disabled?: boolean;
  modalTitle?: string;
  required?: boolean;
  error?: string;
  warn?: string;
  compact?: boolean;
  /** ارتفاع دلخواه (پیش‌فرض: ۳۸ غیر compact / ۳۲ compact) */
  height?: number;
}


function resolveAutoSmartIcon(opt: SmartOption): React.ReactNode {
  if (opt.icon) return <OptionIcon icon={opt.icon} size={UI_TOKENS.icon.inlineHint} strict />;
  if (!opt.label || /^—.*—$/.test(opt.label.trim())) return undefined;
  const termKey = resolveTermIcon(opt.label.trim());
  return <OptionIcon icon={termKey || opt.label.trim()} size={UI_TOKENS.icon.inlineHint} strict />;
}

export default function SmartSelect({
  value = '', onChange, multiple = false, confirmFooter = true, values = [], onMultiChange, options,
  placeholder = t('label_select_placeholder'),
  groupLabels = {}, groupIcons = {},
  autoThreshold = 4,
  disabled = false,
  modalTitle = 'انتخاب',
  required = false,
  error, warn,
  compact = false,
  height: customHeight,
}: Props) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [draftValues, setDraftValues] = useState<string[]>([]);

  const borderColor = error ? 'var(--danger)' : warn ? 'var(--warn)' : 'var(--border)';
  const height = customHeight ?? (compact ? 32 : 38);
  const fontSize = compact ? 'var(--fs-sm)' : 'var(--fs-base)';

  const isShortList = options.length <= autoThreshold;
  const committedList = multiple ? (values || []) : (value ? [value] : []);
  const selectedList = multiple ? (confirmFooter ? draftValues : committedList) : committedList;
  const selectedOptions = options.filter(o => committedList.includes(o.value));
  const current = !multiple ? options.find(o => o.value === value) : undefined;
  const canClear = !required && selectedList.length > 0;

  const filtered = useMemo(() => {
    if (!query.trim()) return options;
    const q = query.trim().toLowerCase();
    return options.filter(o =>
      o.label.toLowerCase().includes(q) ||
      (o.subtitle?.toLowerCase() || '').includes(q),
    );
  }, [options, query]);

  const grouped = useMemo(() => {
    const map: Record<string, SmartOption[]> = {};
    filtered.forEach(o => {
      const g = o.group || '_flat';
      if (!map[g]) map[g] = [];
      map[g].push(o);
    });
    return map;
  }, [filtered]);

  const groupKeys = Object.keys(grouped);
  const hasGroups = groupKeys.length > 1;
  const searchable = !isShortList && options.length > 5;

  const handleClose = () => {
    setOpen(false);
    setQuery('');
  };

  const handleOpen = () => {
    if (disabled) return;
    if (multiple && confirmFooter) {
      setDraftValues(values || []);
    }
    setOpen(true);
    setQuery('');
  };

  const handleConfirm = () => {
    if (multiple) {
      onMultiChange?.(draftValues);
    }
    handleClose();
  };

  const handleCancel = () => {
    if (multiple) {
      setDraftValues(values || []);
    }
    handleClose();
  };

  const handlePick = (val: string) => {
    if (multiple) {
      const base = confirmFooter ? draftValues : (values || []);
      const exists = base.includes(val);
      const next = exists ? base.filter(x => x !== val) : [...base, val];
      if (confirmFooter) {
        setDraftValues(next);
      } else {
        onMultiChange?.(next);
      }
      return;
    }
    onChange?.(val);
    handleClose();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}>
      <button
        type="button"
        disabled={disabled}
        onClick={handleOpen}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={required ? `${placeholder} (اجباری)` : placeholder}
        aria-invalid={!!error}
        aria-required={required}
        className="pm-ui-select" data-compact={compact ? "true" : "false"} style={{
          width: '100%', height, boxSizing: 'border-box',
          textAlign: 'right',
          padding: compact ? '0 8px' : (current?.icon ? '0 10px' : '0 8px'),
          background: 'var(--input-bg)',
          border: `1px solid ${borderColor}`,
          borderRadius: 'var(--r-md)',
          cursor: disabled ? 'not-allowed' : 'pointer',
          fontFamily: 'inherit',
          fontSize,
          color: current ? 'var(--text)' : 'var(--dim)',
          opacity: disabled ? 0.55 : 1,
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          gap: 6, minWidth: 0, outline: 'none',
        }}
      >
        <span style={{
          fontWeight: 400,
          display: 'inline-flex', alignItems: 'center', minWidth: 0, flex: 1,
          overflow: 'visible',
        }}>
          {multiple ? (
            selectedOptions.length > 0 ? (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  minWidth: 0,
                  width: '100%',
                  flexWrap: 'nowrap',
                  overflowX: 'auto',
                  scrollbarWidth: 'none',
                  paddingBottom: 1,
                }}
              >
                {selectedOptions.map(opt => (
                  <span
                    key={opt.value}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      padding: '2px 7px',
                      borderRadius: 'var(--r-sm)',
                      background: 'var(--accent-soft)',
                      color: 'var(--accent)',
                      fontSize: 'var(--fs-xs)',
                      fontWeight: 600,
                      whiteSpace: 'nowrap',
                      flexShrink: 0,
                    }}
                  >
                    {opt.icon && <OptionIcon icon={opt.icon} size={UI_TOKENS.icon.inlineHint} />}
                    <span>{opt.label}</span>
                  </span>
                ))}
              </span>
            ) : placeholder
          ) : current ? (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: current.icon ? 6 : 0, minWidth: 0 }}>
              {current.icon && <OptionIcon icon={current.icon} size={UI_TOKENS.icon.fieldControl} />}
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', lineHeight: 1.2 }}>{current.label}</span>
            </span>
          ) : placeholder}
          {required && !current ? (
            <span style={{ color: 'var(--danger)', marginRight: 4 }}> *</span>
          ) : null}
        </span>
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24"
          fill="none" stroke="var(--muted)" strokeWidth="2"
          strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      <SelectSheetShell
        open={open}
        onClose={handleCancel}
        placement={isShortList ? 'center' : 'bottom'}
        footer={
          multiple && confirmFooter ? (
            <ModalFooter
              actions={[
                { label: t('action_confirm'), role: 'primary', onClick: handleConfirm },
                { label: t('action_cancel'), role: 'secondary', onClick: handleCancel },
              ]}
            />
          ) : undefined
        }
        flush={!hasGroups}
        title={modalTitle}
        subtitle={isShortList ? undefined : `${getGlobalFormat().count(options.length)} مورد`}
        searchable={searchable}
        onSearchClear={() => setQuery('')}
        searchNode={
          <Input
            placeholder="جستجو..."
            value={query}
            onChange={e => setQuery(e.target.value)}
          />
        }
      >
        {filtered.length === 0 ? (
          <div style={{
            padding: '32px 12px', textAlign: 'center',
            color: 'var(--muted)', fontSize: 'var(--fs-base)',
          }}>
            <div>چیزی پیدا نشد</div>
          </div>
        ) : hasGroups ? (
          groupKeys.map(gKey => (
            <SheetGroup
              key={gKey}
              title={groupLabels[gKey] || gKey}
              icon={groupIcons[gKey] || undefined}
              count={grouped[gKey].length}
            >
              {grouped[gKey].map(o => (
                <SheetItem
                      key={o.value}
                      icon={o.icon || (o.group ? groupIcons[o.group] : undefined)}
                      title={o.label}
                      subtitle={o.subtitle}
                  selected={multiple ? selectedList.includes(o.value) : value === o.value}
                  disabled={o.disabled}
                  onClick={() => !o.disabled && handlePick(o.value)}
                />
              ))}
            </SheetGroup>
          ))
        ) : (
          filtered.map(o => (
            <SheetItem
                      key={o.value}
                      icon={o.icon || (o.group ? groupIcons[o.group] : undefined)}
                      title={o.label}
                      subtitle={o.subtitle}
              selected={multiple ? selectedList.includes(o.value) : value === o.value}
              disabled={o.disabled}
              onClick={() => !o.disabled && handlePick(o.value)}
            />
          ))
        )}
      </SelectSheetShell>
    </div>
  );
}
