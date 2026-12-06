import { t } from '../../../shr/domain/dictionary';
import { SectionHeader } from '../../../shr/components/SectionHeader';
import { OptionIcon } from '../../../shr/components/OptionIcon';
/**
 * GroupReportModal.tsx — گزارش جزئیات گروه گله
 */
import { useFormat, getGlobalFormat } from '../../../shr/units/useFormat';

import { useMemo, useState } from 'react';
import { Modal, Btn, BtnRow } from '../../../shr/components/ui';
import { useFlk, type FlockGroupType } from '../store';
import { useGroupKpi } from '../hooks/useGroupKpi';
import GroupTimeline from './GroupTimeline';
import { toFa } from '../../../shr/utils/fa';
import { toastMsg } from '../../../cor/store/toast';
import { UI_TOKENS } from '../../../shr/ui/uiTokens';
import { AppIcon } from '../../../shr/icons/AppIcons';

interface Props {
  open: boolean;
  onClose: () => void;
  groupId: string | null;
}

const TYPE_ICON: Record<FlockGroupType, string> = {
  season: 'season', breed: 'breed', cohort: 'flock', farm: 'hall', owner: 'contact_user', custom: 'folder', smart: 'gear_config',
};

const TYPE_LABEL: Record<FlockGroupType, string> = {
  season: 'فصلی', breed: 'نژادی', cohort: 'هم‌دوره', farm: 'مزرعه', owner: t('role_owner'), custom: 'سفارشی', smart: 'هوشمند',
};

const STATUS_LABEL: Record<string, string> = {
  active: t('status_active'), archived: t('action_archive'), sold: 'فروخته‌شده', merged: 'ادغام‌شده',
};

function fmtMoney(n: number): string {
  if (Math.abs(n) >= 1_000_000) {
    return getGlobalFormat().num(n / 1_000_000) + 'M';
  }
  if (Math.abs(n) >= 1_000) {
    return getGlobalFormat().count(Math.round(n / 1_000)) + 'K';
  }
  return getGlobalFormat().count(Math.round(n));
}

function fmtPerBird(v: number): string {
  const sign = v < 0 ? '−' : '';
  return sign + fmtMoney(Math.abs(v));
}

