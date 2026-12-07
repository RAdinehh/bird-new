from pathlib import Path
import subprocess

BASE = Path.home() / "Bird-new"

# ============================================================================
# 1) src/mod/whs/index.tsx — اتصال تب‌ها به ?tab= و ?focus=
# ============================================================================
idx_path = BASE / "src/mod/whs/index.tsx"
idx_txt = idx_path.read_text(encoding="utf-8")

if "useSearchParams" not in idx_txt:
    idx_txt = idx_txt.replace(
        "import { useState, useMemo, useEffect } from 'react';",
        "import { useState, useMemo, useEffect } from 'react';\nimport { useSearchParams } from 'react-router-dom';",
        1,
    )

if "const [searchParams] = useSearchParams();" not in idx_txt:
    idx_txt = idx_txt.replace(
        "const [tab, setTab] = useState<TabId>('items');",
        "const [searchParams] = useSearchParams();\n  const [tab, setTab] = useState<TabId>('items');",
        1,
    )

focus_sync_block = """  useEffect(() => {
    const tabParam = searchParams.get('tab');
    const focusParam = searchParams.get('focus');
    if (tabParam && (tabParam === 'items' || tabParam === 'moves' || tabParam === 'warnings' || (tabParam === 'archived' && archivedCount > 0))) {
      if (tabParam !== tab) {
        setInstant();
        setTab(tabParam);
      }
      return;
    }
    if (focusParam) {
      const targetItem = items.find((i) => i.id === focusParam);
      const nextTab: TabId = targetItem?.archived && archivedCount > 0 ? 'archived' : 'items';
      if (tab !== nextTab) {
        setInstant();
        setTab(nextTab);
      }
    }
  }, [searchParams, items, archivedCount, tab, setInstant]);
"""

if "const focusParam = searchParams.get('focus');" not in idx_txt:
    idx_txt = idx_txt.replace(
        "  return (\n    <div>",
        focus_sync_block + "\n  return (\n    <div>",
        1,
    )

idx_path.write_text(idx_txt, encoding="utf-8")
print("✅ Updated src/mod/whs/index.tsx (URL ?tab= & ?focus= sync)")

# ============================================================================
# 2) src/mod/whs/ItemsPage.tsx — باز کردن خودکار کارت focusId + ویرایش موجودی اولیه وقتی گردشی نیست
# ============================================================================
ip_path = BASE / "src/mod/whs/ItemsPage.tsx"
ip_txt = ip_path.read_text(encoding="utf-8")

# الف) گرفتن focusId از useFocusParam و باز کردن کارت هدف
if "const focusId = useFocusParam();" not in ip_txt:
    ip_txt = ip_txt.replace(
        "useFocusParam();",
        "const focusId = useFocusParam();",
        1,
    )

if "if (active && focusId)" not in ip_txt:
    ip_txt = ip_txt.replace(
        "const [expandedId, setExpandedId] = useState<string | null>(null);",
        """const [expandedId, setExpandedId] = useState<string | null>(null);
  useEffect(() => {
    if (active && focusId) {
      setExpandedId(focusId);
    }
  }, [active, focusId]);""",
        1,
    )

# ب) مقداردهی initialStock در openEdit و اجازه ویرایش آن وقتی کالا هیچ گردشی ندارد
ip_txt = ip_txt.replace(
    "initialStock: '',",
    "initialStock: it.currentStock !== undefined ? fmt.code(it.currentStock) : '',",
    1,
)

# محاسبه hasMovementsForEdit کنار currentStockForEdit
if "hasMovementsForEdit" not in ip_txt:
    ip_txt = ip_txt.replace(
        "const currentStockForEdit = form.id ? (items.find(x => x.id === form.id)?.currentStock || 0) : 0;",
        """const currentStockForEdit = form.id ? (items.find(x => x.id === form.id)?.currentStock || 0) : 0;
  const hasMovementsForEdit = form.id ? movements.some((m) => m.itemId === form.id) : false;""",
        1,
    )

# در updateItem، اگر گردشی وجود نداشت، initialStock و currentStock نیز به‌روز شوند
if "(!movements.some((m) => m.itemId === form.id) ? {" not in ip_txt:
    ip_txt = ip_txt.replace(
        "updateItem(form.id, {",
        """updateItem(form.id, {
        ...(!movements.some((m) => m.itemId === form.id)
          ? { initialStock: num(form.initialStock), currentStock: num(form.initialStock), stockByLocation: { stock: num(form.initialStock) } }
          : {}),""",
        1,
    )

# پاس دادن hasMovementsForEdit و onOpenAdjust به ItemsFormModal
if "hasMovementsForEdit={hasMovementsForEdit}" not in ip_txt:
    ip_txt = ip_txt.replace(
        "currentStockForEdit={currentStockForEdit}",
        """currentStockForEdit={currentStockForEdit}
        hasMovementsForEdit={hasMovementsForEdit}
        onOpenAdjust={() => {
          const target = items.find((x) => x.id === form.id);
          setOpen(false);
          if (target) openAdjust(target);
        }}""",
        1,
    )

