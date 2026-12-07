from pathlib import Path
import subprocess

BASE = Path.home() / "Bird-new"
uf_path = BASE / "src/shr/hooks/useFocusParam.ts"
txt = uf_path.read_text(encoding="utf-8")

marker = "if (scrollContainer) {"
start_idx = txt.find(marker)
if start_idx == -1:
    raise SystemExit("❌ بلوک if (scrollContainer) در useFocusParam.ts پیدا نشد.")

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
    f"{indent}  const vh = window.innerHeight || document.documentElement.clientHeight;\n"
    f"{indent}  const bottomSafe = Math.min(cRect.bottom || vh, vh - 24);\n"
    f"{indent}  const visibleHeight = Math.max(120, bottomSafe - topSafe);\n"
    f"{indent}  const targetCenter = topSafe + visibleHeight / 2;\n"
    f"{indent}  const elementCenter = rect.top + rect.height / 2;\n"
    f"{indent}  const delta = elementCenter - targetCenter;\n"
    f"{indent}  if (Math.abs(delta) > 6) {{\n"
    f"{indent}    scrollContainer.scrollBy({{ top: delta, behavior: 'smooth' }});\n"
    f"{indent}  }}\n"
    f"{indent}}}"
)

txt = txt[:start_idx] + replacement + txt[end_idx:]
uf_path.write_text(txt, encoding="utf-8")
print("✅ useFocusParam.ts روی اسکرول نرم و وسط‌چین کردن دقیق المان تنظیم شد.")

for cmd in [
    ["npx", "vitest", "run", "src/test/whs-tsx-entitylink-guard.test.ts"],
    ["npx", "tsc", "--noEmit"],
]:
    print("▶", " ".join(cmd))
    res = subprocess.run(cmd, cwd=BASE)
    if res.returncode != 0:
        raise SystemExit(f"دستور با خطای {res.returncode} متوقف شد: {' '.join(cmd)}")

print("✅ بررسی تست و tsc با موفقیت انجام شد.")
