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

// 1) پیدا کردن بلوک AlertBox مربوط به anomalousCount و جایگزینی با متن دقیق تک‌قلمه / چندقلمه
const alertExpr = findNode(sf, (n) => {
  if (!ts.isJsxExpression(n) || !n.expression || !ts.isConditionalExpression(n.expression)) {
    return false;
  }
  const txt = n.expression.getText(sf);
  return txt.includes('anomalousCount > 0') && txt.includes('AlertBox');
});

let working = original;

if (alertExpr) {
  const newAlertExpr = `{summary.anomalousCount > 0 ? (
          <AlertBox tone="warn" variant="dashed" size="sm">
            {summary.anomalousCount === 1 && summary.anomalousNames[0]
              ? \`مقدار واردشده برای «\${summary.anomalousNames[0]}» با موجودی متفاوت است؛ عدد را بررسی کنید.\`
              : summary.anomalousNames.length > 0 && summary.anomalousNames.length <= 3
              ? \`مقدار واردشده برای \${summary.anomalousNames.map((n) => \`«\${n}»\`).join(' و ')} با موجودی متفاوت است؛ عددها را بررسی کنید.\`
              : \`مقدار واردشده برای \${fmt.count(summary.anomalousCount)} قلم با موجودی متفاوت است؛ عددها را بررسی کنید.\`}
          </AlertBox>
        ) : null}`;

  const start = alertExpr.getStart(sf);
  const end = alertExpr.getEnd();
  working = working.slice(0, start) + newAlertExpr + working.slice(end);
}

// 2) پیدا کردن NumField داخل visibleList.map و افزودن دکمه «پاک» در کنار فیلد وقتی مقدار دارد
const sf2 = ts.createSourceFile(modalPath, working, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const numFieldEl = findNode(sf2, (n) => {
  if (!ts.isJsxSelfClosingElement(n) && !ts.isJsxElement(n)) return false;
  const tagName = ts.isJsxSelfClosingElement(n) ? n.tagName.getText(sf2) : n.openingElement.tagName.getText(sf2);
  if (tagName !== 'NumField') return false;
  const txt = n.getText(sf2);
  return txt.includes('setCounts') && txt.includes('it.id');
});

if (numFieldEl) {
  const nfStart = numFieldEl.getStart(sf2);
  const nfEnd = numFieldEl.getEnd();
  const nfText = working.slice(nfStart, nfEnd);

  const wrappedField = `<div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4, width: 138, flexShrink: 0 }}>
                    ${nfText}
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
                          background: 'var(--input-bg)',
                          border: '1px solid var(--border)',
                          borderRadius: 'var(--r-sm)',
                          padding: '2px 8px',
                          fontSize: 11,
                          fontWeight: 600,
                          color: 'var(--muted)',
                          cursor: 'pointer',
                          fontFamily: 'inherit',
                        }}
                      >
                        پاک کردن
                      </button>
                    ) : null}
                  </div>`;

  // اگر والد مستقیم NumField یک div است که فقط همان NumField را دارد، کل آن div را جایگزین می‌کنیم
  let parentDiv = numFieldEl.parent;
  while (parentDiv && !ts.isJsxElement(parentDiv)) {
    parentDiv = parentDiv.parent;
  }

  if (
    parentDiv &&
    ts.isJsxElement(parentDiv) &&
    parentDiv.openingElement.tagName.getText(sf2) === 'div' &&
    parentDiv.children.filter((c) => !(ts.isJsxText(c) && !c.getText(sf2).trim())).length === 1
  ) {
    const pStart = parentDiv.getStart(sf2);
    const pEnd = parentDiv.getEnd();
    working = working.slice(0, pStart) + wrappedField + working.slice(pEnd);
  } else {
    working = working.slice(0, nfStart) + wrappedField + working.slice(nfEnd);
  }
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
console.log('Successfully updated banner text and per-field clear button via AST.');
"""


def run_cmd(cmd: list[str]) -> None:
  print("▶", " ".join(cmd))
  res = subprocess.run(cmd, cwd=BASE)
  if res.returncode != 0:
    raise SystemExit(f"دستور با خطای {res.returncode} متوقف شد: {' '.join(cmd)}")


def main() -> None:
  runner = BASE / "_fix_stocktake_banner_clear_btn.cjs"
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
  print("✅ بنر دقیق شد و دکمهٔ «پاک کردن» کنار فیلد قرار گرفت.")


if __name__ == "__main__":
  main()
