from pathlib import Path
import subprocess

BASE = Path.home() / "Bird-new"

NODE_SCRIPT = r"""
const fs = require('fs');
const path = require('path');
const ts = require('typescript');

const repoRoot = process.argv[2];

function verifyTsxOrThrow(filePath, content) {
  const sf = ts.createSourceFile(filePath, content, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const diags = sf.parseDiagnostics || [];
  if (diags.length > 0) {
    const msgs = diags.map((d) => {
      const pos = sf.getLineAndCharacterOfPosition(d.start ?? 0);
      return `${path.basename(filePath)}:${pos.line + 1}:${pos.character + 1} — ${ts.flattenDiagnosticMessageText(d.messageText, ' ')}`;
    });
    throw new Error('Pre-write TSX parse failed:\n' + msgs.join('\n'));
  }
}

function applyEdits(src, edits) {
  const sorted = [...edits].sort((a, b) => b.start - a.start);
  let out = src;
  for (const e of sorted) {
    out = out.slice(0, e.start) + e.replacement + out.slice(e.end);
  }
  return out;
}

// ============================================================================
// 1) ItemCard.tsx — BadgeOverflow (max=2) + RowGrid (2-column)
// ============================================================================
{
  const p = path.resolve(repoRoot, 'src/mod/whs/components/ItemCard.tsx');
  let txt = fs.readFileSync(p, 'utf8');

  // افزودن importهای BadgeOverflow و RowGrid در صورت نبود
  if (!txt.includes("BadgeOverflow")) {
    txt = txt.replace(
      "import { Btn, Tag } from '../../../shr/components/ui';",
      "import { Btn, Tag } from '../../../shr/components/ui';\nimport { BadgeOverflow, type BadgeItem } from '../../../shr/components/ui/BadgeOverflow';\nimport { RowGrid } from '../../../shr/components/ui/Row';"
    );
  }

  // الف) به‌روزرسانی subtitle (حذف تکرار storage) و badge (استفاده از BadgeOverflow با max=2)
  {
    const sf = ts.createSourceFile(p, txt, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    const edits = [];

    function visit(n) {
      if (ts.isJsxOpeningElement(n) && n.tagName.getText(sf) === 'ExpandableCard') {
        for (const attr of n.attributes.properties) {
          if (!ts.isJsxAttribute(attr)) continue;
          const name = attr.name.getText(sf);

          if (name === 'subtitle') {
            edits.push({
              start: attr.getStart(sf),
              end: attr.getEnd(),
              replacement: `subtitle={[(CATEGORY_LABEL as any)[it.category], hall ? hall.name : null].filter(Boolean).join(' • ')}`,
            });
          }

          if (name === 'badge') {
            edits.push({
              start: attr.getStart(sf),
              end: attr.getEnd(),
              replacement: `badge={(() => {
      const allBadges: BadgeItem[] = [];
      if (exp === 'expired') allBadges.push({ key: 'exp', node: <Tag tone="red">منقضی</Tag> });
      if (it.currentStock < 0) allBadges.push({ key: 'stock', node: <Tag tone="red">منفی</Tag> });
      else if (stock === 'critical') allBadges.push({ key: 'stock', node: <Tag tone="red">تمام شد</Tag> });
      else if (stock === 'low') allBadges.push({ key: 'stock', node: <Tag tone="amber">کم</Tag> });
      else allBadges.push({ key: 'stock', node: <Tag tone="green">موجود</Tag> });
      if (exp === 'soon') allBadges.push({ key: 'soon', node: <Tag tone="amber">نزدیک انقضا</Tag> });
      if (it.storage === 'fridge' || it.storage === 'freezer') {
        allBadges.push({ key: 'storage', node: <Tag tone="blue">{(STORAGE_LABEL as any)[it.storage]}</Tag> });
      }
      if ((it.category === 'medicine' || it.category === 'vaccine') && (it.withdrawalDays ?? 0) > 0) {
        allBadges.push({ key: 'withdrawal', node: <Tag tone="amber">منع مصرف</Tag> });
      }
      if (it.category === 'equipment' && it.equipmentStatus && it.equipmentStatus !== 'active') {
        allBadges.push({
          key: 'equip-status',
          node: <Tag tone={it.equipmentStatus === 'scrapped' ? 'red' : 'amber'}>{EQUIP_STATUS[it.equipmentStatus] || it.equipmentStatus}</Tag>,
        });
      }
      if (it.archived) allBadges.push({ key: 'archived', node: <Tag tone="gray">{t('action_archive')}</Tag> });
      return <BadgeOverflow badges={allBadges} max={2} modalTitle={\`برچسب‌های «\${it.name}»\`} />;
    })()}`,
            });
          }
        }
      }
      ts.forEachChild(n, visit);
    }
    visit(sf);
    txt = applyEdits(txt, edits);
  }

  // ب) قراردادن ردیف‌های <Row> در هر ۳ بخش (مشخصات قلم، اطلاعات دارویی، اطلاعات تجهیزات) داخل <RowGrid>
  if (!txt.includes('<RowGrid>')) {
    const sf = ts.createSourceFile(p, txt, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    const edits = [];

    function wrapRowsInContainer(children) {
      const meaningful = children.filter((c) => !(ts.isJsxText(c) && !c.getText(sf).trim()));
      const idxSec = meaningful.findIndex(
        (c) => ts.isJsxElement(c) && c.openingElement.tagName.getText(sf) === 'SectionTitle'
      );
      if (idxSec === -1) return;

      const secText = meaningful[idxSec].getText(sf);

      if (secText.includes('مشخصات قلم')) {
        // همه فرزندان از بعد SectionTitle تا قبل از کادر ارزش موجودی
        const group = [];
        for (let i = idxSec + 1; i < meaningful.length; i++) {
          const tNode = meaningful[i].getText(sf);
          if (tNode.includes('ارزش موجودی') || tNode.includes("it.category === 'medicine'")) break;
          group.push(meaningful[i]);
        }
        if (group.length >= 2) {
          const start = group[0].getStart(sf);
          const end = group[group.length - 1].getEnd();
          edits.push({ start, end, replacement: `<RowGrid>\n${txt.slice(start, end)}\n</RowGrid>` });
        }
      } else if (secText.includes('اطلاعات دارویی')) {
        // جدا کردن باکس وضعیت انقضا (تمام‌عرض) و قرار دادن بقیه Rowها در RowGrid
        const rest = meaningful.slice(idxSec + 1);
        const expiryBox = rest.find((c) => c.getText(sf).includes('وضعیت انقضا'));
        const rowNodes = rest.filter((c) => c !== expiryBox);
        if (rowNodes.length >= 2) {
          const start = rest[0].getStart(sf);
          const end = rest[rest.length - 1].getEnd();
          const gridBody = rowNodes.map((c) => c.getText(sf)).join('\n');
          const afterBox = expiryBox ? `\n${expiryBox.getText(sf)}` : '';
          edits.push({ start, end, replacement: `<RowGrid>\n${gridBody}\n</RowGrid>${afterBox}` });
        }
      } else if (secText.includes('اطلاعات تجهیزات')) {
        const rest = meaningful.slice(idxSec + 1);
        if (rest.length >= 2) {
          const start = rest[0].getStart(sf);
          const end = rest[rest.length - 1].getEnd();
          edits.push({ start, end, replacement: `<RowGrid>\n${txt.slice(start, end)}\n</RowGrid>` });
        }
      }
    }

    function walk(n) {
      if (ts.isJsxElement(n) && n.openingElement.tagName.getText(sf) === 'ExpandableCard') {
        wrapRowsInContainer(n.children);
      }
      if (ts.isJsxFragment(n)) {
        wrapRowsInContainer(n.children);
      }
      ts.forEachChild(n, walk);
    }
    walk(sf);

    if (edits.length < 3) {
      throw new Error(`Expected 3 RowGrid sections in ItemCard.tsx, found ${edits.length}`);
    }
    txt = applyEdits(txt, edits);
  }

  verifyTsxOrThrow(p, txt);
  fs.writeFileSync(p, txt, 'utf8');
  console.log('✅ Updated ItemCard.tsx (BadgeOverflow max=2 + 3x RowGrid) and passed pre-write parse check.');
}

// ============================================================================
// 2) MovesPage.tsx — BadgeOverflow (max=2) + RowGrid (2-column)
// ============================================================================
{
  const p = path.resolve(repoRoot, 'src/mod/whs/MovesPage.tsx');
  let txt = fs.readFileSync(p, 'utf8');

  if (!txt.includes("BadgeOverflow")) {
    txt = txt.replace(
      "import { UI_TOKENS } from '../../shr/ui/uiTokens';",
      "import { UI_TOKENS } from '../../shr/ui/uiTokens';\nimport { BadgeOverflow, type BadgeItem } from '../../shr/components/ui/BadgeOverflow';\nimport { RowGrid } from '../../shr/components/ui/Row';"
    );
  }

  // الف) ارتقای badge به BadgeOverflow (جهت گردش + مبدأ شرطی)
  {
    const sf = ts.createSourceFile(p, txt, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    const edits = [];

    function visit(n) {
      if (ts.isJsxOpeningElement(n) && n.tagName.getText(sf) === 'ExpandableCard') {
        for (const attr of n.attributes.properties) {
          if (!ts.isJsxAttribute(attr)) continue;
          if (attr.name.getText(sf) === 'badge') {
            edits.push({
              start: attr.getStart(sf),
              end: attr.getEnd(),
              replacement: `badge={(() => {
            const moveBadges: BadgeItem[] = [
              { key: 'type', node: <Tag tone={meta.tone}>{meta.label}</Tag> },
            ];
            if (moveInv) {
              moveBadges.push({
                key: 'src-inv',
                node: <Tag tone="blue">{moveInv.number ? \`#\${fmt.code(moveInv.number)}\` : 'سند'}</Tag>,
              });
            } else if (m.sourceModule === 'dlg' && m.sourceId) {
              moveBadges.push({
                key: 'src-dlg',
                node: <Tag tone="purple">{t('action_daily_log')}</Tag>,
              });
            }
            return <BadgeOverflow badges={moveBadges} max={2} modalTitle={\`برچسب‌های «\${item?.name || 'گردش'}»\`} />;
          })()}`,
            });
          }
        }
      }
      ts.forEachChild(n, visit);
    }
    visit(sf);
    txt = applyEdits(txt, edits);
  }

  // ب) قراردادن ردیف‌های بخش «اطلاعات گردش» داخل <RowGrid>
  if (!txt.includes('<RowGrid>')) {
    const sf = ts.createSourceFile(p, txt, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    const edits = [];

    function walk(n) {
      if (ts.isJsxElement(n) && n.openingElement.tagName.getText(sf) === 'ExpandableCard') {
        const meaningful = n.children.filter((c) => !(ts.isJsxText(c) && !c.getText(sf).trim()));
        const idxSec = meaningful.findIndex(
          (c) => ts.isJsxElement(c) && c.openingElement.tagName.getText(sf) === 'SectionTitle' && c.getText(sf).includes('اطلاعات گردش')
        );
        if (idxSec !== -1) {
          const group = [];
          for (let i = idxSec + 1; i < meaningful.length; i++) {
            const tNode = meaningful[i].getText(sf);
            if (tNode.includes('m.unitPrice > 0') || tNode.includes('m.unitPrice >0') || tNode.includes('m.notes ?')) break;
            group.push(meaningful[i]);
          }
          if (group.length >= 2) {
            const start = group[0].getStart(sf);
            const end = group[group.length - 1].getEnd();
            edits.push({ start, end, replacement: `<RowGrid>\n${txt.slice(start, end)}\n</RowGrid>` });
          }
        }
      }
      ts.forEachChild(n, walk);
    }
    walk(sf);

    if (edits.length < 1) {
      throw new Error('Could not find اطلاعات گردش rows to wrap in RowGrid in MovesPage.tsx');
    }
    txt = applyEdits(txt, edits);
  }

  verifyTsxOrThrow(p, txt);
  fs.writeFileSync(p, txt, 'utf8');
  console.log('✅ Updated MovesPage.tsx (BadgeOverflow max=2 + RowGrid) and passed pre-write parse check.');
}
"""


def run_cmd(cmd: list[str]) -> None:
  print("▶", " ".join(cmd))
  res = subprocess.run(cmd, cwd=BASE)
  if res.returncode != 0:
    raise SystemExit(f"دستور با خطای {res.returncode} متوقف شد: {' '.join(cmd)}")


def main() -> None:
  runner = BASE / "_apply_whs_rowgrid_badgeoverflow.cjs"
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
      "src/test/whs-tsx-entitylink-guard.test.ts",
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
  print("✅ RowGrid دو‌ستونه و BadgeOverflow روی ItemCard و MovesPage اعمال شدند و همه تست‌ها و گاردها گذشتند.")


if __name__ == "__main__":
  main()
