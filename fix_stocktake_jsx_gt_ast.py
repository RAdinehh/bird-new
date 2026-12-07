from pathlib import Path
import subprocess

BASE = Path.home() / "Bird-new"

NODE_FIX = r"""
const fs = require('fs');
const path = require('path');
const ts = require('typescript');

const repoRoot = process.argv[2];
const targetPath = path.resolve(repoRoot, 'src/mod/whs/components/StocktakeModal.tsx');

if (!fs.existsSync(targetPath)) {
  console.error('StocktakeModal.tsx not found');
  process.exit(1);
}

const original = fs.readFileSync(targetPath, 'utf8');
const fixedRaw = original.split('>تفاوت >۱۰٪<').join('>تفاوت &gt; ۱۰٪<');

const sf = ts.createSourceFile(
  targetPath,
  fixedRaw,
  ts.ScriptTarget.Latest,
  true,
  ts.ScriptKind.TSX
);

const printed = ts.createPrinter({ newLine: ts.NewLineKind.LineFeed }).printFile(sf);
fs.writeFileSync(targetPath, printed, 'utf8');
console.log('Fixed JSX > character in StocktakeModal.tsx via AST.');
"""


def run_cmd(cmd: list[str]) -> None:
  print("▶", " ".join(cmd))
  res = subprocess.run(cmd, cwd=BASE)
  if res.returncode != 0:
    raise SystemExit(f"دستور با خطای {res.returncode} متوقف شد: {' '.join(cmd)}")


def main() -> None:
  runner = BASE / "_fix_stocktake_jsx_gt.cjs"
  try:
    runner.write_text(NODE_FIX.strip() + "\n", encoding="utf-8")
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
  print("✅ خطای JSX در خط ۲۲۰ رفع شد و tsc، vitest و verify:guards با موفقیت گذشتند.")


if __name__ == "__main__":
  main()
