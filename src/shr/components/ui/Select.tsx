import { t } from '../../domain/dictionary';
/**
 * components/ui/Select.tsx — انتخاب‌گر یکپارچه روی SelectSheetShell (بدون منوی بومی اندروید)
 *
 * سازگار با API استاندارد <Select><option ... /></Select>:
 *   - ۱ تا ۴ گزینه → SelectSheetShell با placement="center" (وسط صفحه)
 *   - ۵ گزینه و بالاتر → SelectSheetShell با placement="bottom" (شیت از پایین)
 */
import React, { useMemo, useState } from "react";
import SelectSheetShell, { SheetGroup, SheetItem } from "../SelectSheetShell";
import { OptionIcon } from "../OptionIcon";
import type { SelectOption } from "../selectOption";
import { resolveTermIcon } from "../../icons/semanticConcepts";
import { Input } from "./Input";
import { getGlobalFormat } from "../../units/useFormat";
import { UI_TOKENS } from '../../ui/uiTokens';

interface ParsedOption {
  value: string;
  label: string;
  icon?: React.ReactNode;
  disabled?: boolean;
  group?: string;
}

const GENERIC_EMPTY_LABELS = new Set([t('label_select_placeholder'), "— انتخاب کنید —", "انتخاب", "انتخاب کنید"]);

function stripParensForIconLookup(label: string): string {
  return label.replace(/\s*[（(][^）)]*[）)]\s*/g, " ").trim();
}

function extractText(node: React.ReactNode): string {
  if (node == null || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(extractText).join("");
  if (React.isValidElement(node)) return extractText((node.props as any)?.children);
  return "";
}

function isEmojiText(str: string): boolean {
  return /[\p{Emoji_Presentation}\p{Extended_Pictographic}]/u.test(str);
}

function renderParsedIcon(rawIcon: unknown): React.ReactNode {
  if (!rawIcon) return undefined;
  if (typeof rawIcon === "string") {
    const trimmed = rawIcon.trim();
    if (!trimmed) return undefined;
    if (isEmojiText(trimmed)) return trimmed;
    return <OptionIcon icon={trimmed} size={UI_TOKENS.icon.modalOption} />;
  }
  return rawIcon as React.ReactNode;
}

function parseOptions(children: React.ReactNode, group?: string, out: ParsedOption[] = []): ParsedOption[] {
  React.Children.forEach(children, (child) => {
    if (!React.isValidElement(child)) return;
    const props = child.props as any;
    if (child.type === React.Fragment) {
      parseOptions(props?.children, group, out);
    } else if (child.type === "optgroup") {
      parseOptions(props?.children, props?.label || group, out);
    } else if (child.type === "option") {
      const label = extractText(props?.children).trim();
      const val = props?.value !== undefined ? String(props.value) : label;
      const explicitIcon = (props as any)["data-icon"] ?? (props as any)?.icon;
      const isNeutralEmpty = /^—.*—$/.test(label) || GENERIC_EMPTY_LABELS.has(label);
      const lookupLabel = stripParensForIconLookup(label);
      const icon = explicitIcon !== undefined
        ? renderParsedIcon(explicitIcon)
        : (!isNeutralEmpty && lookupLabel ? <OptionIcon icon={resolveTermIcon(lookupLabel) || lookupLabel} size={UI_TOKENS.icon.modalOption} strict /> : undefined);
      out.push({ value: val, label: label || val, icon, disabled: !!props?.disabled, group });
    }
  });
  return out;
}

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  children?: React.ReactNode;
  options?: readonly SelectOption[];
  error?: string;
  warn?: string;
  modalTitle?: string;
}

