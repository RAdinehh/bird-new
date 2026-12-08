import { useEffect, useState } from 'react';
import { Btn } from './index';
import { ActionMenu } from './ActionMenu';

export interface CardAction {
  label: string;
  onClick: () => void;
  variant?: 'primary' | 'danger' | 'outline' | 'subtle' | 'danger-outline';
  hidden?: boolean;
  disabled?: boolean;
  /** وزن دکمه برای مرتب‌سازی هوشمند (کمتر = جلوتر) */
  priority?: number;
  /** نام گروه: دکمه‌هایی که هم‌گروهند هرگز از هم جدا نمی‌شوند (همیشه با هم در ردیف اصلی یا با هم در «بیشتر») */
  group?: string;
}

function useIsBentoUi(): boolean {
  const [isBento, setIsBento] = useState<boolean>(() =>
    typeof document !== 'undefined' && document.documentElement.getAttribute('data-ui') === 'bento'
  );
  useEffect(() => {
    if (typeof document === 'undefined' || typeof MutationObserver === 'undefined') return;
    const el = document.documentElement;
    const sync = () => setIsBento(el.getAttribute('data-ui') === 'bento');
    sync();
    const obs = new MutationObserver(sync);
    obs.observe(el, { attributes: true, attributeFilter: ['data-ui'] });
    return () => obs.disconnect();
  }, []);
  return isBento;
}

function getLayout(total: number, maxCap: number): { cols: number[][]; visible: number; more: number } {
  if (total === 0) return { cols: [], visible: 0, more: 0 };
  if (maxCap <= 3) {
    const vis = Math.min(total, 3);
    return { cols: [[vis]], visible: vis, more: Math.max(0, total - vis) };
  }
  if (total === 1) return { cols: [[1]], visible: 1, more: 0 };
  if (total === 2) return { cols: [[2]], visible: 2, more: 0 };
  if (total === 3) return { cols: [[3]], visible: 3, more: 0 };
  if (total === 4) return { cols: [[3], [1]], visible: 4, more: 0 };
  if (total === 5) return { cols: [[3], [2]], visible: 5, more: 0 };
  if (total === 6) return { cols: [[3], [3]], visible: 6, more: 0 };
  return { cols: [[3], [3]], visible: 6, more: total - 6 };
}

export function CardActions({ actions }: { actions: CardAction[] }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const isBentoUi = useIsBentoUi();

  const getPriority = (a: CardAction) => {
    if (a.priority !== undefined) return a.priority;
    if (a.variant === 'danger' || a.variant === 'danger-outline') return 99;
    if (a.variant === 'primary') return 10;
    if (a.variant === 'subtle') return 50;
    return 20;
  };

  const visible = actions.filter(a => !a.hidden);
  if (visible.length === 0) return null;

  const groups = new Map<string, CardAction[]>();
  const singles: CardAction[] = [];

  visible.forEach(a => {
    if (a.group) {
      if (!groups.has(a.group)) groups.set(a.group, []);
      groups.get(a.group)!.push(a);
    } else {
      singles.push(a);
    }
  });

  const units = [
    ...singles.map(a => ({ items: [a], weight: getPriority(a) })),
    ...Array.from(groups.values()).map(grp => ({
      items: grp,
      weight: Math.min(...grp.map(getPriority)),
    })),
  ];

  units.sort((a, b) => a.weight - b.weight);

  const maxCap = isBentoUi ? 3 : 6;
  const theoreticalLayout = getLayout(visible.length, maxCap);
  const maxVisible = theoreticalLayout.visible;

  const mainActions: CardAction[] = [];
  const hiddenActions: CardAction[] = [];

  for (const unit of units) {
    if (mainActions.length + unit.items.length <= maxVisible) {
      mainActions.push(...unit.items);
    } else {
      hiddenActions.push(...unit.items);
    }
  }

  const layout = getLayout(mainActions.length, maxCap);
  const rows: CardAction[][] = [];
  let idx = 0;
  for (const rowCols of layout.cols) {
    const count = rowCols[0];
    rows.push(mainActions.slice(idx, idx + count));
    idx += count;
  }

  const hasExplicitPrimary = mainActions.some(a => a.variant === 'primary');

  return (
    <>
      <div
        className="pm-ui-card-actions"
        style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-2)', paddingTop: 'var(--sp-2)', width: '100%' }}
      >
        {rows.map((row, ri) => (
          <div
            key={ri}
            className="pm-ui-card-actions-row"
            style={{ display: 'grid', gridTemplateColumns: 'repeat(' + row.length + ', minmax(0, 1fr))', gap: 'var(--sp-2)' }}
          >
            {row.map((action, i) => {
              const isAutoPrimary =
                isBentoUi &&
                !hasExplicitPrimary &&
                ri === 0 &&
                i === 0 &&
                action.variant !== 'danger' &&
                action.variant !== 'danger-outline';
              return (
                <Btn
                  key={i}
                  size="sm"
                  variant={action.variant || 'outline'}
                  disabled={action.disabled}
                  data-primary-slot={isAutoPrimary ? 'true' : undefined}
                  className="pm-ui-card-action-btn"
                  onClick={(e) => { e.stopPropagation(); action.onClick(); }}
                  style={{ width: '100%', minWidth: 0, justifyContent: 'center', padding: '8px 4px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}
                >
                  {action.label}
                </Btn>
              );
            })}
          </div>
        ))}
        {hiddenActions.length > 0 && (
          <Btn
            size="sm"
            variant="outline"
            className="pm-ui-card-actions-more"
            onClick={(e) => { e.stopPropagation(); setMenuOpen(true); }}
            style={{
              width: '100%',
              justifyContent: 'center',
              padding: '8px 4px',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              color: 'var(--info)',
              borderColor: 'var(--accent)',
            }}
          >
            {isBentoUi ? `بیشتر (${hiddenActions.length})` : 'بیشتر'}
          </Btn>
        )}
      </div>
      <ActionMenu open={menuOpen} onClose={() => setMenuOpen(false)} actions={hiddenActions} />
    </>
  );
}
