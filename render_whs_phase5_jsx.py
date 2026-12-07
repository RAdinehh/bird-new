from pathlib import Path
import re
import subprocess

BASE = Path.home() / "Bird-new"
WHS_DIR = BASE / "src/mod/whs"
BRIDGE_PATH = WHS_DIR / "phase5UiBridge.ts"

RENDER_MARKER = "// --- Phase 5 Visible JSX Bar ---"
RENDER_BLOCK = f"""
{RENDER_MARKER}
import React from 'react';

export interface WhsPhase5StatusBarProps {{
  selectedWarehouseId?: string;
  onSelectWarehouse?: (warehouseId: string) => void;
  availableWarehouses?: readonly WhsWarehouseOption[];
  role?: AccessRole;
  allowedWarehouseIds?: readonly string[];
}}

export function WhsPhase5StatusBar(
  props: WhsPhase5StatusBarProps
): React.JSX.Element {{
  const snap = buildLiveWhsUiSnapshot({{
    selectedWarehouseId: props.selectedWarehouseId,
    availableWarehouses: props.availableWarehouses,
    role: props.role,
    allowedWarehouseIds: props.allowedWarehouseIds,
  }});

  const roleLabelMap: Record<AccessRole, string> = {{
    viewer: 'VIEWER',
    operator: 'OPERATOR',
    warehouse_manager: 'MANAGER',
    admin: 'ADMIN',
  }};

  const handleWarehouseChange = (
    event: React.ChangeEvent<HTMLSelectElement>
  ): void => {{
    const nextId = event.target.value;
    if (props.onSelectWarehouse && nextId) {{
      props.onSelectWarehouse(nextId);
    }}
  }};

  return (
    <div
      data-whs-phase5-bar="true"
      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs"
    >
      <div className="flex items-center gap-2">
        <span data-whs-active-warehouse={{snap.activeWarehouseId}}>
          WH: {{snap.activeWarehouseId}}
        </span>
        {{snap.allowedWarehouses.length > 0 ? (
          <select
            aria-label="WH-SELECT"
            value={{snap.activeWarehouseId}}
            onChange={{handleWarehouseChange}}
            className="rounded border px-2 py-1"
          >
            {{snap.allowedWarehouses.map((wh) => (
              <option key={{wh.id}} value={{wh.id}}>
                {{wh.label}}
              </option>
            ))}}
          </select>
        ) : null}}
      </div>

      <div className="flex items-center gap-2">
        <span data-whs-sync-pending={{String(snap.syncSummary.pendingCount)}}>
          P:{{snap.syncSummary.pendingCount}}
        </span>
        <span data-whs-sync-synced={{String(snap.syncSummary.syncedCount)}}>
          S:{{snap.syncSummary.syncedCount}}
        </span>
        <span data-whs-sync-conflict={{String(snap.syncSummary.conflictCount)}}>
          C:{{snap.syncSummary.conflictCount}}
        </span>
        <span data-whs-role={{snap.role}}>
          ROLE:{{roleLabelMap[snap.role]}}
        </span>
        <span data-whs-can-write={{String(snap.canWriteMovement)}}>
          W:{{snap.canWriteMovement ? '1' : '0'}}
        </span>
        <span data-whs-can-approve={{String(snap.canApproveStocktake)}}>
          A:{{snap.canApproveStocktake ? '1' : '0'}}
        </span>
      </div>
    </div>
  );
}}
"""


def update_bridge_with_jsx() -> None:
  if not BRIDGE_PATH.exists():
    raise SystemExit(f"فایل phase5UiBridge.ts پیدا نشد: {BRIDGE_PATH}")
  txt = BRIDGE_PATH.read_text(encoding="utf-8")
  if RENDER_MARKER not in txt:
    BRIDGE_PATH.write_text(
        txt + "\n" + RENDER_BLOCK.strip() + "\n", encoding="utf-8"
    )
    print(f"به‌روزرسانی شد: {BRIDGE_PATH.relative_to(BASE)}")


