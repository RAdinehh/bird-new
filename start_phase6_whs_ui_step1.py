from pathlib import Path
import subprocess

BASE = Path.home() / "Bird-new"
p5_path = BASE / "src/mod/whs/phase5UiBridge.ts"
p5_txt = p5_path.read_text(encoding="utf-8")

print("=== WhsPhase5StatusBar signature ===")
bar_idx = p5_txt.find("WhsPhase5StatusBar")
if bar_idx != -1:
    print(p5_txt[max(0, bar_idx - 120): bar_idx + 1200])

idx_path = BASE / "src/mod/whs/index.tsx"
idx_txt = idx_path.read_text(encoding="utf-8")

# اگر هنوز انتخابگر انبار فاز ۶ اضافه نشده، آن را با رعایت LAW-L1 و دیکشنری اضافه می‌کنیم
if "resolveActiveWarehouseForUi" not in idx_txt:
    idx_txt = idx_txt.replace(
        "import { useWhs, stockWarning, expiryWarning } from './store';",
        "import { useWhs, stockWarning, expiryWarning, resolveActiveWarehouseForUi, type WhsWarehouseOption } from './store';",
        1,
    )

    warehouses_helper = """const DEFAULT_WHS_OPTIONS: WhsWarehouseOption[] = [
  { id: 'main', label: 'انبار مرکزی' },
];
"""

    if "const DEFAULT_WHS_OPTIONS" not in idx_txt:
        idx_txt = idx_txt.replace(
            "type TabId = 'items' | 'moves' | 'warnings' | 'archived';",
            "type TabId = 'items' | 'moves' | 'warnings' | 'archived';\n\n" + warehouses_helper,
            1,
        )

    state_snippet = """  const [selectedWarehouseId, setSelectedWarehouseId] = useState<string>('main');
  const activeWarehouseInfo = useMemo(
    () =>
      resolveActiveWarehouseForUi({
        selectedWarehouseId,
        availableWarehouses: DEFAULT_WHS_OPTIONS,
        accessContext: { warehouseId: selectedWarehouseId, role: 'operator' },
      }),
    [selectedWarehouseId]
  );
"""

    if "const activeWarehouseInfo = useMemo" not in idx_txt:
        idx_txt = idx_txt.replace(
            "  const { items } = useWhs();",
            "  const { items } = useWhs();\n" + state_snippet,
            1,
        )

    selector_bar = """      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
          padding: '6px 10px',
          borderBottom: '1px solid var(--border)',
          background: 'var(--card)',
          fontSize: 'var(--fs-xs)',
        }}
      >
        <span style={{ color: 'var(--muted)', fontWeight: 600 }}>
          {t('label_warehouse')}
        </span>
        <select
          aria-label={t('label_warehouse')}
          value={activeWarehouseInfo.activeWarehouseId}
          onChange={(e) => setSelectedWarehouseId(e.target.value)}
          style={{
            padding: '4px 8px',
            borderRadius: 'var(--r-sm)',
            border: '1px solid var(--border)',
            background: 'var(--input-bg)',
            color: 'var(--text)',
            fontFamily: 'inherit',
            fontSize: 'var(--fs-xs)',
            fontWeight: 600,
          }}
        >
          {activeWarehouseInfo.allowedWarehouses.map((w) => (
            <option key={w.id} value={w.id}>
              {w.label}
            </option>
          ))}
        </select>
      </div>
"""

    if 'aria-label={t(\'label_warehouse\')}' not in idx_txt and "  return (\n    <div>" in idx_txt:
        idx_txt = idx_txt.replace(
            "  return (\n    <div>",
            "  return (\n    <div>\n" + selector_bar,
            1,
        )

idx_path.write_text(idx_txt, encoding="utf-8")
print("✅ Updated src/mod/whs/index.tsx with active warehouse selector via resolveActiveWarehouseForUi.")

for cmd in [
    [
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
    ],
    ["npx", "tsc", "--noEmit"],
    ["npm", "run", "verify:guards", "--", "--testTimeout=20000"],
]:
    print("▶", " ".join(cmd))
    res = subprocess.run(cmd, cwd=BASE)
    if res.returncode != 0:
        raise SystemExit(f"دستور با خطای {res.returncode} متوقف شد: {' '.join(cmd)}")

print("✅ گام اول فاز ۶ اجرا شد و تمام تست‌ها، tsc و verify:guards پاس شدند.")
