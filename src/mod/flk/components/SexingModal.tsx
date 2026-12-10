import { t } from '../../../shr/domain/dictionary';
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
  const isOverAlive = diff > 0;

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
  const totalTone = isOverAlive ? 'warn' : (!isIncomplete && !mismatch) ? 'ok' : 'idle';

  const guideMessage = isIncomplete && noInput
    ? 'تعداد نر، ماده و نامشخص را وارد کنید'
    : isIncomplete && userFilledCount === 1
      ? 'بقیه فیلدها را تکمیل کنید تا جمع برابر موجودی زنده شود'
      : isIncomplete && autoFillField
        ? `پیشنهاد باقیمانده برای ${autoFillField === 'male' ? t('sex_male') : autoFillField === 'female' ? t('sex_female') : t('status_unknown')}: ${fmt.count(autoFillValue)} (در فیلد خالی وارد کنید)`
        : mismatch
          ? `${fmt.count(Math.abs(diff))} ${t('bird')} ${diff > 0 ? 'بیشتر' : 'کمتر'} از موجودی زنده (${fmt.count(currentCount)})`
          : null;

  const guideTone = isOverAlive ? 'warn' : autoFillField ? 'info' : 'muted';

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
      <div className="pm-ui-form-section pm-sexing-section">
        <Grid2>
          <Field label="تعداد نر" required>
            <NumField
              value={maleStr}
              onChange={e => setMaleStr(e.target.value)}
              placeholder="0"
              unit={t('bird')}
            />
          </Field>
          <Field label="تعداد ماده" required>
            <NumField
              value={femaleStr}
              onChange={e => setFemaleStr(e.target.value)}
              placeholder="0"
              unit={t('bird')}
            />
          </Field>
        </Grid2>

        <Grid2>
          <Field label="تعداد نامشخص">
            <NumField
              value={unknownStr}
              onChange={e => setUnknownStr(e.target.value)}
              placeholder="0"
              unit={t('bird')}
            />
          </Field>
          <Field
            label={
              <span className="pm-sexing-total-label">
                <span>جمع کل</span>
                <HelpIcon text={HELP.flk.sexing} />
              </span>
            }
          >
            <div className="pm-sexing-total-box" data-tone={totalTone}>
              {userFilledCount === 0
                ? `— / ${fmt.count(currentCount)}`
                : `${fmt.count(totalInput)} / ${fmt.count(currentCount)}`}
            </div>
          </Field>
        </Grid2>

        {guideMessage && (
          <div className="pm-sexing-guide" data-tone={guideTone}>
            {guideMessage}
          </div>
        )}
      </div>

      <div className="pm-ui-form-section pm-sexing-section">
        <Field label="تاریخ تفکیک">
          <DatePicker value={date} onChange={setDate} />
        </Field>

        <Field label={t('label_notes')}>
          <Input value={note} onChange={e => setNote(e.target.value)} placeholder={t('label_description')} />
        </Field>
      </div>

      <div className="pm-sexing-status-note">
        {isFirst
          ? 'این اولین تفکیک است. پس از ثبت، گله به‌عنوان «تفکیک‌شده» علامت می‌خورد.'
          : isFinal && flock.unknownCount && flock.unknownCount > 0
            ? 'تکمیل تفکیک — همه پرنده‌ها تعیین جنسیت می‌شوند.'
            : 'تفکیک مجدد — تاریخچه قبلی حفظ می‌شود.'}
      </div>

      {err && (
        <div className="pm-sexing-error">
          {err}
        </div>
      )}
    </Modal>
  );
}
