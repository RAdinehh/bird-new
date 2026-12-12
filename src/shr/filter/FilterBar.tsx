import { t } from '../domain/dictionary';
import { renderMaybeIcon } from '../components/OptionIcon';
/**
 * filter/FilterBar.tsx — نوار فیلتر و مرتب‌سازی مرکزی
 * طراحی: Tabs بین گروه‌ها + ردیف‌های بلند + بدون گرادیانت
 */
import { getGlobalFormat } from '../units/useFormat';

import { useState, useEffect, useRef, type ReactNode } from 'react';
import { Sheet, Btn } from '../components/ui';
import { AppIcon, IconFilter, IconSort, IconX, IconArrowUp, IconArrowDown, IconCheck, IconCalendar, IconUser, IconTag, IconDollar, IconActivity } from '../icons';
import type { FilterDef, SortDef, FilterState, SortState } from './types';
import { summarizeChip, isEmptyVal } from './filterHelpers';
import { FilterGroupBody } from './FilterGroupBody';
import { UI_TOKENS } from '../ui/uiTokens';

interface Props<T> {
  filterDefs: FilterDef<T>[];
  sortDefs: SortDef<T>[];
  filterState: FilterState;
  sortState: SortState | null;
  setFilter: (key: string, value: any) => void;
  clearFilter: (key: string) => void;
  setSort: (s: SortState | null) => void;
  toggleSort: (key: string) => void;
  resetAll: () => void;
  sortStack?: SortState[];
  appendSort?: (key: string) => void;
  groupBy?: string;
  setGroupBy?: (val: string) => void;
  groupDefs?: { key: string; label: string }[];
  recycleCount?: number;
  onOpenRecycleBin?: () => void;
  recycleLabel?: string;
  hasActiveFilters: boolean;
  total: number;
  count: number;
}


