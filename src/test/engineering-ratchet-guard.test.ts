import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from 'vitest';

/**
 * Engineering Ratchet & Constitution Guard (Executable Governance)
 *
 * اصل جغجغه (Ratchet): عددی که امروز داری، سقف فرداست.
 * هر تغییر جدید فقط مجاز به کاهش یا ثابت نگه‌داشتن این سقف‌هاست؛ افزایش = شکست CI.
 * مراجع: AGENTS.md | docs/CONSTITUTION.md | docs/DELETION-RULES.md
 */

const BASELINE = {
  // L1-L14 & Governance
  skippedTestBlocks: 5,     // هدف نهایی: 0 (فایل‌های .skip در src/test)
  l1GetStateInTsx: 42,      // L1: استفاده از .getState() در .tsx خارج از api/ و handlers
  l3RawZodInMod: 5,         // L3: .parse()/.safeParse() مستقیم در mod/ خارج از rules/
  l4ShowAlert: 2,           // L4: showAlert() به جای showToast()
  l7FilesOver500InMod: 32,  // L7: فایل‌های بالای ۵۰۰ خط در src/mod/
  l9CrossUiImports: 1,      // L9: ایمپورت عرضی از components/ یا hooks/ ماژول دیگر
  l13TypeNumber: 1,         // L13: <Input type="number"> ممنوع
  l14AutoClamp: 0,          // L14: autoClamp= مطلقاً ممنوع (قفل روی صفر)
  deletionAntiPattern: 0,   // DELETION-RULES: movements.filter(x => x.itemId !== id) ممنوع (قفل روی صفر)

  // Type Safety & Error Resilience
  asAny: 535,               // L5: as any
  explicitAny: 840,         // L5: : any
  doubleCast: 23,           // as unknown as
  tsSuppress: 0,            // @ts-ignore / @ts-expect-error / @ts-nocheck (قفل روی صفر)
  nonNullAssert: 26,        // عملگر !.
  emptyCatch: 82,           // L6: catch {} خالی
  reactKeyIndex: 62,        // key={i|idx|index}
  promiseSilentCatch: 7,    // .catch(() => {}) ساکت
  consoleInMod: 154,        // console.* در src/mod/
  consoleOutsideMod: 52,    // console.* در سایر فایل‌های src/
  eslintDisable: 19,        // // eslint-disable
  todoAllComments: 0,       // TODO / FIXME / HACK / XXX (قفل روی صفر)
  debuggerAny: 0,           // debugger مطلقاً ممنوع (قفل روی صفر)

  // Architecture Layer Boundaries (cor <- shr <- mod)
  corImportingUpper: 28,    // src/cor نباید از src/shr یا src/mod ایمپورت کند
  shrImportingMod: 70,      // src/shr نباید از src/mod ایمپورت کند
  crossModuleImports: 367,  // ایمپورت مستقیم بین دو ماژول مختلف در src/mod/
} as const;

function walkTsFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkTsFiles(full));
    } else if (/\.(ts|tsx)$/.test(entry.name)) {
      results.push(full.replace(/\\/g, '/'));
    }
  }
  return results;
}

const ROOT = process.cwd();
const ALL_SRC = walkTsFiles(path.join(ROOT, 'src')).map((f) =>
  path.relative(ROOT, f).replace(/\\/g, '/'),
);
const TEST_FILES = ALL_SRC.filter((f) => /\.test\.(ts|tsx)$/.test(f));
const NON_TEST_SRC = ALL_SRC.filter((f) => !/\.test\.(ts|tsx)$/.test(f) && !f.startsWith('src/test/'));
const MOD_FILES = NON_TEST_SRC.filter((f) => f.startsWith('src/mod/'));

function readFile(rel: string): string {
  return fs.readFileSync(path.join(ROOT, rel), 'utf8');
}

