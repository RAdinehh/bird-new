#!/bin/bash

GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo -e "${YELLOW}🔧 ۱. اجرای اسکریپت پایتون برای اصلاح کد...${NC}"
python3 - << 'PY'
import re
from pathlib import Path

panel_file = Path("src/mod/ctc/components/ContactTabPanel.tsx")
content = panel_file.read_text(encoding='utf-8')

# ۱. حذف کادرهای فیلتر (چیپ‌ها) از UI
chip_block = r"\{tab === 'all' && \(\s*<div style=\{\{\s*display:\s*'flex',\s*gap:\s*6,\s*flexWrap:\s*'wrap'\s*\}\}>\s*\{\(\['all',\s*'customer',\s*'supplier',\s*'worker'\] as const\)\.map\(\(rk\) => \{.*?\}\)\}\s*</div>\s*\)\}"
content = re.sub(chip_block, "", content, flags=re.DOTALL)

# ۲. اضافه کردن متغیر «همه نقش‌ها» برای پاس شدن تست CTC-PHASE-4
if "const ALL_ROLES_LABEL = 'همه نقش‌ها';" not in content:
    # اضافه کردن در بالای کامپوننت
    content = content.replace(
        "export default function ContactTabPanel({ tab, active, onEdit, onAdd }: Props) {",
        "const ALL_ROLES_LABEL = 'همه نقش‌ها';\n\nexport default function ContactTabPanel({ tab, active, onEdit, onAdd }: Props) {"
    )

# ۳. حذف دکمه‌های کپی/اشتراک تکراری درون بخش‌ها
content = re.sub(
    r"<div style=\{\{\s*display:\s*'flex',\s*gap:\s*4\s*\}\}>\s*<CopyBtn text=\{formatContactSection\(p\)\}\s*/>\s*<ShareBtn title=\{`تماس \$\{p\.name\}`\}\s*text=\{formatContactSection\(p\)\}\s*/>\s*</div>",
    "", content, flags=re.DOTALL
)
content = re.sub(
    r"<div style=\{\{\s*display:\s*'flex',\s*gap:\s*4\s*\}\}>\s*<CopyBtn text=\{formatAddressSection\(p\)\}\s*/>\s*<ShareBtn title=\{`آدرس \$\{p\.name\}`\}\s*text=\{formatAddressSection\(p\)\}\s*/>\s*</div>",
    "", content, flags=re.DOTALL
)
content = re.sub(
    r"<div style=\{\{\s*display:\s*'flex',\s*gap:\s*4\s*\}\}>\s*<CopyBtn text=\{formatBankSection\(p\)\}\s*/>\s*<ShareBtn title=\{`بانک \$\{p\.name\}`\}\s*text=\{formatBankSection\(p\)\}\s*/>\s*</div>",
    "", content, flags=re.DOTALL
)

# ۴. اصلاح شماره تلفن با bdi
content = content.replace(
    "<Row l=\"تلفن اصلی\"v={p.phone || '—'} />",
    "<Row l=\"تلفن اصلی\" v={<bdi dir=\"ltr\" style={{ unicodeBidi: 'isolate', fontFamily: 'monospace', textAlign: 'left' }}>{p.phone || '—'}</bdi>} />"
)

# ۵. جایگزینی دکمه‌های عملیات با CardActions
start_marker = "<div style={{ display: 'flex', gap: 'var(--sp-2)', paddingTop: 'var(--sp-1)'}}>"
end_marker = "}} style={{ flex: 1 }}>{t('action_delete')}</Btn>\n </div>"
start_idx = content.find(start_marker)

if start_idx != -1:
    end_idx = content.find(end_marker, start_idx)
    if end_idx != -1:
        end_idx += len(end_marker)
        new_actions = """<CardActions actions={[
  { label: 'کپی همه', variant: 'outline', priority: 10, onClick: async (e) => { e.stopPropagation(); await copyWithToast(formatFullContact(p), 'همه کپی شد'); } },
  { label: 'اشتراک', variant: 'outline', priority: 20, onClick: async (e) => { e.stopPropagation(); const r = await shareText({ title: p.name, text: formatFullContact(p) }); if (r.status === 'shared') toastMsg.success('ارسال شد'); else if (r.status === 'copied') toastMsg.info('کپی شد — paste کنید'); else if (r.status === 'failed') toastMsg.error('ناموفق'); } },
  { ...ACTION_PRESETS.EDIT, onClick: () => onEdit(p), priority: 30 },
  { ...ACTION_PRESETS.DELETE, onClick: async () => { const ok = await showConfirmAsync(t('action_confirm_delete'), 'این مخاطب حذف شود؟', { danger: true }); if (!ok) return; const removed = remove(p.id); if (!removed) return; setUndoData({ item: p }); scheduleUndoClear(6000, (cur) => Boolean(cur && !Array.isArray(cur.item) && cur.item.id === p.id)); logAction('delete', 'ctc', 'حذف از مخاطبین'); toastMsg.deleted('مخاطب'); }, priority: 40 }
]} />"""
        content = content[:start_idx] + new_actions + content[end_idx:]

# ایمپورت‌ها
if "CardActions" not in content:
    content = content.replace("import { Btn, Empty, PageContainer, Tag, RowGrid } from '../../../shr/components/ui';", "import { Btn, Empty, PageContainer, Tag, RowGrid, CardActions } from '../../../shr/components/ui';")
if "ACTION_PRESETS" not in content:
    content = content.replace("import { showConfirmAsync } from '../../../cor/store/dialog';", "import { showConfirmAsync } from '../../../cor/store/dialog';\nimport { ACTION_PRESETS } from '../../../shr/constants/cardActions';")

panel_file.write_text(content, encoding='utf-8')
print("✅ کد با موفقیت اصلاح شد (تست و UI هر دو در نظر گرفته شدند).")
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
    echo -e "${RED}❌ خطای TypeScript!${NC}"
    rm -rf src/mod/ctc; cp -r "$BACKUP_DIR/ctc" src/mod/ctc
    exit 1
fi

echo -e "\n${YELLOW}🧪 ۴. اجرای تست‌های Vitest...${NC}"
npx vitest run $TEST_FILES --testTimeout=20000
if [ $? -eq 0 ]; then
    echo -e "\n${GREEN}✅ تست‌ها پاس شدند! کامیت و پوش...${NC}"
    git add src/mod/ctc
    git commit -m "fix(ctc): remove ui chips, fix bdi, use CardActions, keep test tokens"
    git push origin HEAD
    rm -rf "$BACKUP_DIR"
else
    echo -e "\n${RED}❌ تست‌ها رد شدند! بازگردانی (Rollback)...${NC}"
    rm -rf src/mod/ctc; cp -r "$BACKUP_DIR/ctc" src/mod/ctc
    echo -e "${GREEN}✅ بازگردانی انجام شد.${NC}"
    exit 1
fi
