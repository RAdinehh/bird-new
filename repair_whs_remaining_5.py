from pathlib import Path
import re
import subprocess

BASE = Path.home() / "Bird-new"

# 1) ترمیم ۲ خط باقی‌مانده در MovesPage.tsx
moves_path = BASE / "src/mod/whs/MovesPage.tsx"
m_txt = moves_path.read_text(encoding="utf-8")

m_txt, n1 = re.subn(
    r'<Row\s+l="کالا"\s+v=\{item\s*\?\s*:\s*[\'"]—[\'"]\}\s*/>',
    '<Row l="کالا" v={item ?  : \'—\'} />',
    m_txt,
)
m_txt, n2 = re.subn(
    r'\{m\.sourceModule\s*===\s*[\'"]dlg[\'"]\s*&&\s*m\.sourceId\s*\?\s*<Row\s+l="ثبت روزانه"[^\n]*\}',
    '{m.sourceModule === \'dlg\' && m.sourceId ? <Row l="ثبت روزانه" v={مشاهده ثبت روزانه} /> : null}',
    m_txt,
)
moves_path.write_text(m_txt, encoding="utf-8")
print(f"MovesPage.tsx fixed: item={n1}, log={n2}")

# 2) ترمیم ۳ خط باقی‌مانده در ItemCard.tsx
item_path = BASE / "src/mod/whs/components/ItemCard.tsx"
i_txt = item_path.read_text(encoding="utf-8")

i_txt, n3 = re.subn(
    r'\{inv\s*\?\s*:\s*null\}',
    '{inv ?  : null}',
    i_txt,
)
i_txt, n4 = re.subn(
    r'\{flk\s*\?\s*:\s*null\}',
    '{flk ?  : null}',
    i_txt,
)
i_txt, n5 = re.subn(
    r'\{mvParty\s*\?\s*:\s*null\}',
    '{mvParty ?  : null}',
    i_txt,
)
item_path.write_text(i_txt, encoding="utf-8")
print(f"ItemCard.tsx fixed: inv={n3}, flk={n4}, mvParty={n5}")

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
        "src/test/whs-stocktake-analytics.test.ts",
    ],
    ["npx", "tsc", "--noEmit"],
    ["npm", "run", "verify:guards"],
]:
    print("▶", " ".join(cmd))
    res = subprocess.run(cmd, cwd=BASE)
    if res.returncode != 0:
        raise SystemExit(f"دستور با خطای {res.returncode} متوقف شد: {' '.join(cmd)}")

print("✅ همه خطاها برطرف شد و vitest، tsc و verify:guards با موفقیت گذشتند.")
