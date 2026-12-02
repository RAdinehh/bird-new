import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();

function walk(dir: string, acc: string[] = []): string[] {
  if (!fs.existsSync(dir)) return acc;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, acc);
    else acc.push(full);
  }
  return acc;
}

function rel(p: string): string {
  return path.relative(ROOT, p).replace(/\\/g, '/');
}

function lineCount(p: string): number {
  return fs.readFileSync(p, 'utf8').split(/\r?\n/).length;
}

const [, , cmd = 'modules', arg] = process.argv;

if (cmd === 'modules') {
  const modDir = path.join(ROOT, 'src/mod');
  const mods = fs.readdirSync(modDir, { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name).sort();
  console.log(`=== MODULES INVENTORY (Total: ${mods.length}) ===`);
  for (const m of mods) {
    const files = walk(path.join(modDir, m)).filter(f => /\.(ts|tsx)$/.test(f));
    const totalLines = files.reduce((s, f) => s + lineCount(f), 0);
    console.log(`- ${m.padEnd(8)} | files: ${String(files.length).padStart(3)} | lines: ${totalLines}`);
  }
} else if (cmd === 'shared') {
  const compDir = path.join(ROOT, 'src/shr/components');
  const files = walk(compDir).filter(f => /\.(ts|tsx)$/.test(f)).sort();
  console.log(`=== SHARED COMPONENTS INVENTORY (Total: ${files.length}) ===`);
  for (const f of files) {
    console.log(`- ${rel(f)} (${lineCount(f)} lines)`);
  }
} else if (cmd === 'icons') {
  const assetDir = path.join(ROOT, 'public/assets/emojis');
  const assets = walk(assetDir).filter(f => /\.(webp|svg|png)$/i.test(f));
  const appIconsPath = path.join(ROOT, 'src/shr/icons/AppIcons.tsx');
  const manifestPath = path.join(ROOT, 'src/shr/icons/iconManifest.ts');
  const appIconsTxt = fs.existsSync(appIconsPath) ? fs.readFileSync(appIconsPath, 'utf8') : '';
  const manifestTxt = fs.existsSync(manifestPath) ? fs.readFileSync(manifestPath, 'utf8') : '';
  const webpCount = assets.filter(f => f.endsWith('.webp')).length;
  const svgCount = assets.filter(f => f.endsWith('.svg')).length;
  console.log('=== ICONS FULL INVENTORY ===');
  console.log(`Disk assets total: ${assets.length} (webp: ${webpCount}, svg: ${svgCount})`);
  console.log(`AppIcons.tsx lines: ${appIconsTxt ? appIconsTxt.split(/\r?\n/).length : 0}`);
  console.log(`iconManifest.ts lines: ${manifestTxt ? manifestTxt.split(/\r?\n/).length : 0}`);
} else if (cmd === 'mod' && arg) {
  const target = path.join(ROOT, 'src/mod', arg);
  if (!fs.existsSync(target)) {
    console.error(`❌ Module not found: src/mod/${arg}`);
    process.exit(1);
  }
  const files = walk(target).filter(f => /\.(ts|tsx)$/.test(f)).sort();
  console.log(`=== MODULE "${arg}" FULL INVENTORY (Total files: ${files.length}) ===`);
  for (const f of files) {
    console.log(`- ${rel(f)} (${lineCount(f)} lines)`);
  }
} else {
  console.log('Usage: npm run inspect -- <modules | shared | icons | mod <name>>');
}
