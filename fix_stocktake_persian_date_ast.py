from pathlib import Path
import subprocess

BASE = Path.home() / "Bird-new"

NODE_SCRIPT = r"""
const fs = require('fs');
const path = require('path');
const ts = require('typescript');

const repoRoot = process.argv[2];
const storePath = path.resolve(repoRoot, 'src/mod/whs/store.ts');
const modalPath = path.resolve(repoRoot, 'src/mod/whs/components/StocktakeModal.tsx');

// 1) اصلاح تاریخ میلادی به شمسی در adjustStockTo داخل store.ts
let storeTxt = fs.readFileSync(storePath, 'utf8');
const oldDateLine = "const today = opts?.date || new Date().toISOString().slice(0, 10);";
const newDateLine = `const today = opts?.date || (() => {
            const parts = new Intl.DateTimeFormat('en-US-u-ca-persian', {
              year: 'numeric',
              month: '2-digit',
              day: '2-digit',
            }).formatToParts(new Date());
            const y = parts.find((p) => p.type === 'year')?.value || '1405';
            const m = parts.find((p) => p.type === 'month')?.value || '01';
            const d = parts.find((p) => p.type === 'day')?.value || '01';
            return \`\${y}/\${m}/\${d}\`;
          })();`;

if (storeTxt.includes(oldDateLine)) {
  storeTxt = storeTxt.replace(oldDateLine, newDateLine);
  const sfStore = ts.createSourceFile(storePath, storeTxt, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  fs.writeFileSync(
    storePath,
    ts.createPrinter({ newLine: ts.NewLineKind.LineFeed }).printFile(sfStore),
    'utf8'
  );
  console.log('Fixed adjustStockTo default date to Persian (Jalali) in store.ts');
} else {
  console.log('Warning: exact oldDateLine not found in store.ts');
}

// 2) ایمن‌سازی handleSave در StocktakeModal.tsx با try/catch
let modalTxt = fs.readFileSync(modalPath, 'utf8');
if (!modalTxt.includes('[StocktakeModal] save failed:')) {
  const sfModal = ts.createSourceFile(modalPath, modalTxt, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  let targetNode = null;

  function visit(n) {
    if (ts.isVariableStatement(n) && n.getText(sfModal).includes('const handleSave =')) {
      targetNode = n;
      return;
    }
    ts.forEachChild(n, visit);
  }
  visit(sfModal);

  if (targetNode) {
    const replacement = `const handleSave = () => {
    try {
      for (const { item } of prioritized) {
        const next = parseVal(counts[item.id] || '');
        if (next === null) continue;
        const v = analyzeStocktakeVariance(item, next, movements);
        if (v.diffQty !== 0) {
          const reasonKey = reasonOverrides[item.id] || v.suggestedReason;
          const note = \`انبارگردانی سریع — \${REASON_LABELS[reasonKey]}\`;
          adjustStockTo(item.id, next, { notes: note });
        }
      }
      onClose();
    } catch (err) {
      console.error('[StocktakeModal] save failed:', err);
    }
  };`;
    modalTxt =
      modalTxt.slice(0, targetNode.getStart(sfModal)) +
      replacement +
      modalTxt.slice(targetNode.getEnd());

    const finalSf = ts.createSourceFile(modalPath, modalTxt, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    fs.writeFileSync(
      modalPath,
      ts.createPrinter({ newLine: ts.NewLineKind.LineFeed }).printFile(finalSf),
      'utf8'
    );
    console.log('Hardened handleSave with try/catch in StocktakeModal.tsx');
  }
}
"""


def run_cmd(cmd: list[str]) -> None:
  print("▶", " ".join(cmd))
  res = subprocess.run(cmd, cwd=BASE)
  if res.returncode != 0:
    raise SystemExit(f"دستور با خطای {res.returncode} متوقف شد: {' '.join(cmd)}")


def main() -> None:
  runner = BASE / "_fix_stocktake_persian_date.cjs"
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
  print("✅ تاریخ پیش‌فرض adjustStockTo شمسی شد، handleSave ایمن شد و همه بررسی‌ها گذشتند.")


if __name__ == "__main__":
  main()
