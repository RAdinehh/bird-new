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
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(p));
    else if (entry.isFile() && p.endsWith('.tsx') && !p.endsWith('.test.tsx')) out.push(p);
  }
  return out;
}

const files = walk(whsDir);
for (const f of files) {
  const txt = fs.readFileSync(f, 'utf8');
  if (
    txt.includes('هشدارهای فعال') ||
    txt.includes('ارزش کل انبار') ||
    txt.includes('اقلام فعال') ||
    txt.includes('انبارگردانی سریع')
  ) {
    console.log('Matched KPI/Header file:', path.relative(repoRoot, f));
  }
}

let updated = 0;
for (const f of files) {
  const original = fs.readFileSync(f, 'utf8');
  const sf = ts.createSourceFile(f, original, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  let changed = false;

  const transformer = (context) => {
    const visit = (node) => {
      if (ts.isJsxElement(node)) {
        const text = node.getText(sf);
        const isAlertCard =
          text.includes('هشدارهای فعال') ||
          text.includes('activeAlerts') ||
          text.includes('alertCount') ||
          text.includes('lowStockCount');

        if (isAlertCard && text.length < 400) {
          const nextChildren = node.children.map((child) => {
            if (ts.isJsxElement(child) || ts.isJsxSelfClosingElement(child)) {
              const cText = child.getText(sf).trim();
              const isTextOrNumber =
                cText.includes('هشدارهای فعال') ||
                cText.includes('هشدار') ||
                cText.includes('۲۰') ||
                /^\d+$/.test(cText);
              if (!isTextOrNumber && cText.length <= 80) {
                changed = true;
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

          return ts.factory.updateJsxElement(node, node.openingElement, nextChildren, node.closingElement);
        }
      }
      return ts.visitEachChild(node, visit, context);
    };
    return (root) => ts.visitNode(root, visit);
  };

  const res = ts.transform(sf, [transformer]);
  const out = ts.createPrinter({ newLine: ts.NewLineKind.LineFeed }).printFile(res.transformed[0]);
  res.dispose();

  if (changed && out !== original) {
    fs.writeFileSync(f, out, 'utf8');
    updated++;
    console.log('Updated:', path.relative(repoRoot, f));
  }
}
console.log('Updated files:', updated);
"""


def run_cmd(cmd: list[str]) -> None:
  print("▶", " ".join(cmd))
  res = subprocess.run(cmd, cwd=BASE)
  if res.returncode != 0:
    raise SystemExit(f"دستور با خطای {res.returncode} متوقف شد: {' '.join(cmd)}")


def main() -> None:
  runner = BASE / "_inspect_alert_kpi.cjs"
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
