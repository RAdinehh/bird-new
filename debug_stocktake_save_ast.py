from pathlib import Path
import subprocess

BASE = Path.home() / "Bird-new"

NODE_SCRIPT = r"""
const fs = require('fs');
const path = require('path');
const ts = require('typescript');

const repoRoot = process.argv[2];

function inspectFile(relPath, keywords) {
  const full = path.resolve(repoRoot, relPath);
  if (!fs.existsSync(full)) return;
  const content = fs.readFileSync(full, 'utf8');
  const sf = ts.createSourceFile(full, content, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);

  function visit(node) {
    if (
      ts.isFunctionDeclaration(node) ||
      ts.isVariableStatement(node)
    ) {
      const txt = node.getText(sf);
      if (keywords.some((k) => txt.includes(k))) {
        const line = sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1;
        console.log(`\n=== ${relPath}:L${line} ===`);
        console.log(txt.slice(0, 1500));
        return;
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(sf);
}

inspectFile('src/mod/whs/components/StocktakeModal.tsx', ['handleSave', 'parseVal', 'adjustStockTo']);
inspectFile('src/mod/whs/store.ts', ['assertMovement']);
inspectFile('src/mod/whs/types.ts', ['assertMovement']);
inspectFile('src/mod/whs/validators.ts', ['assertMovement']);
"""

def main() -> None:
  runner = BASE / "_debug_stocktake_save.cjs"
  try:
    runner.write_text(NODE_SCRIPT.strip() + "\n", encoding="utf-8")
    subprocess.run(["node", str(runner), str(BASE)], cwd=BASE, check=True)
  finally:
    if runner.exists():
      runner.unlink()

if __name__ == "__main__":
  main()
