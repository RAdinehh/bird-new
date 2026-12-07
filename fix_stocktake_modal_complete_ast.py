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

function createStyleObj(entries) {
  return ts.factory.createJsxExpression(
    undefined,
    ts.factory.createObjectLiteralExpression(
      entries.map(([k, v]) =>
        ts.factory.createPropertyAssignment(
          /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(k)
            ? ts.factory.createIdentifier(k)
            : ts.factory.createStringLiteral(k),
          v
        )
      ),
      true
    )
  );
}

function upsertAttr(openingEl, attrName, initializer) {
  const props = openingEl.attributes.properties;
  let found = false;
  const next = props.map((p) => {
    if (ts.isJsxAttribute(p) && p.name.getText(sf) === attrName) {
      found = true;
      return ts.factory.updateJsxAttribute(p, p.name, initializer);
    }
    return p;
  });
  if (!found) {
    next.push(
      ts.factory.createJsxAttribute(ts.factory.createIdentifier(attrName), initializer)
    );
  }
  return ts.factory.updateJsxAttributes(openingEl.attributes, next);
}

let changes = 0;

const transformer = (context) => {
  const visit = (node) => {
    if (ts.isJsxElement(node)) {
      const line = sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1;
      const tag = node.openingElement.tagName.getText(sf);
      const text = node.getText(sf);

      // کانتینر اصلی بدنه مودال
      if (tag === 'div' && text.includes('شمارش کور') && text.includes('واحد:')) {
        changes++;
        const styleAttr = createStyleObj([
          ['display', ts.factory.createStringLiteral('flex')],
          ['flexDirection', ts.factory.createStringLiteral('column')],
          ['gap', ts.factory.createNumericLiteral(8)],
        ]);
        const updatedOpen = ts.factory.updateJsxOpeningElement(
          node.openingElement,
          node.openingElement.tagName,
          node.openingElement.typeArguments,
          upsertAttr(node.openingElement, 'style', styleAttr)
        );
        return ts.factory.updateJsxElement(
          node,
          updatedOpen,
          node.children.map((c) => ts.visitEachChild(c, visit, context)),
          node.closingElement
        );
      }

      // خط خلاصه آمار و اختلاف مالی
      if (tag === 'span' && text.includes('شمارش‌شده') && text.includes('اختلاف مالی')) {
        changes++;
        const styleAttr = createStyleObj([
          ['display', ts.factory.createStringLiteral('flex')],
          ['alignItems', ts.factory.createStringLiteral('center')],
          ['justifyContent', ts.factory.createStringLiteral('space-between')],
          ['flexWrap', ts.factory.createStringLiteral('wrap')],
          ['gap', ts.factory.createNumericLiteral(6)],
          ['fontSize', ts.factory.createStringLiteral('var(--fs-xs)')],
          ['color', ts.factory.createStringLiteral('var(--muted)')],
          ['fontVariantNumeric', ts.factory.createStringLiteral('tabular-nums')],
        ]);
        const updatedOpen = ts.factory.updateJsxOpeningElement(
          node.openingElement,
          node.openingElement.tagName,
          node.openingElement.typeArguments,
          upsertAttr(node.openingElement, 'style', styleAttr)
        );
        return ts.factory.updateJsxElement(
          node,
          updatedOpen,
          node.children.map((c) => ts.visitEachChild(c, visit, context)),
          node.closingElement
        );
      }

      // لیست اقلام
      if (tag === 'div' && line > 112 && line < 125 && text.length > 500) {
        changes++;
        const styleAttr = createStyleObj([
          ['display', ts.factory.createStringLiteral('flex')],
          ['flexDirection', ts.factory.createStringLiteral('column')],
          ['gap', ts.factory.createNumericLiteral(8)],
          ['maxHeight', ts.factory.createStringLiteral('58vh')],
          ['overflowY', ts.factory.createStringLiteral('auto')],
          ['paddingInlineEnd', ts.factory.createNumericLiteral(2)],
        ]);
        const updatedOpen = ts.factory.updateJsxOpeningElement(
          node.openingElement,
          node.openingElement.tagName,
          node.openingElement.typeArguments,
          upsertAttr(node.openingElement, 'style', styleAttr)
        );
        return ts.factory.updateJsxElement(
          node,
          updatedOpen,
          node.children.map((c) => ts.visitEachChild(c, visit, context)),
          node.closingElement
        );
      }

      // ردیف افقی اطلاعات قلم + فیلد عدد
      if (tag === 'div' && text.includes('واحد:') && text.includes('NumField')) {
        changes++;
        const styleAttr = createStyleObj([
          ['display', ts.factory.createStringLiteral('flex')],
          ['alignItems', ts.factory.createStringLiteral('center')],
          ['justifyContent', ts.factory.createStringLiteral('space-between')],
          ['gap', ts.factory.createNumericLiteral(10)],
          ['flexWrap', ts.factory.createStringLiteral('wrap')],
        ]);
        const updatedOpen = ts.factory.updateJsxOpeningElement(
          node.openingElement,
          node.openingElement.tagName,
          node.openingElement.typeArguments,
          upsertAttr(node.openingElement, 'style', styleAttr)
        );
        return ts.factory.updateJsxElement(
          node,
          updatedOpen,
          node.children.map((c) => ts.visitEachChild(c, visit, context)),
          node.closingElement
        );
      }

      // ظرف NumField با عرض مناسب برای جلوگیری از بریدگی متن
      if (tag === 'div' && text.includes('NumField') && text.length < 360) {
        changes++;
        const styleAttr = createStyleObj([
          ['width', ts.factory.createNumericLiteral(148)],
          ['flexShrink', ts.factory.createNumericLiteral(0)],
        ]);
        const updatedOpen = ts.factory.updateJsxOpeningElement(
          node.openingElement,
          node.openingElement.tagName,
          node.openingElement.typeArguments,
          upsertAttr(node.openingElement, 'style', styleAttr)
        );
        return ts.factory.updateJsxElement(
          node,
          updatedOpen,
          node.children.map((c) => ts.visitEachChild(c, visit, context)),
          node.closingElement
        );
      }

      // ردیف چیپ‌های دلیل پیشنهادی
      if (tag === 'div' && text.includes('rKey') && text.length < 600) {
        changes++;
        const styleAttr = createStyleObj([
          ['display', ts.factory.createStringLiteral('flex')],
          ['alignItems', ts.factory.createStringLiteral('center')],
          ['gap', ts.factory.createNumericLiteral(6)],
          ['flexWrap', ts.factory.createStringLiteral('wrap')],
        ]);
        const updatedOpen = ts.factory.updateJsxOpeningElement(
          node.openingElement,
          node.openingElement.tagName,
          node.openingElement.typeArguments,
          upsertAttr(node.openingElement, 'style', styleAttr)
        );
        return ts.factory.updateJsxElement(
          node,
          updatedOpen,
          node.children.map((c) => ts.visitEachChild(c, visit, context)),
          node.closingElement
        );
      }
    }

    // اصلاح دکمه دلیل انتخاب‌شده تا با دکمه اصلی ذخیره هم‌رنگ نشود
    if (ts.isJsxSelfClosingElement(node) || ts.isJsxOpeningElement(node)) {
      const tagName = node.tagName.getText(sf);
      const raw = node.getText(sf);
      if (tagName === 'Btn' && raw.includes('activeReason === rKey')) {
        changes++;
        const nextProps = node.attributes.properties.map((pr) => {
          if (ts.isJsxAttribute(pr) && pr.name.getText(sf) === 'variant') {
            return ts.factory.updateJsxAttribute(
              pr,
              pr.name,
              ts.factory.createStringLiteral('ghost')
            );
          }
          return pr;
        });
        const hasStyle = nextProps.some(
          (pr) => ts.isJsxAttribute(pr) && pr.name.getText(sf) === 'style'
        );
        if (!hasStyle) {
          const activeStyle = ts.factory.createJsxExpression(
            undefined,
            ts.factory.createConditionalExpression(
              ts.factory.createBinaryExpression(
                ts.factory.createIdentifier('activeReason'),
                ts.factory.createToken(ts.SyntaxKind.EqualsEqualsEqualsToken),
                ts.factory.createIdentifier('rKey')
              ),
              ts.factory.createToken(ts.SyntaxKind.QuestionToken),
              ts.factory.createObjectLiteralExpression([
                ts.factory.createPropertyAssignment(
                  ts.factory.createIdentifier('borderColor'),
                  ts.factory.createStringLiteral('var(--accent)')
                ),
                ts.factory.createPropertyAssignment(
                  ts.factory.createIdentifier('background'),
                  ts.factory.createStringLiteral('var(--input-bg)')
                ),
                ts.factory.createPropertyAssignment(
                  ts.factory.createIdentifier('fontWeight'),
                  ts.factory.createNumericLiteral(700)
                ),
              ]),
              ts.factory.createToken(ts.SyntaxKind.ColonToken),
              ts.factory.createObjectLiteralExpression([])
            )
          );
          nextProps.push(
            ts.factory.createJsxAttribute(
              ts.factory.createIdentifier('style'),
              activeStyle
            )
          );
        }
        const updatedAttrs = ts.factory.updateJsxAttributes(node.attributes, nextProps);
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

if (changes > 0 && printed !== original) {
  fs.writeFileSync(targetPath, printed, 'utf8');
  console.log('Updated StocktakeModal.tsx cleanly via AST. Changes:', changes);
} else {
  console.log('No AST changes applied. Changes:', changes);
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
  runner = BASE / "_fix_stocktake_modal_complete.cjs"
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
  print("✅ خطای AST رفع شد و اصلاحات StocktakeModal.tsx با موفقیت اجرا و تایید شدند.")


if __name__ == "__main__":
  main()
