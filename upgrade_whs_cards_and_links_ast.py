from pathlib import Path
import subprocess

BASE = Path.home() / "Bird-new"

NODE_SCRIPT = r"""
const fs = require('fs');
const path = require('path');
const ts = require('typescript');

const repoRoot = process.argv[2];

function printAst(filePath, content) {
  const kind = filePath.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
  const sf = ts.createSourceFile(filePath, content, ts.ScriptTarget.Latest, true, kind);
  return ts.createPrinter({ newLine: ts.NewLineKind.LineFeed }).printFile(sf);
}

// ============================================================================
// 1) ItemCard.tsx — حذف بج «موجود»، اصلاح اولویت بج‌ها، حذف تکرار حالت بسته،
//    حذف لینک تکراری سالن در تجهیزات، افزودن لینک party در گردش‌ها و JSX تمیز
// ============================================================================
{
  const p = path.resolve(repoRoot, 'src/mod/whs/components/ItemCard.tsx');
  let txt = fs.readFileSync(p, 'utf8');

  // حذف createElement و افزودن useCtc
  txt = txt.replace(/import\s*\{\s*createElement\s*\}\s*from\s*["']react["'];?\n?/g, '');
  if (!txt.includes("from '../../ctc/store'")) {
    txt = txt.replace(
      "import { useTra } from '../../tra/store';",
      "import { useTra } from '../../tra/store';\nimport { useCtc } from '../../ctc/store';"
    );
  }

  // جایگزینی subtitle و badge و stats در ExpandableCard
  const oldHeaderProps = `subtitle={\`\${(CATEGORY_LABEL as any)[it.category]} • \${formatQty(it.currentStock, it.unit)}\`}                   isOpen={isOpen} onToggle={onToggle}                     badge={                                                   it.currentStock < 0 ? <Tag tone="red">منفی</Tag> :                                                              stock === 'critical' ? <Tag tone="red">تمام شد</Tag> :                                                          stock === 'low' ? <Tag tone="amber">کم</Tag> :          exp === 'expired' ? <Tag tone="red">منقضی</Tag> :                                                               exp === 'soon' ? <Tag tone="amber">نزدیک انقضا</Tag> :                                                          <Tag tone="green">موجود</Tag>                         }                                                       stats={<>                                                 <span>موجودی: <b style={{ color: 'var(--text)' }}>{formatQty(it.currentStock, it.unit)}</b></span>              {it.minStock > 0 ? <span>حد: <b style={{ color: 'var(--text)' }}>{fmt.num(it.minStock)}</b></span> : null}                                                              {it.lastPrice > 0 ? <span>ارزش: <b style={{ color: 'var(--text)' }}>{fmt.money(it.currentStock * getAvgPrice(it))}</b></span> : null}                                 </>}`;

  // استفاده از AST برای جایگزینی دقیقِ props در ExpandableCard
  const sf = ts.createSourceFile(p, txt, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const edits = [];

  function visit(node) {
    if (ts.isJsxOpeningElement(node) && node.tagName.getText(sf) === 'ExpandableCard') {
      for (const attr of node.attributes.properties) {
        if (!ts.isJsxAttribute(attr)) continue;
        const name = attr.name.getText(sf);

        if (name === 'subtitle') {
          const rep = `subtitle={[
      (CATEGORY_LABEL as any)[it.category],
      hall ? hall.name : null,
      it.storage === 'fridge' || it.storage === 'freezer' ? (STORAGE_LABEL as any)[it.storage] : null,
    ].filter(Boolean).join(' • ')}`;
          edits.push({ start: attr.getStart(sf), end: attr.getEnd(), replacement: rep });
        }

        if (name === 'badge') {
          const rep = `badge={(() => {
      const tags = [];
      if (exp === 'expired') tags.push(<Tag key="exp" tone="red">منقضی</Tag>);
      if (it.currentStock < 0) tags.push(<Tag key="neg" tone="red">منفی</Tag>);
      else if (stock === 'critical') tags.push(<Tag key="crit" tone="red">تمام شد</Tag>);
      if (exp === 'soon') tags.push(<Tag key="soon" tone="amber">نزدیک انقضا</Tag>);
      if (stock === 'low') tags.push(<Tag key="low" tone="amber">کم</Tag>);
      return tags.length > 0 ? <>{tags}</> : undefined;
    })()}`;
          edits.push({ start: attr.getStart(sf), end: attr.getEnd(), replacement: rep });
        }

        if (name === 'stats') {
          const rep = `stats={<>
      <span>موجودی: <b style={{ color: 'var(--text)' }}>{formatQty(it.currentStock, it.unit)}</b></span>
      {it.minStock > 0 ? <span>حد: <b style={{ color: 'var(--text)' }}>{fmt.num(it.minStock)}</b></span> : null}
      {(it.category === 'medicine' || it.category === 'vaccine') && days !== null ? (
        <span>انقضا: <b style={{ color: days < 0 ? 'var(--danger)' : days <= 30 ? 'var(--warn)' : 'var(--text)' }}>{days < 0 ? 'گذشته' : \`\${fmt.day(days)} روز\`}</b></span>
      ) : null}
      {it.currentStock > 0 && getAvgPrice(it) > 0 ? (
        <span>ارزش: <b style={{ color: 'var(--text)' }}>{fmt.money(it.currentStock * getAvgPrice(it))}</b></span>
      ) : getAvgPrice(it) > 0 ? (
        <span>فی: <b style={{ color: 'var(--text)' }}>{fmt.money(getAvgPrice(it))}</b></span>
      ) : null}
    </>}`;
          edits.push({ start: attr.getStart(sf), end: attr.getEnd(), replacement: rep });
        }
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(sf);

  edits.sort((a, b) => b.start - a.start);
  for (const e of edits) {
    txt = txt.slice(0, e.start) + e.replacement + txt.slice(e.end);
  }

  // حذف ردیف تکراری hall در بخش تجهیزات (در مشخصات قلم قبلاً نمایش داده شده)
  const equipIdx = txt.indexOf("it.category === 'equipment'");
  if (equipIdx !== -1) {
    const before = txt.slice(0, equipIdx);
    let after = txt.slice(equipIdx);
    after = after.replace(
      /\{hall \? <Row l=\{t\('hall'\)\}[^>]*\/> : null\}/,
      ''
    );
    txt = before + after;
  }

  // تبدیل createElement(EntityLink, ...) به JSX استاندارد
  txt = txt.replace(
    /createElement\(EntityLink,\s*\{\s*type:\s*["']party["'],\s*id:\s*sup\.id,\s*label:\s*sup\.name\s*\}\)/g,
    ''
  );
  txt = txt.replace(
    /createElement\(EntityLink,\s*\{\s*type:\s*["']hall["'],\s*id:\s*hall\.id,\s*label:\s*hall\.name\s*\}\)/g,
    ''
  );
  txt = txt.replace(
    /createElement\(EntityLink,\s*\{\s*type:\s*["']hall["'],\s*tab:\s*['"]equip['"],\s*id:\s*eq\.id,\s*label:\s*eq\.name\s*\}\)/g,
    ''
  );
  txt = txt.replace(
    /createElement\(EntityLink,\s*\{\s*type:\s*['"]invoice['"],\s*id:\s*inv\.id,\s*label:\s*formatInvoiceNumber\(inv\.number\)\s*\}\)/g,
    ''
  );
  txt = txt.replace(
    /createElement\(EntityLink,\s*\{\s*type:\s*['"]flock['"],\s*id:\s*flk\.id,\s*label:\s*flk\.name\s*\}\)/g,
    ''
  );

  // افزودن لینک party در ردیف آخرین گردش‌ها وقتی فاکتور نیست ولی partyId هست
  if (!txt.includes('const mvParty =')) {
    txt = txt.replace(
      "const flk = flkId ? useFlk.getState().flocks.find(x =>x.id === flkId) : undefined;",
      "const flk = flkId ? useFlk.getState().flocks.find(x => x.id === flkId) : undefined;\n            const mvParty = !inv && m.partyId ? useCtc.getState().contacts.find(x => x.id === m.partyId) : undefined;"
    );
    txt = txt.replace(
      "{flk ?  : null}",
      "{flk ?  : null}\n                        {mvParty ?  : null}"
    );
  }

  fs.writeFileSync(p, printAst(p, txt), 'utf8');
  console.log('Updated ItemCard.tsx via AST.');
}

// ============================================================================
// 2) MovesPage.tsx — لینک ثبت روزانه (log)، حذف تکرار قیمت/جمع در qty=1،
//    افزودن گله/طرف معامله در subtitle، یکدست‌سازی CardActions و JSX تمیز
// ============================================================================
{
  const p = path.resolve(repoRoot, 'src/mod/whs/MovesPage.tsx');
  let txt = fs.readFileSync(p, 'utf8');

  txt = txt.replace(/import\s*\{\s*createElement\s*\}\s*from\s*["']react["'];?\n?/g, '');
  txt = txt.replace(
    "import { Btn, Empty, PageContainer, Tag } from '../../shr/components/ui';;",
    "import { Btn, CardActions, Empty, PageContainer, Tag } from '../../shr/components/ui';"
  );
  txt = txt.replace(
    "import { Btn, Empty, PageContainer, Tag } from '../../shr/components/ui';",
    "import { Btn, CardActions, Empty, PageContainer, Tag } from '../../shr/components/ui';"
  );
  if (!txt.includes("from '../../shr/constants/cardActions'")) {
    txt = txt.replace(
      "import { UI_TOKENS } from '../../shr/ui/uiTokens';",
      "import { UI_TOKENS } from '../../shr/ui/uiTokens';\nimport { ACTION_PRESETS } from '../../shr/constants/cardActions';"
    );
  }

  // جایگزینی subtitle و stats در ExpandableCard
  const sf = ts.createSourceFile(p, txt, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const edits = [];

  function visit(node) {
    if (ts.isJsxOpeningElement(node) && node.tagName.getText(sf) === 'ExpandableCard') {
      for (const attr of node.attributes.properties) {
        if (!ts.isJsxAttribute(attr)) continue;
        const name = attr.name.getText(sf);

        if (name === 'subtitle') {
          const rep = `subtitle={[
            fmt.date(m.date),
            MOVEMENT_REASON[m.reason],
            moveFlock ? moveFlock.name : party ? party.name : null,
          ].filter(Boolean).join(' • ')}`;
          edits.push({ start: attr.getStart(sf), end: attr.getEnd(), replacement: rep });
        }

        if (name === 'stats') {
          const rep = `stats={<>
            <span>مقدار: <b style={{ color: 'var(--text)' }}>{item ? formatQty(m.quantity, item.unit) : fmt.num(m.quantity)}</b></span>
            {m.unitPrice > 0 && m.quantity !== 1 ? <span>قیمت: <b style={{ color: 'var(--text)' }}>{fmt.money(m.unitPrice, { withUnit: false })}</b></span> : null}
            {total > 0 ? <span>جمع: <b style={{ color: 'var(--text)' }}>{fmt.money(total)}</b></span> : null}
          </>}`;
          edits.push({ start: attr.getStart(sf), end: attr.getEnd(), replacement: rep });
        }
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(sf);

  edits.sort((a, b) => b.start - a.start);
  for (const e of edits) {
    txt = txt.slice(0, e.start) + e.replacement + txt.slice(e.end);
  }

  // تبدیل createElement(EntityLink, ...) به JSX استاندارد
  txt = txt.replace(
    /createElement\(EntityLink,\s*\{\s*type:\s*["']item["'],\s*id:\s*item\.id,\s*label:\s*item\.name\s*\}\)/g,
    ''
  );
  txt = txt.replace(
    /createElement\(EntityLink,\s*\{\s*type:\s*["']party["'],\s*id:\s*party\.id,\s*label:\s*party\.name\s*\}\)/g,
    ''
  );
  txt = txt.replace(
    /createElement\(EntityLink,\s*\{\s*type:\s*["']flock["'],\s*id:\s*moveFlock\.id,\s*label:\s*moveFlock\.name\s*\}\)/g,
    ''
  );
  txt = txt.replace(
    /createElement\(EntityLink,\s*\{\s*type:\s*["']invoice["'],\s*id:\s*moveInv\.id,\s*label:\s*moveInv\.number\s*\?\s*`فاکتور #\$\{moveInv\.number\}`\s*:\s*'مشاهده فاکتور'\s*\}\)/g,
    ''
  );

  // افزودن لینک ثبت روزانه (log) وقتی sourceModule === 'dlg'
  if (!txt.includes('type="log"')) {
    txt = txt.replace(
      "{moveInv ? <Row l=\"فاکتور مبدأ\" v={} /> : null}",
      "{moveInv ? <Row l=\"فاکتور مبدأ\" v={} /> : null}\n{m.sourceModule === 'dlg' && m.sourceId ? <Row l=\"ثبت روزانه\" v={} /> : null}"
    );
  }

  // جایگزینی دکمه‌های خام پایین کارت با CardActions استاندارد
  const sf2 = ts.createSourceFile(p, txt, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  let actionsDiv = null;
  function findActions(n) {
    if (actionsDiv) return;
    if (ts.isJsxElement(n) && n.openingElement.tagName.getText(sf2) === 'div') {
      const t = n.getText(sf2);
      if (t.includes('openEdit(m)') && t.includes('deleteMovement(idToDel)')) {
        actionsDiv = n;
        return;
      }
    }
    ts.forEachChild(n, findActions);
  }
  findActions(sf2);

  if (actionsDiv) {
    const rep = `<div style={{ display: 'flex', gap: 6, paddingTop: 4 }}>
      <CardActions actions={[
        { ...ACTION_PRESETS.EDIT, onClick: () => openEdit(m) },
        {
          ...ACTION_PRESETS.DELETE,
          onClick: async () => {
            const idToDel = m.id;
            const ok = await showConfirmAsync(t('action_confirm_delete'), 'این مورد حذف شود؟', { danger: true });
            if (!ok) return;
            const mvItem = movements.find((x) => x.id === idToDel);
            if (mvItem) {
              setUndoData({ item: mvItem });
              setTimeout(() => setUndoData((cur) => cur && !Array.isArray(cur.item) && cur.item.id === mvItem.id ? null : cur), 6000);
            }
            deleteMovement(idToDel);
            logAction('delete', 'whs', 'حذف از انبار');
            const itemName = mvItem ? (items.find((x) => x.id === mvItem.itemId)?.name || 'گردش') : 'گردش';
            toastMsg.deleted(itemName);
          },
        },
      ]} />
    </div>`;
    txt = txt.slice(0, actionsDiv.getStart(sf2)) + rep + txt.slice(actionsDiv.getEnd());
  }

  fs.writeFileSync(p, printAst(p, txt), 'utf8');
  console.log('Updated MovesPage.tsx via AST.');
}

// ============================================================================
// 3) helpers.tsx — افزودن EntityLink روی نام کالا در WarningGroup
// ============================================================================
{
  const p = path.resolve(repoRoot, 'src/mod/whs/helpers.tsx');
  let txt = fs.readFileSync(p, 'utf8');

  if (!txt.includes("EntityLink")) {
    txt = `import EntityLink from '../../shr/components/EntityLink';\n` + txt;
  }

  const sf = ts.createSourceFile(p, txt, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const edits = [];

  function visit(n) {
    if (ts.isFunctionDeclaration(n) && n.name && n.name.getText(sf) === 'WarningGroup') {
      function walkWg(child) {
        if (ts.isJsxExpression(child) && child.expression) {
          const exprTxt = child.expression.getText(sf).trim();
          if (exprTxt === 'it.name' || exprTxt === 'item.name') {
            const varName = exprTxt.split('.')[0];
            edits.push({
              start: child.getStart(sf),
              end: child.getEnd(),
              replacement: ``,
            });
          }
        }
        ts.forEachChild(child, walkWg);
      }
      walkWg(n);
    }
    ts.forEachChild(n, visit);
  }
  visit(sf);

  edits.sort((a, b) => b.start - a.start);
  for (const e of edits) {
    txt = txt.slice(0, e.start) + e.replacement + txt.slice(e.end);
  }

  fs.writeFileSync(p, printAst(p, txt), 'utf8');
  console.log('Updated helpers.tsx (WarningGroup EntityLink) via AST. Edits:', edits.length);
}
"""


def run_cmd(cmd: list[str]) -> None:
  print("▶", " ".join(cmd))
  res = subprocess.run(cmd, cwd=BASE)
  if res.returncode != 0:
    raise SystemExit(f"دستور با خطای {res.returncode} متوقف شد: {' '.join(cmd)}")


def main() -> None:
  runner = BASE / "_upgrade_whs_cards_links.cjs"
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
  print("✅ هر ۴ اصلاح روی بخش انبار اعمال شد و همه تست‌ها و گاردها گذشتند.")


if __name__ == "__main__":
  main()
