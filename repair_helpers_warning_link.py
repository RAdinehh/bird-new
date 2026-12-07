from pathlib import Path
import re
import subprocess

BASE = Path.home() / "Bird-new"
TAG = "<" + "EntityLink"
LINK = TAG + ' type="item" id={it.id} label={it.name} />'

helpers_path = BASE / "src/mod/whs/helpers.tsx"
txt = helpers_path.read_text(encoding="utf-8")

pattern = r"(fontSize:\s*'var\(--fs-sm\)',\s*fontWeight:\s*600,\s*whiteSpace:\s*'nowrap',\s*\}\}>)\s*(</div>)"
new_txt, count = re.subn(pattern, r"\1\n                      " + LINK + r"\n                    \2", txt, count=1)

if count == 0:
    raise SystemExit("❌ بلوک عنوان در WarningGroup پیدا نشد.")

helpers_path.write_text(new_txt, encoding="utf-8")
print("✅ Repaired src/mod/whs/helpers.tsx (WarningGroup EntityLink)")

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
    ["npm", "run", "verify:guards"],
]:
    print("▶", " ".join(cmd))
    res = subprocess.run(cmd, cwd=BASE)
    if res.returncode != 0:
        raise SystemExit(f"دستور با خطای {res.returncode} متوقف شد: {' '.join(cmd)}")

print("✅ تمام ۲۰ تست، tsc و verify:guards با موفقیت پاس شدند.")