ip_path.write_text(ip_txt, encoding="utf-8")
print("✅ Updated src/mod/whs/ItemsPage.tsx (auto-expand focusId + editable stock when no movements)")

# ============================================================================
# 3) src/mod/whs/components/ItemsFormModal.tsx — نمایش فیلد ورودی وقتی گردشی نیست + دکمه اصلاح موجودی وقتی گردش هست
# ============================================================================
ifm_path = BASE / "src/mod/whs/components/ItemsFormModal.tsx"
ifm_txt = ifm_path.read_text(encoding="utf-8")

if "hasMovementsForEdit?: boolean;" not in ifm_txt:
    ifm_txt = ifm_txt.replace(
        "currentStockForEdit: number;",
        "currentStockForEdit: number;\n  hasMovementsForEdit?: boolean;\n  onOpenAdjust?: () => void;",
        1,
    )
    ifm_txt = ifm_txt.replace(
        "currentStockForEdit, save } = props;",
        "currentStockForEdit, hasMovementsForEdit = true, onOpenAdjust, save } = props;",
        1,
    )

# اجازه ویرایش موجودی اولیه اگر فرم جدید باشد یا کالا هنوز هیچ گردشی نداشته باشد
ifm_txt = ifm_txt.replace(
    "{!form.id ? (",
    "{!form.id || !hasMovementsForEdit ? (",
    1,
)

# افزودن دکمه مستقیم اصلاح موجودی در حالت فقط‌خواندنی
old_readonly_hint = '<Field label="موجودی فعلی" hint="برای تغییر، از تب «ورود/خروج» استفاده کن">'
if old_readonly_hint in ifm_txt:
    ifm_txt = ifm_txt.replace(
        old_readonly_hint,
        '<Field label="موجودی فعلی" hint="از طریق اصلاح موجودی یا ورود/خروج تغییر می‌یابد">',
        1,
    )
if "اصلاح موجودی" not in ifm_txt:
    ifm_txt = ifm_txt.replace(
        """                <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--muted)', fontWeight: 500 }}>
                  {(UNIT_LABEL as any)[form.unit] || t('unit_pcs')}
                </span>
              </div>""",
        """                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--muted)', fontWeight: 500 }}>
                    {(UNIT_LABEL as any)[form.unit] || t('unit_pcs')}
                  </span>
                  {onOpenAdjust ? (
                    <Btn size="sm" variant="ghost" onClick={onOpenAdjust} style={{ height: 24, padding: '0 8px', fontSize: 'var(--fs-2xs)' }}>
                      اصلاح
                    </Btn>
                  ) : null}
                </span>
              </div>""",
        1,
    )

ifm_path.write_text(ifm_txt, encoding="utf-8")
print("✅ Updated src/mod/whs/components/ItemsFormModal.tsx")

# ============================================================================
# 4) src/mod/whs/components/StocktakeModal.tsx — placeholder واضح + تاییدیه قبل از صفر کردن موجودی مثبت
# ============================================================================
sm_path = BASE / "src/mod/whs/components/StocktakeModal.tsx"
sm_txt = sm_path.read_text(encoding="utf-8")

if "showConfirmAsync" not in sm_txt:
    sm_txt = sm_txt.replace(
        "import { useWhs, UNIT_LABEL } from '../store';",
        "import { useWhs, UNIT_LABEL } from '../store';\nimport { showConfirmAsync } from '../../../cor/store/dialog';",
        1,
    )

sm_txt = sm_txt.replace(
    "placeholder={blindMode ? 'شمارش...' : fmt.num(it.currentStock)}",
    "placeholder=\"شمارش...\"",
)

if "const handleSave = () => {" in sm_txt:
    old_save = """    const handleSave = () => {
        try {
            for (const { item } of prioritized) {"""
    new_save = """    const handleSave = async () => {
        try {
            const zeroingNames: string[] = [];
            for (const { item } of prioritized) {
                const next = parseVal(counts[item.id] || '');
                if (next === 0 && (item.currentStock || 0) > 0) {
                    zeroingNames.push(item.name);
                }
            }
            if (zeroingNames.length > 0) {
                const ok = await showConfirmAsync(
                    'تأیید صفر شدن موجودی',
                    `موجودی اقلام زیر صفر ثبت می‌شود:\\n${zeroingNames.join('، ')}\\n\\nآیا مطمئن هستید؟`,
                    { danger: true }
                );
                if (!ok) return;
            }
            for (const { item } of prioritized) {"""
    if old_save in sm_txt:
        sm_txt = sm_txt.replace(old_save, new_save, 1)

sm_path.write_text(sm_txt, encoding="utf-8")
print("✅ Updated src/mod/whs/components/StocktakeModal.tsx")

# ============================================================================
# 5) اجرای تست‌ها، tsc و verify:guards
# ============================================================================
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

print("✅ هر ۳ اصلاح اعمال شد و تمام تست‌ها، tsc و verify:guards پاس شدند.")
