from pathlib import Path
import subprocess

BASE = Path.home() / "Bird-new"

NODE_INSPECTOR = r"""
const fs = require('fs');
const path = require('path');
const ts = require('typescript');

const repoRoot = process.argv[2];
const whsDir = path.resolve(repoRoot, 'src/mod/whs');
const srcDir = path.resolve(repoRoot, 'src');

function walkFiles(dir, exts) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkFiles(full, exts));
    } else if (entry.isFile()) {
      const lower = entry.name.toLowerCase();
      if (exts.some((ext) => lower.endsWith(ext))) {
        out.push(full);
      }
    }
  }
  return out;
}

const tsxFiles = walkFiles(whsDir, ['.tsx']);
const svgAndIconFiles = walkFiles(srcDir, ['.svg']).filter((f) => {
  const rel = path.relative(repoRoot, f).toLowerCase();
  return rel.includes('whs') || rel.includes('emoji') || rel.includes('alert') || rel.includes('icon');
});

console.log('=== SVG / ICON FILES RELATED TO WHS / EMOJI / ALERT ===');
if (svgAndIconFiles.length === 0) {
  console.log('(No matching .svg files found under src/)');
} else {
  for (const f of svgAndIconFiles) {
    console.log('SVG:', path.relative(repoRoot, f));
  }
}

console.log('\n=== AST SCAN OF src/mod/whs (*.tsx) FOR ALERTS & EMOJIS ===');
const emojiRegex = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;

for (const filePath of tsxFiles) {
  const content = fs.readFileSync(filePath, 'utf8');
  const sf = ts.createSourceFile(
    filePath,
    content,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX
  );

  const hits = [];

  function visit(node) {
    const raw = node.getText(sf);
    const hasAlertKeyword =
      raw.includes('هشدارهای فعال') ||
      raw.includes('هشدار') ||
      raw.toLowerCase().includes('alert');
    const hasEmojiOrSvg =
      emojiRegex.test(raw) ||
      (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) &&
        node.tagName.getText(sf).toLowerCase().includes('svg');

    if ((ts.isJsxElement(node) || ts.isJsxSelfClosingElement(node) || ts.isStringLiteral(node) || ts.isJsxText(node)) &&
        (hasAlertKeyword || hasEmojiOrSvg)) {
      const line = sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1;
      const kind = ts.SyntaxKind[node.kind];
      const snippet = raw.replace(/\s+/g, ' ').trim();
      if (snippet.length > 0 && snippet.length <= 220) {
        hits.push(`L${line} [${kind}]: ${snippet}`);
      }
    }

    ts.forEachChild(node, visit);
  }

  visit(sf);

  if (hits.length > 0) {
    console.log(`\nFILE: ${path.relative(repoRoot, filePath)}`);
    for (const h of hits.slice(0, 30)) {
      console.log('  ', h);
    }
    if (hits.length > 30) {
      console.log(`   ... (${hits.length - 30} more nodes)`);
    }
  }
}
"""


def main() -> None:
  runner = BASE / "_inspect_whs_emojis_ast.cjs"
  try:
    runner.write_text(NODE_INSPECTOR.strip() + "\n", encoding="utf-8")
    res = subprocess.run(["node", str(runner), str(BASE)], cwd=BASE)
    if res.returncode != 0:
      raise SystemExit(f"خطای اجرا: {res.returncode}")
  finally:
    if runner.exists():
      runner.unlink()


if __name__ == "__main__":
  main()
