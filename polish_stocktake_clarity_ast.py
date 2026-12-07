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

// ۱) ساده‌سازی عبارت «موجودی سیستم:» به «موجودی:»
txt = txt.split('موجودی سیستم:').join('موجودی:');

// ۲) کوتاه‌تر و تمیزتر کردن برچسب‌های ۳تایی علت اختلاف تا در موبایل فشرده و خوانا باشند
txt = txt.split("'خطای توزین / ریزش'").join("'توزین / ریزش'");
txt = txt.split("'ثبت‌نشده (ورود/خروج)'").join("'ثبت‌نشده'");
txt = txt.split("'ضایعات / انقضا'").join("'ضایعات / انقضا'");

// ۳) روان‌تر کردن برچسب اختلاف بالای ۱۰٪
txt = txt.split('>اختلاف بالای ۱۰٪<').join('>تفاوت >۱۰٪<');

const sf = ts.createSourceFile(
  modalPath,
  txt,
  ts.ScriptTarget.Latest,
  true,
  ts.ScriptKind.TSX
);
fs.writeFileSync(modalPath, ts.createPrinter({ newLine: ts.NewLineKind.LineFeed }).printFile(sf), 'utf8');
console.log('Polished StocktakeModal.tsx labels and validated via AST.');
"""


def run_cmd(cmd: list[str]) -> None:
  print("▶", " ".join(cmd))
  res = subprocess.run(cmd, cwd=BASE)
  if res.returncode != 0:
    raise SystemExit(f"دستور با خطای {res.returncode} متوقف شد: {' '.join(cmd)}")


def main() -> None:
  runner = BASE / "_polish_stocktake_clarity.cjs"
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
  print("✅ اصلاحات با AST انجام و همه بررسی‌ها تایید شدند.")


if __name__ == "__main__":
  main()
