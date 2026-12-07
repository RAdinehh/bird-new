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

const original = fs.readFileSync(modalPath, 'utf8');
const sf = ts.createSourceFile(
  modalPath,
  original,
  ts.ScriptTarget.Latest,
  true,
  ts.ScriptKind.TSX
);

const removals = [];

function visit(node) {
  if (ts.isJsxExpression(node) && node.expression && node.expression.kind === ts.SyntaxKind.NullKeyword) {
    // فقط اگر داخل JSX باشد و فرزند مستقیم یک JsxElement مربوط به کادر شمارش باشد
    let cur = node.parent;
    while (cur && !ts.isJsxElement(cur)) {
      cur = cur.parent;
    }
    if (cur && cur.getText(sf).includes('NumField')) {
      removals.push({ start: node.getStart(sf), end: node.getEnd() });
    }
  }
  ts.forEachChild(node, visit);
}

visit(sf);

let working = original;
for (const r of removals.sort((a, b) => b.start - a.start)) {
  working = working.slice(0, r.start) + working.slice(r.end);
}

const finalSf = ts.createSourceFile(
  modalPath,
  working,
  ts.ScriptTarget.Latest,
  true,
  ts.ScriptKind.TSX
);
fs.writeFileSync(
  modalPath,
  ts.createPrinter({ newLine: ts.NewLineKind.LineFeed }).printFile(finalSf),
  'utf8'
);
console.log('Removed stray JSX null node(s):', removals.length);
"""


def run_cmd(cmd: list[str]) -> None:
  print("▶", " ".join(cmd))
  res = subprocess.run(cmd, cwd=BASE)
  if res.returncode != 0:
    raise SystemExit(f"دستور با خطای {res.returncode} متوقف شد: {' '.join(cmd)}")


def main() -> None:
  runner = BASE / "_remove_stocktake_null.cjs"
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
  print("✅ متن null اضافی زیر فیلدها حذف شد و همه بررسی‌ها گذشتند.")


if __name__ == "__main__":
  main()
