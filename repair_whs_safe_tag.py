from pathlib import Path
import subprocess

BASE = Path.home() / "Bird-new"
TAG = "<" + "EntityLink"

def el(attrs: str) -> str:
    return TAG + " " + attrs + " />"

# 1) ترمیم src/mod/whs/components/ItemCard.tsx
item_path = BASE / "src/mod/whs/components/ItemCard.tsx"
i_lines = item_path.read_text(encoding="utf-8").splitlines()
i_fixed = []
for line in i_lines:
    indent = line[: len(line) - len(line.lstrip())]
    if 'l="تأمین‌کننده"' in line and "v={}" in line:
        link = el('type="party" id={sup.id} label={sup.name}')
        i_fixed.append(f'{indent}{{sup ? <Row l="تأمین‌کننده" v={{{link}}} /> : null}}')
    elif "l={t('hall')}" in line and "v={}" in line:
        link = el('type="hall" id={hall.id} label={hall.name}')
        i_fixed.append(f"{indent}{{hall ? <Row l={{t('hall')}} v={{{link}}} /> : null}}")
    elif 'l="تجهیز متصل"' in line and "v={}" in line:
        link = el('type="hall" tab="equip" id={eq.id} label={eq.name}')
        i_fixed.append(f'{indent}return linkedEqs.map(eq => (<Row key={{eq.id}} l="تجهیز متصل" v={{{link}}} />));')
    elif "{inv ?" in line and ": null}" in line and "EntityLink" not in line:
        link = el('type="invoice" id={inv.id} label={formatInvoiceNumber(inv.number)}')
        i_fixed.append(f'{indent}{{inv ? {link} : null}}')
    elif "{flk ?" in line and ": null}" in line and "EntityLink" not in line:
        link = el('type="flock" id={flk.id} label={flk.name}')
        i_fixed.append(f'{indent}{{flk ? {link} : null}}')
    elif "{mvParty ?" in line and ": null}" in line and "EntityLink" not in line:
        link = el('type="party" id={mvParty.id} label={mvParty.name}')
        i_fixed.append(f'{indent}{{mvParty ? {link} : null}}')
    else:
        i_fixed.append(line)
item_path.write_text("\n".join(i_fixed) + "\n", encoding="utf-8")
print("✅ Repaired ItemCard.tsx")

# 2) ترمیم src/mod/whs/MovesPage.tsx
moves_path = BASE / "src/mod/whs/MovesPage.tsx"
m_lines = moves_path.read_text(encoding="utf-8").splitlines()
m_fixed = []
for line in m_lines:
    indent = line[: len(line) - len(line.lstrip())]
    if 'l="کالا"' in line and "item ?" in line and "EntityLink" not in line:
        link = el('type="item" id={item.id} label={item.name}')
        m_fixed.append(f"{indent}<Row l=\"کالا\" v={{item ? {link} : '—'}} />")
    elif 'l="طرف معامله"' in line and "v={}" in line:
        link = el('type="party" id={party.id} label={party.name}')
        m_fixed.append(f'{indent}{{party ? <Row l="طرف معامله" v={{{link}}} /> : null}}')
    elif "l={t('flock')}" in line and "v={}" in line:
        link = el('type="flock" id={moveFlock.id} label={moveFlock.name}')
        m_fixed.append(f"{indent}{{moveFlock ? <Row l={{t('flock')}} v={{{link}}} /> : null}}")
    elif 'l="فاکتور مبدأ"' in line and "v={}" in line:
        link = el('type="invoice" id={moveInv.id} label={moveInv.number ? `فاکتور #${moveInv.number}` : \'مشاهده فاکتور\'}')
        m_fixed.append(f'{indent}{{moveInv ? <Row l="فاکتور مبدأ" v={{{link}}} /> : null}}')
    elif 'l="ثبت روزانه"' in line and "sourceModule === 'dlg'" in line and "EntityLink" not in line:
        link = el('type="log" id={m.sourceId} label="مشاهده ثبت روزانه"')
        m_fixed.append(f"{indent}{{m.sourceModule === 'dlg' && m.sourceId ? <Row l=\"ثبت روزانه\" v={{{link}}} /> : null}}")
    else:
        m_fixed.append(line)
moves_path.write_text("\n".join(m_fixed) + "\n", encoding="utf-8")
print("✅ Repaired MovesPage.tsx")

# 3) ترمیم regexهای فایل تست گارد
guard_path = BASE / "src/test/whs-tsx-entitylink-guard.test.ts"
g_txt = guard_path.read_text(encoding="utf-8")
g_txt = g_txt.replace("/]*type=", "/" + TAG + "[^>]*type=")
guard_path.write_text(g_txt, encoding="utf-8")
print("✅ Repaired whs-tsx-entitylink-guard.test.ts")

# 4) اجرای کامل تست‌ها، tsc و verify:guards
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

print("✅ همه تست‌ها، گارد TSX/EntityLink، tsc و verify:guards با موفقیت پاس شدند.")
