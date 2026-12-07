from pathlib import Path
import subprocess

BASE = Path.home() / "Bird-new"

NODE_SCRIPT = r"""
const fs = require('fs');
const path = require('path');
const ts = require('typescript');

const repoRoot = process.argv[2];
const storePath = path.resolve(repoRoot, 'src/mod/whs/store.ts');

if (!fs.existsSync(storePath)) {
  console.error('store.ts not found');
  process.exit(1);
}

const content = fs.readFileSync(storePath, 'utf8');
const sf = ts.createSourceFile(
  storePath,
  content,
  ts.ScriptTarget.Latest,
  true,
  ts.ScriptKind.TS
);

function printMatches(node) {
  const raw = node.getText(sf);
  if (
    raw.includes('adjustStockTo') ||
    raw.includes('stocktake') ||
    raw.includes('انبارگردانی')
  ) {
    if (
      ts.isFunctionDeclaration(node) ||
      ts.isMethodDeclaration(node) ||
      ts.isPropertyAssignment(node) ||
      ts.isVariableStatement(node)
    ) {
      const startLine = sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1;
      const endLine = sf.getLineAndCharacterOfPosition(node.getEnd()).line + 1;
      console.log(`\n=== L${startLine}..L${endLine} [${ts.SyntaxKind[node.kind]}] ===`);
      console.log(raw);
      return;
    }
  }
  ts.forEachChild(node, printMatches);
}

printMatches(sf);
"""


def main() -> None:
  runner = BASE / "_inspect_adjust_stock.cjs"
  try:
    runner.write_text(NODE_SCRIPT.strip() + "\n", encoding="utf-8")
    res = subprocess.run(["node", str(runner), str(BASE)], cwd=BASE)
    if res.returncode != 0:
      raise SystemExit(f"خطای اجرا: {res.returncode}")
  finally:
    if runner.exists():
      runner.unlink()


if __name__ == "__main__":
  main()
