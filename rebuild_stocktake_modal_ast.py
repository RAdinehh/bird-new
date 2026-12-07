from pathlib import Path
import subprocess

BASE = Path.home() / "Bird-new"

NODE_REBUILDER = r"""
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

// استخراج بدنه تابع StocktakeModal پیش از return
const fnDecl = sf.statements.find(
  (st) => ts.isFunctionDeclaration(st) && st.name && st.name.text === 'StocktakeModal'
);

if (!fnDecl || !fnDecl.body) {
  console.error('StocktakeModal function not found');
  process.exit(1);
}

const returnStmt = fnDecl.body.statements.find((st) => ts.isReturnStatement(st));
if (!returnStmt) {
  console.error('Return statement not found in StocktakeModal');
  process.exit(1);
}

const prefixCode = original.slice(0, returnStmt.getStart(sf));
const suffixCode = original.slice(returnStmt.getEnd());

const cleanReturnJsx = `return (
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
          gap: 10,
          textAlign: 'start',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 8,
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              flexWrap: 'wrap',
            }}
          >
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
            <span
              style={{
                fontSize: 'var(--fs-xs)',
                color: 'var(--muted)',
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              شمارش‌شده: {fmt.count(summary.counted)} | اختلاف مالی:{' '}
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
            </span>
          ) : null}
        </div>

        {summary.anomalousCount > 0 ? (
          <AlertBox tone="warn">
            {fmt.count(summary.anomalousCount)} قلم اختلاف غیرعادی دارد — لطفاً پیش
            از ثبت، عدد شمارش‌شده را دوباره چک کنید.
          </AlertBox>
        ) : null}

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
            maxHeight: '56vh',
            overflowY: 'auto',
            paddingInlineEnd: 2,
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
                  gap: 8,
                  padding: '10px 12px',
                  background: 'var(--input-bg)',
                  borderRadius: 'var(--r-md, var(--r-sm))',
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
                    gap: 10,
                    flexWrap: 'wrap',
                  }}
                >
                  <div style={{ minWidth: 0, flex: '1 1 180px' }}>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'flex-start',
                        gap: 6,
                        flexWrap: 'wrap',
                      }}
                    >
                      <span
                        style={{
                          fontWeight: 700,
                          fontSize: 'var(--fs-sm)',
                          textAlign: 'start',
                        }}
                      >
                        {it.name}
                      </span>
                      {priority.level === 'high' && priority.reasons[0] ? (
                        <Tag tone="amber">{PRIORITY_BADGE[priority.reasons[0]]}</Tag>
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
                        marginTop: 4,
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      <span>
                        {blindMode
                          ? \`واحد: \${UNIT_LABEL[it.unit]}\`
                          : \`موجودی سیستم: \${fmt.num(it.currentStock)} \${UNIT_LABEL[it.unit]}\`}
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
                          ({variance.diffQty > 0 ? '+' : ''}
                          {fmt.num(variance.diffQty)} {UNIT_LABEL[it.unit]}
                          {variance.diffValue !== 0
                            ? \` | \${fmt.money(variance.diffValue)}\`
                            : ''})
                        </span>
                      ) : null}
                    </div>
                  </div>

                  <div
                    style={{
                      width: 156,
                      flexShrink: 0,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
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
                      flexDirection: 'column',
                      gap: 6,
                      paddingTop: 6,
                      borderTop: '1px dashed var(--border)',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        flexWrap: 'wrap',
                        fontSize: 'var(--fs-xs)',
                      }}
                    >
                      <span style={{ color: 'var(--muted)' }}>دلیل مغایرت:</span>
                      {variance.isAnomalous ? (
                        <Tag tone="red">جهش غیرعادی</Tag>
                      ) : null}
                      {!variance.isAnomalous && variance.requiresReview ? (
                        <Tag tone="amber">نیاز به بررسی</Tag>
                      ) : null}
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        flexWrap: 'wrap',
                      }}
                    >
                      {EDITABLE_REASONS.map((rKey) => {
                        const isSelected = activeReason === rKey;
                        return (
                          <Btn
                            key={rKey}
                            size="sm"
                            variant="ghost"
                            onClick={() =>
                              setReasonOverrides((prev) => ({
                                ...prev,
                                [it.id]: rKey,
                              }))
                            }
                            style={
                              isSelected
                                ? {
                                    borderColor: 'var(--accent)',
                                    background: 'var(--bg, #ffffff)',
                                    color: 'var(--accent)',
                                    fontWeight: 700,
                                  }
                                : undefined
                            }
                          >
                            {REASON_LABELS[rKey]}
                          </Btn>
                        );
                      })}
                    </div>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>
    </Modal>
  );`;

const candidateText = prefixCode + cleanReturnJsx + suffixCode;

// اعتبارسنجی سینتکس و AST فایل خروجی پیش از نوشتن
const verifySf = ts.createSourceFile(
  targetPath,
  candidateText,
  ts.ScriptTarget.Latest,
  true,
  ts.ScriptKind.TSX
);
const formatted = ts.createPrinter({ newLine: ts.NewLineKind.LineFeed }).printFile(verifySf);
fs.writeFileSync(targetPath, formatted, 'utf8');
console.log('Rebuilt StocktakeModal.tsx JSX cleanly via AST.');
"""


def run_cmd(cmd: list[str]) -> None:
  print("▶", " ".join(cmd))
  res = subprocess.run(cmd, cwd=BASE)
  if res.returncode != 0:
    raise SystemExit(
        f"دستور با خطای {res.returncode} متوقف شد: {' '.join(cmd)}"
    )


def main() -> None:
  runner = BASE / "_rebuild_stocktake_modal.cjs"
  try:
    runner.write_text(NODE_REBUILDER.strip() + "\n", encoding="utf-8")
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
  print(
      "✅ StocktakeModal.tsx بازسازی شد و همه تست‌ها، tsc و verify:guards"
      " گذشتند."
  )


if __name__ == "__main__":
  main()
