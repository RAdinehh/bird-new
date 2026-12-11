import { ModalFooter } from '../../../shr/components/ui/ModalFooter';
import { useState, useEffect, useMemo } from 'react';
import { Modal, Btn, NumField, Tag } from '../../../shr/components/ui';
import { AlertBox } from '../../../shr/components/ui/AlertBox';
import { t } from '../../../shr/domain/dictionary';
import { useFormat } from '../../../shr/units/useFormat';
import { toEn } from '../../../shr/utils/fa';
import { useWhs, UNIT_LABEL } from '../store';
import { showConfirmAsync } from '../../../cor/store/dialog';
import { sortItemsForStocktake, analyzeStocktakeVariance, type StocktakeVarianceReason, type StocktakePriorityReason, } from '../analytics';
interface Props {
    open: boolean;
    onClose: () => void;
}
const REASON_LABELS: Record<StocktakeVarianceReason, string> = {
    exact: 'بدون اختلاف',
    shrinkage: 'ریزش / خطای توزین',
    flock_consumption: 'مصرف ثبت‌نشده',
    expiry_loss: 'ضایعات انقضا/کیفیت',
    unrecorded_out: 'خروج ثبت‌نشده',
    unrecorded_in: 'ورود ثبت‌نشده',
};
const EDITABLE_REASONS: StocktakeVarianceReason[] = [
    'shrinkage',
    'flock_consumption',
    'expiry_loss',
    'unrecorded_out',
    'unrecorded_in',
];
const PRIORITY_BADGE: Record<StocktakePriorityReason, string> = {
    expired_or_soon: 'انقضا',
    low_supply: 'دوام کم',
    high_value: 'ارزش بالا',
    stale_count: 'نیاز به شمارش',
};
export default function StocktakeModal({ open, onClose }: Props) {
    const fmt = useFormat();
    const { items, movements, adjustStockTo } = useWhs();
    const [counts, setCounts] = useState<Record<string, string>>({});
    const [reasonOverrides, setReasonOverrides] = useState<Record<string, StocktakeVarianceReason>>({});
    const [blindMode, setBlindMode] = useState(false);
    const [highOnly, setHighOnly] = useState(false);
    useEffect(() => {
        if (open) {
            setCounts({});
            setReasonOverrides({});
        }
    }, [open]);
    const prioritized = useMemo(() => sortItemsForStocktake(items, movements), [items, movements]);
    const visibleList = useMemo(() => (highOnly ? prioritized.filter((x) => x.priority.level === 'high') : prioritized), [prioritized, highOnly]);
    const parseVal = (raw: string): number | null => {
        const trimmed = raw.trim();
        if (!trimmed)
            return null;
        const n = parseFloat(toEn(trimmed).replace('٫', '.'));
        return Number.isNaN(n) || n < 0 ? null : n;
    };
    const summary = useMemo(() => {
        let counted = 0;
        let changed = 0;
        let totalDiffValue = 0;
        let anomalousCount = 0;
        const anomalousNames: string[] = [];
        for (const { item } of prioritized) {
            const parsed = parseVal(counts[item.id] || '');
            if (parsed === null)
                continue;
            counted++;
            const v = analyzeStocktakeVariance(item, parsed, movements);
            if (v.diffQty !== 0) {
                changed++;
                totalDiffValue += v.diffValue;
            }
            if (v.isAnomalous) {
                anomalousCount++;
                anomalousNames.push(item.name);
            }
        }
        return { counted, changed, totalDiffValue, anomalousCount, anomalousNames };
    }, [prioritized, counts, movements]);
    const handleSave = async () => {
        try {
            const zeroingNames: string[] = [];
            for (const { item } of prioritized) {
                const next = parseVal(counts[item.id] || '');
                if (next === 0 && (item.currentStock || 0) > 0) {
                    zeroingNames.push(item.name);
                }
            }
            if (zeroingNames.length > 0) {
                const ok = await showConfirmAsync(
                    'تأیید صفر شدن موجودی',
                    `موجودی اقلام زیر صفر ثبت می‌شود:\n${zeroingNames.join('، ')}\n\nآیا مطمئن هستید؟`,
                    { danger: true }
                );
                if (!ok) return;
            }
            for (const { item } of prioritized) {
                const next = parseVal(counts[item.id] || '');
                if (next === null)
                    continue;
                const v = analyzeStocktakeVariance(item, next, movements);
                if (v.diffQty !== 0) {
                    const reasonKey = reasonOverrides[item.id] || v.suggestedReason;
                    const note = `انبارگردانی سریع — ${REASON_LABELS[reasonKey]}`;
                    adjustStockTo(item.id, next, { notes: note });
                }
            }
            onClose();
        }
        catch (err) {
            console.error('[StocktakeModal] save failed:', err);
        }
    };
    return (<Modal open={open} onClose={onClose} title="انبارگردانی هوشمند" footer={
        <ModalFooter
          actions={[
            {
              label: summary.changed > 0 ? `${t('action_save')} (${fmt.count(summary.changed)})` : t('action_save'),
              role: 'primary',
              onClick: handleSave,
              disabled: summary.changed === 0,
            },
            { label: t('action_cancel'), role: 'secondary', onClick: onClose },
          ]}
        />
      }>
      <div style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
            textAlign: 'start',
        }}>
        <div style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
            paddingBottom: 8,
            borderBottom: '1px solid var(--border)',
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-end',
            gap: 6,
            flexWrap: 'wrap',
        }}>
            <Btn size="sm" variant={blindMode ? 'primary' : 'ghost'} onClick={() => setBlindMode((b) => !b)} style={{ height: 30, padding: '0 10px', fontSize: 'var(--fs-xs)' }}>
              شمارش کور: {blindMode ? t('status_active') : 'خاموش'}
            </Btn>
            <Btn size="sm" variant={highOnly ? 'primary' : 'ghost'} onClick={() => setHighOnly((h) => !h)} style={{ height: 30, padding: '0 10px', fontSize: 'var(--fs-xs)' }}>
              اولویت بالا
            </Btn>
          </div>

          <div style={{
            fontSize: 'var(--fs-sm)',
            fontWeight: 500,
            color: 'var(--muted)',
            fontVariantNumeric: 'tabular-nums',
            lineHeight: 1.45,
        }}>
            {summary.counted > 0 ? (<div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
                flexWrap: 'wrap',
            }}>
                <span>شمارش‌شده: {fmt.count(summary.counted)}</span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <span>اختلاف مالی:</span>
                  <b dir="ltr" style={{
                unicodeBidi: 'isolate',
                fontVariantNumeric: 'tabular-nums',
                color: summary.totalDiffValue < 0
                    ? 'var(--danger)'
                    : 'var(--accent)',
            }}>
                    {fmt.money(summary.totalDiffValue)}
                  </b>
                </span>
              </div>) : (<span>مقدار واقعی هر قلم را وارد کنید.</span>)}
          </div>
        </div>

        {summary.anomalousCount > 0 ? (<AlertBox tone="warn" variant="dashed" size="sm">
            {summary.anomalousCount === 1 && summary.anomalousNames[0]
                ? `مقدار «${summary.anomalousNames[0]}» با موجودی متفاوت است. مقدار را بررسی کنید.`
                : summary.anomalousCount === 2 && summary.anomalousNames.length >= 2
                    ? `مقدار «${summary.anomalousNames[0]}» و «${summary.anomalousNames[1]}» با موجودی متفاوت است. مقدار را بررسی کنید.`
                    : `مقدار واردشده برای ${fmt.count(summary.anomalousCount)} قلم با موجودی متفاوت است. مقدار را بررسی کنید.`}
          </AlertBox>) : null}

        <div style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
            maxHeight: '55vh',
            overflowY: 'auto',
        }}>
          {visibleList.map(({ item: it, priority }) => {
            const raw = counts[it.id] ?? '';
            const parsed = parseVal(raw);
            const variance = parsed !== null ? analyzeStocktakeVariance(it, parsed, movements) : null;
            const activeReason = variance
                ? reasonOverrides[it.id] || variance.suggestedReason
                : null;
            const compactReasons: Array<{
                key: StocktakeVarianceReason;
                label: string;
                matches: StocktakeVarianceReason[];
            }> = [
                {
                    key: 'shrinkage',
                    label: 'توزین / ریزش',
                    matches: ['shrinkage'],
                },
                {
                    key: 'unrecorded_out',
                    label: 'ثبت‌نشده',
                    matches: ['unrecorded_out', 'unrecorded_in', 'flock_consumption'],
                },
                {
                    key: 'expiry_loss',
                    label: 'ضایعات / انقضا',
                    matches: ['expiry_loss'],
                },
            ];
            return (<div key={it.id} style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                    padding: '10px 12px',
                    background: 'var(--card)',
                    borderRadius: 'var(--r-md)',
                    border: variance?.isAnomalous
                        ? '1px solid var(--danger)'
                        : variance && variance.diffQty !== 0 && variance.severity === 'major'
                            ? '1px solid var(--warn)'
                            : '1px solid var(--border)',
                }}>
                <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                }}>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    flexWrap: 'wrap',
                }}>
                      <span style={{
                    fontWeight: 700,
                    fontSize: 'var(--fs-sm)',
                    color: 'var(--text)',
                }}>
                        {it.name}
                      </span>
                      {priority.level === 'high' && priority.reasons[0] ? (<Tag tone="amber">{PRIORITY_BADGE[priority.reasons[0]]}</Tag>) : null}
                      {variance?.isAnomalous ? (<Tag tone="red">جهش زیاد</Tag>) : variance && variance.diffQty !== 0 && variance.severity === 'major' ? (<Tag tone="amber">تفاوت &gt; ۱۰٪</Tag>) : null}
                    </div>

                    <div style={{
                    fontSize: 'var(--fs-xs)',
                    fontWeight: 400,
                    color: 'var(--muted)',
                    marginTop: 4,
                    fontVariantNumeric: 'tabular-nums',
                }}>
                      <span>
                        {blindMode
                    ? `واحد: ${UNIT_LABEL[it.unit]}`
                    : `موجودی: ${fmt.num(it.currentStock)} ${UNIT_LABEL[it.unit]}`}
                      </span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4, width: 138, flexShrink: 0 }}>
                    <NumField placeholder="شمارش..." value={raw} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setCounts((prev) => ({ ...prev, [it.id]: e.target.value }))} unit={UNIT_LABEL[it.unit]} min={0}/>
                    </div>
                </div>

                {variance && variance.diffQty !== 0 ? (<div style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'flex-start',
                        gap: 6,
                        fontSize: 'var(--fs-xs)',
                        fontWeight: 600,
                        fontVariantNumeric: 'tabular-nums',
                        color: variance.diffQty > 0
                            ? 'var(--accent)'
                            : 'var(--danger)',
                    }}>
                    <span>اختلاف:</span>
                    <span dir="ltr" style={{
                        unicodeBidi: 'isolate',
                        fontVariantNumeric: 'tabular-nums',
                    }}>
                      {variance.diffQty > 0
                        ? `+${fmt.num(variance.diffQty)}`
                        : fmt.num(variance.diffQty)}
                    </span>
                    <span>{UNIT_LABEL[it.unit]}</span>
                  </div>) : null}

                {variance && variance.diffQty !== 0 && activeReason ? (<div style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 6,
                        paddingTop: 6,
                        borderTop: '1px dashed var(--border)',
                    }}>
                    <span style={{
                        fontSize: 'var(--fs-sm)',
                        fontWeight: 600,
                        color: 'var(--text)',
                    }}>
                      علت اختلاف:
                    </span>
                    <div style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                        gap: 6,
                    }}>
                      {compactReasons.map((itemReason) => {
                        const selected = itemReason.matches.includes(activeReason);
                        return (<Btn key={itemReason.key} size="sm" variant={selected ? 'outline' : 'ghost'} onClick={() => setReasonOverrides((prev) => ({
                                ...prev,
                                [it.id]: itemReason.key,
                            }))} style={{
                                height: 36,
                                padding: '0 6px',
                                fontSize: 'var(--fs-xs)',
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                background: selected
                                    ? 'var(--accent-soft)'
                                    : 'var(--input-bg)',
                            }}>
                            {itemReason.label}
                          </Btn>);
                    })}
                    </div>
                  </div>) : null}
              </div>);
        })}
        </div>
      </div>
    </Modal>);
}
