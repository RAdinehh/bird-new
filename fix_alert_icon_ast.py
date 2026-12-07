from pathlib import Path
import subprocess

BASE = Path.home() / "Bird-new"

NODE_SCRIPT = r"""
const fs = require('fs');
const path = require('path');
const ts = require('typescript');

const repoRoot = process.argv[2];
const whsDir = path.resolve(repoRoot, 'src/mod/whs');

function walk(dir) {
  const res = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) res.push(...walk(p));
    else if (entry.isFile() && p.endsWith('.tsx') && !p.endsWith('.test.tsx')) res.push(p);
  }
  return res;
}

const files = walk(whsDir);
const candidates = files.filter((f) => {
  const txt = fs.readFileSync(f, 'utf8');
  return txt.includes('هشدار') || txt.toLowerCase().includes('alert') || txt.toLowerCase().includes('warning');
});

console.log('Candidate files:', candidates.map((f) => path.relative(repoRoot, f)));

function makeAlertBadge() {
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

let modifiedFiles = 0;

for (const filePath of candidates) {
  const original = fs.readFileSync(filePath, 'utf8');
  const sf = ts.createSourceFile(filePath, original, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);

  let changed = false;

  const transformer = (context) => {
    const visit = (node) => {
      if (ts.isJsxElement(node)) {
        const fullText = node.getText(sf);
        const matchesAlertCard =
          fullText.includes('هشدارهای فعال') ||
          (fullText.includes('هشدار') && (fullText.includes('۲۰') || fullText.toLowerCase().includes('alert')));

        if (matchesAlertCard) {
          const nextChildren = node.children.map((child) => {
            if (ts.isJsxElement(child) || ts.isJsxSelfClosingElement(child)) {
              const childText = child.getText(sf);
              const hasLabel =
                childText.includes('هشدار') ||
                childText.includes('۲۰') ||
                /\d+/.test(childText.trim()) && childText.trim().length <= 4;
              if (!hasLabel && childText.length <= 120) {
                changed = true;
                return makeAlertBadge();
              }
            }
            return ts.visitEachChild(child, visit, context);
          });

          return ts.factory.updateJsxElement(node, node.openingElement, nextChildren, node.closingElement);
        }
      }
      return ts.visitEachChild(node, visit, context);
    };

    return (root) => ts.visitNode(root, visit);
  };

  const result = ts.transform(sf, [transformer]);
  const output = ts.createPrinter({ newLine: ts.NewLineKind.LineFeed }).printFile(result.transformed[0]);
  result.dispose();

  if (changed && output !== original) {
    fs.writeFileSync(filePath, output, 'utf8');
    modifiedFiles++;
    console.log('Updated:', path.relative(repoRoot, filePath));
  }
}

console.log('Modified files count:', modifiedFiles);
"""


def run_cmd(cmd: list[str]) -> None:
  print("▶", " ".join(cmd))
  res = subprocess.run(cmd, cwd=BASE)
  if res.returncode != 0:
    raise SystemExit(f"دستور با خطای {res.returncode} متوقف شد: {' '.join(cmd)}")


def main() -> None:
  runner = BASE / "_fix_alert_icon.cjs"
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


if __name__ == "__main__":
  main()
