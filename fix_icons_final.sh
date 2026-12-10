#!/bin/bash

GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo -e "${YELLOW}🔧 اعمال اصلاحات نهایی آیکون‌ها...${NC}"

# ==========================================
# ۱. بکاپ از فایل‌های در حال تغییر
# ==========================================
BACKUP_DIR=".bak/icons_fix_$(date +%Y%m%d_%H%M%S)"
echo -e "\n${YELLOW}📦 ۱. گرفتن بکاپ...${NC}"
mkdir -p "$BACKUP_DIR"
for path in "src/shr/icons/equipment.tsx" \
            "src/mod/set/AboutTab.tsx" \
            "src/shr/components/MenuDrawer.tsx" \
            "src/mod/ctc/components/BankAccountSection.tsx"; do
    if [ -f "$path" ]; then
        mkdir -p "$BACKUP_DIR/$(dirname "$path")"
        cp "$path" "$BACKUP_DIR/$path"
    fi
done
echo "  ✅ بکاپ در: $BACKUP_DIR"

# ==========================================
# ۲. اعمال تغییرات با پایتون
# ==========================================
echo -e "\n${YELLOW}🔧 ۲. اعمال تغییرات...${NC}"
python3 - << 'PY'
import re
from pathlib import Path

ROOT = Path.cwd()

# ─────────────────────────────────────────────────────
# تغییر ۱: حذف sourceIcon از equipment.tsx
# ─────────────────────────────────────────────────────
eq = ROOT / "src/shr/icons/equipment.tsx"
content = eq.read_text(encoding='utf-8')
pattern = r'\n// ═══ نگاشت آیکن برای زیرنوع \(فقط برای استفاده‌های قدیمی\) ═══\nexport function sourceIcon[\s\S]*?return map\[type\] \|\| \'🔧\';\n\}'
new_content = re.sub(pattern, '', content)
if new_content != content:
    eq.write_text(new_content, encoding='utf-8')
    print("  ✅ ۱. sourceIcon (حاوی ایموجی) از equipment.tsx حذف شد.")
else:
    print("  ⚠️ ۱. الگوی sourceIcon در equipment.tsx پیدا نشد.")

# ─────────────────────────────────────────────────────
# تغییر ۲: پرچم ایران در AboutTab.tsx
# ─────────────────────────────────────────────────────
about = ROOT / "src/mod/set/AboutTab.tsx"
content = about.read_text(encoding='utf-8')
old_flag = "ساخته‌شده برای مرغداری ایران 🇮🇷"
new_flag = 'ساخته‌شده برای مرغداری ایران <AppIcon name="iran" size={14} style={{ display: \'inline-block\', verticalAlign: \'middle\', marginRight: 4 }} />'
if old_flag in content:
    content = content.replace(old_flag, new_flag)
    about.write_text(content, encoding='utf-8')
    print("  ✅ ۲. پرچم ایران در AboutTab.tsx با آیکون iran جایگزین شد.")
else:
    print("  ⚠️ ۲. الگوی پرچم در AboutTab.tsx پیدا نشد.")

# ─────────────────────────────────────────────────────
# تغییر ۳: پرچم ایران در MenuDrawer.tsx
# ─────────────────────────────────────────────────────
menu = ROOT / "src/shr/components/MenuDrawer.tsx"
content = menu.read_text(encoding='utf-8')
old_flag = "ساخته‌شده برای مرغداری ایران 🇮🇷"
new_flag = 'ساخته‌شده برای مرغداری ایران <AppIcon name="iran" size={14} style={{ display: \'inline-block\', verticalAlign: \'middle\', marginRight: 4 }} />'
if old_flag in content:
    content = content.replace(old_flag, new_flag)
    menu.write_text(content, encoding='utf-8')
    print("  ✅ ۳. پرچم ایران در MenuDrawer.tsx با آیکون iran جایگزین شد.")
else:
    print("  ⚠️ ۳. الگوی پرچم در MenuDrawer.tsx پیدا نشد.")

