import { ModalFooter } from '../../../shr/components/ui/ModalFooter';
import { FormSection } from '../../../shr/components/ui/FormSection';
import { t } from '../../../shr/domain/dictionary';
import { OptionIcon } from '../../../shr/components/OptionIcon';
/**
 * ReminderModal.tsx — ثبت یادآوری برای فاکتور
 *
 * ۳ روش: تلفنی / حضوری / سایر (با کانال آزاد)
 * پیام قابل ویرایش با لحن صمیمی و محترمانه
 */
import { useFormat } from '../../../shr/units/useFormat';

import { useState, useEffect, useRef } from 'react';
import { Grid2, Input, Modal, Textarea } from '../../../shr/components/ui';
import { toEn } from '../../../shr/utils/fa';
import { daysUntilDue, daysUntilJalali } from '../helpers';
import { useSet } from '../../set/store';
import { useCtc } from '../../ctc/store';
import { useTra } from '../store';
import { getTodayJalali, addJalaliDays } from '../calc';
import { remaining } from '../calc';
import { copyText, shareText } from '../../../shr/utils/clipboard';
import { toastMsg } from '../../../cor/store/toast';
import DatePicker from '../../../shr/components/DatePicker';
import type { Invoice } from '../types';
import { computeDealBalance, dealDaysUntilDue } from '../calc';
import { UI_TOKENS } from '../../../shr/ui/uiTokens';

const CAT_LABEL: Record<string, string> = {
  chick: t('chick'),
  adult: t('adult_bird'),
  egg: t('egg'),
  fertile_egg: t('fertile_egg'),
  broken: t('broken_egg'),
  feed: t('feed_grain'),
  medicine: 'دارو',
  vaccine: t('vaccine'),
  herbal: t('herbal'),
  equipment: t('equipment'),
  manure: t('manure'),
  other: t('label_other'),
};

function getFarmName(state: unknown): string {
  if (!state || typeof state !== 'object') return 'مرغداری';
  if (!('farm' in state)) return 'مرغداری';
  const farm = state.farm;
  if (!farm || typeof farm !== 'object') return 'مرغداری';
  if (!('name' in farm)) return 'مرغداری';
  const name = farm.name;
  return typeof name === 'string' && name.trim() ? name : 'مرغداری';
}

const CHANNEL_PRESETS = ['واتس‌اپ', 'پیامک', 'تلگرام', 'اینستاگرام', 'ایمیل'];

interface Props {
  open: boolean;
  onClose: () => void;
  invoiceId: string | null;
  dealId?: string | null;
}

