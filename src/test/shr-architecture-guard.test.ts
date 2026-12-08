import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

const ROOT = process.cwd();
const SHR_DIR = path.join(ROOT, 'src/shr');

const ALLOWED_SHR_SUBDIRS = new Set([
  'calc', 'components', 'constants', 'data', 'date', 'dev',
  'diagnostics', 'domain', 'filter', 'help', 'hooks', 'icons',
  'intelligence', 'multiSelect', 'search', 'store', 'styles',
  'ui', 'units', 'utils', 'validation',
]);

// لیست منجمد فایل‌های قدیمی که قبلاً از src/mod/ ایمپورت کرده‌اند.
// هیچ فایل جدیدی نباید به این لیست اضافه شود؛ فقط در ریفکتورهای آینده از آن کم می‌شود.
const LEGACY_MOD_IMPORT_ALLOWLIST = new Set([
  'src/shr/calc/species-expected.ts',
  'src/shr/calc/thresholds/index.ts',
  'src/shr/components/BottomNav.tsx',
  'src/shr/components/Charts.tsx',
  'src/shr/components/DatePicker.tsx',
  'src/shr/components/DialogHost.tsx',
  'src/shr/components/ExpandableCard.tsx',
  'src/shr/components/Header.tsx',
  'src/shr/components/HelpBanner.tsx',
  'src/shr/components/ItemDetailsForm.tsx',
  'src/shr/components/LockScreen.tsx',
  'src/shr/components/MenuDrawer.tsx',
  'src/shr/components/PinSetupModal.tsx',
  'src/shr/components/ProgressTracker.tsx',
  'src/shr/components/QuickPricesModal.tsx',
  'src/shr/components/ToastHost.tsx',
  'src/shr/dev/invariants.ts',
  'src/shr/filter/configs/alt.tsx',
  'src/shr/filter/configs/arc.tsx',
  'src/shr/filter/configs/brd.tsx',
  'src/shr/filter/configs/ctc.tsx',
  'src/shr/filter/configs/dlg.tsx',
  'src/shr/filter/configs/doc.tsx',
  'src/shr/filter/configs/egg.tsx',
  'src/shr/filter/configs/fed.tsx',
  'src/shr/filter/configs/hal.tsx',
  'src/shr/filter/configs/inc.tsx',
  'src/shr/filter/configs/tra.tsx',
  'src/shr/filter/configs/whs.tsx',
  'src/shr/hooks/useAutoBackup.ts',
  'src/shr/hooks/useAutoLock.ts',
  'src/shr/hooks/useBreedStandard.ts',
  'src/shr/hooks/useMasterRedirect.tsx',
  'src/shr/search/useGlobalSearch.ts',
  'src/shr/units/uom.ts',
  'src/shr/units/useFormat.ts',
  'src/shr/utils/export.ts',
  'src/shr/utils/temp.ts',
]);

function walkTsFiles(dir: string, acc: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkTsFiles(full, acc);
    else if (/\.(ts|tsx)$/.test(entry.name)) acc.push(full);
  }
  return acc;
}

describe('Shared Architecture Guard (Anti-Dumping-Ground)', () => {
  it('[ARCH-1] src/shr/ root must not contain loose files — everything must be properly categorized in subfolders', () => {
    const rootFiles = fs
      .readdirSync(SHR_DIR, { withFileTypes: true })
      .filter((e) => e.isFile())
      .map((e) => e.name);
    expect(
      rootFiles,
      'فایل جدید نباید در ریشه src/shr/ رها شود. آن را در زیرپوشه مناسب یا در src/mod/<module>/ قرار دهید.'
    ).toEqual([]);
  });

  it('[ARCH-2] src/shr/ must only contain approved subfolders (no ad-hoc dumping folders)', () => {
    const subdirs = fs
      .readdirSync(SHR_DIR, { withFileTypes: true })
      .filter((e) => e.isDirectory())
      .map((e) => e.name);
    const unexpected = subdirs.filter((d) => !ALLOWED_SHR_SUBDIRS.has(d));
    expect(
      unexpected,
      'زیرپوشه جدید و تاییدنشده در src/shr/ ساخته شده است. اگر منطق اختصاصی یک ماژول است باید در src/mod/ باشد.'
    ).toEqual([]);
  });

  it('[ARCH-3] Pure UI primitives in src/shr/components/ui/ must NEVER import from src/mod/', () => {
    const uiDir = path.join(SHR_DIR, 'components/ui');
    const files = walkTsFiles(uiDir);
    const violations: string[] = [];
    for (const full of files) {
      const src = fs.readFileSync(full, 'utf8');
      if (/from\s+['"][^'"]*\/mod\/[^'"]*['"]/.test(src)) {
        violations.push(path.relative(ROOT, full).replace(/\\/g, '/'));
      }
    }
    expect(
      violations,
      'کامپوننت‌های پایه UI در src/shr/components/ui/ باید کاملاً مستقل از دامنه باشند و نباید از src/mod/ ایمپورت کنند.'
    ).toEqual([]);
  });

  it('[ARCH-4] No NEW .ts/.tsx file in src/shr/ may import from src/mod/ (prevents domain leakage into shared)', () => {
    const files = walkTsFiles(SHR_DIR);
    const newViolations: string[] = [];
    for (const full of files) {
      const rel = path.relative(ROOT, full).replace(/\\/g, '/');
      const src = fs.readFileSync(full, 'utf8');
      if (/from\s+['"][^'"]*\/mod\/[^'"]*['"]/.test(src) && !LEGACY_MOD_IMPORT_ALLOWLIST.has(rel)) {
        newViolations.push(rel);
      }
    }
    expect(
      newViolations,
      'فایل جدیدی در src/shr/ به src/mod/ وابسته شده است! کدهای وابسته به دامنه را داخل src/mod/<module>/ قرار دهید.'
    ).toEqual([]);
  });
});
