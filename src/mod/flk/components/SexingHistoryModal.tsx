import { t } from '../../../shr/domain/dictionary';
/**
 * SexingHistoryModal — تاریخچه تفکیک جنسیت گله
 * تاریخ سمت راست (بدون کادر) + یک wrapper برای کل گروه + جداکننده بین کارت‌ها
 */
import { getGlobalFormat } from '../../../shr/units/useFormat';

import { useMemo, useState } from 'react';
import { Tag } from '../../../shr/components/ui';
import { HistoryModalShell } from '../../../shr/components/history/HistoryModalShell';
import { useFlk, type Flock } from '../store';
import { formatNumWhileTyping } from '../../../shr/utils/fa';
import { todayJ } from '../api/flocksCalc';

interface Props {
  open: boolean;
  onClose: () => void;
  flock: Flock | null;
}

type Tone = 'green' | 'amber' | 'blue' | 'gray';

const SRC_LABEL: Record<string, { label: string; tone: Tone }> = {
  purchase: { label: 'اولیه', tone: 'green' },
  partial: { label: 'جزئی', tone: 'amber' },
  final: { label: 'تکمیل', tone: 'green' },
  correction: { label: 'اصلاح', tone: 'blue' },
};

const VISIBLE_LIMIT = 10;

function fmt(n: number | undefined | null): string {
  return formatNumWhileTyping(String(n || 0)) || '۰';
}

function deltaTone(d: number): string {
  if (d === 0) return 'var(--text)';
  return d > 0 ? 'var(--accent)' : 'var(--danger)';
}

function deltaLabel(d: number): string {
  return (d > 0 ? '+' : '') + getGlobalFormat().count(d);
}

export default function SexingHistoryModal({ open, onClose, flock }: Props) {
  const [showAll, setShowAll] = useState(false);
  const liveFlock = useFlk(s => (flock ? s.flocks.find(f => f.id === flock.id) ?? flock : null));
  const activeFlock = liveFlock ?? flock;

  const events = useMemo(() => {
    if (!activeFlock) return [];
    const list = Array.isArray(activeFlock.sexingEvents) ? activeFlock.sexingEvents : [];
    return list
      .map((ev, origIdx) => ({ ev, origIdx }))
      .sort((a, b) => {
        const da = a.ev?.date || '';
        const db = b.ev?.date || '';
        if (da !== db) return da.localeCompare(db);
        const ca = a.ev?.createdAt || '';
        const cb = b.ev?.createdAt || '';
        if (ca !== cb) return ca.localeCompare(cb);
        return a.origIdx - b.origIdx;
      })
      .map(x => x.ev);
  }, [activeFlock]);

  const eventsWithMeta = useMemo(
    () => events.map((ev, idx) => ({ ev, prev: idx > 0 ? events[idx - 1] : null })),
    [events],
  );

  const groups = useMemo(() => {
    const today = todayJ();
    const map = new Map<string, typeof eventsWithMeta>();
    const order: string[] = [];
    for (const item of eventsWithMeta) {
      const key = item.ev.date === today ? t('label_today') : (item.ev.date || t('status_unknown'));
      if (!map.has(key)) { map.set(key, []); order.push(key); }
      map.get(key)!.push(item);
    }
    return order.map(k => ({ label: k, items: map.get(k)! }));
  }, [eventsWithMeta]);

  const { visibleGroups, hiddenCount } = useMemo(() => {
    if (showAll) return { visibleGroups: groups, hiddenCount: 0 };
    let total = 0;
    const out: typeof groups = [];
    for (const g of groups) {
      if (total >= VISIBLE_LIMIT) break;
      out.push(g);
      total += g.items.length;
    }
    const visibleCount = out.reduce((s, g) => s + g.items.length, 0);
    const totalCount = groups.reduce((s, g) => s + g.items.length, 0);
    return { visibleGroups: out, hiddenCount: Math.max(0, totalCount - visibleCount) };
  }, [groups, showAll]);

  if (!activeFlock) return null;

  return (
    <HistoryModalShell
      open={open}
      onClose={onClose}
      title="تاریخچه تفکیک جنسیت"
      size="md"
    >
      {groups.length === 0 ? (
        <div className="pm-sexing-history-empty">
          هنوز تفکیکی برای این گله ثبت نشده است.
        </div>
      ) : (
        <div className="pm-sexing-history-list">
          {visibleGroups.map(g => (
            <div key={g.label} className="pm-sexing-history-group">
              {/* تاریخ سمت راست، بدون کادر */}
              <div className="pm-sexing-history-date">
                <span>{getGlobalFormat().raw.digits(String(g.label), getGlobalFormat().units.numberFormat)}</span>
              </div>

              {/* wrapper کل گروه */}
              <div className="pm-sexing-history-group-items">
                {g.items.map(({ ev, prev }) => {
                  const evMale = Number(ev.male || 0);
                  const evFemale = Number(ev.female || 0);
                  const evUnknown = Number(ev.unknown || 0);
                  const dM = prev ? evMale - Number(prev.male || 0) : 0;
                  const dF = prev ? evFemale - Number(prev.female || 0) : 0;
                  const dU = prev ? evUnknown - Number(prev.unknown || 0) : 0;
                  const srcInfo = SRC_LABEL[ev.source] || { label: ev.source || 'ثبت', tone: 'gray' as const };
                  return (
                    <div
                      key={ev.id}
                      className="pm-sexing-history-card"
                    >
                      <div className="pm-sexing-history-card-head">
                        <Tag tone={srcInfo.tone}>{srcInfo.label}</Tag>
                      </div>

                      <div className="pm-sexing-history-grid">
                        <div>
                          <div className="pm-sexing-history-metric-label">{t('sex_male')}</div>
                          <div className="pm-sexing-history-metric-val" style={{ color: deltaTone(dM) }}>
                            {fmt(evMale)}
                            {dM !== 0 && (
                              <span className="pm-sexing-history-delta">
                                ({deltaLabel(dM)})
                              </span>
                            )}
                          </div>
                        </div>
                        <div>
                          <div className="pm-sexing-history-metric-label">{t('sex_female')}</div>
                          <div className="pm-sexing-history-metric-val" style={{ color: deltaTone(dF) }}>
                            {fmt(evFemale)}
                            {dF !== 0 && (
                              <span className="pm-sexing-history-delta">
                                ({deltaLabel(dF)})
                              </span>
                            )}
                          </div>
                        </div>
                        <div>
                          <div className="pm-sexing-history-metric-label">{t('status_unknown')}</div>
                          <div className="pm-sexing-history-metric-val" style={{ color: deltaTone(dU) }}>
                            {fmt(evUnknown)}
                            {dU !== 0 && (
                              <span className="pm-sexing-history-delta">
                                ({deltaLabel(dU)})
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {ev.note && (
                        <div className="pm-sexing-history-note">
                          {ev.note}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
          {hiddenCount > 0 && (
            <button
              type="button"
              className="pm-sexing-history-more"
              onClick={() => setShowAll(true)}
            >
              نمایش {getGlobalFormat().count(hiddenCount)} رویداد بیشتر
            </button>
          )}
        </div>
      )}
    </HistoryModalShell>
  );
}
