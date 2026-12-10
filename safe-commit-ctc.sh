#!/bin/bash

# رنگ‌ها برای خوانایی بهتر
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

BACKUP_DIR=".bak/ctc_rollback_$(date +%Y%m%d_%H%M%S)"
TEST_FILES="src/test/ctc-form.test.tsx src/test/ctc-phases-workflow.test.ts"

echo -e "${YELLOW}📦 ۱. گرفتن بکاپ موقت از ماژول ctc...${NC}"
mkdir -p "$BACKUP_DIR"
cp -r src/mod/ctc "$BACKUP_DIR/"

echo -e "\n${YELLOW}🧪 ۲. اجرای تست‌های TypeScript...${NC}"
npx tsc --noEmit
TSC_EXIT=$?

if [ $TSC_EXIT -ne 0 ]; then
    echo -e "${RED}❌ خطای TypeScript! عملیات متوقف شد.${NC}"
    echo -e "${RED}🔄 در حال بازگردانی (Rollback)...${NC}"
    rm -rf src/mod/ctc
    cp -r "$BACKUP_DIR/ctc" src/mod/ctc
    echo -e "${GREEN}✅ بازگردانی با موفقیت انجام شد.${NC}"
    exit 1
fi

echo -e "\n${YELLOW}🧪 ۳. اجرای تست‌های اختصاصی ماژول مخاطبین (Vitest)...${NC}"
npx vitest run $TEST_FILES --testTimeout=20000
TEST_EXIT=$?

if [ $TEST_EXIT -eq 0 ]; then
    echo -e "\n${GREEN}✅ تست‌ها با موفقیت پاس شدند!${NC}"
    echo -e "${YELLOW}🚀 ۴. ثبت (Commit) و ارسال (Push) تغییرات...${NC}"
    
    git add src/mod/ctc
    git commit -m "refactor(ctc): standardize UI, remove duplicated buttons, fix bdi numbers and use CardActions"
    
    # بررسی اینکه آیا push به ریموت متصل است یا خیر
    if git push origin HEAD; then
         echo -e "${GREEN}🎉 تغییرات با موفقیت به سرور ارسال شد!${NC}"
         rm -rf "$BACKUP_DIR" # پاک کردن بکاپ بعد از موفقیت
    else
         echo -e "${RED}⚠️ کامیت انجام شد اما Push ناموفق بود (اینترنت یا دسترسی).${NC}"
    fi
else
    echo -e "\n${RED}❌ تست‌ها با شکست مواجه شدند!${NC}"
    echo -e "${RED}🔄 در حال بازگردانی فایل‌ها به حالت قبل از تغییرات (Rollback)...${NC}"
    
    # بازگردانی از بکاپ موقت
    rm -rf src/mod/ctc
    cp -r "$BACKUP_DIR/ctc" src/mod/ctc
    
    echo -e "${GREEN}✅ فایل‌ها با موفقیت به حالت قبل برگشتند.${NC}"
    echo -e "بکاپ در مسیر $BACKUP_DIR ذخیره شد تا بتوانید خطا را بررسی کنید."
    exit 1
fi