export default function ReminderModal({ open, onClose, invoiceId, dealId = null }: Props) {
  const fmt = useFormat();
  const invoice = useTra(s => invoiceId ? s.invoices.find(i => i.id === invoiceId) ?? null : null);
  const deal = useTra(s => dealId ? s.deals.find(d => d.id === dealId) ?? null : null);
  const addReminder = useTra(s => s.addReminder);
  const addDealReminder = useTra(s => s.addDealReminder);
  const allocations = useTra(s => s.allocations);
  const contacts = useCtc(s => s.contacts);
  const settingsState = useSet();

  const [channel, setChannel] = useState('واتس‌اپ');
  const [note, setNote] = useState('');
  const [intervalDaysStr, setIntervalDaysStr] = useState('');
  const [promisedDate, setPromisedDate] = useState('');
  const [message, setMessage] = useState('');
  const [isMessageExpanded, setIsMessageExpanded] = useState(false);

  const partyId = (invoice?.partyId ?? deal?.partyId) ?? null;
  const party = partyId ? contacts.find(c => c.id === partyId) : null;
  const salutation = party?.gender === 'male' ? 'جناب آقای' : party?.gender === 'female' ? 'سرکار خانم' : 'جناب';
  const lastName = party?.name?.trim().split(/\s+/).slice(-1)[0] || party?.name || '';
  const farmName = getFarmName(settingsState);
  const amount = invoice ? remaining(invoice, allocations) : deal ? Math.abs(computeDealBalance(deal).balance) : 0;
  const days = invoice ? daysUntilDue(invoice) : deal ? dealDaysUntilDue(deal) : null;
  const itemName = invoice
    ? (invoice.items?.[0]?.description || CAT_LABEL[invoice.category] || invoice.category || '—')
    : deal
      ? `معامله ${deal.dealNumber || deal.id.slice(0, 6)}`
      : '';
  const lastRemindedAt = invoice?.lastRemindedAt ?? deal?.lastRemindedAt;
  const nextReminderAt = invoice?.nextReminderAt ?? deal?.nextReminderAt;
  const amountFa = fmt.money(amount, { withUnit: false });
  const daysPhrase = days === null
    ? ''
    : days < 0
      ? `${fmt.day(Math.abs(days))} روز از سررسید گذشته`
      : days === 0
        ? 'سرسید امروز است'
        : `${fmt.day(days)} روز تا سررسید مانده`;

  const generateMessage = (): string => {
    if (!(invoice || deal) || !party) return '';
    return `سلام ${salutation} ${lastName} عزیز
امیدوارم حالتون خوب باشه

یادآوری دوستانه:
خرید «${itemName}»
مبلغ: ${amountFa} تومان
${daysPhrase}

ان‌شاءالله فرصتی داشتید، لطف می‌کنید تسویه بفرمایید.
از همراهی و اعتمادتون صمیمانه سپاسگزارم

با احترام،
${farmName}`;
  };

  useEffect(() => {
    if (open && (invoice || deal) && party) {
      setMessage(generateMessage());
      if (nextReminderAt) {
        setPromisedDate(nextReminderAt);
        const days = daysUntilJalali(nextReminderAt);
        if (days !== null && days >= 0) { setIntervalDaysStr(String(days)); }
        else { setIntervalDaysStr(''); }
      } else {
        setPromisedDate('');
        setIntervalDaysStr('');
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, invoice?.id, deal?.id, lastRemindedAt, nextReminderAt]);

  // 🆕 scroll reset on open
  const modalContentRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const id = setTimeout(() => {
      let el: HTMLElement | null = modalContentRef.current;
      while (el && el !== document.body) {
        if (el.scrollHeight > el.clientHeight + 10) {
          el.scrollTop = 0;
          break;
        }
        el = el.parentElement;
      }
    }, 100);
    return () => clearTimeout(id);
  }, [open]);

  const handleDateChange = (newDate: string) => {
    setPromisedDate(newDate);
    if (!newDate) { setIntervalDaysStr(''); return; }
    const days = daysUntilJalali(newDate);
    if (days !== null && days >= 0) setIntervalDaysStr(String(days));
    else setIntervalDaysStr('');
  };

  const handleDaysChange = (rawVal: string) => {
    const cleaned = toEn(rawVal.replace(/[^0-9۰-۹]/g, ''));
    setIntervalDaysStr(cleaned);
    if (cleaned && parseInt(cleaned) > 0) {
      setPromisedDate(addJalaliDays(getTodayJalali(), parseInt(cleaned)));
    } else {
      setPromisedDate('');
    }
  };

  const handleSave = () => {
    if (!invoice && !deal) return;
    const intervalDays = Math.max(1, Math.min(365, parseInt(toEn(intervalDaysStr)) || 7));
    const params = {
      method: 'other' as const,
      methodLabel: channel.trim() || undefined,
      note: note.trim(),
      intervalDays,
      ...(promisedDate ? { promisedDate } : {}),
    };
    if (invoice) addReminder(invoice.id, params);
    else if (deal) addDealReminder(deal.id, params);
    else return;
    toastMsg.saved();
    onClose();
  };

  const handleCopy = async () => {
    const ok = await copyText(message);
    if (ok) toastMsg.success('کپی شد');
    else toastMsg.error('کپی نشد');
  };

  const handleShare = async () => {
    const result = await shareText({ title: `یادآوری ${party?.name || ''}`, text: message });
    if (result.status === 'shared') toastMsg.success('ارسال شد');
    else if (result.status === 'copied') toastMsg.info('کپی شد — در اپ دیگر paste کنید');
    else if (result.status === 'failed') toastMsg.error('اشتراک ناموفق');
  };

  if (!invoice && !deal) return null;

  const chipStyle = (active: boolean) => ({
    padding: '6px 12px',
    fontSize: 'var(--fs-sm)',
    background: active ? 'var(--accent-soft)' : 'var(--btn-bg)',
    border: `1px solid ${active ? 'var(--accent-border)' : 'var(--border)'}`,
    borderRadius: 'var(--r-sm)',
    color: active ? 'var(--accent)' : 'var(--muted)',
    fontWeight: active ? 600 : 500,
    cursor: 'pointer',
    fontFamily: 'inherit',
  });

  const isCustomChannel = !CHANNEL_PRESETS.includes(channel);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="ثبت یادآوری"
      size="md"
      footer={
        <ModalFooter
          actions={[
            { label: 'ثبت یادآوری', role: 'primary', onClick: handleSave },
            { label: t('action_cancel'), role: 'secondary', onClick: onClose },
          ]}
        />
      }
    >
      {/* Context box */}
      <div style={{ background: 'var(--accent-soft)', border: '1px solid var(--accent-border)', borderRadius: 'var(--r-sm)', padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: 3 }}>
        <div style={{ fontSize: 'var(--fs-sm)', fontWeight: 800 }}>{salutation} {party?.name || '—'}</div>
        <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--muted)', display: 'flex', alignItems: 'center', gap: 4 }}>{itemName} • <strong style={{ color: 'var(--text)', fontWeight: 700 }}>{amountFa} {t('unit_toman')}</strong></div>
        <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--muted)', display: 'flex', alignItems: 'center', gap: 4 }}><OptionIcon icon="date" size={UI_TOKENS.icon.inlineHint} moduleId="tra" /> {daysPhrase}</div>
      </div>

      <FormSection icon="reminder" title="یادآوری" divided={false}>

        {/* کانال */}
      <div style={{ fontSize: 'var(--fs-sm)', fontWeight: 500, color: 'var(--muted)', marginBottom: 6 }}>کانال</div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, width: '100%' }}>
        {CHANNEL_PRESETS.map(c => (
          <button key={c} type="button" onClick={() => setChannel(c)} style={{ ...chipStyle(channel === c), flex: '1 1 auto', padding: '6px 8px', fontSize: 'var(--fs-sm)', minWidth: '70px', whiteSpace: 'nowrap' }}>
            {c}
          </button>
        ))}
        <button type="button" onClick={() => setChannel('')} style={{ ...chipStyle(isCustomChannel), flex: '1 1 auto', padding: '6px 8px', fontSize: 'var(--fs-sm)', minWidth: '70px', whiteSpace: 'nowrap' }}>
          {t('label_other')}
        </button>
      </div>
      {isCustomChannel && (
        <Input value={channel} onChange={e => setChannel(e.target.value)} placeholder="کانال" style={{ marginTop: 8 }} />
      )}

      {/* پیام */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 16, paddingTop: 12, borderTop: '1px dashed var(--border)', marginBottom: 6 }}>
        <span style={{ fontSize: 'var(--fs-sm)', fontWeight: 500, color: 'var(--muted)' }}>پیام</span>
        <div style={{ display: 'flex', gap: 6 }}>
          <button type="button"onClick={handleShare} title="ارسال" style={{ width: 32, height: 32, borderRadius:'var(--r-sm)', background:'var(--btn-bg)', border:'1px solid var(--border)', cursor:'pointer', fontSize: 16, display:'flex', alignItems:'center', justifyContent:'center', color:'var(--muted)'}}><OptionIcon icon="export_doc" size={UI_TOKENS.icon.inlineHint} moduleId="tra" /></button>
          <button type="button"onClick={handleCopy} title="کپی" style={{ width: 32, height: 32, borderRadius:'var(--r-sm)', background:'var(--btn-bg)', border:'1px solid var(--border)', cursor:'pointer', fontSize: 16, display:'flex', alignItems:'center', justifyContent:'center', color:'var(--muted)'}}><OptionIcon icon="ui_clipboard" size={UI_TOKENS.icon.inlineHint} moduleId="tra" /></button>
        </div>
      </div>
        <Textarea placeholder="متن" value={message} onChange={e => setMessage(e.target.value)} rows={isMessageExpanded ? 8 : 4} maxHeight={isMessageExpanded ? 240 : 120} />
        <div style={{ display: 'flex', justifyContent: 'flex-start', marginTop: 4 }}>
          <button type="button" onClick={() => setIsMessageExpanded(v => !v)} style={{ background: 'transparent', border: 'none', color: 'var(--muted)', fontSize: 'var(--fs-xs)', cursor: 'pointer', fontFamily: 'inherit', textDecoration: 'underline', textUnderlineOffset: 2, padding: 0 }}>
            {isMessageExpanded ? t('action_close') : 'باز کردن'}
          </button>
      </div>

      {/* زمان‌بندی */}
      <div style={{ marginTop: 16, paddingTop: 12, borderTop: '1px dashed var(--border)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <span style={{ fontSize: 'var(--fs-sm)', fontWeight: 500, color: 'var(--muted)' }}>یادآوری بعدی</span>
          {(promisedDate || intervalDaysStr) && (
            <button
              type="button"
              onClick={() => { setPromisedDate(''); setIntervalDaysStr(''); }}
              title="پاک کردن یادآوری"
              style={{
                background: 'transparent', border: 'none',
                color: 'var(--muted)', cursor: 'pointer',
                fontSize: 'var(--fs-xs)', padding: '2px 4px', fontFamily: 'inherit',
                fontWeight: 500, textDecoration: 'underline', textUnderlineOffset: 2,
              }}
            >پاک کردن</button>
          )}
        </div>
        <Grid2>
          <DatePicker value={promisedDate} onChange={handleDateChange} />
          <Input
            value={fmt.code(intervalDaysStr)}
            onChange={e => handleDaysChange(e.target.value)}
            placeholder="دستی"
            unit={t('unit_day')}
            inputMode="tel"
            style={{ textAlign: 'center' }}
          />
        </Grid2>
        {lastRemindedAt && (() => {
                      const d = daysUntilJalali(lastRemindedAt);
          const ago = d === null ? null : Math.abs(d);
          const agoLabel = ago === null ? '' : ago === 0 ? t('label_today') : `${fmt.day(ago)} روز پیش`;
          return (
            <div style={{
              fontSize: 'var(--fs-xs)',
              color: 'var(--muted)',
              marginTop: 8,
              display: 'flex',
              alignItems: 'center',
              gap: 4,
              flexWrap: 'wrap',
            }}>
              <span>آخرین ثبت:</span>
              <span style={{ color: 'var(--text)', fontWeight: 600 }}>{fmt.date(lastRemindedAt!)}</span>
              {agoLabel && <span>— {agoLabel}</span>}
            </div>
          );
        })()}
      </div>


      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 16, paddingTop: 12, borderTop: '1px dashed var(--border)', marginBottom: 6 }}>
        <span style={{ fontSize: 'var(--fs-sm)', fontWeight: 500, color: 'var(--muted)' }}>یادداشت داخلی (اختیاری)</span>
      </div>
      <div>
        <Input value={note} onChange={e => setNote(e.target.value)} placeholder={t('label_description')} />
      </div>
    </FormSection>
    </Modal>
  );
}