export function Select({
  children,
  options: propOptions,
  style,
  error,
  warn,
  onChange,
  value,
  defaultValue,
  disabled,
  modalTitle,
  className,
  name,
  id,
  required,
  ...rest
}: SelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [internalVal, setInternalVal] = useState<string>(String(defaultValue ?? ""));

  const isControlled = value !== undefined;
  const currentVal = String(isControlled ? (value ?? "") : internalVal);

  const rawOptions = useMemo(() => {
    if (propOptions) {
      return propOptions.map((o) => {
        const label = o.label.trim();
        const isNeutralEmpty = /^—.*—$/.test(label) || GENERIC_EMPTY_LABELS.has(label);
        const lookupLabel = stripParensForIconLookup(label);
        const icon = o.icon !== undefined
          ? renderParsedIcon(o.icon)
          : (!isNeutralEmpty && lookupLabel ? <OptionIcon icon={resolveTermIcon(lookupLabel) || lookupLabel} size={UI_TOKENS.icon.modalOption} strict /> : undefined);
        return { value: String(o.value), label: label || String(o.value), icon, disabled: !!o.disabled, group: o.group };
      });
    }
    return parseOptions(children);
  }, [propOptions, children]);
  const genericEmpty = useMemo(
    () => rawOptions.find((o) => o.value === "" && GENERIC_EMPTY_LABELS.has(o.label)),
    [rawOptions],
  );
  const options = useMemo(
    () => (genericEmpty ? rawOptions.filter((o) => o !== genericEmpty) : rawOptions),
    [rawOptions, genericEmpty],
  );

  const currentOption = rawOptions.find((o) => o.value === currentVal) ?? rawOptions[0];
  const isShortList = options.length <= 4;
  const searchable = !isShortList && options.length > 5;
  const canClear = !required && !!genericEmpty && currentVal !== "";

  const filtered = useMemo(() => {
    if (!query.trim()) return options;
    const q = query.trim().toLowerCase();
    return options.filter((o) => o.label.toLowerCase().includes(q));
  }, [options, query]);

  const grouped = useMemo(() => {
    const map: Record<string, ParsedOption[]> = {};
    filtered.forEach((o) => {
      const g = o.group || "_flat";
      if (!map[g]) map[g] = [];
      map[g].push(o);
    });
    return map;
  }, [filtered]);

  const groupKeys = Object.keys(grouped);
  const hasGroups = groupKeys.length > 1;

  const borderColor = error ? "var(--danger)" : warn ? "var(--warn)" : "var(--border)";
  const resolvedTitle = modalTitle || rest["aria-label"] || "انتخاب";

  const handleClose = () => {
    setOpen(false);
    setQuery("");
  };

  const emitChange = (val: string) => {
    if (!isControlled) setInternalVal(val);
    if (onChange) {
      const target = { value: val, name: name ?? "", id: id ?? "" } as HTMLSelectElement;
      onChange({
        target,
        currentTarget: target,
        type: "change",
        bubbles: true,
        preventDefault: () => {},
        stopPropagation: () => {},
      } as unknown as React.ChangeEvent<HTMLSelectElement>);
    }
    };

  const handlePick = (val: string) => {
    emitChange(val);
    handleClose();
  };

  return (
    <>
      <button
        type="button"
        id={id}
        className={['pm-ui-select', className].filter(Boolean).join(' ')}
        disabled={disabled}
        onClick={() => { if (!disabled) { setOpen(true); setQuery(""); } }}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={rest["aria-label"]}
        aria-invalid={!!error}
        aria-required={required}
        style={{
          width: "100%",
          height: 38,
          background: "var(--input-bg)",
          border: `1px solid ${borderColor}`,
          borderRadius: "var(--r-md)",
          padding: "0 12px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
          overflow: "hidden",
          boxSizing: "border-box",
          cursor: disabled ? "not-allowed" : "pointer",
          fontFamily: "inherit",
          fontSize: (style as any)?.fontSize || "var(--fs-base)",
          color: currentOption && currentOption.value !== "" ? "var(--text)" : "var(--dim)",
          opacity: disabled ? 0.55 : 1,
          textAlign: "right",
          outline: "none",
          ...style,
        }}
      >
        <span style={{ display: "inline-flex", alignItems: "center", gap: 6, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", flex: 1 }}>
          {currentOption?.icon ? <span style={{ display: "inline-flex", alignItems: "center", flexShrink: 0 }}>{React.isValidElement(currentOption.icon) ? React.cloneElement(currentOption.icon as React.ReactElement<any>, { size: UI_TOKENS.icon.fieldControl }) : currentOption.icon}</span> : null}
          <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{currentOption ? currentOption.label : t('label_select_placeholder')}</span>
        </span>
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24"
          fill="none" stroke="var(--muted)" strokeWidth="2"
          strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      <SelectSheetShell
        open={open}
        onClose={handleClose}
        placement={isShortList ? "center" : "bottom"}
        flush={!hasGroups}
        title={resolvedTitle}
        subtitle={isShortList ? undefined : `${getGlobalFormat().count(options.length)} مورد`}
        onClear={canClear ? () => emitChange("") : undefined}
        searchable={searchable}
        onSearchClear={() => setQuery("")}
        searchNode={
          <Input
            placeholder="جستجو..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        }
      >
        {filtered.length === 0 ? (
          <div style={{ padding: "32px 12px", textAlign: "center", color: "var(--muted)", fontSize: "var(--fs-base)" }}>
            <div>چیزی پیدا نشد</div>
          </div>
        ) : hasGroups ? (
          groupKeys.map((gKey) => (
            <SheetGroup key={gKey} title={gKey === "_flat" ? "" : gKey} count={grouped[gKey].length}>
              {grouped[gKey].map((o, idx) => (
                <SheetItem
                  key={`${o.value}-${idx}`}
                  icon={o.icon}
                  title={o.label}
                  selected={currentVal === o.value}
                  disabled={o.disabled}
                  onClick={() => !o.disabled && handlePick(o.value)}
                />
              ))}
            </SheetGroup>
          ))
        ) : (
          filtered.map((o, idx) => (
            <SheetItem
              key={`${o.value}-${idx}`}
              icon={o.icon}
              title={o.label}
              selected={currentVal === o.value}
              disabled={o.disabled}
              onClick={() => !o.disabled && handlePick(o.value)}
            />
          ))
        )}
      </SelectSheetShell>
    </>
  );
}
