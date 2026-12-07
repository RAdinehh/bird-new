from pathlib import Path
import subprocess

BASE = Path.home() / "Bird-new"

# 1) ترمیم قطعی MovesPage.tsx (خط‌به‌خط، بدون وابستگی به فاصله‌های Regex)
moves_path = BASE / "src/mod/whs/MovesPage.tsx"
m_lines = moves_path.read_text(encoding="utf-8").splitlines()
m_fixed = []
for line in m_lines:
    if 'l="کالا"' in line and "item ?" in line and "EntityLink" not in line:
        indent = line[: len(line) - len(line.lstrip())]
        m_fixed.append(
            f'{indent}<Row l="کالا" v={{item ?  : \'—\'}} />'
        )
    elif 'l="ثبت روزانه"' in line and "sourceModule === 'dlg'" in line and "EntityLink" not in line:
        indent = line[: len(line) - len(line.lstrip())]
        m_fixed.append(
            f'{indent}{{m.sourceModule === \'dlg\' && m.sourceId ? <Row l="ثبت روزانه" v={{مشاهده ثبت روزانه}} /> : null}}'
        )
    else:
        m_fixed.append(line)
moves_path.write_text("\n".join(m_fixed) + "\n", encoding="utf-8")
print("✅ MovesPage.tsx repaired.")

# 2) ترمیم قطعی ItemCard.tsx (خط‌به‌خط)
item_path = BASE / "src/mod/whs/components/ItemCard.tsx"
i_lines = item_path.read_text(encoding="utf-8").splitlines()
i_fixed = []
for line in i_lines:
    if "{inv ?" in line and ": null}" in line and "EntityLink" not in line:
        indent = line[: len(line) - len(line.lstrip())]
        i_fixed.append(
            f'{indent}{{inv ?  : null}}'
        )
    elif "{flk ?" in line and ": null}" in line and "EntityLink" not in line:
        indent = line[: len(line) - len(line.lstrip())]
        i_fixed.append(
            f'{indent}{{flk ?  : null}}'
        )
    elif "{mvParty ?" in line and ": null}" in line and "EntityLink" not in line:
        indent = line[: len(line) - len(line.lstrip())]
        i_fixed.append(
            f'{indent}{{mvParty ?  : null}}'
        )
    else:
        i_fixed.append(line)
item_path.write_text("\n".join(i_fixed) + "\n", encoding="utf-8")
print("✅ ItemCard.tsx repaired.")

# 3) ساخت فایل تست گارد دائمی برای هوش مصنوعی‌های بعدی
guard_test = BASE / "src/test/whs-tsx-entitylink-guard.test.ts"
guard_test.write_text(
    '''/**
 * WHS TSX Syntax & EntityLink Integrity Guard (CI Gate)
 *
 * قوانین برای هوش مصنوعی و اسکریپت‌های ریفکتور خودکار:
 * 1. هرگز فایل TSX را بدون بررسی `parseDiagnostics.length === 0` روی دیسک ننویسید.
 * 2. برای تغییر JSX از Regex شکننده روی تگ‌های تودرتو استفاده نکنید؛ یا AST کامل بسازید
 *    یا خط کامل را جایگزین کرده و بلافاصله با TypeScript پارس کنید.
 * 3. کامپوننت‌های  در ItemCard، MovesPage و WarningGroup نباید حذف شوند.
 */
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

const WHS_DIR = path.resolve(process.cwd(), 'src/mod/whs');

function collectTsxFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectTsxFiles(full));
    } else if (entry.name.endsWith('.tsx')) {
      results.push(full);
    }
  }
  return results;
}

describe('WHS TSX Syntax & EntityLink Guard', () => {
  it('تمام فایل‌های TSX ماژول انبار باید بدون خطای سینتکس پارس شوند', () => {
    const files = collectTsxFiles(WHS_DIR);
    expect(files.length).toBeGreaterThan(0);

    const failures: string[] = [];
    for (const file of files) {
      const content = fs.readFileSync(file, 'utf8');
      const sf = ts.createSourceFile(
        file,
        content,
        ts.ScriptTarget.Latest,
        true,
        ts.ScriptKind.TSX
      );
      const diagnostics = (sf as any).parseDiagnostics || [];
      for (const d of diagnostics) {
        const pos = sf.getLineAndCharacterOfPosition(d.start ?? 0);
        const rel = path.relative(process.cwd(), file);
        failures.push(`${rel}:${pos.line + 1}:${pos.character + 1} — ${ts.flattenDiagnosticMessageText(d.messageText, ' ')}`);
      }
    }

    expect(failures, `خطای سینتکس TSX یافت شد:\\n${failures.join('\\n')}`).toEqual([]);
  });

  it('لینک‌های EntityLink در ItemCard، MovesPage و WarningGroup باید حفظ شده باشند', () => {
    const checks: Array<{ file: string; requiredPatterns: RegExp[] }> = [
      {
        file: 'src/mod/whs/components/ItemCard.tsx',
        requiredPatterns: [
          /]*type=["']party["']/,
          /]*type=["']hall["']/,
          /]*type=["']invoice["']/,
          /]*type=["']flock["']/,
        ],
      },
      {
        file: 'src/mod/whs/MovesPage.tsx',
        requiredPatterns: [
          /]*type=["']item["']/,
          /]*type=["']party["']/,
          /]*type=["']flock["']/,
          /]*type=["']invoice["']/,
          /]*type=["']log["']/,
        ],
      },
      {
        file: 'src/mod/whs/helpers.tsx',
        requiredPatterns: [/]*type=["']item["']/],
      },
    ];

    for (const { file, requiredPatterns } of checks) {
      const content = fs.readFileSync(path.resolve(process.cwd(), file), 'utf8');
      for (const rx of requiredPatterns) {
        expect(content, `الگوی ${rx} در ${file} پیدا نشد`).toMatch(rx);
      }
    }
  });
});
''',
    encoding="utf-8",
)
print("✅ Created src/test/whs-tsx-entitylink-guard.test.ts")

# 4) اجرای کامل تست جدید + تست‌های whs + tsc + verify:guards
for cmd in [
    [
        "npx",
        "vitest",
        "run",
        "src/test/whs-tsx-entitylink-guard.test.ts",
        "src/test/whs-phase0-contract.test.ts",
        "src/test/whs-phase1-engine.test.ts",
        "src/test/whs-phase01-store-wiring.test.ts",
        "src/test/whs-phase2-outbox.test.ts",
        "src/test/whs-phase3-sync.test.ts",
        "src/test/whs-phase4-access.test.ts",
        "src/test/whs-phase5-ui-bridge.test.ts",
        "src/test/whs-stocktake-analytics.test.ts",
    ],
    ["npx", "tsc", "--noEmit"],
    ["npm", "run", "verify:guards"],
]:
    print("▶", " ".join(cmd))
    res = subprocess.run(cmd, cwd=BASE)
    if res.returncode != 0:
        raise SystemExit(f"دستور با خطای {res.returncode} متوقف شد: {' '.join(cmd)}")

print("✅ خطاها برطرف شدند و گارد دائمی TSX/EntityLink با موفقیت در پروژه ثبت و پاس شد.")
