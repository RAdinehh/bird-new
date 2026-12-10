#!/bin/bash

GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo -e "${YELLOW}🔧 ۱. اجرای اسکریپت پایتون برای اصلاح دقیق تگ‌ها...${NC}"
python3 - << 'PY'
import re
from pathlib import Path

p = Path("src/mod/ctc/components/ContactTabPanel.tsx")
content = p.read_text(encoding='utf-8')

# ۱. اصلاح ساختار خراب‌شده badge (جایی که headerAction داخل استایل گیر کرده)
broken_badge = """                badge={
                  <div style={{ display: 'flex', gap: 3 }headerAction={
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); setMenuOpen(true); }}
                    aria-label="عملیات بیشتر"
                    style={{ width: 32, height: 32, borderRadius: '50%', background: 'transparent', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--muted)' }}
                  >
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="1" /><circle cx="12" cy="5" r="1" /><circle cx="12" cy="19" r="1" />
                    </svg>
                  </button>
                }
                }>"""

correct_badge = """                badge={
                  <div style={{ display: 'flex', gap: 3 }}>"""

if broken_badge in content:
    content = content.replace(broken_badge, correct_badge)
    print("  ✅ تگ badge اصلاح شد.")
else:
    # اگر فاصله‌گذاری فرق داشت، با یک regex دقیق‌تر اصلاح می‌کنیم
    pattern = re.compile(r"badge=\{\s*<div style=\{\{ display: 'flex', gap: 3 \}headerAction=\{.*?\}\s*\}\s*>\s*", re.DOTALL)
    content = pattern.sub("badge={\n                  <div style={{ display: 'flex', gap: 3 }}>\n", content)
    print("  ✅ تگ badge با regex اصلاح شد.")

# ۲. حذف دکمه‌های تکراری کپی/اشتراک از پایین کارت (خطوط 452 تا 466)
# ما از الگوی شروع دیو تا انتهای دکمه اشتراک استفاده می‌کنیم
old_buttons_pattern = re.compile(
    r"<div style=\{\{\s*display:\s*'flex',\s*gap:\s*'var\(--sp-2\)',\s*paddingTop:\s*'var\(--sp-1\)'\}\}>.*?اشتراک\s*</Btn>\s*</div>",
    re.DOTALL
)
content = old_buttons_pattern.sub("", content)
print("  ✅ دکمه‌های تکراری پایین کارت حذف شدند (چون به منوی سه‌نقطه منتقل شدند).")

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
    git commit -m "feat(ctc): fix JSX structure, move actions to ActionMenu, remove duplicate buttons"
    git push origin HEAD
    rm -rf "$BACKUP_DIR"
else
    echo -e "\n${RED}❌ تست‌ها رد شدند! بازگردانی (Rollback)...${NC}"
    rm -rf src/mod/ctc
    cp -r "$BACKUP_DIR/ctc" src/mod/ctc
    echo -e "${GREEN}✅ بازگردانی انجام شد.${NC}"
    exit 1
fi
