from pathlib import Path
import subprocess

BASE = Path.home() / "Bird-new"

NODE_DUMPER = r"""
const fs = require('fs');
const path = require('path');
const ts = require('typescript');

const repoRoot = process.argv[2];
const outFile = path.resolve(repoRoot, 'stocktake_audit_report.txt');
const searchRoots = ['src/mod/whs', 'src/shr', 'src/cor', 'src/test'].map((d) =>
  path.resolve(repoRoot, d)
);

function walk(dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walk(full));
    } else if (entry.isFile() && /\.(ts|tsx)$/.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

const allFiles = searchRoots.flatMap(walk);
const stocktakeFiles = allFiles.filter((f) => {
  const rel = path.relative(repoRoot, f).toLowerCase();
  if (rel.includes('stocktake')) return true;
  const txt = fs.readFileSync(f, 'utf8').toLowerCase();
  return txt.includes('stocktake') || txt.includes('انبارگردانی');
});

const lines = [];
lines.push('=== STOCKTAKE RELATED FILES ===');
for (const f of stocktakeFiles) {
  lines.push(' - ' + path.relative(repoRoot, f));
}

for (const f of stocktakeFiles) {
  const rel = path.relative(repoRoot, f);
  const content = fs.readFileSync(f, 'utf8');
  const scriptKind = f.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
  const sf = ts.createSourceFile(f, content, ts.ScriptTarget.Latest, true, scriptKind);

  lines.push('\n============================================================');
  lines.push('FILE: ' + rel);
  lines.push('============================================================');

  // 1) Imports
  lines.push('\n[IMPORTS]');
  for (const st of sf.statements) {
    if (ts.isImportDeclaration(st)) {
      lines.push('  ' + st.getText(sf).replace(/\s+/g, ' ').trim());
    }
  }

  // 2) Top-level declarations (types, interfaces, functions, consts)
  lines.push('\n[TOP-LEVEL DECLARATIONS]');
  for (const st of sf.statements) {
    const isRelevant =
      ts.isInterfaceDeclaration(st) ||
      ts.isTypeAliasDeclaration(st) ||
      ts.isFunctionDeclaration(st) ||
      ts.isVariableStatement(st);
    if (!isRelevant) continue;

    const raw = st.getText(sf);
    if (
      raw.toLowerCase().includes('stocktake') ||
      raw.includes('انبارگردانی') ||
      raw.toLowerCase().includes('variance') ||
      raw.toLowerCase().includes('recount') ||
      f.toLowerCase().includes('stocktake')
    ) {
      const startLine = sf.getLineAndCharacterOfPosition(st.getStart(sf)).line + 1;
      const endLine = sf.getLineAndCharacterOfPosition(st.getEnd()).line + 1;
      lines.push(`\n--- Decl L${startLine}..L${endLine} ---`);
      lines.push(raw);
    }
  }

  // 3) JSX elements & styles for UI/UX audit
  if (f.endsWith('.tsx')) {
    lines.push('\n[JSX LAYOUT & PROPS]');
    function walkJsx(node) {
      if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
        const line = sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1;
        const tag = node.tagName.getText(sf);
        const props = node.attributes.properties.map((p) => {
          if (ts.isJsxAttribute(p)) {
            const name = p.name.getText(sf);
            const val = p.initializer ? p.initializer.getText(sf).replace(/\s+/g, ' ').trim() : 'true';
            return `${name}=${val}`;
          }
          return p.getText(sf).replace(/\s+/g, ' ').trim();
        });
        lines.push(`  L${line} <${tag}> :: ${props.join(' | ')}`);
      }
      ts.forEachChild(node, walkJsx);
    }
    walkJsx(sf);
  }
}

const report = lines.join('\n');
fs.writeFileSync(outFile, report, 'utf8');
console.log('Saved report to:', outFile);
console.log('Total matching files:', stocktakeFiles.length);
"""


def main() -> None:
  runner = BASE / "_dump_stocktake_logic.cjs"
  report_path = BASE / "stocktake_audit_report.txt"
  try:
    runner.write_text(NODE_DUMPER.strip() + "\n", encoding="utf-8")
    res = subprocess.run(["node", str(runner), str(BASE)], cwd=BASE)
    if res.returncode != 0:
      raise SystemExit(f"خطای اجرا: {res.returncode}")
  finally:
    if runner.exists():
      runner.unlink()

  if report_path.exists():
    text = report_path.read_text(encoding="utf-8")
    print(text[:6000])
    if len(text) > 6000:
      print(f"\n... (گزارش کامل در {report_path} ذخیره شد؛ کل طول: {len(text)} کاراکتر)")


if __name__ == "__main__":
  main()
