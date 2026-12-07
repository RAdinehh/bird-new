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

let working = fs.readFileSync(modalPath, 'utf8');

// 1) اطمینان از پر شدن anomalousNames در summary با AST
{
  const sf = ts.createSourceFile(modalPath, working, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  let ifAnomalousNode = null;

  function visit(n) {
    if (ts.isIfStatement(n)) {
      const cond = n.expression.getText(sf);
      if (cond.includes('isAnomalous') && n.thenStatement.getText(sf).includes('anomalousCount')) {
        ifAnomalousNode = n;
      }
    }
    ts.forEachChild(n, visit);
  }
  visit(sf);

  if (ifAnomalousNode && !ifAnomalousNode.getText(sf).includes('anomalousNames.push')) {
    const start = ifAnomalousNode.getStart(sf);
    const end = ifAnomalousNode.getEnd();
    const replacement = `if (v.isAnomalous) {
          anomalousCount++;
          anomalousNames.push(item.name);
        }`;
    working = working.slice(0, start) + replacement + working.slice(end);
  }

  if (!working.includes('const anomalousNames: string[] = [];')) {
    working = working.replace(
      'let anomalousCount = 0;',
      'let anomalousCount = 0;\n    const anomalousNames: string[] = [];'
    );
  }
  if (!working.includes('anomalousNames }') && !working.includes('anomalousNames,')) {
    working = working.replace(
      'return { counted, changed, totalDiffValue, anomalousCount };',
      'return { counted, changed, totalDiffValue, anomalousCount, anomalousNames };'
    );
  }
}

// 2) حذف قطعی JsxText حاوی 'null' زیر NumField و به‌روزرسانی ۳ حالت متن بنر با AST
{
  const sf = ts.createSourceFile(modalPath, working, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const edits = [];

  function visit(n) {
    // حذف متن خام null در JSX
    if (ts.isJsxText(n) && n.getText(sf).trim() === 'null') {
      edits.push({ start: n.getStart(sf), end: n.getEnd(), replacement: '' });
    }
    // حذف {null} احتمالی کنار NumField
    if (
      ts.isJsxExpression(n) &&
      n.expression &&
      n.expression.kind === ts.SyntaxKind.NullKeyword
    ) {
      let cur = n.parent;
      while (cur && !ts.isJsxElement(cur)) cur = cur.parent;
      if (cur && cur.getText(sf).includes('NumField')) {
        edits.push({ start: n.getStart(sf), end: n.getEnd(), replacement: '' });
      }
    }
    // به‌روزرسانی بلوک AlertBox
    if (
      ts.isJsxExpression(n) &&
      n.expression &&
      ts.isConditionalExpression(n.expression)
    ) {
      const txt = n.expression.getText(sf);
      if (txt.includes('anomalousCount > 0') && txt.includes('AlertBox')) {
        const nextAlertExpr = `{summary.anomalousCount > 0 ? (
          <AlertBox tone="warn" variant="dashed" size="sm">
            {summary.anomalousCount === 1 && summary.anomalousNames[0]
              ? \`مقدار «\${summary.anomalousNames[0]}» با موجودی متفاوت است. مقدار را بررسی کنید.\`
              : summary.anomalousCount === 2 && summary.anomalousNames.length >= 2
              ? \`مقدار «\${summary.anomalousNames[0]}» و «\${summary.anomalousNames[1]}» با موجودی متفاوت است. مقدار را بررسی کنید.\`
              : \`مقدار واردشده برای \${fmt.count(summary.anomalousCount)} قلم با موجودی متفاوت است. مقدار را بررسی کنید.\`}
          </AlertBox>
        ) : null}`;
        edits.push({ start: n.getStart(sf), end: n.getEnd(), replacement: nextAlertExpr });
      }
    }
    ts.forEachChild(n, visit);
  }

  visit(sf);
  edits.sort((a, b) => b.start - a.start);

  for (const e of edits) {
    working = working.slice(0, e.start) + e.replacement + working.slice(e.end);
  }
  console.log('Applied AST edits:', edits.length);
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
console.log('Fixed stray null text, anomalousNames tracking, and 3-state banner via AST.');
"""


def run_cmd(cmd: list[str]) -> None:
  print("▶", " ".join(cmd))
  res = subprocess.run(cmd, cwd=BASE)
  if res.returncode != 0:
    raise SystemExit(
        f"دستور با خطای {res.returncode} متوقف شد: {' '.join(cmd)}"
    )


def main() -> None:
  runner = BASE / "_fix_stocktake_null_text_3banners.cjs"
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
  print("✅ متن null کاملاً حذف شد و هر سه حالت بنر دقیقاً تنظیم شدند.")


if __name__ == "__main__":
  main()
