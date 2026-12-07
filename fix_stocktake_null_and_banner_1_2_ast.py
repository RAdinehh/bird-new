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

const rangesToRemove = [];

function collectNullChildren(node) {
  if (ts.isJsxElement(node)) {
    for (const child of node.children) {
      if (
        ts.isJsxExpression(child) &&
        child.expression &&
        child.expression.kind === ts.SyntaxKind.NullKeyword
      ) {
        rangesToRemove.push({ start: child.getStart(sf), end: child.getEnd() });
      }
    }
  }
  ts.forEachChild(node, collectNullChildren);
}

collectNullChildren(sf);

const alertExpr = findNode(sf, (n) => {
  if (!ts.isJsxExpression(n) || !n.expression || !ts.isConditionalExpression(n.expression)) {
    return false;
  }
  const txt = n.expression.getText(sf);
  return txt.includes('anomalousCount > 0') && txt.includes('AlertBox');
});

const newAlertExpr = `{summary.anomalousCount > 0 ? (
          <AlertBox tone="warn" variant="dashed" size="sm">
            {summary.anomalousCount === 1 && summary.anomalousNames[0]
              ? \`مقدار «\${summary.anomalousNames[0]}» با موجودی متفاوت است؛ مقدار را بررسی کنید.\`
              : summary.anomalousCount === 2 && summary.anomalousNames.length >= 2
              ? \`مقدار «\${summary.anomalousNames[0]}» و «\${summary.anomalousNames[1]}» با موجودی متفاوت است؛ مقدار را بررسی کنید.\`
              : \`مقدار واردشده برای چند قلم با موجودی متفاوت است؛ مقدار را بررسی کنید.\`}
          </AlertBox>
        ) : null}`;

const edits = [...rangesToRemove];
if (alertExpr) {
  edits.push({
    start: alertExpr.getStart(sf),
    end: alertExpr.getEnd(),
    replacement: newAlertExpr,
  });
}

edits.sort((a, b) => b.start - a.start);

let working = original;
for (const e of edits) {
  const rep = Object.prototype.hasOwnProperty.call(e, 'replacement') ? e.replacement : '';
  working = working.slice(0, e.start) + rep + working.slice(e.end);
}

// پاک‌سازی احتمالی خط خالی یا رشته 'null' صریح داخل JSX کنار NumField
working = working.replace(/(\{null\})/g, '');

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
console.log('Removed null children:', rangesToRemove.length, 'Updated banner:', Boolean(alertExpr));
"""


def run_cmd(cmd: list[str]) -> None:
  print("▶", " ".join(cmd))
  res = subprocess.run(cmd, cwd=BASE)
  if res.returncode != 0:
    raise SystemExit(
        f"دستور با خطای {res.returncode} متوقف شد: {' '.join(cmd)}"
    )


def main() -> None:
  runner = BASE / "_fix_stocktake_null_banner_1_2.cjs"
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
  print("✅ گره‌های null حذف شدند و متن بنر برای ۱ قلم، ۲ قلم و بیشتر به‌روزرسانی شد.")


if __name__ == "__main__":
  main()
