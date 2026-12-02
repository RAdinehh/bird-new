import { t } from '../../../shr/domain/dictionary';
import { OptionIcon } from '../../../shr/components/OptionIcon';
/**
 * SexingModal — تفکیک جنسیت گله (اولین یا بازشماری)
 * فیلدهای نر، ماده، نامشخص همه editable.
 * Invariant: male + female + unknown === currentCount
 */
import { useFormat } from '../../../shr/units/useFormat';


import { useState, useEffect } from 'react';
import { Modal, Btn, BtnRow, Field, Grid2, NumField, Input } from '../../../shr/components/ui';
import { HelpIcon } from '../../../shr/components/ui/HelpIcon';
import DatePicker from '../../../shr/components/DatePicker';
import { HELP } from '../../../shr/help/helpTexts';
import { useFlk, type Flock } from '../store';
import { toastMsg } from '../../../cor/store/toast';
import { showConfirmAsync } from '../../../cor/store/dialog';
import { toFa } from '../../../shr/utils/fa';

interface Props {
  open: boolean;
  onClose: () => void;
  flock: Flock | null;
}

function todayJalali(): string {
  try {
    const d = new Date();
    const parts = new Intl.DateTimeFormat('en-u-ca-persian-nu-latn', {
      year: 'numeric', month: '2-digit', day: '2-digit',
    }).formatToParts(d);
    const y = parts.find(p => p.type === 'year')?.value || '';
    const m = parts.find(p => p.type === 'month')?.value || '';
    const dd = parts.find(p => p.type === 'day')?.value || '';
    return `${y}/${m}/${dd}`;
  } catch { return ''; }
}

function toEnNum(s: string): number {
  const en = s.replace(/[۰-۹]/g, d => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)));
  const n = parseInt(en.replace(/[^0-9]/g, ''), 10);
  return isNaN(n) ? 0 : n;
}

