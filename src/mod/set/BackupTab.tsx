import { t } from '../../shr/domain/dictionary';
import { useFormat } from '../../shr/units/useFormat';
import { useState, useEffect, useMemo, useRef } from 'react';
import { exportAll, validateBackup, importAll, getStats, downloadBackup, shareBackup, readFile, formatSize, byteSize, clearAllData, type BackupFile, type BackupStats } from '../../shr/utils/backup';
import { useSet } from './store';
import { showConfirmAsync } from '../../cor/store/dialog';
import { Btn, Field, Grid2, Select, Input } from '../../shr/components/ui';
import { getGoogleDriveConfig, saveGoogleDriveConfig, uploadBackupToGoogleDrive, downloadBackupFromGoogleDrive, type GoogleDriveConfig } from '../../shr/utils/googleDriveBackup';
import { parseFaNum } from '../../shr/utils/fa';
import SettingsGroup from './SettingsGroup';
import StatsModal from './components/StatsModal';
import RestoreModal from './components/RestoreModal';
import ResetModal from './components/ResetModal';
import { ToggleRow } from './helpers';
import { AppIcon } from '../../shr/icons/AppIcons';
import { UI_TOKENS } from '../../shr/ui/uiTokens';

export default function BackupTab() {
  const fmt = useFormat();
  const s = useSet();
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const [stats, setStats] = useState<BackupStats>({ totalKeys: 0, totalSize: 0, byModule: [] });
  const [preview, setPreview] = useState<BackupFile | null>(null);
  const [mergeMode, setMergeMode] = useState<'replace' | 'merge'>('merge');
  const [showRestore, setShowRestore] = useState(false);
  const [showStats, setShowStats] = useState(false);
  const [showReset, setShowReset] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const [driveCfg, setDriveCfg] = useState<GoogleDriveConfig>(() => getGoogleDriveConfig());
  const [driveBusy, setDriveBusy] = useState(false);
  const [showDriveSetup, setShowDriveSetup] = useState(false);

  const refresh = async () => setStats(await getStats());

  useEffect(() => { void refresh(); }, []);

  const showMsg = (text: string, ok: boolean) => {
    setMsg({ text, ok });
    setTimeout(() => setMsg(null), 4000);
  };

  const handleExport = async () => {
    try {
      const json = await exportAll();
      downloadBackup(json);
      showMsg('پشتیبان دانلود شد —'+ formatSize(byteSize(json)), true);
      refresh();
    } catch (e: any) {
      showMsg(' '+ (e.message ||'خطا'), false);
    }
  };

  
  const handleShareExport = async () => {
    try {
      const json = await exportAll();
      const mode = await shareBackup(json);
      showMsg(
        mode === 'shared'
          ?'آماده ارسال به Google Drive / OneDrive —'+ formatSize(byteSize(json))
          :'پشتیبان دانلود شد —'+ formatSize(byteSize(json)),
        true
      );
      refresh();
    } catch (e: any) {
      if (e?.name === 'AbortError') return;
      showMsg(' '+ (e.message ||'خطا در اشتراک‌گذاری'), false);
    }
  };

  const updateDriveCfg = (patch: Partial<GoogleDriveConfig>) => {
    const next = saveGoogleDriveConfig(patch);
    setDriveCfg(next);
  };

  const handleDriveUpload = async () => {
    setDriveBusy(true);
    try {
      const json = await exportAll();
      await uploadBackupToGoogleDrive(json, true);
      setDriveCfg(getGoogleDriveConfig());
      showMsg('پشتیبان با موفقیت در Google Drive ذخیره شد', true);
    } catch (e: any) {
      showMsg(' '+ (e.message ||'خطا در اتصال به Google Drive'), false);
    } finally {
      setDriveBusy(false);
    }
  };

  const handleDriveRestore = async () => {
    setDriveBusy(true);
    try {
      const text = await downloadBackupFromGoogleDrive(true);
      const result = validateBackup(text);
      if (!result.valid) {
        showMsg(' '+ result.error, false);
        return;
      }
      setPreview(result.data);
      setShowRestore(true);
    } catch (e: any) {
      showMsg(' '+ (e.message ||'خطا در بازیابی از Google Drive'), false);
    } finally {
      setDriveBusy(false);
    }
  };

  const handleExportSettings = () => {
    try {
      const raw = localStorage.getItem('pm-settings');
      if (!raw) { showMsg('تنظیمات خالی است', false); return; }
      const blob = new Blob([raw], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'PM-Settings-' + Date.now() + '.json';
      a.click();
      URL.revokeObjectURL(url);
      showMsg('تنظیمات صادر شد', true);
    } catch {
      showMsg('خطا', false);
    }
  };

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await readFile(file);
      const result = validateBackup(text);
      if (!result.valid) {
        showMsg(' '+ result.error, false);
        return;
      }
      setPreview(result.data);
      setShowRestore(true);
    } catch (err: any) {
      showMsg(' '+ (err.message ||'خطا'), false);
    }
    if (fileRef.current) fileRef.current.value = '';
  };

  const confirmRestore = async () => {
    if (!preview) return;
    if (mergeMode === 'replace') {
      const ok = await showConfirmAsync('تأیید بازیابی', 'هشدار: تمام داده‌های فعلی پاک می‌شود و با فایل پشتیبان جایگزین می‌شود. مطمئن هستید؟', { danger: true, confirmText: 'بازیابی کن' });
      if (!ok) return;
    }
    const result = await importAll(preview, mergeMode);
    if (result.success) {
      showMsg(' '+ result.message, true);
      setShowRestore(false);
      setPreview(null);
      setTimeout(() => location.reload(), 400);
    } else {
      showMsg(' '+ result.message, false);
    }
  };

  const clearAll = async () => {
    if (!(await showConfirmAsync(t('action_confirm'), 'پاک کردن همه‌ی داده‌ها — قابل بازگشت نیست. مطمئن هستید؟', { danger: true, confirmText: 'بله، ادامه' }))) return;
    if (!(await showConfirmAsync(t('action_confirm'), 'این آخرین تأیید است. تمام گله‌ها، معاملات، و تنظیمات پاک می‌شوند.', { danger: true, confirmText: 'بله، ادامه' }))) return;
    await clearAllData();
    location.reload();
  };

  const previewTotalRecords = useMemo(() => {
    if (!preview) return 0;
    let count = 0;
    for (const v of Object.values(preview.data)) {
      if (v && typeof v === 'object' && (v as any).state) {
        for (const arr of Object.values((v as any).state)) {
          if (Array.isArray(arr)) count += arr.length;
        }
      }
    }
    return count;
  }, [preview]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-3)' }}>

      {/* پیام */}
      {msg ? (
        <div style={{
          background: msg.ok ? 'var(--accent-soft)' : 'var(--danger-soft)',
          color: msg.ok ? 'var(--accent)' : 'var(--danger)',
          padding: '10px 13px',
          borderRadius: 'var(--r-md)',
          fontSize: 'var(--fs-sm)',
          fontWeight: 600,
          textAlign: 'center',
        }}>
          {msg.text}
        </div>
      ) : null}

      {/* ═══ ۱. پشتیبان‌گیری ═══ */}
      <SettingsGroup
        icon="storage_disk"
        title={t('set_backup')}
        subtitle={`حجم کل: ${formatSize(stats.totalSize)}`}
        tone="accent"
      >
        <Grid2>
          <Btn variant="primary" full onClick={handleExport}>
            دانلود JSON
          </Btn>
          <Btn full onClick={handleShareExport}>
            ارسال به Drive / OneDrive
          </Btn>
        </Grid2>

        <Grid2>
          <Btn full onClick={handleExportSettings}>
            فقط تنظیمات
          </Btn>
          <Btn full onClick={() => { refresh(); setShowStats(true); }}>
            آمار داده‌ها
          </Btn>
        </Grid2>

        <input
          ref={fileRef}
          type="file"
          accept=".json,application/json"
          style={{ display: 'none' }}
          onChange={handleFile}
        />
        <Btn full onClick={() => fileRef.current?.click()}>
          بازیابی از فایل پشتیبان
        </Btn>
      </SettingsGroup>

      {/* ═══ ۲. پشتیبان خودکار ═══ */}
      <SettingsGroup
        icon="sys_storage"
        title="پشتیبان خودکار"
        subtitle={s.autoBackup.enabled ? `هر ${fmt.int(s.autoBackup.intervalHours)} ساعت` : t('status_inactive')}
        tone="purple"
      >
        <ToggleRow
          label={t('status_active')}
          sub="در localStorage — بدون ارسال به سرور"
          value={s.autoBackup.enabled}
          onChange={() => s.updateSection('autoBackup', { enabled: !s.autoBackup.enabled })}
        />
        {s.autoBackup.enabled ? (
          <Grid2>
            <Field label="فاصله">
              <Select
                value={String(s.autoBackup.intervalHours)}
                onChange={e => s.updateSection('autoBackup', { intervalHours: Math.round(parseFaNum(e.target.value)) })}
              >
                <option value="6" data-icon="interval_6h">هر ۶ ساعت</option>
                <option value="12" data-icon="interval_12h">هر ۱۲ ساعت</option>
                <option value="24" data-icon="interval_24h">هر ۲۴ ساعت</option>
                <option value="48" data-icon="interval_2d">هر ۲ روز</option>
              </Select>
            </Field>
            <Field label="حداکثر نسخه">
              <Select
                value={String(s.autoBackup.maxVersions)}
                onChange={e => s.updateSection('autoBackup', { maxVersions: Math.round(parseFaNum(e.target.value)) })}
              >
                <option value="3" data-icon="export_doc">۳ نسخه</option>
                <option value="5" data-icon="folder">۵ نسخه</option>
                <option value="10" data-icon="folder_open">۱۰ نسخه</option>
              </Select>
            </Field>
          </Grid2>
        ) : null}
      </SettingsGroup>

      
      {/* ═══ ۲.۵ پشتیبان ابری Google Drive ═══ */}
      <SettingsGroup
        icon="cloud_sync_dual"
        title="پشتیبان ابری (Google Drive)"
        subtitle={
          driveCfg.lastSyncedAt
            ? `آخرین همگام‌سازی: ${new Date(driveCfg.lastSyncedAt).toLocaleDateString('fa-IR')}`
            : driveCfg.clientId
              ? 'آماده اتصال'
              : 'نیاز به تنظیم Client ID'
        }
        tone="accent"
      >
        <Grid2>
          <Btn variant="primary" full disabled={driveBusy || !driveCfg.clientId} onClick={handleDriveUpload}>
            {driveBusy ? <><AppIcon name="reminder" size={UI_TOKENS.icon.inlineHint} style={{ marginLeft: 4 }} />در حال ارتباط...</> : <><AppIcon name="cloud_upload_blue" size={UI_TOKENS.icon.inlineHint} style={{ marginLeft: 4 }} />ذخیره در Google Drive</>}
          </Btn>
          <Btn full disabled={driveBusy || !driveCfg.clientId} onClick={handleDriveRestore}>
            <AppIcon name="cloud_download_green" size={UI_TOKENS.icon.inlineHint} style={{ marginLeft: 4 }} />بازیابی از Google Drive
          </Btn>
        </Grid2>

        <ToggleRow
          label="همگام‌سازی خودکار با پشتیبان دوره‌ای"
          sub="ذخیره بی‌صدا در پوشه امن برنامه در Google Drive"
          value={driveCfg.autoSync}
          onChange={() => updateDriveCfg({ autoSync: !driveCfg.autoSync })}
        />

        <Btn full onClick={() => setShowDriveSetup(v => !v)}>
          {showDriveSetup ? '▲ بستن تنظیمات اتصال Google Drive' : 'تنظیم Google Client ID'}
        </Btn>

        {showDriveSetup ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <Field
              label="Google OAuth Client ID"
              hint="از Google Cloud Console (بخش Credentials > OAuth 2.0 Web Client ID) بگیرید"
            >
              <Input
                dir="ltr"
                placeholder="123456789-xxxx.apps.googleusercontent.com"
                value={driveCfg.clientId}
                onChange={e => updateDriveCfg({ clientId: e.target.value })}
              />
            </Field>
          </div>
        ) : null}
      </SettingsGroup>

      {/* ═══ ۳. عملیات حساس — دکمه مستقل ═══ */}
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 6,
        marginTop: 'var(--sp-2)',
      }}>
        <Btn full variant="danger" onClick={() => setShowReset(true)}>
          پاک کردن همه‌ی داده‌ها
        </Btn>
        <div style={{
          fontSize: 'var(--fs-xs)',
          color: 'var(--danger)',
          textAlign: 'center',
          lineHeight: 1.7,
        }}>
          این عمل قابل بازگشت نیست
        </div>
      </div>


      <StatsModal
        open={showStats}
        onClose={() => setShowStats(false)}
        stats={stats}
      />

      <RestoreModal
        open={showRestore}
        onClose={() => { setShowRestore(false); setPreview(null); }}
        preview={preview}
        previewTotalRecords={previewTotalRecords}
        mergeMode={mergeMode}
        setMergeMode={setMergeMode}
        onConfirm={confirmRestore}
      />

      <ResetModal
        open={showReset}
        onClose={() => setShowReset(false)}
        onConfirm={clearAll}
      />
    </div>
  );
}