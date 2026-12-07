/**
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

    expect(failures, `خطای سینتکس TSX یافت شد:\n${failures.join('\n')}`).toEqual([]);
  });

  it('لینک‌های EntityLink در ItemCard، MovesPage و WarningGroup باید حفظ شده باشند', () => {
    const checks: Array<{ file: string; requiredPatterns: RegExp[] }> = [
      {
        file: 'src/mod/whs/components/ItemCard.tsx',
        requiredPatterns: [
          /<EntityLink[^>]*type=["']party["']/,
          /<EntityLink[^>]*type=["']hall["']/,
          /<EntityLink[^>]*type=["']invoice["']/,
          /<EntityLink[^>]*type=["']flock["']/,
        ],
      },
      {
        file: 'src/mod/whs/MovesPage.tsx',
        requiredPatterns: [
          /<EntityLink[^>]*type=["']item["']/,
          /<EntityLink[^>]*type=["']party["']/,
          /<EntityLink[^>]*type=["']flock["']/,
          /<EntityLink[^>]*type=["']invoice["']/,
          /<EntityLink[^>]*type=["']log["']/,
        ],
      },
      {
        file: 'src/mod/whs/helpers.tsx',
        requiredPatterns: [/<EntityLink[^>]*type=["']item["']/],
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