export default function SexingModal({ open, onClose, flock }: Props) {
  const fmt = useFormat();
  const recordSexing = useFlk(s => s.recordSexing);

  const [maleStr, setMaleStr] = useState('');
  const [femaleStr, setFemaleStr] = useState('');
  const [unknownStr, setUnknownStr] = useState('');
  const [date, setDate] = useState(todayJalali());
  const [note, setNote] = useState('');
  const [err, setErr] = useState('');

  const currentCount = flock?.currentCount ?? 0;
  const maleRaw = toEnNum(maleStr);
  const femaleRaw = toEnNum(femaleStr);
  const unknownRaw = toEnNum(unknownStr);

  const isMaleEmpty = maleStr.trim() === '';
  const isFemaleEmpty = femaleStr.trim() === '';
  const isUnknownEmpty = unknownStr.trim() === '';

  // 🆕 Smart Total: سه‌فیلد هوشمند
  const remaining = Math.max(0, currentCount - maleRaw - femaleRaw - unknownRaw);
  let maleNum = maleRaw;
  let femaleNum = femaleRaw;
  let unknownNum = unknownRaw;

  let autoFillField: 'male' | 'female' | 'unknown' | null = null;
  let autoFillValue = 0;

  const userFilledCountPre = (!isMaleEmpty ? 1 : 0) + (!isFemaleEmpty ? 1 : 0) + (!isUnknownEmpty ? 1 : 0);
  if (userFilledCountPre === 2 && remaining > 0) {
    if (isUnknownEmpty) {
      unknownNum = remaining; autoFillField = 'unknown'; autoFillValue = remaining;
    } else if (isMaleEmpty) {
      maleNum = remaining; autoFillField = 'male'; autoFillValue = remaining;
    } else if (isFemaleEmpty) {
      femaleNum = remaining; autoFillField = 'female'; autoFillValue = remaining;
    }
  }

  const totalInput = maleNum + femaleNum + unknownNum;
  const diff = totalInput - currentCount;
  const mismatch = diff !== 0;
  const userFilledCount = (!isMaleEmpty ? 1 : 0) + (!isFemaleEmpty ? 1 : 0) + (!isUnknownEmpty ? 1 : 0);
  const isIncomplete = userFilledCount < 3;
  const noInput = userFilledCount === 0;

  useEffect(() => {
    if (open && flock) {
      setMaleStr(flock.maleCount ? String(flock.maleCount) : '');
      setFemaleStr(flock.femaleCount ? String(flock.femaleCount) : '');
      setUnknownStr(flock.unknownCount ? String(flock.unknownCount) : '');
      setDate(todayJalali());
      setNote('');
      setErr('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, flock?.id]);

  const handleSave = async () => {
    if (!flock) return;
    if (isIncomplete) {
      setErr('هر سه فیلد نر، ماده و نامشخص باید پر باشند');
      return;
    }
    if (mismatch) {
      setErr(`جمع (${totalInput}) با تعداد زنده (${currentCount}) برابر نیست — اختلاف: ${diff}`);
      return;
    }

    // 🆕 کانفرم قبل از ثبت (فاز ۳ تکمیلی)
    const _isFirst = !flock.genderSplitAt;
    const _before = {
      m: flock.maleCount ?? 0,
      f: flock.femaleCount ?? 0,
      u: flock.unknownCount ?? 0,
    };
    const _msg = _isFirst
      ? `تفکیک اولیه گله «${flock.name}»:\nنر ${maleNum} · ماده ${femaleNum} · ? ${unknownNum}\nجمع: ${totalInput} = زنده: ${currentCount}`
      : `تغییر تفکیک گله «${flock.name}»:\nاز: نر ${_before.m} · ماده ${_before.f} · ? ${_before.u}\nبه: نر ${maleNum} · ماده ${femaleNum} · ? ${unknownNum}\n\nتاریخچه قبلی حفظ می‌شود.`;
    const _ok = await showConfirmAsync('تأیید تفکیک جنسیت', _msg, {
      confirmText: _isFirst ? 'ثبت تفکیک' : 'اعمال تغییر',
    });
    if (!_ok) return;

    try {
      recordSexing(flock.id, {
        male: maleNum,
        female: femaleNum,
        unknown: unknownNum,
        date: date || todayJalali(),
        note: note.trim() || undefined,
      });
      toastMsg.success('تفکیک جنسیت ثبت شد');
      onClose();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'خطا در ثبت');
    }
  };

  if (!flock) return null;

  const isFirst = !flock.genderSplitAt;
  const isFinal = unknownNum === 0;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="تفکیک جنسیت"
      size="md"
      footer={
        <BtnRow>
          <Btn variant="primary" onClick={handleSave} disabled={mismatch || isIncomplete}>
             ثبت تفکیک
          </Btn>
          <Btn onClick={onClose}>انصراف</Btn>
        </BtnRow>
      }
    >
      <div style={{
        padding: 'var(--pad-normal)',
        background: 'var(--accent-soft)',
        border: '1px solid var(--accent-border)',
        borderRadius: 'var(--r-md)',
        display: 'flex', flexDirection: 'column', gap: 4,
        fontSize: 'var(--fs-sm)', marginBottom: 12,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <span style={{ fontWeight: 700 }}>{flock.name}</span>
          <OptionIcon icon="rooster_red" size={16} /><OptionIcon icon="hen_nesting_box" size={16} /><HelpIcon text={HELP.flk.sexing} />
        </div>
        <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--muted)' }}>
          تعداد زنده: <b style={{ color: 'var(--text)' }}>{fmt.count(currentCount)}</b> {t('bird')}
        </div>
      </div>

      <Grid2>
        <Field label="تعداد نر" required>
          <NumField
            value={maleStr}
            onChange={e => setMaleStr(e.target.value)}
            placeholder="۰"
            unit={t('bird')}
          />
        </Field>
        <Field label="تعداد ماده" required>
          <NumField
            value={femaleStr}
            onChange={e => setFemaleStr(e.target.value)}
            placeholder="۰"
            unit={t('bird')}
          />
        </Field>
      </Grid2>

      <Grid2>
        <Field label="تعداد نامشخص">
          <NumField
            value={unknownStr}
            onChange={e => setUnknownStr(e.target.value)}
            placeholder="۰"
            unit={t('bird')}
          />
        </Field>
        <Field label="جمع کل">
          <div style={{
            padding: '10px 12px',
            background: 'var(--card)',
            border: `1px solid ${isIncomplete ? 'var(--border)' : mismatch ? 'var(--danger)' : 'var(--accent)'}`,
            borderRadius: 'var(--r-md)',
            fontSize: 'var(--fs-sm)',
            fontWeight: 700,
            color: isIncomplete ? 'var(--muted)' : mismatch ? 'var(--danger)' : 'var(--accent)',
            textAlign: 'center',
          }}>
            {isIncomplete
              ? `— / ${fmt.count(currentCount)}`
              : mismatch
                ?`${fmt.count(totalInput)} / ${fmt.count(currentCount)}`
                :`${fmt.count(totalInput)} = ${fmt.count(currentCount)}`}
          </div>
        </Field>
      </Grid2>

      {/* 🆕 Smart Guide — یک خط، بدون تکرار */}
      {isIncomplete && noInput ? (
        <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--muted)', marginBottom: 8, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          تعداد نر یا ماده را وارد کنید
        </div>
      ) : isIncomplete && userFilledCount === 1 ? (
        <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--muted)', marginBottom: 8, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          یک فیلد دیگر وارد کنید
        </div>
      ) : isIncomplete && autoFillField ? (
        <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--info)', marginBottom: 8, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {autoFillField === 'male' ? t('sex_male') : autoFillField === 'female' ? t('sex_female') : t('status_unknown')} = {fmt.count(autoFillValue)} (خودکار — وارد کنید)
        </div>
      ) : mismatch ? (
        <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--danger)', marginBottom: 8, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {fmt.count(Math.abs(diff))} {t('bird')} {diff > 0 ? 'بیشتر' : 'کمتر'} از موجودی ({fmt.count(currentCount)})
        </div>
      ) : null}

      <Field label="تاریخ تفکیک">
        <DatePicker value={date} onChange={setDate} />
      </Field>

      <Field label={t('label_notes')}>
        <Input value={note} onChange={e => setNote(e.target.value)} placeholder={t('label_description')} />
      </Field>

      <div style={{
        marginTop: 12, padding: 'var(--pad-tight)',
        background: 'var(--input-bg)',
        borderRadius: 'var(--r-sm)',
        fontSize: 'var(--fs-xs)',
        color: 'var(--muted)',
      }}>
        {isFirst
          ? 'این اولین تفکیک است. پس از ثبت، گله به‌عنوان «تفکیک‌شده» علامت می‌خورد.'
          : isFinal && flock.unknownCount && flock.unknownCount > 0
            ? 'تکمیل تفکیک — همه پرنده‌ها تعیین جنسیت می‌شوند.'
            : 'تفکیک مجدد — تاریخچه قبلی حفظ می‌شود.'}
      </div>

      {err && (
        <div style={{
          marginTop: 8, padding: 'var(--pad-tight)',
          background: 'var(--danger-soft)',
          border: '1px solid var(--danger)',
          borderRadius: 'var(--r-sm)',
          fontSize: 'var(--fs-xs)', color: 'var(--danger)',
        }}>
          {err}
        </div>
      )}
    </Modal>
  );
}
