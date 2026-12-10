#!/bin/bash

GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo -e "${YELLOW}🔧 ۱. اجرای اسکریپت پایتون برای اصلاح ساختاری ContactTabPanel...${NC}"
python3 - << 'PY'
import re
from pathlib import Path

panel_file = Path("src/mod/ctc/components/ContactTabPanel.tsx")
content = panel_file.read_text(encoding='utf-8')

# ۱. اضافه کردن state منو
if "const [menuOpen, setMenuOpen] = useState(false);" not in content:
    content = content.replace(
        "const [expandedId, setExpandedId] = useState<string | null>(null);",
        "const [expandedId, setExpandedId] = useState<string | null>(null);\n  const [menuOpen, setMenuOpen] = useState(false);"
    )

# ایمپورت‌های لازم
if "ActionMenu" not in content:
    content = content.replace(
        "import { Btn, Empty, PageContainer, Tag, RowGrid, CardActions } from '../../../shr/components/ui';",
        "import { Btn, Empty, PageContainer, Tag, RowGrid, CardActions, ActionMenu } from '../../../shr/components/ui';"
    )
if "ACTION_PRESETS" not in content:
    content = content.replace(
        "import { showConfirmAsync } from '../../../cor/store/dialog';",
        "import { showConfirmAsync } from '../../../cor/store/dialog';\nimport { ACTION_PRESETS } from '../../../shr/constants/cardActions';"
    )

# ۲. تغییر آیکون (avatarLetter به آیکون SVG)
content = content.replace(
    "iconEmoji={avatarLetter(p.name)}",
    "iconEmoji={p.roles.includes('supplier') ? 'contact_supplier' : p.roles.includes('worker') ? 'contact_worker' : 'contact_user'}"
)

# ۳. اضافه کردن headerAction به ExpandableCard (قبل از isOpen)
header_action = """headerAction={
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
                isOpen={isOpen}"""
content = content.replace("isOpen={isOpen}", header_action, 1)

# ۴. حذف دکمه‌های تکراری داخل بخش‌ها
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

# ۵. اصلاح شماره تلفن با bdi
content = content.replace(
    "<Row l=\"تلفن اصلی\"v={p.phone || '—'} />",
    "<Row l=\"تلفن اصلی\" v={<bdi dir=\"ltr\" style={{ unicodeBidi: 'isolate', fontFamily: 'monospace', textAlign: 'left' }}>{p.phone || '—'}</bdi>} />"
)

# ۶. حذف بلوک CardActions انتهای کارت (چون به منو منتقل شد)
# پیدا کردن بلوک از <CardActions تا بسته شدن آن
card_actions_pattern = re.compile(r'<CardActions actions=\{\[.*?\]\} />', re.DOTALL)
content = card_actions_pattern.sub('', content)

# ۷. اضافه کردن ActionMenu قبل از </ExpandableCard>
menu_code = """
<ActionMenu
  open={menuOpen}
  onClose={() => setMenuOpen(false)}
  title={`عملیات برای ${p.name}`}
  actions={[
    { label: 'کپی نام و تلفن', onClick: async () => { await copyWithToast(formatContactSection(p), 'اطلاعات تماس کپی شد'); } },
    { label: 'کپی آدرس', onClick: async () => { await copyWithToast(formatAddressSection(p), 'آدرس کپی شد'); } },
    { label: 'کپی اطلاعات بانکی', onClick: async () => { await copyWithToast(formatBankSection(p), 'اطلاعات بانکی کپی شد'); } },
    { label: 'کپی همه اطلاعات', onClick: async () => { await copyWithToast(formatFullContact(p), 'همه اطلاعات کپی شد'); } },
    { label: 'اشتراک‌گذاری همه', onClick: async () => {
        const r = await shareText({ title: p.name, text: formatFullContact(p) });
        if (r.status === 'shared') toastMsg.success('ارسال شد');
        else if (r.status === 'copied') toastMsg.info('کپی شد — paste کنید');
        else if (r.status === 'failed') toastMsg.error('ناموفق');
      }
    },
    { ...ACTION_PRESETS.EDIT, onClick: () => onEdit(p) },
    { ...ACTION_PRESETS.DELETE, onClick: async () => {
        const ok = await showConfirmAsync(t('action_confirm_delete'), 'این مخاطب حذف شود؟', { danger: true });
        if (!ok) return;
        const removed = remove(p.id);
        if (!removed) return;
        setUndoData({ item: p });
        scheduleUndoClear(6000, (cur) => Boolean(cur && !Array.isArray(cur.item) && cur.item.id === p.id));
        logAction('delete', 'ctc', 'حذف از مخاطبین');
        toastMsg.deleted('مخاطب');
      }
    }
  ]}
/>
"""
content = content.replace("</ExpandableCard>", menu_code + "\n</ExpandableCard>")

panel_file.write_text(content, encoding='utf-8')
print("✅ فایل ContactTabPanel.tsx با موفقیت اصلاح شد.")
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
    git commit -m "feat(ctc): implement context menu for copy/share, fix numbers with bdi, replace avatar with icon"
    git push origin HEAD
    rm -rf "$BACKUP_DIR"
else
    echo -e "\n${RED}❌ تست‌ها رد شدند! بازگردانی (Rollback)...${NC}"
    rm -rf src/mod/ctc; cp -r "$BACKUP_DIR/ctc" src/mod/ctc
    echo -e "${GREEN}✅ بازگردانی انجام شد.${NC}"
    exit 1
fi