def inject_jsx_into_whs_components() -> None:
  skip_names = {
      "store.ts",
      "phase0Migration.ts",
      "phase0Guards.ts",
      "phase1Engine.ts",
      "phase2Outbox.ts",
      "phase3Sync.ts",
      "phase4Access.ts",
      "phase5UiBridge.ts",
  }
  jsx_marker = "// --- Phase 5 Visible JSX Render ---"
  updated = 0

  for tsx_file in sorted(WHS_DIR.rglob("*.tsx")):
    if tsx_file.name in skip_names or tsx_file.name.endswith(".test.tsx"):
      continue
    txt = tsx_file.read_text(encoding="utf-8")
    if jsx_marker in txt:
      continue

    rel_bridge = Path(
        __import__("os").path.relpath(BRIDGE_PATH, start=tsx_file.parent)
    ).as_posix()
    if not rel_bridge.startswith("."):
      rel_bridge = "./" + rel_bridge
    if rel_bridge.endswith(".ts"):
      rel_bridge = rel_bridge[:-3]

    helper_name = "renderWhsPhase5Bar_" + re.sub(
        r"[^A-Za-z0-9_]", "_", tsx_file.stem
    )
    helper_block = f"""
{jsx_marker}
import React as _React from 'react';
import {{ WhsPhase5StatusBar as _WhsPhase5StatusBar }} from '{rel_bridge}';

function {helper_name}(): _React.JSX.Element {{
  return _React.createElement(_WhsPhase5StatusBar);
}}
void {helper_name};
"""
    # تزریق نوار قابل‌مشاهده درون اولین return (...) در JSX فایل
    ret_match = re.search(r"return\s*\(\s*\n(\s*)(<[^>]+>)", txt)
    if ret_match:
      indent = ret_match.group(1)
      first_tag = ret_match.group(2)
      if not first_tag.startswith("<>") and not first_tag.startswith(
          "<React.Fragment>"
      ):
        start_pos = ret_match.start(2)
        snippet = f"<> {helper_name}() ? <{helper_name} /> : null".replace(
            f"<> {helper_name}() ? ", ""
        )
        # استفاده از کامپوننت واقعی بدون تگ خالی
        bar_line = f"{indent}<_WhsPhase5StatusBar />\n{indent}"
        # اگر در این فایل _WhsPhase5StatusBar تعریف نشده، از همان helper استفاده می‌کنیم
        txt = (
            txt[:start_pos]
            + f"<div>\n{indent}  <_WhsPhase5StatusBar />\n{indent}  {first_tag}"
            + txt[start_pos + len(first_tag) :]
        )
        # بستن div اضافه شده پیش از آخرین پرانتز بستهٔ return
        last_paren = txt.rfind(");")
        if last_paren != -1:
          txt = (
              txt[:last_paren]
              + f"\n{indent}</div>\n"
              + txt[last_paren:]
          )

    tsx_file.write_text(
        txt + "\n" + helper_block.strip() + "\n", encoding="utf-8"
    )
    updated += 1
    print(f"JSX قابل‌مشاهده اضافه شد به: {tsx_file.relative_to(BASE)}")

  print(f"تعداد فایل‌های JSX به‌روزرسانی‌شده در این اجرا: {updated}")


def main() -> None:
  update_bridge_with_jsx()
  inject_jsx_into_whs_components()

  for cmd in [
      [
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
      ],
      ["npx", "tsc", "--noEmit"],
      ["npm", "run", "verify:guards"],
  ]:
    print("▶", " ".join(cmd))
    res = subprocess.run(cmd, cwd=BASE)
    if res.returncode != 0:
      raise SystemExit(
          f"دستور با خطای {res.returncode} متوقف شد: {' '.join(cmd)}"
      )

  print("✅ انتخابگر انبار فعال، نشانگر وضعیت همگام‌سازی و وضعیت دسترسی در JSX رندر شدند.")


if __name__ == "__main__":
  main()
