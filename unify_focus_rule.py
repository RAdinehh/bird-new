from pathlib import Path
import subprocess

BASE = Path.home() / "Bird-new"
uf_path = BASE / "src/shr/hooks/useFocusParam.ts"
txt = uf_path.read_text(encoding="utf-8")

marker = "if (scrollContainer) {"
start_idx = txt.find(marker)
if start_idx == -1:
    raise SystemExit("❌ بلوک if (scrollContainer) در useFocusParam.ts پیدا نشد.")

# پیدا کردن آکولاد بسته متناظر با if (scrollContainer) {
brace_start = txt.find("{", start_idx)
depth = 0
end_idx = -1
for i in range(brace_start, len(txt)):
    if txt[i] == "{":
        depth += 1
    elif txt[i] == "}":
        depth -= 1
        if depth == 0:
            end_idx = i + 1
            break

if end_idx == -1:
    raise SystemExit("❌ پایان بلوک if (scrollContainer) پیدا نشد.")

indent_start = txt.rfind("\n", 0, start_idx) + 1
indent = txt[indent_start:start_idx]

replacement = (
    f"{indent}if (scrollContainer) {{\n"
    f"{indent}  const rect = targetEl.getBoundingClientRect();\n"
    f"{indent}  const cRect = scrollContainer.getBoundingClientRect();\n"
    f"{indent}  const topSafe = Math.max(cRect.top, getTopObstructionBottom(targetEl));\n"
    f"{indent}  const bottomSafe = Math.min(\n"
    f"{indent}    cRect.bottom || (window.innerHeight || document.documentElement.clientHeight),\n"
    f"{indent}    (window.innerHeight || document.documentElement.clientHeight) - 24\n"
    f"{indent}  );\n"
    f"{indent}  if (rect.top < topSafe || rect.bottom > bottomSafe) {{\n"
    f"{indent}    scrollContainer.scrollBy({{ top: rect.top - topSafe, behavior: 'auto' }});\n"
    f"{indent}  }}\n"
    f"{indent}}}"
)

txt = txt[:start_idx] + replacement + txt[end_idx:]
txt = txt.replace(", 2600);", ", 4500);")

uf_path.write_text(txt, encoding="utf-8")
print("✅ Updated useFocusParam.ts successfully.")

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
