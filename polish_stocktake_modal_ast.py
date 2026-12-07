from pathlib import Path
import subprocess

BASE = Path.home() / "Bird-new"

NODE_SCRIPT = r"""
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

function setOrUpdateClassName(openingEl, nextClass) {
  const props = openingEl.attributes.properties;
  let found = false;
  const nextProps = props.map((p) => {
    if (ts.isJsxAttribute(p) && p.name.getText(sf) === 'className') {
      found = true;
      return ts.factory.updateJsxAttribute(
        p,
        p.name,
        ts.factory.createStringLiteral(nextClass)
      );
    }
    return p;
  });

  if (!found) {
    nextProps.push(
      ts.factory.createJsxAttribute(
        ts.factory.createIdentifier('className'),
        ts.factory.createStringLiteral(nextClass)
      )
    );
  }

  return ts.factory.updateJsxAttributes(openingEl.attributes, nextProps);
}

let updatedCount = 0;

const transformer = (context) => {
  const visit = (node) => {
    if (ts.isJsxElement(node)) {
      const line = sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1;
      const tagName = node.openingElement.tagName.getText(sf);

      let nextClass = null;
      if (tagName === 'div' && line >= 124 && line <= 130) {
        nextClass = 'flex flex-wrap items-center justify-between gap-2 mb-2';
      } else if (tagName === 'span' && line >= 141 && line <= 147) {
        nextClass = 'block text-xs text-slate-600 mb-2 leading-relaxed';
      } else if (tagName === 'div' && line >= 157 && line <= 162) {
        nextClass = 'space-y-2.5 max-h-[62vh] overflow-y-auto px-0.5';
      } else if (tagName === 'div' && line >= 165 && line <= 170) {
        nextClass = 'rounded-xl border border-slate-200 bg-white p-3 space-y-2.5 shadow-2xs';
      } else if (tagName === 'div' && line >= 179 && line <= 185) {
        nextClass = 'flex items-center justify-between gap-2';
      } else if (tagName === 'div' && line >= 203 && line <= 208) {
        nextClass = 'flex items-center justify-between gap-2 pt-1';
      } else if (tagName === 'div' && line >= 218 && line <= 224) {
        nextClass = 'flex flex-wrap items-center gap-1.5 pt-1';
      } else if (tagName === 'div' && line >= 224 && line <= 230) {
        nextClass = 'flex items-center justify-end gap-2 pt-1.5 border-t border-slate-100';
      }

      if (nextClass) {
        updatedCount++;
        const updatedOpening = ts.factory.updateJsxOpeningElement(
          node.openingElement,
          node.openingElement.tagName,
          node.openingElement.typeArguments,
          setOrUpdateClassName(node.openingElement, nextClass)
        );
        const visitedChildren = node.children.map((c) => ts.visitEachChild(c, visit, context));
        return ts.factory.updateJsxElement(node, updatedOpening, visitedChildren, node.closingElement);
      }
    }

    return ts.visitEachChild(node, visit, context);
  };

  return (root) => ts.visitNode(root, visit);
};

const result = ts.transform(sf, [transformer]);
const printed = ts.createPrinter({ newLine: ts.NewLineKind.LineFeed }).printFile(result.transformed[0]);
result.dispose();

if (updatedCount > 0 && printed !== original) {
  fs.writeFileSync(targetPath, printed, 'utf8');
  console.log('Updated JSX container classes in StocktakeModal.tsx. Count:', updatedCount);
} else {
  console.log('No JSX container updated. Count:', updatedCount);
}
"""


def run_cmd(cmd: list[str]) -> None:
  print("▶", " ".join(cmd))
  res = subprocess.run(cmd, cwd=BASE)
  if res.returncode != 0:
    raise SystemExit(f"دستور با خطای {res.returncode} متوقف شد: {' '.join(cmd)}")


def main() -> None:
  runner = BASE / "_polish_stocktake_modal.cjs"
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
  print("✅ چیدمان و فاصله‌های StocktakeModal.tsx با AST مرتب شدند.")


if __name__ == "__main__":
  main()
