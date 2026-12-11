import { ModalFooter } from '../../../shr/components/ui/ModalFooter';
import { FormSection } from '../../../shr/components/ui/FormSection';
import { t } from '../../../shr/domain/dictionary';
/**
 * SexingModal — تفکیک جنسیت گله (اولین یا بازشماری)
 * فیلدهای نر، ماده، نامشخص همه editable.
 * Invariant: male + female + unknown === currentCount
 */
import { useFormat } from '../../../shr/units/useFormat';
import { toEn } from '../../../shr/utils/fa';

import { useState, useEffect } from 'react';
import { Modal, Field, Grid2, NumField, Input } from '../../../shr/components/ui';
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
  const n = parseInt(toEn(s).replace(/[^0-9]/g, ''), 10);
  return isNaN(n) ? 0 : n;
}

export default function SexingModal({ open, onClose, flock }: Props) {
  const fmt = useFormat();
  const recordSexing = useFlk(s => s.recordSexing);
  const liveFlock = useFlk(s => (flock ? s.flocks.find(f => f.id === flock.id) ?? flock : null));

  const [maleStr, setMaleStr] = useState('');
  const [femaleStr, setFemaleStr] = useState('');
  const [unknownStr, setUnknownStr] = useState('');
  const [date, setDate] = useState(todayJalali());
  const [note, setNote] = useState('');
  const [err, setErr] = useState('');

  const activeFlock = liveFlock ?? flock;
  const currentCount = activeFlock?.currentCount ?? 0;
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

  const handleMaleChange = (val: string) => {
    if (err) setErr('');
    setMaleStr(val);
  };

  const handleFemaleChange = (val: string) => {
    if (err) setErr('');
    setFemaleStr(val);
  };

  const handleUnknownChange = (val: string) => {
    if (err) setErr('');
    setUnknownStr(val);
  };

  const handleSave = async () => {
    if (!activeFlock) return;
    const latestCurrent = activeFlock.currentCount ?? 0;
    const effectiveTotal = maleNum + femaleNum + unknownNum;
    const effectiveDiff = effectiveTotal - latestCurrent;

    if (isIncomplete) {
      setErr('هر سه فیلد نر، ماده و نامشخص باید پر باشند');
      return;
    }
    if (effectiveDiff !== 0) {
      setErr(`جمع (${effectiveTotal}) با تعداد زنده (${latestCurrent}) برابر نیست — اختلاف: ${effectiveDiff}`);
      return;
    }

    // 🆕 کانفرم قبل از ثبت (فاز ۳ تکمیلی)
    const _isFirst = !activeFlock.genderSplitAt;
    const _before = {
      m: activeFlock.maleCount ?? 0,
      f: activeFlock.femaleCount ?? 0,
      u: activeFlock.unknownCount ?? 0,
    };
    const _msg = _isFirst
      ? `تفکیک اولیه گله «${activeFlock.name}»:\nنر ${maleNum} · ماده ${femaleNum} · ? ${unknownNum}\nجمع: ${effectiveTotal} = زنده: ${latestCurrent}`
      : `تغییر تفکیک گله «${activeFlock.name}»:\nاز: نر ${_before.m} · ماده ${_before.f} · ? ${_before.u}\nبه: نر ${maleNum} · ماده ${femaleNum} · ? ${unknownNum}\n\nتاریخچه قبلی حفظ می‌شود.`;
    const _ok = await showConfirmAsync('تأیید تفکیک جنسیت', _msg, {
      confirmText: _isFirst ? 'ثبت تفکیک' : 'اعمال تغییر',
    });
    if (!_ok) return;

    try {
      recordSexing(activeFlock.id, {
        male: maleNum,
        female: femaleNum,
        unknown: unknownNum,
        date: date || todayJalali(),
        note: note.trim() || undefined,
      });
      setErr('');
      toastMsg.success('تفکیک جنسیت ثبت شد');
      onClose();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'خطا در ثبت');
    }
  };

  if (!activeFlock) return null;

  const isFirst = !activeFlock.genderSplitAt;
  const isFinal = unknownNum === 0;
  const totalTone = isOverAlive ? 'warn' : (!isIncomplete && !mismatch) ? 'ok' : 'idle';

  const guideMessage = isIncomplete && noInput
    ? 'تعداد نر، ماده و نامشخص را وارد کنید'
    : isIncomplete && userFilledCount === 1
      ? 'بقیه فیلدها را تکمیل کنید تا جمع برابر موجودی زنده شود'
      : isIncomplete && autoFillField
        ? `پیشنهاد باقیمانده برای ${autoFillField === 'male' ? t('sex_male') : autoFillField === 'female' ? t('sex_female') : t('status_unknown')}: ${fmt.count(autoFillValue)} (در فیلد خالی وارد کنید)`
        : isIncomplete && userFilledCount === 2 && remaining === 0
          ? 'باقیمانده صفر است؛ فیلد باقی‌مانده را تکمیل کنید (مثلاً 0)'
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
        <ModalFooter
          actions={[
            { label: 'ثبت تفکیک', role: 'primary', onClick: handleSave, disabled: mismatch || isIncomplete },
            { label: 'انصراف', role: 'secondary', onClick: onClose },
          ]}
        />
      }
    >
      <FormSection icon="scale" title={t('unit_count')} divided={false}>
        <Grid2>
          <Field label="تعداد نر" required>
            <NumField
              value={maleStr}
              onChange={e => handleMaleChange(e.target.value)}
              placeholder="0"
              unit={t('bird')}
            />
          </Field>
          <Field label="تعداد ماده" required>
            <NumField
              value={femaleStr}
              onChange={e => handleFemaleChange(e.target.value)}
              placeholder="0"
              unit={t('bird')}
            />
          </Field>
        </Grid2>

        <Grid2>
          <Field label="تعداد نامشخص">
            <NumField
              value={unknownStr}
              onChange={e => handleUnknownChange(e.target.value)}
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
      </FormSection>

      <FormSection icon="date" title="زمان" divided={false}>
        <Field label="تاریخ تفکیک">
          <DatePicker value={date} onChange={setDate} />
        </Field>

        <Field label={t('label_notes')}>
          <Input value={note} onChange={e => setNote(e.target.value)} placeholder={t('label_description')} />
        </Field>
      </FormSection>

      <div className="pm-sexing-status-note">
        {isFirst
          ? 'این اولین تفکیک است. پس از ثبت، گله به‌عنوان «تفکیک‌شده» علامت می‌خورد.'
          : isFinal && activeFlock.unknownCount && activeFlock.unknownCount > 0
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
