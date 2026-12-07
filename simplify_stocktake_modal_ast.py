from pathlib import Path
import subprocess

BASE = Path.home() / "Bird-new"

NODE_SIMPLIFIER = r"""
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

const fnDecl = sf.statements.find(
  (st) => ts.isFunctionDeclaration(st) && st.name && st.name.text === 'StocktakeModal'
);

if (!fnDecl || !fnDecl.body) {
  console.error('StocktakeModal function not found');
  process.exit(1);
}

const returnStmt = fnDecl.body.statements.find((st) => ts.isReturnStatement(st));
if (!returnStmt) {
  console.error('Return statement not found');
  process.exit(1);
}

const prefix = original.slice(0, returnStmt.getStart(sf));
const suffix = original.slice(returnStmt.getEnd());

const cleanReturn = `return (
    <Modal
      open={open}
      onClose={onClose}
      title="انبارگردانی هوشمند"
      footer={
        <BtnRow>
          <Btn
            variant="primary"
            onClick={handleSave}
            disabled={summary.changed === 0}
          >
            {t('action_save')}{' '}
            {summary.changed > 0 ? \`(\${fmt.count(summary.changed)})\` : ''}
          </Btn>
          <Btn onClick={onClose}>{t('action_cancel')}</Btn>
        </BtnRow>
      }
    >
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
          textAlign: 'start',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 6,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Btn
              size="sm"
              variant={blindMode ? 'primary' : 'ghost'}
              onClick={() => setBlindMode((b) => !b)}
            >
              شمارش کور: {blindMode ? t('status_active') : 'خاموش'}
            </Btn>
            <Btn
              size="sm"
              variant={highOnly ? 'primary' : 'ghost'}
              onClick={() => setHighOnly((h) => !h)}
            >
              فقط اولویت بالا
            </Btn>
          </div>

          {summary.counted > 0 ? (
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                flexWrap: 'wrap',
                fontSize: 'var(--fs-xs)',
                color: 'var(--muted)',
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              <span>شمارش: {fmt.count(summary.counted)}</span>
              <span>•</span>
              <span>اختلاف ارزش:</span>
              <b
                dir="ltr"
                style={{
                  unicodeBidi: 'isolate',
                  fontVariantNumeric: 'tabular-nums',
                  color:
                    summary.totalDiffValue < 0
                      ? 'var(--danger, #dc2626)'
                      : 'var(--accent)',
                }}
              >
                {fmt.money(summary.totalDiffValue)}
              </b>
            </div>
          ) : null}
        </div>

        {summary.anomalousCount > 0 ? (
          <AlertBox tone="warn">
            {fmt.count(summary.anomalousCount)} قلم اختلاف زیاد نسبت به موجودی فعلی
            دارد؛ عدد را کنترل کنید.
          </AlertBox>
        ) : null}

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 6,
            maxHeight: '58vh',
            overflowY: 'auto',
          }}
        >
          {visibleList.map(({ item: it, priority }) => {
            const raw = counts[it.id] ?? '';
            const parsed = parseVal(raw);
            const variance =
              parsed !== null ? analyzeStocktakeVariance(it, parsed, movements) : null;
            const activeReason = variance
              ? reasonOverrides[it.id] || variance.suggestedReason
              : null;

            return (
              <div
                key={it.id}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                  padding: '8px 10px',
                  background: 'var(--input-bg)',
                  borderRadius: 'var(--r-sm)',
                  border: variance?.isAnomalous
                    ? '1px solid var(--warn)'
                    : '1px solid var(--border)',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                  }}
                >
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        flexWrap: 'wrap',
                      }}
                    >
                      <span style={{ fontWeight: 700, fontSize: 'var(--fs-sm)' }}>
                        {it.name}
                      </span>
                      {priority.level === 'high' && priority.reasons[0] ? (
                        <Tag tone="amber">{PRIORITY_BADGE[priority.reasons[0]]}</Tag>
                      ) : null}
                      {variance?.isAnomalous ? (
                        <Tag tone="red">اختلاف زیاد</Tag>
                      ) : null}
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        flexWrap: 'wrap',
                        fontSize: 'var(--fs-xs)',
                        color: 'var(--muted)',
                        marginTop: 2,
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      <span>
                        {blindMode
                          ? \`واحد: \${UNIT_LABEL[it.unit]}\`
                          : \`موجودی: \${fmt.num(it.currentStock)} \${UNIT_LABEL[it.unit]}\`}
                      </span>
                      {variance && variance.diffQty !== 0 ? (
                        <span
                          dir="ltr"
                          style={{
                            unicodeBidi: 'isolate',
                            fontWeight: 700,
                            fontVariantNumeric: 'tabular-nums',
                            color:
                              variance.diffQty > 0
                                ? 'var(--accent)'
                                : 'var(--danger, #dc2626)',
                          }}
                        >
                          {variance.diffQty > 0
                            ? \`+\${fmt.num(variance.diffQty)}\`
                            : fmt.num(variance.diffQty)}{' '}
                          {UNIT_LABEL[it.unit]}
                        </span>
                      ) : null}
                    </div>
                  </div>

                  <div style={{ width: 138, flexShrink: 0 }}>
                    <NumField
                      placeholder={blindMode ? 'شمارش...' : fmt.num(it.currentStock)}
                      value={raw}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                        setCounts((prev) => ({ ...prev, [it.id]: e.target.value }))
                      }
                      unit={UNIT_LABEL[it.unit]}
                      min={0}
                    />
                  </div>
                </div>

                {variance && variance.diffQty !== 0 && activeReason ? (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 8,
                      paddingTop: 4,
                      borderTop: '1px dashed var(--border)',
                      fontSize: 'var(--fs-xs)',
                    }}
                  >
                    <span style={{ color: 'var(--muted)', flexShrink: 0 }}>
                      علت اختلاف:
                    </span>
                    <select
                      value={activeReason}
                      onChange={(e) => {
                        const val = e.target.value as StocktakeVarianceReason;
                        setReasonOverrides((prev) => ({ ...prev, [it.id]: val }));
                      }}
                      style={{
                        flex: 1,
                        maxWidth: 210,
                        padding: '4px 8px',
                        borderRadius: 'var(--r-sm)',
                        border: '1px solid var(--border)',
                        background: 'var(--bg, #fff)',
                        color: 'inherit',
                        fontSize: 'var(--fs-xs)',
                      }}
                    >
                      {EDITABLE_REASONS.map((rKey) => (
                        <option key={rKey} value={rKey}>
                          {REASON_LABELS[rKey]}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>
    </Modal>
  );`;

const merged = prefix + cleanReturn + suffix;
const sfCheck = ts.createSourceFile(
  targetPath,
  merged,
  ts.ScriptTarget.Latest,
  true,
  ts.ScriptKind.TSX
);
const printed = ts.createPrinter({ newLine: ts.NewLineKind.LineFeed }).printFile(sfCheck);
fs.writeFileSync(targetPath, printed, 'utf8');
console.log('Simplified StocktakeModal.tsx JSX cleanly via AST.');
"""


def run_cmd(cmd: list[str]) -> None:
  print("▶", " ".join(cmd))
  res = subprocess.run(cmd, cwd=BASE)
  if res.returncode != 0:
    raise SystemExit(
        f"دستور با خطای {res.returncode} متوقف شد: {' '.join(cmd)}"
    )


def main() -> None:
  runner = BASE / "_simplify_stocktake_modal.cjs"
  try:
    runner.write_text(NODE_SIMPLIFIER.strip() + "\n", encoding="utf-8")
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
  print("✅ بخش علت اختلاف جمع‌وجور شد و تست‌ها، tsc و verify:guards گذشتند.")


if __name__ == "__main__":
  main()