export default function GroupReportModal({ open, onClose, groupId }: Props) {
  const fmt = useFormat();
  const groups = useFlk(s => s.groups);
  const group = useMemo(() => groups.find(g => g.id === groupId), [groups, groupId]);
  const kpi = useGroupKpi(groupId || '');
  const [showTimeline, setShowTimeline] = useState(false);

  if (!open || !group) return null;

  const profitTone = kpi.totalProfit > 0 ? 'var(--accent)' : kpi.totalProfit < 0 ? 'var(--danger)' : 'var(--muted)';
  const mortalityTone = kpi.mortalityRate > 5 ? 'var(--danger)' : kpi.mortalityRate > 3 ? 'var(--warn)' : 'var(--accent)';

  const handleExportCSV = () => {
    try {
      const header = 'نام گله,وضعیت,نر,ماده,نامشخص,تعداد اولیه,تعداد فعلی,سن (روز),هزینه,درآمد,سود\n';
      const rows = kpi.byFlock.map(f =>
        [f.name, STATUS_LABEL[f.status] || f.status, f.maleCount, f.femaleCount, f.unknownCount, f.initialCount, f.currentCount, f.ageDays,
         Math.round(f.cost), Math.round(f.revenue), Math.round(f.profit)].join(',')
      ).join('\n');
      const csv = '\uFEFF' + header + rows;
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'group-' + group.name.replace(/\s+/g, '_') + '.csv';
      a.click();
      URL.revokeObjectURL(url);
      toastMsg.success('CSV دانلود شد');
    } catch {
      toastMsg.error('دانلود ناموفق');
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={'گزارش گروه • ' + group.name}>
      {/* KPI Card */}
      <div style={{
        padding: 'var(--pad-normal)',
        background: 'var(--accent-soft)',
        border: '1px solid var(--accent-border)',
        borderRadius: 'var(--r-md)',
        marginBottom: 12,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
          <OptionIcon icon={TYPE_ICON[group.type]} size={UI_TOKENS.icon.fieldControl} moduleId="flk" />
          <span style={{ fontWeight: 700, fontSize: 'var(--fs-sm)' }}>{group.name}</span>
          <span style={{ fontSize: 10, background: 'var(--card)', padding: '1px 6px', borderRadius: 4, color: 'var(--muted)' }}>
            {TYPE_LABEL[group.type]}
          </span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, fontSize: 'var(--fs-sm)' }}>
          <div>
            <div style={{ color: 'var(--muted)', fontSize: 10 }}>گله‌ها</div>
            <div style={{ fontWeight: 700 }}>{fmt.count(kpi.flockCount)} ({fmt.count(kpi.liveFlockCount)} فعال)</div>
          </div>
          <div>
            <div style={{ color: 'var(--muted)', fontSize: 10 }}>{t('bird')}</div>
            <div style={{ fontWeight: 700 }}>{fmt.count(kpi.totalCurrent)} از {fmt.count(kpi.totalInitial)}</div>
          </div>
          <div>
            <div style={{ color: 'var(--muted)', fontSize: 10 }}>{t('mortality')}</div>
            <div style={{ fontWeight: 700, color: mortalityTone }}>
              {fmt.count(kpi.totalDeaths)} ({fmt.num(kpi.mortalityRate)}٪)
            </div>
          </div>
          <div>
            <div style={{ color: 'var(--muted)', fontSize: 10 }}>سود</div>
            <div style={{ fontWeight: 700, color: profitTone }}>{fmtMoney(kpi.totalProfit)} ت</div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 12, marginTop: 8, paddingTop: 8, borderTop: '1px solid var(--accent-border)', fontSize: 11 }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}><OptionIcon icon="cash" size={UI_TOKENS.icon.sectionHeader} moduleId="flk" /> هزینه: <b>{fmtMoney(kpi.totalCost)}</b></span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}><OptionIcon icon="profit_trend" size={UI_TOKENS.icon.inlineHint} moduleId="flk" /> فروش: <b>{fmtMoney(kpi.totalRevenue)}</b></span>
        </div>
        {(kpi.totalMale > 0 || kpi.totalFemale > 0) && (
          <div style={{ display: 'flex', gap: 12, marginTop: 6, paddingTop: 6, borderTop: '1px solid var(--accent-border)', fontSize: 11 }}>
            <span><AppIcon name="sex_male" size={UI_TOKENS.icon.inlineHint} style={{ marginLeft: 3 }} />{t('sex_male')}: <b style={{ color: 'var(--text)' }}>{fmt.count(kpi.totalMale)}</b></span>
            <span><AppIcon name="sex_female" size={UI_TOKENS.icon.inlineHint} style={{ marginLeft: 3 }} />{t('sex_female')}: <b style={{ color: 'var(--text)' }}>{fmt.count(kpi.totalFemale)}</b></span>
            {kpi.totalUnknown > 0 && <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><OptionIcon icon='alert_info' size={UI_TOKENS.icon.inlineHint} moduleId="flk" /> نامشخص: <b style={{ color: 'var(--muted)' }}>{fmt.count(kpi.totalUnknown)}</b></span>}
          </div>
        )}
      </div>

      {/* Flocks Table */}
      <div style={{ display: 'flex', gap: 6, marginBottom: 8 }}>
        <button
          type="button"
          onClick={() => setShowTimeline(false)}
          style={{
            flex: 1, padding: '6px 12px', fontSize: 11, fontWeight: 600,
            background: !showTimeline ? 'var(--accent-soft)' : 'transparent',
            border: '1px solid ' + (!showTimeline ? 'var(--accent)' : 'var(--border)'),
            borderRadius: 'var(--r-sm)',
            color: !showTimeline ? 'var(--accent)' : 'var(--muted)',
            cursor: 'pointer', fontFamily: 'inherit',
          }}
        ><span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><OptionIcon icon="daily_log" size={UI_TOKENS.icon.inlineHint} moduleId="flk" /> لیست</span></button>
        <button
          type="button"
          onClick={() => setShowTimeline(true)}
          style={{
            flex: 1, padding: '6px 12px', fontSize: 11, fontWeight: 600,
            background: showTimeline ? 'var(--accent-soft)' : 'transparent',
            border: '1px solid ' + (showTimeline ? 'var(--accent)' : 'var(--border)'),
            borderRadius: 'var(--r-sm)',
            color: showTimeline ? 'var(--accent)' : 'var(--muted)',
            cursor: 'pointer', fontFamily: 'inherit',
          }}
        ><span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><OptionIcon icon="cal_30" size={UI_TOKENS.icon.inlineHint} moduleId="flk" /> Timeline</span></button>
      </div>

      {showTimeline ? (
        group ? <GroupTimeline groupId={group.id} /> : null
      ) : (
        <>
      <SectionHeader icon="flock" title="گله‌های گروه" />

      {kpi.byFlock.length === 0 ? (
        <div style={{ padding: 24, textAlign: 'center', color: 'var(--muted)', fontSize: 12 }}>
          هیچ گله‌ای در این گروه نیست
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          {kpi.byFlock.map(f => {
            const isLive = f.status === 'active';
            const fTone = f.profit > 0 ? 'var(--accent)' : f.profit < 0 ? 'var(--danger)' : 'var(--muted)';
            return (
              <div
                key={f.id}
                style={{
                  padding: 'var(--pad-normal)',
                  background: 'var(--input-bg)',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--r-sm)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 4,
                  opacity: isLive ? 1 : 0.6,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontWeight: 700, fontSize: 'var(--fs-sm)' }}>{f.name}</span>
                  <span style={{
                    fontSize: 10,
                    padding: '1px 6px',
                    borderRadius: 4,
                    background: isLive ? 'var(--accent-soft)' : 'var(--muted-soft)',
                    color: isLive ? 'var(--accent)' : 'var(--muted)',
                  }}>
                    {STATUS_LABEL[f.status] || f.status}
                  </span>
                </div>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', fontSize: 11, color: 'var(--muted)' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><OptionIcon icon="flock" prefer="svg" size={UI_TOKENS.icon.inlineHint} moduleId="flk" /> <b style={{ color: 'var(--text)' }}>{fmt.count(f.currentCount)}</b>/{fmt.count(f.initialCount)}</span>
                  {f.sexRatio !== '—' && (
                    <span title="نسبت خروس به مرغ"><AppIcon name="sex_male" size={UI_TOKENS.icon.inlineHint} /><AppIcon name="sex_female" size={UI_TOKENS.icon.inlineHint} style={{ marginLeft: 3 }} /><b style={{ color: 'var(--text)' }}>{f.sexRatio}</b></span>
                  )}
                  {f.profitPerMale !== null && (
                    <span title="سود خالص به ازای هر خروس" style={{ color: f.profitPerMale >= 0 ? 'var(--accent)' : 'var(--danger)', fontWeight: 600 }}>
                      <AppIcon name="sex_male" size={UI_TOKENS.icon.inlineHint} style={{ marginLeft: 3 }} />{fmtPerBird(f.profitPerMale)}
                    </span>
                  )}
                  {f.profitPerFemale !== null && (
                    <span title="سود خالص به ازای هر مرغ" style={{ color: f.profitPerFemale >= 0 ? 'var(--accent)' : 'var(--danger)', fontWeight: 600 }}>
                      <AppIcon name="sex_female" size={UI_TOKENS.icon.inlineHint} style={{ marginLeft: 3 }} />{fmtPerBird(f.profitPerFemale)}
                    </span>
                  )}
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 3 }}><OptionIcon icon="cal_30" size={UI_TOKENS.icon.inlineHint} moduleId="flk" /> {fmt.count(f.ageDays)} {t('unit_day')}</span>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 3 }}><OptionIcon icon="cash" size={UI_TOKENS.icon.inlineHint} moduleId="flk" /> {fmtMoney(f.cost)}</span>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 3 }}><OptionIcon icon="profit_trend" size={UI_TOKENS.icon.inlineHint} moduleId="flk" /> {fmtMoney(f.revenue)}</span>
                  <span style={{ color: fTone, fontWeight: 700 }}>{f.profit >= 0 ? '+' : ''}{fmtMoney(f.profit)}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

        </>
      )}

      <BtnRow>
        <Btn onClick={handleExportCSV} disabled={kpi.byFlock.length === 0}>CSV</Btn>
        <Btn variant="primary" onClick={onClose}>{t('action_close')}</Btn>
      </BtnRow>
    </Modal>
  );
}
