import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

const ROOT = process.cwd();
const targetArg = process.argv[2];

if (!targetArg) {
  console.error('Usage: npm run impact -- <relative-path-in-src>');
  process.exit(1);
}

const targetAbs = path.resolve(ROOT, targetArg);
if (!fs.existsSync(targetAbs)) {
  console.error(`❌ File not found: ${targetArg}`);
  process.exit(1);
}

const targetRel = path.relative(ROOT, targetAbs).replace(/\\/g, '/');
const targetNoExt = targetRel.replace(/\.(ts|tsx)$/, '');

function walkTs(dir: string, acc: string[] = []): string[] {
  if (!fs.existsSync(dir)) return acc;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkTs(full, acc);
    else if (/\.(ts|tsx)$/.test(entry.name)) acc.push(full);
  }
  return acc;
}

function resolveImport(fromFile: string, spec: string): string | null {
  if (!spec.startsWith('.')) return null;
  const base = path.posix.normalize(path.posix.join(path.posix.dirname(fromFile), spec));
  const candidates = [base, base + '.ts', base + '.tsx', base + '/index.ts', base + '/index.tsx'];
  for (const c of candidates) {
    if (fs.existsSync(path.join(ROOT, c))) return c;
  }
  return base;
}

function getImports(absFile: string): Array<{ spec: string; resolved: string | null; clause: string }> {
  const txt = fs.readFileSync(absFile, 'utf8');
  const sf = ts.createSourceFile(absFile, txt, ts.ScriptTarget.Latest, true);
  const fromRel = path.relative(ROOT, absFile).replace(/\\/g, '/');
  const list: Array<{ spec: string; resolved: string | null; clause: string }> = [];

  sf.forEachChild((node) => {
    if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
      const spec = node.moduleSpecifier.text;
      const clause = node.importClause ? node.importClause.getText(sf) : '*';
      list.push({ spec, resolved: resolveImport(fromRel, spec), clause });
    } else if (ts.isExportDeclaration(node) && node.moduleSpecifier && ts.isStringLiteral(node.moduleSpecifier)) {
      const spec = node.moduleSpecifier.text;
      list.push({ spec, resolved: resolveImport(fromRel, spec), clause: 're-export' });
    }
  });
  return list;
}

const allSrc = walkTs(path.join(ROOT, 'src'));
const directDeps = getImports(targetAbs);
const consumers: Array<{ file: string; clause: string }> = [];

for (const f of allSrc) {
  const fRel = path.relative(ROOT, f).replace(/\\/g, '/');
  if (fRel === targetRel) continue;
  for (const imp of getImports(f)) {
    if (!imp.resolved) continue;
    const impNoExt = imp.resolved.replace(/\.(ts|tsx)$/, '');
    if (imp.resolved === targetRel || impNoExt === targetNoExt) {
      consumers.push({ file: fRel, clause: imp.clause });
    }
  }
}

console.log(`=== IMPACT ANALYSIS: ${targetRel} ===`);
console.log(`\n[1] Direct Dependencies (${directDeps.length}):`);
for (const d of directDeps) {
  console.log(`  -> ${d.resolved || d.spec} (${d.clause})`);
}
console.log(`\n[2] Blast Radius / Consumers across src/ (${consumers.length} files):`);
for (const c of consumers.sort((a, b) => a.file.localeCompare(b.file))) {
  console.log(`  <- ${c.file}  [${c.clause}]`);
}
