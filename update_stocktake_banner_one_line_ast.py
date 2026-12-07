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

const candidates = [
  '{fmt.count(summary.anomalousCount)} قلم اختلاف جهشی نسبت به موجودی فعلی دارد؛ عدد شمارش را کنترل کنید.',
  '{fmt.count(summary.anomalousCount)} قلم اختلاف جهشی نسبت به موجودی فعلی دارد؛ عدد شمارش را کنترل کنید',
  '{fmt.count(summary.anomalousCount)} قلم اختلاف جهشی نسبت به موجودی فعلی دارد؛ عدد را کنترل کنید.',
  '{fmt.count(summary.anomalousCount)} قلم اختلاف جهشی نسبت به موجودی فعلی دارد؛ عدد را کنترل کنید',
];

const targetLine = 'تفاوت عددِ {fmt.count(summary.anomalousCount)} قلم با موجودی خیلی زیاد است؛ عدد را چک کنید.';

let replaced = false;
for (const c of candidates) {
  if (txt.includes(c)) {
    txt = txt.split(c).join(targetLine);
    replaced = true;
  }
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
console.log('Updated StocktakeModal banner. Replaced:', replaced);
"""


def run_cmd(cmd: list[str]) -> None:
  print("▶", " ".join(cmd))
  res = subprocess.run(cmd, cwd=BASE)
  if res.returncode != 0:
    raise SystemExit(f"دستور با خطای {res.returncode} متوقف شد: {' '.join(cmd)}")


def main() -> None:
  runner = BASE / "_update_banner_one_line.cjs"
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
  print("✅ بنر انبارگردانی یک‌خطی و شفاف شد و همه بررسی‌ها گذشتند.")


if __name__ == "__main__":
  main()
