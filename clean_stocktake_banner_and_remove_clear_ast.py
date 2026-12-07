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

function findNode(root, pred) {
  let found = null;
  function visit(n) {
    if (found) return;
    if (pred(n)) {
      found = n;
      return;
    }
    ts.forEachChild(n, visit);
  }
  visit(root);
  return found;
}

let working = original;

// ۱) اصلاح بنر به متن کوتاه، دقیق و یک‌خطی
const alertExpr = findNode(sf, (n) => {
  if (!ts.isJsxExpression(n) || !n.expression || !ts.isConditionalExpression(n.expression)) {
    return false;
  }
  const txt = n.expression.getText(sf);
  return txt.includes('anomalousCount > 0') && txt.includes('AlertBox');
});

if (alertExpr) {
  const newAlertExpr = `{summary.anomalousCount > 0 ? (
          <AlertBox tone="warn" variant="dashed" size="sm">
            {summary.anomalousCount === 1 && summary.anomalousNames[0]
              ? \`عدد «\${summary.anomalousNames[0]}» با موجودی فرق دارد؛ بررسی کنید.\`
              : summary.anomalousNames.length > 0 && summary.anomalousNames.length <= 3
              ? \`عدد \${summary.anomalousNames.map((n) => \`«\${n}»\`).join(' و ')} با موجودی فرق دارد؛ بررسی کنید.\`
              : \`عدد \${fmt.count(summary.anomalousCount)} قلم با موجودی فرق دارد؛ بررسی کنید.\`}
          </AlertBox>
        ) : null}`;

  working =
    working.slice(0, alertExpr.getStart(sf)) +
    newAlertExpr +
    working.slice(alertExpr.getEnd());
}

// ۲) حذف دکمه «پاک کردن» زیر NumField و برگرداندن NumField به حالت تمیز
const sf2 = ts.createSourceFile(modalPath, working, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const clearBtnExpr = findNode(sf2, (n) => {
  if (!ts.isJsxExpression(n) || !n.expression || !ts.isConditionalExpression(n.expression)) {
    return false;
  }
  const txt = n.expression.getText(sf2);
  return txt.includes('پاک کردن') && txt.includes('setCounts');
});

if (clearBtnExpr) {
  working =
    working.slice(0, clearBtnExpr.getStart(sf2)) +
    'null' +
    working.slice(clearBtnExpr.getEnd());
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
console.log('Removed clear button and shortened banner to single line via AST.');
"""


def run_cmd(cmd: list[str]) -> None:
  print("▶", " ".join(cmd))
  res = subprocess.run(cmd, cwd=BASE)
  if res.returncode != 0:
    raise SystemExit(f"دستور با خطای {res.returncode} متوقف شد: {' '.join(cmd)}")


def main() -> None:
  runner = BASE / "_clean_stocktake_banner.cjs"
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
  print("✅ دکمه پاک کردن حذف شد و متن بنر کوتاه و یک‌خطی شد.")


if __name__ == "__main__":
  main()
