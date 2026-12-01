import { t } from '../../../../../shr/domain/dictionary';
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import SettingsGroup from '../../../SettingsGroup';
import type { SectionProps } from './types';
import { isChanged } from './types';
import OverridableField from './OverridableField';
import { HELP } from '../../../../../shr/help/helpTexts';
import { toastMsg } from '../../../../../cor/store/toast';
import {
  cascadeBreedNameChange,
  cascadeBirdNameChange,
  cascadeStandardKeyChange,
} from '../../_cascadeRename';

export default function IdentitySection({ std, def, updateBird, setOverride, clearOverride }: SectionProps) {
  const navigate = useNavigate();
  const [keyInput, setKeyInput] = useState(std.key);
  const [keyError, setKeyError] = useState('');

  useEffect(() => {
    setKeyInput(std.key);
    setKeyError('');
  }, [std.key]);

  const changed =
    isChanged(std.nameFa, def.nameFa) ||
    isChanged(std.nameEn, def.nameEn) ||
    isChanged(std.birdName, def.birdName) ||
    isChanged(std.source, def.source) ||
    isChanged(std.publishYear, def.publishYear) ||
    isChanged(std.notes, def.notes);

  const handleNameFaOverride = (v: unknown) => {
    const nextName = String(v ?? '').trim();
    setOverride?.('nameFa', nextName);
    if (nextName) {
      cascadeBreedNameChange(std.key, nextName);
    }
  };

  const handleNameFaReset = () => {
    clearOverride?.('nameFa');
    if (def.nameFa) {
      cascadeBreedNameChange(std.key, def.nameFa);
    }
  };

  const handleBirdNameOverride = (v: unknown) => {
    const prevBirdName = std.birdName;
    const nextBirdName = String(v ?? '').trim();
    setOverride?.('birdName', nextBirdName);
    if (nextBirdName) {
      cascadeBirdNameChange(std.key, prevBirdName, nextBirdName, std.birdKind);
    }
  };

  const handleBirdNameReset = () => {
    const prevBirdName = std.birdName;
    clearOverride?.('birdName');
    if (def.birdName) {
      cascadeBirdNameChange(std.key, prevBirdName, def.birdName, std.birdKind);
    }
  };

  const handleKeySave = () => {
    const trimmed = keyInput.trim().toLowerCase();
    if (trimmed === std.key) {
      setKeyError('');
      return;
    }
    const res = cascadeStandardKeyChange(std.key, trimmed, std);
    if (!res.ok) {
      setKeyError(res.error || 'خطا در تغییر شناسه');
      return;
    }
    setKeyError('');
    if (res.newKey && res.newKey !== std.key) {
      toastMsg.saved();
      navigate(`/set/standards/${res.newKey}`, { replace: true });
    }
  };

  const onOver = (path: string) => (v: unknown) => setOverride?.(path, v);
  const onReset = (path: string) => () => clearOverride?.(path);

  return (
    <SettingsGroup
      icon="daily_log"
      title="شناسه نژاد"
      help={HELP.set.standards.identity}
      subtitle={changed ? 'تغییر یافته' : `${std.nameFa} • ${std.birdName}`}
      exclusiveGroup="std-sections"
      persist={false}
      tone="info"
    >
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        <OverridableField
          label="نام فارسی"
          value={std.nameFa}
          defaultValue={def.nameFa}
          type="text"
          onOverride={handleNameFaOverride}
          onClear={handleNameFaReset}
        />
        <OverridableField
          label="نام انگلیسی"
          value={std.nameEn}
          defaultValue={def.nameEn}
          type="text"
          onOverride={onOver('nameEn')}
          onClear={onReset('nameEn')}
        />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 10 }}>
        <OverridableField
          label="پرنده مادر"
          value={std.birdName}
          defaultValue={def.birdName}
          type="text"
          onOverride={handleBirdNameOverride}
          onClear={handleBirdNameReset}
        />
        <OverridableField
          label="منبع علمی"
          value={std.source || ''}
          defaultValue={def.source || ''}
          type="text"
          placeholder="منبع"
          onOverride={onOver('source')}
          onClear={onReset('source')}
        />
      </div>

      {/* شناسه یکتای استاندارد (standardKey) */}
      <div style={{ marginTop: 10 }}>
        <div style={{ fontSize: 11.5, color: 'var(--muted)', fontWeight: 600, marginBottom: 4 }}>
          شناسه نژاد (Key)
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <input
            type="text"
            value={keyInput}
            onChange={(e) => {
              setKeyInput(e.target.value);
              if (keyError) setKeyError('');
            }}
            dir="ltr"
            placeholder="breed-key"
            style={{
              flex: 1,
              height: 38,
              padding: '0 12px',
              background: 'var(--input-bg)',
              border: `1px solid ${keyError ? 'var(--danger, #e53935)' : 'var(--border)'}`,
              borderRadius: 'var(--r-md)',
              color: 'var(--text)',
              fontFamily: 'monospace',
              fontSize: 'var(--fs-sm)',
              outline: 'none',
              boxSizing: 'border-box',
              textAlign: 'left',
            }}
          />
          {keyInput.trim().toLowerCase() !== std.key && (
            <button
              type="button"
              onClick={handleKeySave}
              style={{
                height: 38,
                padding: '0 14px',
                background: 'var(--accent)',
                color: '#fff',
                border: 'none',
                borderRadius: 'var(--r-md)',
                fontFamily: 'inherit',
                fontSize: 'var(--fs-sm)',
                fontWeight: 700,
                cursor: 'pointer',
                flexShrink: 0,
              }}
            >
              تغییر شناسه
            </button>
          )}
        </div>
        {keyError && (
          <div style={{ fontSize: 11, color: 'var(--danger, #e53935)', marginTop: 4 }}>
            {keyError}
          </div>
        )}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 10 }}>
        <OverridableField
          label="سال انتشار"
          value={std.publishYear}
          defaultValue={def.publishYear}
          type="number"
          min={1300}
          max={1500}
          noSeparator
          onOverride={onOver('publishYear')}
          onClear={onReset('publishYear')}
        />
        <div />
      </div>

      {/* یادداشت — textarea */}
      <div style={{ marginTop: 10 }}>
        <div style={{ fontSize: 11.5, color: 'var(--muted)', fontWeight: 600, marginBottom: 4 }}>
          {t('label_notes')}
        </div>
        <textarea
          value={std.notes || ''}
          onChange={(e) => updateBird({ notes: e.target.value || undefined })}
          rows={2}
          placeholder="توضیحات آزاد..."
          style={{
            width: '100%',
            minHeight: 60,
            padding: '8px 12px',
            background: 'var(--input-bg)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--r-md)',
            color: 'var(--text)',
            fontFamily: 'inherit',
            fontSize: 'var(--fs-base)',
            outline: 'none',
            boxSizing: 'border-box',
            direction: 'rtl',
            textAlign: 'right',
            resize: 'vertical',
          }}
        />
      </div>
    </SettingsGroup>
  );
}
