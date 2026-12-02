import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

const ROOT = process.cwd();
const modName = process.argv[2];

if (!modName) {
  console.error('Usage: npm run xray -- <module-name> (e.g., flk, whs, inc)');
  process.exit(1);
}

const modDir = path.join(ROOT, 'src/mod', modName);
if (!fs.existsSync(modDir)) {
  console.error(`❌ Module not found: src/mod/${modName}`);
  process.exit(1);
}

function walkTs(dir: string, acc: string[] = []): string[] {
  if (!fs.existsSync(dir)) return acc;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) walkTs(full, acc);
    else if (/\.(ts|tsx)$/.test(e.name)) acc.push(full);
  }
  return acc;
}

const rel = (p: string) => path.relative(ROOT, p).replace(/\\/g, '/');
const files = walkTs(modDir).sort();

const groups = { pages: [] as string[], modals: [] as string[], storeAndTypes: [] as string[], components: [] as string[], other: [] as string[] };
const exportedTypes = new Set<string>();
const sharedUsed = new Set<string>();
const crossModImports = new Set<string>();
const rawSelectFiles: string[] = [];
const smartSelectFiles: string[] = [];
let totalLabels = 0;
let totalPlaceholders = 0;
let totalHints = 0;
let inlineStyleCount = 0;
let useFormatFiles = 0;
let uiTokensFiles = 0;

for (const abs of files) {
  const r = rel(abs);
  const name = path.basename(abs);
  const txt = fs.readFileSync(abs, 'utf8');
  const sf = ts.createSourceFile(abs, txt, ts.ScriptTarget.Latest, true);

  if (/Page.tsx$/i.test(name) || /Tab/i.test(name)) groups.pages.push(r);
  else if (/Modal|Sheet|Dialog/i.test(name)) groups.modals.push(r);
  else if (/store|types|constants|schema|contract/i.test(name)) groups.storeAndTypes.push(r);
  else if (r.includes('/components/')) groups.components.push(r);
  else groups.other.push(r);

  if (txt.includes('useFormat')) useFormatFiles++;
  if (txt.includes('UI_TOKENS')) uiTokensFiles++;

  let hasRawSelect = false;
  let hasSmartSelect = false;

  const visit = (node: ts.Node) => {
    // Imports
    if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
      const spec = node.moduleSpecifier.text;
      if (spec.startsWith('.')) {
        const resolved = path.posix.normalize(path.posix.join(path.posix.dirname(r), spec));
        if (resolved.startsWith('src/shr/components/')) {
          sharedUsed.add(resolved.replace('src/shr/components/', ''));
        } else if (resolved.startsWith('src/mod/')) {
          const targetMod = resolved.split('/')[2];
          if (targetMod && targetMod !== modName) crossModImports.add(`${targetMod} <- ${resolved}`);
        }
      }
    }

    // Exported types & interfaces
    if ((ts.isInterfaceDeclaration(node) || ts.isTypeAliasDeclaration(node)) &&
        node.modifiers?.some(m => m.kind === ts.SyntaxKind.ExportKeyword)) {
      exportedTypes.add(node.name.text);
    }

    // JSX analysis
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      const tag = node.tagName.getText(sf);
      if (tag === 'Select' || tag === 'select') hasRawSelect = true;
      if (tag === 'SmartSelect') hasSmartSelect = true;

      for (const attr of node.attributes.properties) {
        if (ts.isJsxAttribute(attr)) {
          const attrName = attr.name.getText(sf);
          if (attrName === 'label') totalLabels++;
          if (attrName === 'placeholder') totalPlaceholders++;
          if (attrName === 'hint') totalHints++;
          if (attrName === 'style') inlineStyleCount++;
        }
      }
    }

    ts.forEachChild(node, visit);
  };

  visit(sf);
  if (hasRawSelect) rawSelectFiles.push(r);
  if (hasSmartSelect) smartSelectFiles.push(r);
}

// Find tests referencing this module
const testFiles = walkTs(path.join(ROOT, 'src/test')).filter(tf => {
  const txt = fs.readFileSync(tf, 'utf8');
  return txt.includes(`/mod/${modName}/`) || txt.includes(`mod/${modName}`);
}).map(rel);

console.log(`==================================================`);
console.log(`  MODULE X-RAY: ${modName.toUpperCase()} (Total files: ${files.length})`);
console.log(`==================================================`);

console.log(`\n[1] Structure:`);
console.log(`  Pages/Tabs (${groups.pages.length}): ${groups.pages.map(f => path.basename(f)).join(', ') || '-'}`);
console.log(`  Modals/Sheets (${groups.modals.length}): ${groups.modals.map(f => path.basename(f)).join(', ') || '-'}`);
console.log(`  Store/Types (${groups.storeAndTypes.length}): ${groups.storeAndTypes.map(f => path.basename(f)).join(', ') || '-'}`);
console.log(`  Components (${groups.components.length}): ${groups.components.map(f => path.basename(f)).join(', ') || '-'}`);
console.log(`  Other (${groups.other.length}): ${groups.other.map(f => path.basename(f)).join(', ') || '-'}`);

console.log(`\n[2] Exported Data Models (${exportedTypes.size}):`);
console.log(`  ${[...exportedTypes].sort().join(', ') || '-'}`);

console.log(`\n[3] Shared Components Used (${sharedUsed.size}):`);
console.log(`  ${[...sharedUsed].sort().join(', ') || '-'}`);

console.log(`\n[4] Cross-Module Dependencies (${crossModImports.size}):`);
for (const c of [...crossModImports].sort()) console.log(`  -> ${c}`);
if (crossModImports.size === 0) console.log('  (none)');

console.log(`\n[5] UI & Form Audit:`);
console.log(`  SmartSelect files (${smartSelectFiles.length}): ${smartSelectFiles.map(f => path.basename(f)).join(', ') || '-'}`);
console.log(`  Raw <Select>/<select> files (${rawSelectFiles.length}): ${rawSelectFiles.map(f => path.basename(f)).join(', ') || '-'}`);
console.log(`  JSX Props -> labels: ${totalLabels} | placeholders: ${totalPlaceholders} | hints: ${totalHints}`);
console.log(`  Styling -> inline style= count: ${inlineStyleCount} | files using UI_TOKENS: ${uiTokensFiles} | files using useFormat: ${useFormatFiles}`);

console.log(`\n[6] Test Coverage in src/test/ (${testFiles.length} files):`);
for (const t of testFiles) console.log(`  - ${t}`);
if (testFiles.length === 0) console.log('  ⚠️ No dedicated tests found referencing this module');
