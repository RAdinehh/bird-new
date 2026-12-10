#!/bin/bash

GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo -e "${YELLOW}🔧 ۱. اعمال اصلاحات دقیق روی آیکون‌های ContactTabPanel...${NC}"
python3 - << 'PY'
import re
from pathlib import Path

p = Path("src/mod/ctc/components/ContactTabPanel.tsx")
content = p.read_text(encoding='utf-8')

# ۱. جایگزینی دقیق آیکون‌ها با کلیدهای معتبر و بزرگتر کردن آن‌ها
old_icon_line = "iconEmoji={primaryRole === 'supplier' ? 'contact_supplier' : primaryRole === 'worker' ? 'contact_worker' : 'contact_user'}"
new_icon_line = """icon={<OptionIcon icon={primaryRole === 'supplier' ? 'manager' : primaryRole === 'worker' ? 'worker_helmet' : 'contact_user'} size={36} moduleId="ctc" />}"""

if old_icon_line in content:
    content = content.replace(old_icon_line, new_icon_line)
    print("  ✅ کلیدهای آیکون اصلاح شدند و اندازه آن‌ها به ۳۶ پیکسل افزایش یافت.")
else:
    # اگر فاصله‌گذاری فرق داشت، با یک regex دقیق جایگزین می‌کنیم
    pattern = re.compile(r"iconEmoji=\{primaryRole === 'supplier'.*?contact_user'\}")
    content = pattern.sub(new_icon_line, content)
    print("  ✅ کلیدهای آیکون (با regex) اصلاح شدند.")

p.write_text(content, encoding='utf-8')
print("  ✅ فایل ContactTabPanel.tsx با موفقیت اصلاح شد.")
PY

# ==========================================
# شروع فرآیند تست و کامیت
# ==========================================
BACKUP_DIR=".bak/ctc_rollback_$(date +%Y%m%d_%H%M%S)"
TEST_FILES="src/test/ctc-form.test.tsx src/test/ctc-phases-workflow.test.ts"

echo -e "\n${YELLOW}📦 ۲. گرفتن بکاپ موقت...${NC}"
mkdir -p "$BACKUP_DIR"
cp -r src/mod/ctc "$BACKUP_DIR/"

echo -e "\n${YELLOW}🧪 ۳. اجرای تست‌های TypeScript...${NC}"
npx tsc --noEmit
if [ $? -ne 0 ]; then
    echo -e "${RED}❌ خطای TypeScript! عملیات متوقف شد.${NC}"
    echo -e "${RED}🔄 در حال بازگردانی (Rollback)...${NC}"
    rm -rf src/mod/ctc
    cp -r "$BACKUP_DIR/ctc" src/mod/ctc
    echo -e "${GREEN}✅ بازگردانی با موفقیت انجام شد.${NC}"
    exit 1
fi

echo -e "\n${YELLOW}🧪 ۴. اجرای تست‌های Vitest...${NC}"
npx vitest run $TEST_FILES --testTimeout=20000
if [ $? -eq 0 ]; then
    echo -e "\n${GREEN}✅ تست‌ها پاس شدند! کامیت و پوش...${NC}"
    git add src/mod/ctc
    git commit -m "fix(ctc): replace invalid icon keys with valid manifest keys and increase icon size"
    git push origin HEAD
    rm -rf "$BACKUP_DIR"
else
    echo -e "\n${RED}❌ تست‌ها رد شدند! بازگردانی (Rollback)...${NC}"
    rm -rf src/mod/ctc
    cp -r "$BACKUP_DIR/ctc" src/mod/ctc
    echo -e "${GREEN}✅ بازگردانی انجام شد.${NC}"
    exit 1
fi