export function FilterBar<T>({
  filterDefs, sortDefs, filterState, sortState,
  setFilter, clearFilter, setSort: _setSort, toggleSort, resetAll,
  hasActiveFilters: _hasActiveFilters, total, count,
  sortStack = sortState ? [sortState] : [],
  appendSort,
  groupBy = 'none',
  setGroupBy,
  groupDefs,
  recycleCount = 0,
  onOpenRecycleBin,
  recycleLabel = t('invoice'),
}: Props<T>) {
  const [openFilters, setOpenFilters] = useState(false);
  const [openSort, setOpenSort] = useState(false);
  const [openGroup, setOpenGroup] = useState(false);

  const getGroupLabel = (val: string): string => {
    if (val === 'none') return t('label_group_by');
    if (groupDefs) return groupDefs.find(g => g.key === val)?.label || t('label_group_by');
    const fallback: Record<string, string> = {
      partyId: 'طرف حساب',
      date: t('label_date'),
      category: 'دسته کالا',
      workflow: 'وضعیت پرداخت',
    };
    return fallback[val] || 'گروه';
  };

  // 🆕 الگوی useTabBadge: پالس ۵ ثانیه‌ای فقط وقتی تعداد زیاد می‌شود
  const [isPulsing, setIsPulsing] = useState(false);
  const [isAcknowledged, setIsAcknowledged] = useState(false);
  const prevRecycleCount = useRef(recycleCount);
  const pulseTimer = useRef<number | null>(null);

  useEffect(() => {
    if (recycleCount > prevRecycleCount.current) {
      setIsAcknowledged(false); // 🆕 ریست وقتی فاکتور جدیدی حذف می‌شود
      if (pulseTimer.current) window.clearTimeout(pulseTimer.current);
      setIsPulsing(true);
      pulseTimer.current = window.setTimeout(() => setIsPulsing(false), 5000);
    } else if (recycleCount === 0) {
      setIsPulsing(false);
    }
    prevRecycleCount.current = recycleCount;
  }, [recycleCount]);

  useEffect(() => {
    return () => {
      if (pulseTimer.current) window.clearTimeout(pulseTimer.current);
    };
  }, []);


  const activeCount = Object.keys(filterState).filter(k => !isEmptyVal(filterState[k])).length;

  const chips = filterDefs
    .map(def => {
      const v = filterState[def.key];
      const sum = summarizeChip(def, v);
      if (!sum) return null;
      return { key: def.key, label: def.label, ...sum };
    })
    .filter(Boolean) as Array<{ key: string; label: string; text: string; icon?: ReactNode }>;

  const sortLabel = sortState
    ? (sortDefs.find(s => s.key === sortState.key)?.label || '')
    : null;

  const countActiveInGroup = (def: FilterDef<T>): number => {
    const v = filterState[def.key];
    if (isEmptyVal(v)) return 0;
    if (def.kind === 'enum') {
      if (Array.isArray(v)) return (v as string[]).filter(x => x !== '').length;
      return 1;
    }
    if (def.kind === 'dateRange' || def.kind === 'numberRange') {
      const [a, b] = v as [unknown, unknown];
      return (a != null && a !== '') || (b != null && b !== '') ? 1 : 0;
    }
    if (def.kind === 'boolean') return 1;
    return 0;
  };

  const topBtn = (active: boolean): React.CSSProperties => ({
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
    gap: 'var(--sp-1)',
    height: 32, padding: '0 var(--sp-3)',
    background: active ? 'var(--accent)' : 'var(--card)',
    border: '1px solid ' + (active ? 'var(--accent)' : 'var(--border)'),
    borderRadius: 'var(--r-md)',
    color: active ? 'var(--avatar-text)' : 'var(--text)',
    fontFamily: 'inherit', fontSize: 'var(--fs-xs)', fontWeight: 700,
    cursor: 'pointer', whiteSpace: 'nowrap', flexShrink: 0,
    transition: 'transform var(--dur-fast) var(--ease-out), background-color var(--dur-fast) var(--ease-out), border-color var(--dur-fast) var(--ease-out), color var(--dur-fast) var(--ease-out)',
  });



  return (
    <>
      <div className="pm-ui-filter-bar" style={{
        display: 'flex', gap: 'var(--sp-2)',
        padding: 'var(--sp-2) var(--sp-3)',
        alignItems: 'center', overflowX: 'auto', scrollbarWidth: 'none',
        borderBottom: '1px solid var(--border)', background: 'var(--bg)',
        touchAction: 'pan-x',
      }}>
        <button type="button" onClick={() => setOpenFilters(true)}
          className="pm-ui-filter-btn" data-filter-kind="filter" data-active={activeCount > 0 ? 'true' : undefined} aria-label="فیلترها" style={topBtn(activeCount > 0)}>
          <IconFilter size={13} />
          <span>فیلتر</span>
          {activeCount > 0 && (
            <span className="pm-ui-filter-count" style={{
              display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
              minWidth: 16, height: 16, padding: '0 4px',
              background: 'rgba(255,255,255,0.28)',
              borderRadius: 'var(--r-md)', fontSize: 'var(--fs-2xs)', fontWeight: 800,
              marginRight: -2,
            }}>{getGlobalFormat().count(activeCount)}</span>
          )}
        </button>

        {sortDefs.length > 0 && (
          <button type="button" onClick={() => setOpenSort(true)}
            className="pm-ui-filter-btn" data-filter-kind="sort" data-active={sortState ? 'true' : undefined} aria-label="مرتب‌سازی" style={topBtn(!!sortState)}>
            <IconSort size={13} />
            <span>{sortLabel || 'مرتب'}</span>
            {sortState && (
              <span style={{ display: 'inline-flex', marginRight: -2 }}>
                {sortState.dir === 'asc' ? <IconArrowUp size={11} /> : <IconArrowDown size={11} />}
              </span>
            )}
          </button>
        )}
        
        {setGroupBy && (
          <button type="button" onClick={() => setOpenGroup(true)}
            className="pm-ui-filter-btn" data-filter-kind="group" data-active={groupBy !== 'none' ? 'true' : undefined} aria-label={t('label_group_by')} style={topBtn(groupBy !== 'none')}>
            <span>{getGroupLabel(groupBy)}</span>
          </button>
        )}
        
        {onOpenRecycleBin && recycleCount > 0 && (
          <button
            type="button"
            onClick={() => {
              setIsAcknowledged(true);
              setIsPulsing(false);
              if (pulseTimer.current) window.clearTimeout(pulseTimer.current);
              onOpenRecycleBin();
            }}
            style={{
              ...topBtn(false),
              position: 'relative',
              cursor: 'pointer',
            }}
            title={`${getGlobalFormat().count(recycleCount)} ${recycleLabel} در سبد بازیابی`}
          >
            <AppIcon name="broken" size={UI_TOKENS.icon.inlineHint} aria-hidden="true" />
            <span>بازیابی ({getGlobalFormat().count(recycleCount)})</span>
            {!isAcknowledged && (
              <span
                aria-label="آیتم جدید"
                style={{
                  position: 'absolute', top: -2, left: -2,
                  width: 8, height: 8, borderRadius: '50%',
                  background: 'var(--danger)',
                  boxShadow: '0 0 0 2px var(--bg)',
                  animation: isPulsing ? 'flkDotPulse 1s ease-in-out infinite' : 'none',
                }}
              />
            )}
          </button>
        )}

        {activeCount > 0 && (
          <button type="button" onClick={resetAll}
            className="pm-ui-filter-reset" aria-label="پاک کردن فیلترها"
            style={{
              display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
              width: 32, height: 32, padding: 0,
              background: 'var(--card)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--r-md)',
              color: 'var(--muted)',
              cursor: 'pointer', flexShrink: 0,
              transition: 'transform var(--dur-fast) var(--ease-out), background-color var(--dur-fast) var(--ease-out), border-color var(--dur-fast) var(--ease-out), color var(--dur-fast) var(--ease-out)',
            }}>
            <IconX size={13} />
          </button>
        )}

        <div style={{
          marginRight: 'auto', display: 'flex', alignItems: 'center',
          gap: 'var(--sp-2)', paddingLeft: 'var(--sp-1)',
        }}>
          <span style={{
            fontSize: 'var(--fs-xs)', color: 'var(--muted)',
            fontWeight: 700, whiteSpace: 'nowrap',
            fontVariantNumeric: 'tabular-nums',
          }}>
            {count === total ? `${getGlobalFormat().count(total)} مورد` : `${getGlobalFormat().count(count)} از ${getGlobalFormat().count(total)}`}
          </span>
        </div>
      </div>

      {chips.length > 0 && (
        <div className="pm-ui-filter-chips" dir="rtl" style={{
          display: 'flex', gap: 6,
          padding: '8px var(--sp-3)',
          alignItems: 'center',
          overflowX: 'auto', overflowY: 'hidden',
          scrollbarWidth: 'none',
          background: 'var(--bg)',
          borderBottom: '1px solid var(--border)',
          WebkitOverflowScrolling: 'touch',
          touchAction: 'pan-x',
        }}>
          {chips.map(c => (
            <div key={c.key} className="pm-ui-filter-chip" style={{
              display: 'inline-flex', alignItems: 'center', gap: 4,
              padding: '4px 4px 4px 10px', height: 28,
              background: 'var(--card)',
              border: '1px solid var(--accent)',
              borderRadius: 'var(--r-md)',
              color: 'var(--accent)', fontSize: 11.5, fontWeight: 700,
              whiteSpace: 'nowrap', flexShrink: 0,
            }}>
              <span style={{
                opacity: 1, fontWeight: 600, fontSize: 10.5,
              }}>{c.label}</span>
              <span style={{ opacity: 1, color: 'var(--muted)' }}>·</span>
              <span>{c.text}</span>
              <button type="button" onClick={() => clearFilter(c.key)}
                className="pm-ui-filter-chip-x" aria-label="حذف فیلتر"
                style={{
                  display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                  width: 18, height: 18, flexShrink: 0, marginRight: 2,
                  background: 'var(--accent)', color: 'var(--avatar-text)',
                  border: 'none', borderRadius: '50%',
                  cursor: 'pointer', padding: 0, lineHeight: 1,
                }}><IconX size={10} /></button>
            </div>
          ))}
        </div>
      )}

      <Sheet open={openFilters} onClose={() => setOpenFilters(false)} title="فیلترها" noScroll>
        {/* پیش‌نمایش زنده فیلترهای فعال */}
        {chips.length > 0 && (
          <div style={{
            display: 'flex', gap: 4, flexWrap: 'wrap',
            padding: '4px 6px', marginBottom: 4,
            background: 'var(--accent-soft)',
            border: '1px solid var(--accent-border)',
            borderRadius: 'var(--r-md)',
          }}>
            {chips.map(c => (
              <button key={c.key} type="button"
                onClick={() => clearFilter(c.key)}
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: 3,
                  padding: '3px 6px 3px 8px',
                  background: 'var(--card-solid)',
                  border: '1px solid var(--accent-border)',
                  borderRadius: 'var(--r-md)',
                  color: 'var(--accent)', fontSize: 10.5, fontWeight: 700,
                  fontFamily: 'inherit', cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}>
                {c.icon && typeof c.icon !== 'string' && <span style={{
                  display: 'inline-flex', alignItems: 'center',
                  fontSize: typeof c.icon === 'string' ? 12 : undefined,
                }}>{renderMaybeIcon(c.icon, 15)}</span>}
                <span>{c.text}</span>
                <span style={{
                  display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                  width: 14, height: 14,
                  background: 'var(--accent)', color: 'var(--avatar-text)',
                  borderRadius: '50%', fontSize: 9, fontWeight: 800,
                }}></span>
              </button>
            ))}
          </div>
        )}

        {/* گروه‌های آکاردئونی */}
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {filterDefs.map((def, idx) => {
            const cnt = countActiveInGroup(def);
            return (
              <div key={def.key} style={{
                borderTop: idx === 0 ? 'none' : '1px solid var(--border)',
              }}>
                {/* تیتر گروه */}
                <div style={{
                  display: 'flex', alignItems: 'center', gap: 8,
                  padding: '5px 2px',
                }}>
                  {def.icon && typeof def.icon !== 'string' && (
                    <span style={{
                      display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                      flexShrink: 0,
                      fontSize: typeof def.icon === 'string' ? 16 : undefined,
                      color: cnt > 0 ? 'var(--accent)' : 'var(--muted)',
                    }}>{renderMaybeIcon(def.icon, 15)}</span>
                  )}
                  <span style={{
                    flex: 1, fontSize: 'var(--fs-sm)', fontWeight: 700, opacity: 1,
                    color: cnt > 0 ? 'var(--accent)' : 'var(--text)',
                  }}>{def.label}</span>
                  {cnt > 0 && (
                    <span style={{
                      display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                      minWidth: 18, height: 18, padding: '0 5px',
                      background: 'var(--accent)', color: 'var(--avatar-text)',
                      borderRadius: 'var(--r-sm)', fontSize: 'var(--fs-2xs)', fontWeight: 800,
                    }}>{getGlobalFormat().count(cnt)}</span>
                  )}
                </div>
                {/* محتوا — همیشه باز */}
                <div style={{ paddingBottom: 6, paddingTop: 1 }}>
                  <FilterGroupBody def={def} value={filterState[def.key]} setFilter={setFilter} clearFilter={clearFilter} filterState={filterState} />
                </div>
              </div>
            );
          })}
        </div>
        {/* دکمه‌های پایین — sticky */}
        <div style={{
          display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8,
          paddingTop: 8,
          paddingBottom: 2,
          borderTop: '1px solid var(--border)',
          marginTop: 4,
          position: 'sticky',
          bottom: 0,
          background: 'var(--card-solid)',
          zIndex: 10,
        }}>
          <Btn variant="primary" onClick={() => setOpenFilters(false)} full>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <IconCheck size={14} /> {t('action_confirm')}
            </span>
          </Btn>
          <button type="button" onClick={resetAll} style={{
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
            gap: 6, width: '100%', height: 38, padding: '0 12px', boxSizing: 'border-box', boxShadow: 'none', opacity: 1,
            background: 'var(--danger-soft)',
            border: '1px solid var(--danger)',
            borderRadius: 'var(--r-md)',
            color: 'var(--danger)', fontFamily: 'inherit',
            fontSize: 'var(--fs-sm)', fontWeight: 600, cursor: 'pointer',
          }}>پاک‌سازی</button>
        </div>
      </Sheet>

      {/* ═══ Sheet گروه‌بندی ═══ */}
      {setGroupBy && (
        <Sheet open={openGroup} onClose={() => setOpenGroup(false)} title={t('label_group_by')}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {[
              { val: 'none', label: 'بدون گروه بندی' },
              ...(groupDefs
                ? groupDefs.map(g => ({ val: g.key, label: g.label }))
                : [
                    { val: 'partyId', label: 'طرف حساب' },
                    { val: 'date', label: t('label_date') },
                    { val: 'category', label: 'دسته کالا' },
                    { val: 'workflow', label: 'وضعیت پرداخت' }
                  ])
            ].map(opt => {
              const isSel = groupBy === opt.val;
              const lbl = String(opt.label || '');
              const lineIcon =
                opt.val === 'none' || /بدون گروه‌بندی/i.test(lbl)
                  ? <IconSort size={18} />
                  : /تاریخ|سرسید|روز|ماه|زمان|بازه/i.test(lbl)
                    ? <IconCalendar size={18} />
                    : /طرف|مشتری|فروشنده|کاربر|مالک|مخاطب/i.test(lbl)
                      ? <IconUser size={18} />
                      : /دسته|نوع|گروه|برچسب|گونه/i.test(lbl)
                        ? <IconTag size={18} />
                        : /مبلغ|قیمت|پرداخت|مالی|حساب|وضعیت/i.test(lbl)
                          ? <IconDollar size={18} />
                          : <IconActivity size={18} />;

              return (
                <button key={opt.val} type="button"
                  onClick={() => { setGroupBy(opt.val); setOpenGroup(false); }}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 10,
                    width: '100%', padding: '6px 10px', minHeight: 48,
                    background: isSel ? 'var(--accent-soft)' : 'var(--card-solid)',
                    border: '1px solid ' + (isSel ? 'var(--accent-border)' : 'var(--border)'),
                    borderRadius: 'var(--r-md)', color: 'var(--text)', fontFamily: 'inherit', cursor: 'pointer',
                    textAlign: 'right', transition: 'transform var(--dur-fast) var(--ease-out), background-color var(--dur-fast) var(--ease-out), border-color var(--dur-fast) var(--ease-out), color var(--dur-fast) var(--ease-out)',
                  }}>
                  <span style={{
                    width: 38, height: 38, borderRadius: 'var(--r-sm)',
                    background: isSel ? 'var(--accent)' : 'var(--input-bg)',
                    color: isSel ? 'var(--avatar-text)' : 'var(--muted)',
                    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                    flexShrink: 0,
                  }}>
                    {lineIcon}
                  </span>
                  <div style={{ flex: 1, fontSize: 'var(--fs-base)', fontWeight: 700, color: isSel ? 'var(--accent)' : 'var(--text)' }}>
                    {opt.label}
                  </div>
                  {isSel && <IconCheck size={16} color="var(--accent)" />}
                </button>
              );
            })}
          </div>
        </Sheet>
      )}

      {/* ═══ Sheet مرتب‌سازی ═══ */}
      <Sheet open={openSort} onClose={() => setOpenSort(false)} title="مرتب‌سازی">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {sortDefs.map(def => {
            const stackIdx = sortStack.findIndex(s => s.key === def.key);
            const isActive = stackIdx !== -1;
            const isPrimary = sortStack[0]?.key === def.key;
            const dir = isActive ? sortStack[stackIdx].dir : 'asc';
            const levelLabel = isActive && sortStack.length > 1 ? getGlobalFormat().count(stackIdx + 1) : '';
            
            return (
              <div key={def.key} style={{ position: 'relative' }}>
                <button type="button" onClick={() => toggleSort(def.key)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 8,
                    width: '100%', height: 52, minHeight: 52,
                    padding: '0 10px', paddingLeft: isPrimary && appendSort ? 40 : 10,
                    boxSizing: 'border-box', boxShadow: 'none', opacity: 1,
                    background: isActive ? 'var(--accent-soft)' : 'var(--card-solid)',
                    border: '1px solid ' + (isActive ? 'var(--accent-border)' : 'var(--border)'),
                    borderRadius: 'var(--r-md)',
                    color: 'var(--text)',
                    fontFamily: 'inherit', cursor: 'pointer',
                    textAlign: 'right',
                    transition: 'transform var(--dur-fast) var(--ease-out), background-color var(--dur-fast) var(--ease-out), border-color var(--dur-fast) var(--ease-out), color var(--dur-fast) var(--ease-out)',
                  }}>
                  {def.icon && typeof def.icon !== 'string' && (
                    <span style={{
                      width: 26, height: 26, borderRadius: 'var(--r-sm)',
                      background: isActive ? 'var(--accent)' : 'var(--input-bg)',
                      color: isActive ? 'var(--avatar-text)' : 'var(--muted)',
                      display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                      flexShrink: 0,
                    }}>{renderMaybeIcon(def.icon, 15)}</span>
                  )}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{
                      fontSize: 'var(--fs-sm)', fontWeight: 600, opacity: 1,
                      color: isActive ? 'var(--accent)' : 'var(--text)',
                      lineHeight: 1.25, display: 'flex', alignItems: 'center', gap: 6,
                      whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                    }}>
                      {def.label}
                      {levelLabel && (
                        <span style={{
                          display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                          minWidth: 18, height: 18, padding: '0 5px',
                          background: 'var(--accent)', color: 'var(--avatar-text)',
                          borderRadius: 'var(--r-sm)', fontSize: 'var(--fs-2xs)', fontWeight: 800,
                        }}>{levelLabel}</span>
                      )}
                    </div>
                    <div style={{
                      fontSize: 'var(--fs-xs)', color: 'var(--muted)', opacity: 1,
                      marginTop: 2, fontWeight: 500,
                      whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                    }}>
                      {isActive
                        ? (dir === 'asc' ? 'صعودی — از کوچک به بزرگ' : 'نزولی — از بزرگ به کوچک')
                        : (def.hint || 'برای مرتب‌سازی لمس کن')}
                    </div>
                  </div>
                </button>
                {isPrimary && appendSort && (
                  <button type="button" onClick={(e) => { e.stopPropagation(); appendSort(def.key); }}
                    title="افزودن به عنوان معیار بعدی"
                    style={{
                      position: 'absolute', left: 8, top: '50%', transform: 'translateY(-50%)',
                      width: 24, height: 24, borderRadius: '50%',
                      background: 'var(--accent)', color: 'var(--avatar-text)',
                      border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: 16, fontWeight: 700, cursor: 'pointer', zIndex: 2,
                    }}>+</button>
                )}
              </div>
            );
          })}

        </div>
      </Sheet>
    </>
  );
}
