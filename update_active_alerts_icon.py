from pathlib import Path
import subprocess

BASE = Path.home() / "Bird-new"

NODE_SCRIPT = r"""
const fs = require('fs');
const path = require('path');
const ts = require('typescript');

const repoRoot = process.argv[2];
const whsDir = path.resolve(repoRoot, 'src/mod/whs');

function collectTsxFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...collectTsxFiles(full));
    } else if (entry.isFile() && entry.name.endsWith('.tsx') && !entry.name.endsWith('.test.tsx')) {
      out.push(full);
    }
  }
  return out;
}

const files = collectTsxFiles(whsDir);
let updatedCount = 0;

for (const filePath of files) {
  const srcText = fs.readFileSync(filePath, 'utf8');
  if (!srcText.includes('هشدارهای فعال')) continue;

  const sf = ts.createSourceFile(
    filePath,
    srcText,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX
  );

  let changedInFile = false;

  const transformer = (context) => {
    const visit = (node) => {
      if (ts.isJsxElement(node)) {
        const rawText = node.getText(sf);
        if (rawText.includes('هشدارهای فعال')) {
          const newChildren = node.children.map((child) => {
            if (ts.isJsxElement(child) || ts.isJsxSelfClosingElement(child)) {
              const cText = child.getText(sf);
              if (cText.includes('هشدارهای فعال')) {
                return ts.visitEachChild(child, visit, context);
              }
              if (cText.length < 40) {
                changedInFile = true;
                return ts.factory.createJsxElement(
                  ts.factory.createJsxOpeningElement(
                    ts.factory.createIdentifier('span'),
                    undefined,
                    ts.factory.createJsxAttributes([
                      ts.factory.createJsxAttribute(
                        ts.factory.createIdentifier('data-whs-alert-icon'),
                        ts.factory.createStringLiteral('active')
                      ),
                    ])
                  ),
                  [ts.factory.createJsxText('!')],
                  ts.factory.createJsxClosingElement(ts.factory.createIdentifier('span'))
                );
              }
            }
            return ts.visitEachChild(child, visit, context);
          });

          return ts.factory.updateJsxElement(
            node,
            node.openingElement,
            newChildren,
            node.closingElement
          );
        }
      }
      return ts.visitEachChild(node, visit, context);
    };

    return (sourceFile) => ts.visitNode(sourceFile, visit);
  };

  if (srcText.includes('هشدارهای فعال')) {
    const result = ts.transform(sf, [transformer]);
    const printed = ts.createPrinter({ newLine: ts.NewLineKind.LineFeed }).printFile(result.transformed[0]);
    result.dispose();

    if (changedInFile && printed !== srcText) {
      fs.writeFileSync(filePath, printed, 'utf8');
      updatedCount++;
      console.log('Updated alert icon in:', path.relative(repoRoot, filePath));
    }
  }
}

console.log('Total updated files:', updatedCount);
"""


def run_cmd(cmd: list[str]) -> None:
  print("▶", " ".join(cmd))
  res = subprocess.run(cmd, cwd=BASE)
  if res.returncode != 0:
    raise SystemExit(f"دستور با خطای {res.returncode} متوقف شد: {' '.join(cmd)}")


def main() -> None:
  runner = BASE / "_update_alert_icon_ast.cjs"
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
  ])
  run_cmd(["npx", "tsc", "--noEmit"])
  run_cmd(["npm", "run", "verify:guards"])
  print("✅ آیکون کارت هشدارهای فعال با AST به‌روزرسانی و راستی‌آزمایی شد.")


if __name__ == "__main__":
  main()
