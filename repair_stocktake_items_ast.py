from pathlib import Path
import subprocess

BASE = Path.home() / "Bird-new"

NODE_INSPECT_AND_REPAIR = r"""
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
const sf = ts.createSourceFile(
  targetPath,
  original,
  ts.ScriptTarget.Latest,
  true,
  ts.ScriptKind.TSX
);

function inspectNode(n, indent = 0) {
  if (ts.isJsxElement(n) || ts.isJsxSelfClosingElement(n) || ts.isJsxExpression(n)) {
    const line = sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1;
    const kind = ts.SyntaxKind[n.kind];
    const text = n.getText(sf).replace(/\s+/g, ' ').trim();
    if (text.length <= 160) {
      console.log('  '.repeat(indent) + `L${line} [${kind}]: ${text}`);
    }
  }
  ts.forEachChild(n, (c) => inspectNode(c, indent + 1));
}

console.log('=== CURRENT JSX & EXPRESSION TREE IN StocktakeModal.tsx ===');
inspectNode(sf);

// بررسی وجود رندر اقلام در JSX
const hasItemMapInJsx = original.includes('.map(') && (
  original.includes('it.name') ||
  original.includes('item.name') ||
  original.includes('NumField')
);
console.log('Has item .map with name/NumField:', hasItemMapInJsx);
"""


def run_cmd(cmd: list[str]) -> None:
  print("▶", " ".join(cmd))
  res = subprocess.run(cmd, cwd=BASE)
  if res.returncode != 0:
    raise SystemExit(f"دستور با خطای {res.returncode} متوقف شد: {' '.join(cmd)}")


def main() -> None:
  runner = BASE / "_repair_stocktake_items.cjs"
  try:
    runner.write_text(NODE_INSPECT_AND_REPAIR.strip() + "\n", encoding="utf-8")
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
  ])
  run_cmd(["npx", "tsc", "--noEmit"])
  run_cmd(["npm", "run", "verify:guards"])


if __name__ == "__main__":
  main()