describe('Engineering Ratchet & Constitution Guard (Executable CI Gate)', () => {
  it(`[TEST-INTEGRITY] no new .skip() tests allowed (ceiling: ${BASELINE.skippedTestBlocks})`, () => {
    const hits: string[] = [];
    let total = 0;
    for (const f of TEST_FILES) {
      if (f.endsWith('engineering-ratchet-guard.test.ts')) continue;
      const count = (readFile(f).match(/\b(?:describe|it|test)\.skip\s*\(/g) || []).length;
      if (count > 0) {
        total += count;
        hits.push(`${f} (${count}x)`);
      }
    }
    expect(
      total,
      `❌ [RULE: TEST-INTEGRITY] تعداد تست‌های خاموش (.skip) از سقف ${BASELINE.skippedTestBlocks} عبور کرد (${total}).\n` +
        `✅ راه‌حل: تست شکست‌خورده را با .skip پنهان نکنید؛ علت را اصلاح کنید.\nفایل‌ها:\n${hits.join('\n')}`,
    ).toBeLessThanOrEqual(BASELINE.skippedTestBlocks);
  });

  it('[L5 & TYPE-SAFETY] blocks any new as any, :any, double-cast, @ts-ignore, or !. assertions', () => {
    let asAny = 0;
    let explicitAny = 0;
    let doubleCast = 0;
    let tsSuppress = 0;
    let nonNullAssert = 0;

    for (const f of NON_TEST_SRC) {
      const txt = readFile(f);
      asAny += (txt.match(/\bas\s+any\b/g) || []).length;
      explicitAny += (txt.match(/:\s*any\b/g) || []).length;
      doubleCast += (txt.match(/\bas\s+unknown\s+as\b/g) || []).length;
      tsSuppress += (txt.match(/@ts-(?:ignore|expect-error|nocheck)/g) || []).length;
      nonNullAssert += (txt.match(/[A-Za-z0-9_)\]]!\./g) || []).length;
    }

    expect(asAny, `❌ [RULE: L5] تعداد "as any" از سقف ${BASELINE.asAny} بیشتر شد (${asAny}). به جای any از unknown + Type Guard یا اسکیمای Zod استفاده کنید.`).toBeLessThanOrEqual(BASELINE.asAny);
    expect(explicitAny, `❌ [RULE: L5] تعداد ": any" از سقف ${BASELINE.explicitAny} بیشتر شد (${explicitAny}). تایپ دقیق یا unknown بنویسید.`).toBeLessThanOrEqual(BASELINE.explicitAny);
    expect(doubleCast, `❌ [RULE: TYPE-SAFETY] تعداد "as unknown as" از سقف ${BASELINE.doubleCast} بیشتر شد (${doubleCast}).`).toBeLessThanOrEqual(BASELINE.doubleCast);
    expect(tsSuppress, `❌ [RULE: TYPE-SAFETY] استفاده از @ts-ignore / @ts-expect-error / @ts-nocheck مطلقاً ممنوع است (${tsSuppress}).`).toBeLessThanOrEqual(BASELINE.tsSuppress);
    expect(nonNullAssert, `❌ [RULE: TYPE-SAFETY] تعداد عملگر "!." از سقف ${BASELINE.nonNullAssert} بیشتر شد (${nonNullAssert}). نبود مقدار را صریح مدیریت کنید.`).toBeLessThanOrEqual(BASELINE.nonNullAssert);
  });

  it('[L6 & RESILIENCE] blocks new empty catch blocks and unsafe key={index}', () => {
    let emptyCatch = 0;
    let reactKeyIndex = 0;

    for (const f of NON_TEST_SRC) {
      const txt = readFile(f);
      emptyCatch += (txt.match(/catch\s*(?:\([^)]*\))?\s*\{\s*(?:\/\/[^\n]*)?\s*\}/g) || []).length;
      reactKeyIndex += (txt.match(/key=\{(?:i|idx|index)\}/g) || []).length;
    }

    expect(
      emptyCatch,
      `❌ [RULE: L6] بلوک catch {} خالی جدید اضافه شده (${emptyCatch} > ${BASELINE.emptyCatch}).\n✅ راه‌حل: خطا را در logger/console.error ثبت یا به ErrorBox/toastMsg منتقل کنید.`,
    ).toBeLessThanOrEqual(BASELINE.emptyCatch);

    expect(
      reactKeyIndex,
      `❌ [RULE: REACT-KEYS] استفاده جدید از key={index} شناسایی شد (${reactKeyIndex} > ${BASELINE.reactKeyIndex}).\n✅ راه‌حل: از شناسه پایدار (item.id) استفاده کنید.`,
    ).toBeLessThanOrEqual(BASELINE.reactKeyIndex);
  });

  it('[CONSTITUTION L1, L3, L4, L7, L9, L13, L14 & DELETION] enforces all core constitution ceilings', () => {
    let l1GetStateInTsx = 0;
    let l3RawZodInMod = 0;
    let l4ShowAlert = 0;
    let l7FilesOver500InMod = 0;
    let l9CrossUiImports = 0;
    let l13TypeNumber = 0;
    let l14AutoClamp = 0;
    let deletionAntiPattern = 0;

    for (const f of MOD_FILES) {
      const txt = readFile(f);
      if (txt.split(/\r?\n/).length > 500) l7FilesOver500InMod++;
      if (f.endsWith('.tsx') && !f.includes('/api/') && !f.includes('/handlers')) {
        l1GetStateInTsx += (txt.match(/\.getState\(\)/g) || []).length;
      }
      if (!f.includes('/rules/')) {
        const rawZod = (txt.match(/\.(?:safeParse|parse)\(/g) || []).length;
        const jsonParse = (txt.match(/JSON\.parse\(/g) || []).length;
        l3RawZodInMod += Math.max(0, rawZod - jsonParse);
      }
      if (!f.includes('/api/') && !f.includes('/handlers')) {
        l9CrossUiImports += (txt.match(/from\s+['"]\.\.\/[a-z]+\/(?:components|hooks)/g) || []).length;
      }
    }

    for (const f of NON_TEST_SRC) {
      const txt = readFile(f);
      l4ShowAlert += (txt.match(/\bshowAlert\(/g) || []).length;
      if (f.endsWith('.tsx')) {
        l13TypeNumber += (txt.match(/<(?:Input|input)[^>]*type=["']number["']/g) || []).length;
        l14AutoClamp += (txt.match(/\bautoClamp=/g) || []).length;
      }
      deletionAntiPattern += (txt.match(/movements\.filter\([^)]*itemId\s*!==/g) || []).length;
    }

    expect(l1GetStateInTsx, `❌ [RULE: L1] .getState() جدید در .tsx (${l1GetStateInTsx} > ${BASELINE.l1GetStateInTsx}). از selector هوک store استفاده کنید.`).toBeLessThanOrEqual(BASELINE.l1GetStateInTsx);
    expect(l3RawZodInMod, `❌ [RULE: L3] zod خام جدید در mod/ (${l3RawZodInMod} > ${BASELINE.l3RawZodInMod}). از shr/validation/ استفاده کنید.`).toBeLessThanOrEqual(BASELINE.l3RawZodInMod);
    expect(l4ShowAlert, `❌ [RULE: L4] showAlert جدید ممنوع است (${l4ShowAlert} > ${BASELINE.l4ShowAlert}). از showToast استفاده کنید.`).toBeLessThanOrEqual(BASELINE.l4ShowAlert);
    expect(l7FilesOver500InMod, `❌ [RULE: L7] فایل جدید بالای ۵۰۰ خط در src/mod/ (${l7FilesOver500InMod} > ${BASELINE.l7FilesOver500InMod}). منطق را به api/ و hooks/ بشکنید.`).toBeLessThanOrEqual(BASELINE.l7FilesOver500InMod);
    expect(l9CrossUiImports, `❌ [RULE: L9] ایمپورت عرضی از UI ماژول دیگر ممنوع است (${l9CrossUiImports} > ${BASELINE.l9CrossUiImports}).`).toBeLessThanOrEqual(BASELINE.l9CrossUiImports);
    expect(l13TypeNumber, `❌ [RULE: L13] <Input type="number"> جدید ممنوع است (${l13TypeNumber} > ${BASELINE.l13TypeNumber}).`).toBeLessThanOrEqual(BASELINE.l13TypeNumber);
    expect(l14AutoClamp, `❌ [RULE: L14] استفاده از autoClamp= حین تایپ مطلقاً ممنوع است (${l14AutoClamp}). فقط clampOnBlur مجاز است.`).toBeLessThanOrEqual(BASELINE.l14AutoClamp);
    expect(deletionAntiPattern, `❌ [RULE: DELETION-RULES] پاک‌کردن تاریخچه movements هنگام deleteItem ممنوع است (${deletionAntiPattern}).`).toBeLessThanOrEqual(BASELINE.deletionAntiPattern);
  });

  it('[ARCH-BOUNDARIES] enforces layer direction (cor <- shr <- mod) and cross-module ceiling', () => {
    let corImportingUpper = 0;
    let shrImportingMod = 0;
    let crossModuleImports = 0;
    const importRx = /(?:import|export)\s+[^;]*?from\s+['"]([^'"]+)['"]/g;

    for (const f of NON_TEST_SRC) {
      const txt = readFile(f);
      let m: RegExpExecArray | null;
      while ((m = importRx.exec(txt)) !== null) {
        const spec = m[1];
        if (!spec.startsWith('.')) continue;
        const resolved = path.posix.normalize(path.posix.join(path.posix.dirname(f), spec));
        if (f.startsWith('src/cor/') && (resolved.startsWith('src/mod/') || resolved.startsWith('src/shr/'))) {
          corImportingUpper++;
        } else if (f.startsWith('src/shr/') && resolved.startsWith('src/mod/')) {
          shrImportingMod++;
        } else if (f.startsWith('src/mod/') && resolved.startsWith('src/mod/')) {
          const fromMod = f.split('/')[2];
          const toMod = resolved.split('/')[2];
          if (fromMod && toMod && fromMod !== toMod) {
            crossModuleImports++;
          }
        }
      }
    }

    expect(corImportingUpper, `❌ [RULE: ARCH-LAYER] ایمپورت معکوس جدید cor -> shr/mod (${corImportingUpper} > ${BASELINE.corImportingUpper}).`).toBeLessThanOrEqual(BASELINE.corImportingUpper);
    expect(shrImportingMod, `❌ [RULE: ARCH-LAYER] ایمپورت معکوس جدید shr -> mod (${shrImportingMod} > ${BASELINE.shrImportingMod}).`).toBeLessThanOrEqual(BASELINE.shrImportingMod);
    expect(crossModuleImports, `❌ [RULE: ARCH-MODULAR] ایمپورت عرضی جدید بین ماژول‌ها (${crossModuleImports} > ${BASELINE.crossModuleImports}). از store/api یا Event Bus استفاده کنید.`).toBeLessThanOrEqual(BASELINE.crossModuleImports);
  });
it('[CLEAN-CODE] blocks new silent promise catches, console.*, eslint-disable, TODO/FIXME/HACK, and debugger', () => {
    let promiseSilentCatch = 0;
    let consoleInMod = 0;
    let consoleOutsideMod = 0;
    let eslintDisable = 0;
    let todoAllComments = 0;
    let debuggerAny = 0;

    for (const f of NON_TEST_SRC) {
      const txt = readFile(f);
      promiseSilentCatch += (txt.match(/\.catch\s*\(\s*\([^)]*\)\s*=>\s*\{\s*\}\s*\)/g) || []).length;
      eslintDisable += (txt.match(/eslint-disable/g) || []).length;
      todoAllComments += (txt.match(/(?:\/\/|\/\*|\*)\s*(?:TODO|FIXME|HACK|XXX)\b/gi) || []).length;
      debuggerAny += (txt.match(/^\s*debugger\b/gm) || []).length;

      const consoleHits = (txt.match(/\bconsole\.(?:log|warn|error|debug|info|table)\b/g) || []).length;
      if (f.startsWith('src/mod/')) consoleInMod += consoleHits;
      else consoleOutsideMod += consoleHits;
    }

    expect(promiseSilentCatch, `❌ [RULE: L6] .catch(() => {}) ساکت جدید (${promiseSilentCatch} > ${BASELINE.promiseSilentCatch}). خطا را ثبت یا مدیریت کنید.`).toBeLessThanOrEqual(BASELINE.promiseSilentCatch);
    expect(consoleInMod, `❌ [RULE: CLEAN-CODE] console.* جدید در src/mod/ (${consoleInMod} > ${BASELINE.consoleInMod}). از logger استفاده کنید.`).toBeLessThanOrEqual(BASELINE.consoleInMod);
    expect(consoleOutsideMod, `❌ [RULE: CLEAN-CODE] console.* جدید خارج از src/mod/ (${consoleOutsideMod} > ${BASELINE.consoleOutsideMod}).`).toBeLessThanOrEqual(BASELINE.consoleOutsideMod);
    expect(eslintDisable, `❌ [RULE: CLEAN-CODE] کامنت eslint-disable جدید (${eslintDisable} > ${BASELINE.eslintDisable}).`).toBeLessThanOrEqual(BASELINE.eslintDisable);
    expect(todoAllComments, `❌ [RULE: CLEAN-CODE] کامنت TODO/FIXME/HACK/XXX جدید ممنوع است (${todoAllComments}).`).toBeLessThanOrEqual(BASELINE.todoAllComments);
    expect(debuggerAny, `❌ [RULE: CLEAN-CODE] دستور debugger مطلقاً ممنوع است (${debuggerAny}).`).toBeLessThanOrEqual(BASELINE.debuggerAny);
  });
});