# چک کردن import AppIcon در هر دو فایل
for fpath in [about, menu]:
    c = fpath.read_text(encoding='utf-8')
    if '<AppIcon' in c and 'import { AppIcon' not in c and 'import {AppIcon' not in c:
        # پیدا کردن اولین import
        match = re.search(r'(import [^\n]+\n)', c)
        if match:
            c = c.replace(match.group(1), match.group(1) + "import { AppIcon } from '../components/AppIcons';\n" if 'AboutTab' in str(fpath) else "import { AppIcon } from '../icons/AppIcons';\n", 1)
            fpath.write_text(c, encoding='utf-8')
            print(f"  🔧 ایمپورت AppIcon به {fpath.name} اضافه شد.")

# ─────────────────────────────────────────────────────
# تغییر ۴: بازگردانی آیکون بانک‌ها
# ─────────────────────────────────────────────────────
bank = ROOT / "src/mod/ctc/components/BankAccountSection.tsx"
content = bank.read_text(encoding='utf-8')
old_gov = "BANKS_BY_GROUP.gov.map(b => ({ value: b.key, label: b.label, group: 'gov' }))"
new_gov = "BANKS_BY_GROUP.gov.map(b => ({ value: b.key, label: b.label, group: 'gov', icon: b.icon }))"
old_priv = "BANKS_BY_GROUP.private.map(b => ({ value: b.key, label: b.label, group: 'private' }))"
new_priv = "BANKS_BY_GROUP.private.map(b => ({ value: b.key, label: b.label, group: 'private', icon: b.icon }))"

changed = False
if old_gov in content:
    content = content.replace(old_gov, new_gov)
    changed = True
if old_priv in content:
    content = content.replace(old_priv, new_priv)
    changed = True

if changed:
    bank.write_text(content, encoding='utf-8')
    print("  ✅ ۴. آیکون بانک‌ها در BankAccountSection.tsx بازگردانی شد.")
else:
    print("  ⚠️ ۴. الگوی بانک‌ها پیدا نشد.")

print("\n✅ تمام تغییرات اعمال شد.")
PY

# ==========================================
# ۳. تست TypeScript
# ==========================================
echo -e "\n${YELLOW}🧪 ۳. بررسی TypeScript...${NC}"
npx tsc --noEmit
if [ $? -ne 0 ]; then
    echo -e "${RED}❌ خطای TypeScript! بازگردانی...${NC}"
    for path in "src/shr/icons/equipment.tsx" \
                "src/mod/set/AboutTab.tsx" \
                "src/shr/components/MenuDrawer.tsx" \
                "src/mod/ctc/components/BankAccountSection.tsx"; do
        if [ -f "$BACKUP_DIR/$path" ]; then
            cp "$BACKUP_DIR/$path" "$path"
        fi
    done
    exit 1
fi
echo "  ✅ TypeScript سالم است."

# ==========================================
# ۴. اجرای تست‌ها
# ==========================================
echo -e "\n${YELLOW}🧪 ۴. اجرای تست‌های مرتبط...${NC}"
npx vitest run src/test/ctc-form.test.tsx src/test/ctc-phases-workflow.test.ts --testTimeout=20000
if [ $? -ne 0 ]; then
    echo -e "${RED}❌ تست‌ها رد شدند! بازگردانی...${NC}"
    for path in "src/shr/icons/equipment.tsx" \
                "src/mod/set/AboutTab.tsx" \
                "src/shr/components/MenuDrawer.tsx" \
                "src/mod/ctc/components/BankAccountSection.tsx"; do
        if [ -f "$BACKUP_DIR/$path" ]; then
            cp "$BACKUP_DIR/$path" "$path"
        fi
    done
    exit 1
fi
echo "  ✅ تست‌ها پاس شدند."

# ==========================================
# ۵. کامیت و پوش
# ==========================================
echo -e "\n${GREEN}🎉 همه تست‌ها پاس شدند! کامیت و پوش...${NC}"
git add src/shr/icons/equipment.tsx src/mod/set/AboutTab.tsx src/shr/components/MenuDrawer.tsx src/mod/ctc/components/BankAccountSection.tsx
git commit -m "fix(icons): remove emoji sourceIcon from equipment, replace iran flag with SVG, restore bank icons"
git push origin HEAD

if [ $? -eq 0 ]; then
    echo -e "\n${GREEN}🎉 با موفقیت پوش شد!${NC}"
    rm -rf "$BACKUP_DIR"
else
    echo -e "\n${RED}⚠️ پوش ناموفق. کد کامیت شد اما به سرور نرفت.${NC}"
fi
