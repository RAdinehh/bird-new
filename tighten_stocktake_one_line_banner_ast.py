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

const oneLineBannerBlock = `{summary.anomalousCount > 0 ? (
          <AlertBox tone="warn" variant="dashed" size="sm">
            {summary.anomalousCount === 1 && summary.anomalousNames[0]
              ? \`مقدار واردشده برای «\${summary.anomalousNames[0]}» با موجودی متفاوت است؛ عدد را بررسی کنید.\`
              : summary.anomalousNames.length > 0 && summary.anomalousNames.length <= 3
              ? \`مقدار واردشده برای \${summary.anomalousNames.map((n) => \`«\${n}»\`).join(' و ')} با موجودی متفاوت است؛ عددها را بررسی کنید.\`
              : \`مقدار واردشده برای چند قلم با موجودی متفاوت است؛ عددها را بررسی کنید.\`}
          </AlertBox>
        ) : null}`;

txt = txt.replace(
  /\{summary\.anomalousCount > 0 \? \([\s\S]*?\) : null\}/,
  oneLineBannerBlock
);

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
console.log('Updated StocktakeModal banner to a single concise line via AST.');
"""


def run_cmd(cmd: list[str]) -> None:
  print("▶", " ".join(cmd))
  res = subprocess.run(cmd, cwd=BASE)
  if res.returncode != 0:
    raise SystemExit(
        f"دستور با خطای {res.returncode} متوقف شد: {' '.join(cmd)}"
    )


def main() -> None:
  runner = BASE / "_tighten_stocktake_banner.cjs"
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
  print("✅ بنر یک‌خطی و کوتاه شد و تست‌ها، tsc و verify:guards گذشتند.")


if __name__ == "__main__":
  main()
