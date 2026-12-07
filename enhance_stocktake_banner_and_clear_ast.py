from pathlib import Path
import subprocess

BASE = Path.home() / "Bird-new"

NODE_SCRIPT = r"""
const fs = require('fs');
const path = require('path');
const ts = require('typescript');

const repoRoot = process.argv[2];
const modalPath = path.resolve(repoRoot, 'src/mod/whs/components/StocktakeModal.tsx');

if (!fs.existsSync(modalPath)) {
  console.error('StocktakeModal.tsx not found');
  process.exit(1);
}

let txt = fs.readFileSync(modalPath, 'utf8');

// ۱) ساخت لیست اقلام دارای اختلاف زیاد داخل summary
const oldSummaryReturn = `return { counted, changed, totalDiffValue, anomalousCount };`;
const newSummaryReturn = `return { counted, changed, totalDiffValue, anomalousCount, anomalousNames };`;

if (txt.includes('let anomalousCount = 0;') && !txt.includes('anomalousNames')) {
  txt = txt.replace(
    'let anomalousCount = 0;',
    'let anomalousCount = 0;\n    const anomalousNames: string[] = [];'
  );
  txt = txt.replace(
    'if (v.isAnomalous)\n          anomalousCount++;',
    'if (v.isAnomalous) {\n          anomalousCount++;\n          anomalousNames.push(item.name);\n        }'
  );
  txt = txt.replace(
    'if (v.isAnomalous) anomalousCount++;',
    'if (v.isAnomalous) { anomalousCount++; anomalousNames.push(item.name); }'
  );
  txt = txt.replace(oldSummaryReturn, newSummaryReturn);
}

// ۲) نمایش هوشمند نام اقلام در بنر (تا 3 قلم نام می‌برد، بیشتر از 3 قلم خلاصه می‌ماند)
const oldBannerText = `تفاوت عددِ {fmt.count(summary.anomalousCount)} قلم با موجودی خیلی زیاد است؛ عدد را چک کنید.`;
const newBannerText = `تفاوت عددِ {fmt.count(summary.anomalousCount)} قلم{summary.anomalousNames.length > 0 && summary.anomalousNames.length <= 3 ? \` (\${summary.anomalousNames.join('، ')})\` : ''} با موجودی خیلی زیاد است؛ عدد را چک کنید.`;

if (txt.includes(oldBannerText)) {
  txt = txt.split(oldBannerText).join(newBannerText);
}

// ۳) افزودن دکمه کوچک «پاک» در کنار NumField وقتی فیلد مقدار دارد
const oldFieldWrapper = `<div style={{ width: 138, flexShrink: 0 }}>
                    <NumField
                      placeholder={blindMode ? 'شمارش...' : fmt.num(it.currentStock)}
                      value={raw}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                        setCounts((prev) => ({ ...prev, [it.id]: e.target.value }))
                      }
                      unit={UNIT_LABEL[it.unit]}
                      min={0}
                    />
                  </div>`;

const newFieldWrapper = `<div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4, width: 138, flexShrink: 0 }}>
                    <NumField
                      placeholder={blindMode ? 'شمارش...' : fmt.num(it.currentStock)}
                      value={raw}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                        setCounts((prev) => ({ ...prev, [it.id]: e.target.value }))
                      }
                      unit={UNIT_LABEL[it.unit]}
                      min={0}
                    />
                    {raw.trim() !== '' ? (
                      <button
                        type="button"
                        onClick={() =>
                          setCounts((prev) => {
                            const next = { ...prev };
                            delete next[it.id];
                            return next;
                          })
                        }
                        style={{
                          background: 'transparent',
                          border: 'none',
                          padding: '0 2px',
                          fontSize: 11,
                          color: 'var(--muted)',
                          cursor: 'pointer',
                          fontFamily: 'inherit',
                        }}
                      >
                        خالی کردن مقدار
                      </button>
                    ) : null}
                  </div>`;

if (txt.includes(oldFieldWrapper)) {
  txt = txt.split(oldFieldWrapper).join(newFieldWrapper);
}

const sf = ts.createSourceFile(
  modalPath,
  txt,
  ts.ScriptTarget.Latest,
  true,
  ts.ScriptKind.TSX
);
fs.writeFileSync(
  modalPath,
  ts.createPrinter({ newLine: ts.NewLineKind.LineFeed }).printFile(sf),
  'utf8'
);
console.log('Enhanced banner item names and per-row clear action via AST.');
"""


def run_cmd(cmd: list[str]) -> None:
  print("▶", " ".join(cmd))
  res = subprocess.run(cmd, cwd=BASE)
  if res.returncode != 0:
    raise SystemExit(f"دستور با خطای {res.returncode} متوقف شد: {' '.join(cmd)}")


def main() -> None:
  runner = BASE / "_enhance_stocktake_banner_clear.cjs"
  try:
    runner.write_text(NODE_SCRIPT.strip() + "\n", encoding="utf-8")
    run_cmd(["node", str(runner), str(BASE)])
  finally:
    if runner.exists():
      runner.unlink()

  run_cmd([
      "npx",
      "vitest",
      "run",
      "src/test/whs-phase0-contract.test.ts",
      "src/test/whs-phase1-engine.test.ts",
      "src/test/whs-phase01-store-wiring.test.ts",
      "src/test/whs-phase2-outbox.test.ts",
      "src/test/whs-phase3-sync.test.ts",
      "src/test/whs-phase4-access.test.ts",
      "src/test/whs-phase5-ui-bridge.test.ts",
      "src/test/whs-stocktake-analytics.test.ts",
  ])
  run_cmd(["npx", "tsc", "--noEmit"])
  run_cmd(["npm", "run", "verify:guards"])
  print("✅ نام اقلام در بنر هوشمند شد و دکمهٔ خالی کردن مقدار به هر قلم اضافه شد.")


if __name__ == "__main__":
  main()
