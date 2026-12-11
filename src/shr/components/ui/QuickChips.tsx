/** QuickChips — دکمه‌های انتخاب سریع استاندارد (درصدها و مقادیر پرتکرار) */
import React from 'react';

export interface QuickChipOption {
  label: React.ReactNode;
  value: string | number;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
}

export function QuickChips({ items }: { items: QuickChipOption[] }) {
  if (!items.length) return null;
  return (
    <div className="pm-ui-quick-chips">
      {items.map((item) => (
        <button
          key={String(item.value)}
          type="button"
          className="pm-ui-quick-chip"
          data-active={item.active ? 'true' : 'false'}
          disabled={item.disabled}
          onClick={item.onClick}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}
