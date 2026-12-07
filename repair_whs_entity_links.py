from pathlib import Path
import re
import subprocess

BASE = Path.home() / "Bird-new"

# 1) ترمیم src/mod/whs/MovesPage.tsx
moves_path = BASE / "src/mod/whs/MovesPage.tsx"
m_txt = moves_path.read_text(encoding="utf-8")

m_txt = re.sub(
    r'<Row l="کالا" v=\{item \?\s*: \'—\'\}\s*/>',
    '<Row l="کالا" v={item ?  : \'—\'} />',
    m_txt,
)
m_txt = re.sub(
    r'\{party \? <Row l="طرف معامله" v=\s*/> : null\}',
    '{party ? <Row l="طرف معامله" v={} /> : null}',
    m_txt,
)
m_txt = re.sub(
    r"\{moveFlock \? <Row l=\{t\('flock'\)\} v=\s*/> : null\}",
    "{moveFlock ? <Row l={t('flock')} v={} /> : null}",
    m_txt,
)
m_txt = re.sub(
    r'\{moveInv \? <Row l="فاکتور مبدأ" v=\s*/> : null\}',
    '{moveInv ? <Row l="فاکتور مبدأ" v={} /> : null}\n'
    '{m.sourceModule === \'dlg\' && m.sourceId ? <Row l="ثبت روزانه" v={مشاهده ثبت روزانه} /> : null}',
    m_txt,
)

moves_path.write_text(m_txt, encoding="utf-8")
print("Repaired src/mod/whs/MovesPage.tsx")

# 2) ترمیم src/mod/whs/components/ItemCard.tsx
item_path = BASE / "src/mod/whs/components/ItemCard.tsx"
i_txt = item_path.read_text(encoding="utf-8")

i_txt = re.sub(
    r'\{sup \? <Row l="تأمین‌کننده" v=\s*/> : null\}',
    '{sup ? <Row l="تأمین‌کننده" v={} /> : null}',
    i_txt,
)
# اولین hall (در بخش مشخصات قلم) ترمیم می‌شود
i_txt = re.sub(
    r"\{hall \? <Row l=\{t\('hall'\)\} v=\s*/> : null\}",
    "{hall ? <Row l={t('hall')} v={} /> : null}",
    i_txt,
    count=1,
)
# دومین hall (ردیف تکراری در بخش تجهیزات) حذف می‌شود
i_txt = re.sub(
    r"\{hall \? <Row l=\{t\('hall'\)\} v=\s*/> : null\}",
    "",
    i_txt,
)
i_txt = re.sub(
    r'<Row key=\{eq\.id\} l="تجهیز متصل" v=\s*/>',
    '<Row key={eq.id} l="تجهیز متصل" v={} />',
    i_txt,
)
i_txt = re.sub(
    r'\{inv \?\s*: null\}',
    '{inv ?  : null}',
    i_txt,
)
i_txt = re.sub(
    r'\{flk \?\s*: null\}',
    '{flk ?  : null}',
    i_txt,
)
i_txt = re.sub(
    r'\{mvParty \?\s*: null\}',
    '{mvParty ?  : null}',
    i_txt,
)

item_path.write_text(i_txt, encoding="utf-8")
print("Repaired src/mod/whs/components/ItemCard.tsx")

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

print("✅ هر ۱۱ خطا برطرف شد و vitest، tsc و verify:guards با موفقیت گذشتند.")
