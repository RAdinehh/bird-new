from pathlib import Path
import subprocess

BASE = Path.home() / "Bird-new"

NODE_SCRIPT = r"""
const fs = require('fs');
const path = require('path');
const ts = require('typescript');

const repoRoot = process.argv[2];
const modalPath = path.resolve(repoRoot, 'src/mod/whs/components/StocktakeModal.tsx');
const analyticsPath = path.resolve(repoRoot, 'src/mod/whs/analytics.ts');

// 1) تنظیم آستانه minor تا 10% در analytics.ts
if (fs.existsSync(analyticsPath)) {
  let aTxt = fs.readFileSync(analyticsPath, 'utf8');
  aTxt = aTxt.replace(
    /diffPercent !== null && diffPercent <= \d+ \? 'minor' : 'major'/g,
    "diffPercent !== null && diffPercent <= 10 ? 'minor' : 'major'"
  );
  const aSf = ts.createSourceFile(analyticsPath, aTxt, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  fs.writeFileSync(analyticsPath, ts.createPrinter({ newLine: ts.NewLineKind.LineFeed }).printFile(aSf), 'utf8');
  console.log('Updated analytics minor tolerance to 10%.');
}

// 2) بازسازی ساختار JSX و دلایل در StocktakeModal.tsx
if (!fs.existsSync(modalPath)) {
  console.error('StocktakeModal.tsx not found');
  process.exit(1);
}

const original = fs.readFileSync(modalPath, 'utf8');
const sf = ts.createSourceFile(modalPath, original, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);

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

const nextReturn = `return (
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
            gap: 8,
            paddingBottom: 6,
            borderBottom: '1px solid var(--border)',
          }}
        >
          <div
            style={{
              fontSize: 'var(--fs-xs)',
              color: 'var(--muted)',
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {summary.counted > 0 ? (
              <span>
                شمارش: {fmt.count(summary.counted)} • اختلاف مالی:{' '}
                <b
                  dir="ltr"
                  style={{
                    unicodeBidi: 'isolate',
                    fontVariantNumeric: 'tabular-nums',
                    color:
                      summary.totalDiffValue < 0
                        ? 'var(--danger)'
                        : 'var(--accent)',
                  }}
                >
                  {fmt.money(summary.totalDiffValue)}
                </b>
              </span>
            ) : (
              <span>مقدار واقعی هر قلم را وارد کنید.</span>
            )}
          </div>

          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              marginInlineStart: 'auto',
            }}
          >
            <Btn
              size="sm"
              variant={blindMode ? 'primary' : 'ghost'}
              onClick={() => setBlindMode((b) => !b)}
              style={{ height: 28, padding: '0 10px', fontSize: 'var(--fs-xs)' }}
            >
              شمارش کور: {blindMode ? t('status_active') : 'خاموش'}
            </Btn>
            <Btn
              size="sm"
              variant={highOnly ? 'primary' : 'ghost'}
              onClick={() => setHighOnly((h) => !h)}
              style={{ height: 28, padding: '0 10px', fontSize: 'var(--fs-xs)' }}
            >
              اولویت بالا
            </Btn>
          </div>
        </div>

        {summary.anomalousCount > 0 ? (
          <AlertBox tone="warn" variant="dashed" size="sm">
            {fmt.count(summary.anomalousCount)} قلم اختلاف جهشی نسبت به موجودی فعلی
            دارد؛ عدد شمارش را کنترل کنید.
          </AlertBox>
        ) : null}

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 6,
            maxHeight: '56vh',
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

            const compactReasons: Array<{
              key: StocktakeVarianceReason;
              label: string;
              matches: StocktakeVarianceReason[];
            }> = [
              {
                key: 'shrinkage',
                label: 'خطای توزین / ریزش',
                matches: ['shrinkage'],
              },
              {
                key: 'unrecorded_out',
                label: 'ثبت‌نشده (ورود/خروج)',
                matches: ['unrecorded_out', 'unrecorded_in', 'flock_consumption'],
              },
              {
                key: 'expiry_loss',
                label: 'ضایعات / انقضا',
                matches: ['expiry_loss'],
              },
            ];

            return (
              <div
                key={it.id}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                  padding: '8px 10px',
                  background: 'var(--card)',
                  borderRadius: 'var(--r-md)',
                  border: variance?.isAnomalous
                    ? '1px solid var(--danger)'
                    : variance && variance.diffQty !== 0 && variance.severity === 'major'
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
                      <span
                        style={{
                          fontWeight: 700,
                          fontSize: 'var(--fs-sm)',
                          color: 'var(--text)',
                        }}
                      >
                        {it.name}
                      </span>
                      {priority.level === 'high' && priority.reasons[0] ? (
                        <Tag tone="amber">{PRIORITY_BADGE[priority.reasons[0]]}</Tag>
                      ) : null}
                      {variance?.isAnomalous ? (
                        <Tag tone="red">جهش زیاد</Tag>
                      ) : variance && variance.diffQty !== 0 && variance.severity === 'major' ? (
                        <Tag tone="amber">اختلاف بالای ۱۰٪</Tag>
                      ) : null}
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        flexWrap: 'wrap',
                        fontSize: 'var(--fs-xs)',
                        fontWeight: 400,
                        color: 'var(--muted)',
                        marginTop: 3,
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
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                            fontWeight: 600,
                            color:
                              variance.diffQty > 0
                                ? 'var(--accent)'
                                : 'var(--danger)',
                          }}
                        >
                          <span>(</span>
                          <span
                            dir="ltr"
                            style={{
                              unicodeBidi: 'isolate',
                              fontVariantNumeric: 'tabular-nums',
                            }}
                          >
                            {variance.diffQty > 0
                              ? \`+\${fmt.num(variance.diffQty)}\`
                              : fmt.num(variance.diffQty)}
                          </span>
                          <span>{UNIT_LABEL[it.unit]}</span>
                          <span>)</span>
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
                      flexDirection: 'column',
                      gap: 5,
                      paddingTop: 6,
                      borderTop: '1px dashed var(--border)',
                    }}
                  >
                    <span
                      style={{
                        fontSize: 'var(--fs-xs)',
                        color: 'var(--muted)',
                      }}
                    >
                      علت اختلاف:
                    </span>
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                        gap: 5,
                      }}
                    >
                      {compactReasons.map((itemReason) => {
                        const selected = itemReason.matches.includes(activeReason);
                        return (
                          <Btn
                            key={itemReason.key}
                            size="sm"
                            variant={selected ? 'outline' : 'ghost'}
                            onClick={() =>
                              setReasonOverrides((prev) => ({
                                ...prev,
                                [it.id]: itemReason.key,
                              }))
                            }
                            style={{
                              height: 26,
                              padding: '0 6px',
                              fontSize: 11,
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              background: selected
                                ? 'var(--accent-soft)'
                                : 'var(--input-bg)',
                            }}
                          >
                            {itemReason.label}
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

const merged = prefix + nextReturn + suffix;
const checkSf = ts.createSourceFile(modalPath, merged, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
fs.writeFileSync(modalPath, ts.createPrinter({ newLine: ts.NewLineKind.LineFeed }).printFile(checkSf), 'utf8');
console.log('Updated StocktakeModal.tsx layout, hierarchy, top bar & 3-col compact reasons via AST.');
"""


def run_cmd(cmd: list[str]) -> None:
  print("▶", " ".join(cmd))
  res = subprocess.run(cmd, cwd=BASE)
  if res.returncode != 0:
    raise SystemExit(f"دستور با خطای {res.returncode} متوقف شد: {' '.join(cmd)}")


def main() -> None:
  runner = BASE / "_apply_stocktake_ux_standard.cjs"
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
  print("✅ استاندارد آستانه‌ها، سلسله‌مراتب، کنترل‌های بالا و دلایل ۳تایی با AST اعمال و تایید شدند.")


if __name__ == "__main__":
  main()
