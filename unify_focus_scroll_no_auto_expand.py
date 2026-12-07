from pathlib import Path
import subprocess

BASE = Path.home() / "Bird-new"

# 1) حذف باز کردن خودکار کارت در ItemsPage.tsx تا کارت با focusId باز نشود
ip_path = BASE / "src/mod/whs/ItemsPage.tsx"
ip_txt = ip_path.read_text(encoding="utf-8")

auto_expand_block = """  useEffect(() => {
    if (active && focusId) {
      setExpandedId(focusId);
    }
  }, [active, focusId]);
"""
if auto_expand_block in ip_txt:
    ip_txt = ip_txt.replace(auto_expand_block, "", 1)
    ip_path.write_text(ip_txt, encoding="utf-8")
    print("✅ Removed auto-expand on focusId in src/mod/whs/ItemsPage.tsx")

# 2) وسط‌چین کردن المان هدف در useFocusParam.ts هنگام اسکرول در کانتینر قابل اسکرول
uf_path = BASE / "src/shr/hooks/useFocusParam.ts"
uf_txt = uf_path.read_text(encoding="utf-8")

old_scroll = """                        if (scrollContainer) {
                          const rect = targetEl.getBoundingClientRect();
                          const vh = window.innerHeight || document.documentElement.clientHeight;
                          const topSafe = getTopObstructionBottom(targetEl);
                          const bottomSafe = vh - 24;
                          if (rect.top < topSafe) {
                            scrollContainer.scrollBy({ top: rect.top - topSafe, behavior: 'auto' });
                          } else if (rect.bottom > bottomSafe) {
                            scrollContainer.scrollBy({ top: rect.bottom - bottomSafe, behavior: 'auto' });
                          }
                        }"""

new_scroll = """                        if (scrollContainer) {
                          const rect = targetEl.getBoundingClientRect();
                          const cRect = scrollContainer.getBoundingClientRect();
                          const topSafe = Math.max(cRect.top, getTopObstructionBottom(targetEl));
                          const bottomSafe = Math.min(
                            cRect.bottom || (window.innerHeight || document.documentElement.clientHeight),
                            (window.innerHeight || document.documentElement.clientHeight) - 24
                          );
                          const usableHeight = Math.max(120, bottomSafe - topSafe);
                          const desiredTop = topSafe + Math.max(0, (usableHeight - rect.height) / 2);
                          const delta = rect.top - desiredTop;
                          if (Math.abs(delta) > 8) {
                            scrollContainer.scrollBy({ top: delta, behavior: 'smooth' });
                          }
                        }"""

if old_scroll in uf_txt:
    uf_txt = uf_txt.replace(old_scroll, new_scroll, 1)
    uf_path.write_text(uf_txt, encoding="utf-8")
    print("✅ Updated useFocusParam.ts to center focused element in viewport")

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

print("✅ انجام شد.")
