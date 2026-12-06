import { useState, useEffect, useMemo } from 'react';
import { Modal, Btn, BtnRow, NumField, Tag } from '../../../shr/components/ui';
import { AlertBox } from '../../../shr/components/ui/AlertBox';
import { t } from '../../../shr/domain/dictionary';
import { useFormat } from '../../../shr/units/useFormat';
import { toEn } from '../../../shr/utils/fa';
import { useWhs, UNIT_LABEL } from '../store';
import {
  sortItemsForStocktake,
  analyzeStocktakeVariance,
  type StocktakeVarianceReason,
  type StocktakePriorityReason,
} from '../analytics';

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

  const prioritized = useMemo(
    () => sortItemsForStocktake(items, movements),
    [items, movements]
  );

  const visibleList = useMemo(
    () => (highOnly ? prioritized.filter((x) => x.priority.level === 'high') : prioritized),
    [prioritized, highOnly]
  );

  const parseVal = (raw: string): number | null => {
    const trimmed = raw.trim();
    if (!trimmed) return null;
    const n = parseFloat(toEn(trimmed).replace('٫', '.'));
    return Number.isNaN(n) || n < 0 ? null : n;
  };

  const summary = useMemo(() => {
    let counted = 0;
    let changed = 0;
    let totalDiffValue = 0;
    let anomalousCount = 0;

    for (const { item } of prioritized) {
      const parsed = parseVal(counts[item.id] || '');
      if (parsed === null) continue;
      counted++;
      const v = analyzeStocktakeVariance(item, parsed, movements);
      if (v.diffQty !== 0) {
        changed++;
        totalDiffValue += v.diffValue;
      }
      if (v.isAnomalous) anomalousCount++;
    }
    return { counted, changed, totalDiffValue, anomalousCount };
  }, [prioritized, counts, movements]);

  const handleSave = () => {
    for (const { item } of prioritized) {
      const next = parseVal(counts[item.id] || '');
      if (next === null) continue;
      const v = analyzeStocktakeVariance(item, next, movements);
      if (v.diffQty !== 0) {
        const reasonKey = reasonOverrides[item.id] || v.suggestedReason;
        const note = `انبارگردانی سریع — ${REASON_LABELS[reasonKey]}`;
        adjustStockTo(item.id, next, { notes: note });
      }
    }
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="انبارگردانی هوشمند"
      footer={
        <BtnRow>
          <Btn variant="primary" onClick={handleSave} disabled={summary.changed === 0}>
            {t('action_save')} {summary.changed > 0 ? `(${fmt.count(summary.changed)})` : ''}
          </Btn>
          <Btn onClick={onClose}>{t('action_cancel')}</Btn>
        </BtnRow>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {/* نوار کنترل لایه‌ای: شمارش کور + فیلتر اولویت */}
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
          <Btn
            size="sm"
            variant={blindMode ? 'primary' : 'ghost'}
            onClick={() => setBlindMode((b) => !b)}
          >
            شمارش کور: {blindMode ? t('status_active') : 'خاموش'}
          </Btn>
          <Btn
            size="sm"
            variant={highOnly ? 'primary' : 'ghost'}
            onClick={() => setHighOnly((h) => !h)}
          >
            فقط اولویت بالا
          </Btn>
          {summary.counted > 0 ? (
            <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--muted)', marginRight: 'auto' }}>
              شمارش‌شده: {fmt.count(summary.counted)} | اختلاف مالی:{' '}
              <b style={{ color: summary.totalDiffValue < 0 ? 'var(--danger, #dc2626)' : 'var(--accent)' }}>
                {fmt.money(summary.totalDiffValue)}
              </b>
            </span>
          ) : null}
        </div>

        {summary.anomalousCount > 0 ? (
          <AlertBox tone="warn">
            {fmt.count(summary.anomalousCount)} قلم اختلاف غیرعادی دارد — لطفاً پیش از ثبت، عدد شمارش‌شده را دوباره چک کنید.
          </AlertBox>
        ) : null}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: '55vh', overflowY: 'auto' }}>
          {visibleList.map(({ item: it, priority }) => {
            const raw = counts[it.id] ?? '';
            const parsed = parseVal(raw);
            const variance = parsed !== null ? analyzeStocktakeVariance(it, parsed, movements) : null;
            const activeReason = variance ? (reasonOverrides[it.id] || variance.suggestedReason) : null;

            return (
              <div
                key={it.id}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                  padding: '8px 10px',
                  background: 'var(--input-bg)',
                  borderRadius: 'var(--r-sm)',
                  border: variance?.isAnomalous ? '1px solid var(--warn)' : '1px solid transparent',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      <span style={{ fontWeight: 700, fontSize: 'var(--fs-sm)' }}>{it.name}</span>
                      {priority.level === 'high' && priority.reasons[0] ? (
                        <Tag tone="amber">{PRIORITY_BADGE[priority.reasons[0]]}</Tag>
                      ) : null}
                    </div>
                    <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--muted)', marginTop: 2 }}>
                      {blindMode
                        ? `واحد: ${UNIT_LABEL[it.unit]}`
                        : `سیستم: ${fmt.num(it.currentStock)} ${UNIT_LABEL[it.unit]}`}
                      {variance && variance.diffQty !== 0 ? (
                        <span
                          style={{
                            marginRight: 6,
                            fontWeight: 700,
                            color: variance.diffQty > 0 ? 'var(--accent)' : 'var(--danger, #dc2626)',
                          }}
                        >
                          ({variance.diffQty > 0 ? '+' : ''}{fmt.num(variance.diffQty)}
                          {variance.diffValue !== 0 ? ` • ${fmt.money(variance.diffValue)}` : ''})
                        </span>
                      ) : null}
                    </div>
                  </div>
                  <div style={{ width: 120, flexShrink: 0 }}>
                    <NumField
                      placeholder={blindMode ? 'شمارش...' : fmt.num(it.currentStock)}
                      value={raw}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                        setCounts((prev) => ({ ...prev, [it.id]: e.target.value }))
                      }
                      unit={UNIT_LABEL[it.unit]}
                      min={0}
                    />
                  </div>
                </div>

                {/* لایه پیشنهاد هوشمند دلیل مغایرت */}
                {variance && variance.diffQty !== 0 && activeReason ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4, paddingTop: 4, borderTop: '1px dashed var(--border)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', fontSize: 'var(--fs-xs)' }}>
                      <span style={{ color: 'var(--muted)' }}>دلیل پیشنهادی:</span>
                      {variance.isAnomalous ? <Tag tone="red">جهش غیرعادی</Tag> : null}
                      {!variance.isAnomalous && variance.requiresReview ? <Tag tone="amber">نیاز به بررسی</Tag> : null}
                    </div>
                    <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                      {EDITABLE_REASONS.map((rKey) => (
                        <Btn
                          key={rKey}
                          size="sm"
                          variant={activeReason === rKey ? 'primary' : 'ghost'}
                          onClick={() => setReasonOverrides((prev) => ({ ...prev, [it.id]: rKey }))}
                        >
                          {REASON_LABELS[rKey]}
                        </Btn>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>
    </Modal>
  );
}
