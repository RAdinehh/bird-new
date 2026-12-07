from pathlib import Path
import re
import subprocess

BASE = Path.home() / "Bird-new"
ip_path = BASE / "src/mod/whs/ItemsPage.tsx"
txt = ip_path.read_text(encoding="utf-8")

# 1) برگرداندن خط ۹۶ (فرم خالی) به حالت اول
bad_init = "minStock: '', initialStock: it.currentStock !== undefined ? fmt.code(it.currentStock) : '',"
if bad_init in txt:
    txt = txt.replace(bad_init, "minStock: '', initialStock: '',", 1)

# 2) تنظیم initialStock دقیقاً داخل openEdit
open_edit_idx = txt.find("const openEdit = (it: Item) =>")
if open_edit_idx != -1:
    after_oe = txt[open_edit_idx:]
    if "initialStock: ''," in after_oe:
        after_oe = after_oe.replace(
            "initialStock: '',",
            "initialStock: it.currentStock !== undefined ? fmt.code(it.currentStock) : '',",
            1,
        )
        txt = txt[:open_edit_idx] + after_oe

# 3) پیدا کردن نام واقعی هندلر onAdjust از روی ItemCard در همین فایل
m = re.search(r"onAdjust=\{\(\)\s*=>\s*([^\}]+)\}", txt)
if not m:
    raise SystemExit("❌ الگوی onAdjust در ItemsPage.tsx پیدا نشد.")

adjust_expr = m.group(1).strip()
# تبدیل متغیر it به target برای استفاده در onOpenAdjust
target_expr = re.sub(r"\bit\b", "target", adjust_expr)

txt = txt.replace("if (target) openAdjust(target);", f"if (target) {target_expr};")

ip_path.write_text(txt, encoding="utf-8")
print(f"✅ Repaired ItemsPage.tsx (onOpenAdjust -> {target_expr})")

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

print("✅ تمام تست‌ها، tsc و verify:guards با موفقیت پاس شدند.")
