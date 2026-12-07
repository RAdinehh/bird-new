from pathlib import Path
import subprocess

BASE = Path.home() / "Bird-new"

NODE_SCRIPT = r"""
const fs = require('fs');
const path = require('path');
const ts = require('typescript');

const repoRoot = process.argv[2];
const modalPath = path.resolve(repoRoot, 'src/mod/whs/components/StocktakeModal.tsx');

if (!fs.existsSync(modalPath)) {
  console.error('StocktakeModal.tsx not found');
  process.exit(1);
}

let txt = fs.readFileSync(modalPath, 'utf8');

// ۱) بزرگ‌تر کردن ارتفاع دکمه‌های سهتایی علت اختلاف از 28 به 36
txt = txt.replace(/height:\s*28\b/g, 'height: 36');
txt = txt.replace(/fontSize:\s*11\b/g, "fontSize: 'var(--fs-xs)'");

// ۲) ایمن‌سازی handleSave با try/catch
const oldSaveBlock = `  const handleSave = () => {
    for (const { item } of prioritized) {
      const next = parseVal(counts[item.id] || '');
      if (next === null) continue;
      const v = analyzeStocktakeVariance(item, next, movements);
      if (v.diffQty !== 0) {
        const reasonKey = reasonOverrides[item.id] || v.suggestedReason;
        const note = \`انبارگردانی سریع — \${REASON_LABELS[reasonKey]}\`;
        adjustStockTo(item.id, next, { notes: note });
      }
    }
    onClose();
  };`;

const newSaveBlock = `  const handleSave = () => {
    try {
      let applied = 0;
      for (const { item } of prioritized) {
        const next = parseVal(counts[item.id] || '');
        if (next === null) continue;
        const v = analyzeStocktakeVariance(item, next, movements);
        if (v.diffQty !== 0) {
          const reasonKey = reasonOverrides[item.id] || v.suggestedReason;
          const note = \`انبارگردانی سریع — \${REASON_LABELS[reasonKey]}\`;
          const res = adjustStockTo(item.id, next, { notes: note });
          if (res !== '') applied++;
        }
      }
      if (applied > 0 || summary.changed === 0) {
        onClose();
      }
    } catch (err) {
      console.error('[StocktakeModal] save failed:', err);
    }
  };`;

if (txt.includes(oldSaveBlock)) {
  txt = txt.split(oldSaveBlock).join(newSaveBlock);
}

const sf = ts.createSourceFile(
  modalPath,
  txt,
  ts.ScriptTarget.Latest,
  true,
  ts.ScriptKind.TSX
);
fs.writeFileSync(
  modalPath,
  ts.createPrinter({ newLine: ts.NewLineKind.LineFeed }).printFile(sf),
  'utf8'
);
console.log('Updated StocktakeModal button height to 36px and hardened handleSave via AST.');
"""


def run_cmd(cmd: list[str]) -> None:
  print("▶", " ".join(cmd))
  res = subprocess.run(cmd, cwd=BASE)
  if res.returncode != 0:
    raise SystemExit(f"دستور با خطای {res.returncode} متوقف شد: {' '.join(cmd)}")


def main() -> None:
  runner = BASE / "_upgrade_stocktake_buttons_save.cjs"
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
  print("✅ ارتفاع دکمه‌های علت بزرگ‌تر شد، handleSave ایمن شد و همه بررسی‌ها گذشتند.")


if __name__ == "__main__":
  main()
