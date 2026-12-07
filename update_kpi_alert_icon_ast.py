from pathlib import Path
import subprocess

BASE = Path.home() / "Bird-new"

NODE_SCRIPT = r"""
const fs = require('fs');
const path = require('path');
const ts = require('typescript');

const repoRoot = process.argv[2];
const kpiBarPath = path.resolve(repoRoot, 'src/mod/whs/components/WarehouseKpiBar.tsx');

if (!fs.existsSync(kpiBarPath)) {
  console.error('WarehouseKpiBar.tsx not found');
  process.exit(1);
}

const original = fs.readFileSync(kpiBarPath, 'utf8');
const sf = ts.createSourceFile(
  kpiBarPath,
  original,
  ts.ScriptTarget.Latest,
  true,
  ts.ScriptKind.TSX
);

// جستجوی سایر نام‌های icon در همین فایل برای هم‌خوانی با سیستم آیکون پروژه
const existingIcons = [];
function collectIcons(node) {
  if (ts.isJsxAttribute(node) && node.name && node.name.getText(sf) === 'icon') {
    if (node.initializer && (ts.isStringLiteral(node.initializer) || ts.isNoSubstitutionTemplateLiteral(node.initializer))) {
      existingIcons.push(node.initializer.text);
    }
  }
  ts.forEachChild(node, collectIcons);
}
collectIcons(sf);
console.log('Existing icon props in WarehouseKpiBar.tsx:', existingIcons);

// انتخاب نام آیکون هشدار بدون دست‌زدن به بقیه
const nextIconName = 'warning';
let replaced = false;

const transformer = (context) => {
  const visit = (node) => {
    if (ts.isJsxSelfClosingElement(node) || ts.isJsxOpeningElement(node)) {
      const attrs = node.attributes.properties;
      const hasAlertLabel = attrs.some((attr) => {
        if (!ts.isJsxAttribute(attr) || !attr.name || attr.name.getText(sf) !== 'label') {
          return false;
        }
        return attr.initializer && attr.initializer.getText(sf).includes('هشدارهای فعال');
      });

      if (hasAlertLabel) {
        const nextAttrs = attrs.map((attr) => {
          if (ts.isJsxAttribute(attr) && attr.name && attr.name.getText(sf) === 'icon') {
            replaced = true;
            return ts.factory.updateJsxAttribute(
              attr,
              attr.name,
              ts.factory.createStringLiteral(nextIconName)
            );
          }
          return attr;
        });

        const updatedAttrs = ts.factory.updateJsxAttributes(node.attributes, nextAttrs);
        if (ts.isJsxSelfClosingElement(node)) {
          return ts.factory.updateJsxSelfClosingElement(
            node,
            node.tagName,
            node.typeArguments,
            updatedAttrs
          );
        }
        return ts.factory.updateJsxOpeningElement(
          node,
          node.tagName,
          node.typeArguments,
          updatedAttrs
        );
      }
    }
    return ts.visitEachChild(node, visit, context);
  };

  return (root) => ts.visitNode(root, visit);
};

const result = ts.transform(sf, [transformer]);
const printed = ts.createPrinter({ newLine: ts.NewLineKind.LineFeed }).printFile(result.transformed[0]);
result.dispose();

if (replaced && printed !== original) {
  fs.writeFileSync(kpiBarPath, printed, 'utf8');
  console.log('Updated icon prop on "هشدارهای فعال" from "stock_out" to:', nextIconName);
} else {
  console.log('No icon prop updated in WarehouseKpiBar.tsx');
}
"""


def run_cmd(cmd: list[str]) -> None:
  print("▶", " ".join(cmd))
  res = subprocess.run(cmd, cwd=BASE)
  if res.returncode != 0:
    raise SystemExit(
        f"دستور با خطای {res.returncode} متوقف شد: {' '.join(cmd)}"
    )


def main() -> None:
  runner = BASE / "_update_kpi_alert_icon.cjs"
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
  print("✅ آیکون KpiCard کارت هشدارهای فعال با AST تغییر کرد و بررسی‌ها گذشتند.")


if __name__ == "__main__":
  main()
