#!/bin/bash

GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo -e "${YELLOW}🔧 ۱. بازنویسی کامل فایل ContactTabPanel.tsx با ساختار سالم...${NC}"

cat > src/mod/ctc/components/ContactTabPanel.tsx << 'PY'
import { t } from '../../../shr/domain/dictionary';
import { resolveCategoryIconKey } from '../../../shr/components/uiIconRegistry';
import { useFormat } from '../../../shr/units/useFormat';
import { useState, useRef, useMemo, useEffect } from 'react';
import { useFab } from '../../../shr/hooks/useFab';
import { useCtc, type Person, type Role, ROLE_LABEL, CUSTOMER_TYPES, SUPPLIER_TYPES, SALARY_TYPES } from '../store';
import { Btn, Empty, PageContainer, Tag, RowGrid, ActionMenu, CardActions } from '../../../shr/components/ui';
import ExpandableCard from '../../../shr/components/ExpandableCard';
import { OptionIcon } from '../../../shr/components/OptionIcon';
import { useMultiSelect } from '../../../shr/multiSelect/useMultiSelect';
import MultiSelectBar from '../../../shr/multiSelect/MultiSelectBar';
import { useFilterSort, FilterBar, getCtcContactsConfig } from '../../../shr/filter';
import HelpBanner from '../../../shr/components/HelpBanner';
import UndoBar from '../../../cor/ui/UndoBar';
import { toastMsg } from '../../../cor/store/toast';
import { copyText, shareText } from '../../../shr/utils/clipboard';
import { formatContactSection, formatAddressSection, formatBankSection, formatFullContact } from '../format';
import { showConfirmAsync } from '../../../cor/store/dialog';
import { logAction } from '../../../cor/logger/auditLog';
import { Row } from '../helpers';
import { UI_TOKENS } from '../../../shr/ui/uiTokens';
import { ACTION_PRESETS } from '../../../shr/constants/cardActions';

const CUSTOMER_TYPE_ICON: Record<string, string> = {
  wholesale: 'bag',
  retail: 'tag',
  restaurant: 'home',
  shop: 'cash',
  other: 'other',
};

type TabId = 'all' | 'customer' | 'supplier' | 'worker';

interface Props {
  tab: TabId;
  active: boolean;
  onEdit: (p: Person) => void;
  onAdd: () => void;
}

async function copyWithToast(text: string, successLabel = 'کپی شد') {
  if (!text) return;
  const ok = await copyText(text);
  if (ok) toastMsg.success(successLabel);
  else toastMsg.error('کپی نشد');
}

export default function ContactTabPanel({ tab, active, onEdit, onAdd }: Props) {
  const fmt = useFormat();
  const { contacts, add, remove } = useCtc();
  const [undoData, setUndoData] = useState<{ item: Person | Person[] } | null>(null);
  const undoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearUndoTimer = () => {
    if (undoTimerRef.current !== null) {
      clearTimeout(undoTimerRef.current);
      undoTimerRef.current = null;
    }
  };

  const scheduleUndoClear = (delayMs: number, predicate: (cur: { item: Person | Person[] } | null) => boolean) => {
    clearUndoTimer();
    undoTimerRef.current = setTimeout(() => {
      undoTimerRef.current = null;
      setUndoData((cur) => (predicate(cur) ? null : cur));
    }, delayMs);
  };
  
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  const tabFiltered = useMemo(() => {
    return tab === 'all' ? contacts : contacts.filter(c => c.roles.includes(tab as Role));
  }, [contacts, tab]);

  useFab(active && tabFiltered.length > 0 ? { label: 'افزودن مخاطب', onClick: onAdd } : null);

  const config = useMemo(() => getCtcContactsConfig(), []);
  const { filtered: list, filters, setFilter, clearFilter, sort, setSort, toggleSort,
          resetAll, hasActiveFilters, total, count } = useFilterSort<Person>({
    items: tabFiltered,
    filters: config.filterDefs,
    sorts: config.sortDefs,
    persistKey: config.persistKey,
    initialSort: config.initialSort,
  });

  const ms = useMultiSelect({
    items: list,
    getId: (p: Person) => p.id,
    onDelete: async (ids) => {
      const ok = await showConfirmAsync(t('action_bulk_delete'), fmt.count(ids.length) + ' مخاطب حذف شوند؟', { danger: true });
      if (!ok) return;
      const backups: Person[] = [];
      for (const id of ids) {
        const item = contacts.find(c => c.id === id);
        if (!item) continue;
        try {
          if (remove(id)) backups.push(item);
        } catch { /* silent */ }
      }
      if (backups.length > 0) {
        setUndoData({ item: backups });
        scheduleUndoClear(8000, (cur) => Boolean(cur && Array.isArray(cur.item) && cur.item.length === backups.length));
        toastMsg.deletedBulk(backups.length, 'مخاطب');
      }
    },
  });

  useEffect(() => {
    if (ms.selectionMode) setExpandedId(null);
  }, [ms.selectionMode]);

  useEffect(() => {
    return () => clearUndoTimer();
  }, []);

  const undoDelete = () => {
    const item = undoData;
    if (!item) return;
    try {
      const arr = Array.isArray(item.item) ? item.item : [item.item];
      arr.forEach(p => add(p));
      toastMsg.restoredBulk(arr.length, 'مخاطب');
    } catch {
      toastMsg.error('بازگردانی ناموفق');
    }
    clearUndoTimer();
    setUndoData(null);
  };

  if (!active) return null;

  return (
    <PageContainer>
      <HelpBanner
        id="ctc-intro"
        icon="contact_user"
        title="مخاطبین"
        description="مشتریان، تأمین‌کنندگان و کارگران را اینجا ثبت کنید. هر مخاطب می‌تواند نقش‌های مختلف داشته باشد."
        tone="info"
      />
      {undoData && (
        <UndoBar label="مخاطب حذف شد" onUndo={undoDelete} onDismiss={() => setUndoData(null)} />
      )}

      <FilterBar
        filterDefs={config.filterDefs}
        sortDefs={config.sortDefs}
        filterState={filters}
        sortState={sort}
        setFilter={setFilter}
        clearFilter={clearFilter}
        setSort={setSort}
        toggleSort={toggleSort}
        resetAll={resetAll}
        hasActiveFilters={hasActiveFilters}
        total={total}
        count={count}
      />

      {!ms.selectionMode && list.length > 1 && (
        <div style={{ fontSize: '10px', color: 'var(--dim)', textAlign: 'center', paddingBottom: 2 }}>
          برای انتخاب چندتایی، روی یک کارت نگه دارید
        </div>
      )}

      {ms.selectionMode && list.length > 1 && (
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6 }}>
          <button
            type="button"
            onClick={ms.selectedIds.size === list.length ? ms.clearSelection : ms.selectAll}
            style={{ padding: '4px 10px', background: 'var(--input-bg)', border: '1px solid var(--border)', borderRadius: 'var(--r-sm)', color: 'var(--muted)', fontFamily: 'inherit', fontSize: '10px', fontWeight: 600, cursor: 'pointer' }}
          >
            {ms.selectedIds.size === list.length ? t('action_deselect_all') : t('action_select_all')}
          </button>
        </div>
      )}

      {list.length === 0 ? (
        <Empty
          icon={<OptionIcon icon="contact_user" size={UI_TOKENS.icon.heroEmpty} moduleId="ctc" />}
          title={hasActiveFilters ? 'نتیجه‌ای پیدا نشد' : 'هنوز مخاطبی ثبت نشده'}
          desc={hasActiveFilters ? 'فیلترها را تغییر دهید یا پاک کنید.' : 'اولین مخاطب خود را بسازید.'}
          action={!hasActiveFilters ? <Btn variant="primary" onClick={onAdd}>+ افزودن مخاطب</Btn> : undefined}
        />
      ) : (
        <>
          {list.map((p, i) => {
            const primaryRole: Role = p.roles.includes('supplier') ? 'supplier' : p.roles.includes('worker') ? 'worker' : 'customer';
            const accent = primaryRole === 'worker' ? 'purple' : primaryRole === 'supplier' ? 'accent' : 'info';
            const isOpen = !ms.selectionMode && expandedId === p.id;
            return (
              <ExpandableCard
                key={p.id}
                id={p.id}
                ms={ms}
                accent={accent as 'accent' | 'info' | 'purple'}
                index={fmt.count(i + 1)}
                iconEmoji={primaryRole === 'supplier' ? 'contact_supplier' : primaryRole === 'worker' ? 'contact_worker' : 'contact_user'}
                title={p.name}
                subtitle={`${p.phone || '—'}${p.city ? ` • ${p.city}` : ''}`}
                isOpen={isOpen}
                onToggle={() => setExpandedId(isOpen ? null : p.id)}
                headerAction={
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
                badge={
                  <div style={{ display: 'flex', gap: 3 }}>
                    {p.roles.map(r => (
                      <Tag key={r} tone={(r === 'customer' ? 'blue' : r === 'supplier' ? 'green' : 'purple') as 'blue' | 'green' | 'purple'}>
                        {ROLE_LABEL[r]}
                      </Tag>
                    ))}
                  </div>
                }
                stats={<>
                  {p.roles.includes('customer') && p.trustScore ? <span>اعتبار: <b style={{ color: 'var(--text)' }}>{fmt.num(p.trustScore)}/۱۰</b></span> : null}
                  {p.roles.includes('worker') && p.position ? <span>سمت: <b style={{ color: 'var(--text)' }}>{p.position}</b></span> : null}
                  {p.roles.includes('supplier') && p.supplierTypes.length > 0 ? <span>کالاها: <b style={{ color: 'var(--text)' }}>{fmt.count(p.supplierTypes.length)}</b></span> : null}
                </>}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
                  <div style={{ fontSize: 'var(--fs-base)', color: 'var(--text)', fontWeight: 700, letterSpacing: '.3px', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <OptionIcon icon={resolveCategoryIconKey('contact', 'info')} size={UI_TOKENS.icon.inlineHint} moduleId="ctc" />اطلاعات تماس
                  </div>
                </div>
                <RowGrid>
                  <Row l="تلفن اصلی" v={<bdi dir="ltr" style={{ unicodeBidi: 'isolate', fontFamily: 'monospace', textAlign: 'left' }}>{p.phone || '—'}</bdi>} />
                  {p.phone2 && <Row l="تلفن دوم" v={p.phone2} />}
                  {p.email && <Row l="ایمیل" v={p.email} />}
                  {p.nationalId && <Row l="کد ملی" v={p.nationalId} />}
                </RowGrid>

                {(p.city || p.address) && (
                  <>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
                      <div style={{ fontSize: 'var(--fs-base)', color: 'var(--text)', fontWeight: 700, letterSpacing: '.3px', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                        <OptionIcon icon={resolveCategoryIconKey('contact', 'address')} size={UI_TOKENS.icon.inlineHint} moduleId="ctc" />آدرس
                      </div>
                    </div>
                    <div style={{ fontSize: 'var(--fs-sm)', padding: 'var(--pad-normal)', background: 'var(--input-bg)', borderRadius: 'var(--r-sm)', lineHeight: 1.7 }}>
                      {p.city && <div>{p.city}</div>}
                      {p.address && <div style={{ color: 'var(--muted)'}}>{p.address}</div>}
                    </div>
                  </>
                )}

                {p.bankAccount && (p.bankAccount.bank || p.bankAccount.accountHolder || p.bankAccount.accountNumber || p.bankAccount.cardNumber || p.bankAccount.shaba) && (
                  <>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
                      <div style={{ fontSize: 'var(--fs-base)', color: 'var(--text)', fontWeight: 700, letterSpacing: '.3px', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                        <OptionIcon icon={p.bankAccount?.bank ? `bank_${p.bankAccount.bank}` : 'cash'} size={UI_TOKENS.icon.fieldControl} moduleId="ctc" />اطلاعات بانکی
                      </div>
                    </div>
                    <div style={{ fontSize: 'var(--fs-sm)', padding: 'var(--pad-normal)', background: 'var(--input-bg)', borderRadius: 'var(--r-sm)', lineHeight: 1.7, whiteSpace: 'pre-wrap'}}>
                      {formatBankSection(p)}
                    </div>
                  </>
                )}

                {p.roles.includes('customer') && (() => {
                  const typesList = Array.isArray(p.customerTypes) && p.customerTypes.length > 0
                    ? p.customerTypes
                    : (p.customerTypes?.[0] ? [p.customerTypes?.[0]] : []);
                  const typesLabel = typesList.length > 0 ? (
                    <span style={{ display: 'inline-flex', flexWrap: 'wrap', gap: 4, justifyContent: 'flex-end' }}>
                      {typesList.map(code => (
                        <span key={code} style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                          <OptionIcon icon={CUSTOMER_TYPE_ICON[code] || 'contact_user'} size={UI_TOKENS.icon.inlineHint} moduleId="ctc" />
                          <span>{CUSTOMER_TYPES.find(x => x[0] === code)?.[1] || code}</span>
                        </span>
                      ))}
                    </span>
                  ) : '—';
                  return (
                    <>
                      <div style={{ fontSize: 'var(--fs-base)', color: 'var(--text)', fontWeight: 700, letterSpacing: '.3px', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                        <OptionIcon icon={resolveCategoryIconKey('contact', 'customer')} size={UI_TOKENS.icon.inlineHint} moduleId="ctc" />اطلاعات مشتری
                      </div>
                      <RowGrid>
                        <Row l={t('label_type')} v={typesLabel} />
                        {typeof p.creditBalance === 'number' && p.creditBalance !== 0 && (
                          <Row l="مانده اعتبار" v={`${p.creditBalance > 0 ? 'طلبکار ' : 'بدهکار '}${fmt.money(Math.abs(p.creditBalance))}`} />
                        )}
                        {typeof p.creditLimit === 'number' && p.creditLimit > 0 && (
                          <Row l="سقف اعتبار" v={fmt.money(p.creditLimit)} />
                        )}
                        {p.trustScore && <Row l="اعتبار" v={`${fmt.num(p.trustScore)} از ۱۰`} />}
                        {p.defaultDiscount && <Row l="تخفیف پیش‌فرض" v={`${fmt.num(p.defaultDiscount)}٪`} />}
                      </RowGrid>
                    </>
                  );
                })()}

                {p.roles.includes('supplier') && p.supplierTypes.length > 0 && (
                  <>
                    <div style={{ fontSize: 'var(--fs-base)', color: 'var(--text)', fontWeight: 700, letterSpacing: '.3px', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <OptionIcon icon={resolveCategoryIconKey('contact', 'vendor')} size={UI_TOKENS.icon.inlineHint} moduleId="ctc" />کالاهای فروشنده
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      {p.supplierTypes.map(t => (
                        <span key={t} style={{ padding: '4px 10px', background: 'var(--accent-soft)', color: 'var(--accent)', borderRadius: 6, fontSize: 'var(--fs-xs)', fontWeight: 600 }}>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                            <OptionIcon icon={t === 'egg' ? 'fertile_egg' : t === 'chick' ? 'chick' : t === 'adult' ? 'chicken' : t === 'feed' ? 'feed' : t === 'medicine' ? 'meds' : 'equipment'} size={UI_TOKENS.icon.inlineHint} moduleId="ctc" />
                            {SUPPLIER_TYPES.find(x => x[0] === t)?.[1] || t}
                          </span>
                        </span>
                      ))}
                    </div>
                  </>
                )}

                {p.roles.includes('worker') && (
                  <>
                    <div style={{ fontSize: 'var(--fs-base)', color: 'var(--text)', fontWeight: 700, letterSpacing: '.3px', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <OptionIcon icon={resolveCategoryIconKey('contact', 'worker')} size={UI_TOKENS.icon.inlineHint} moduleId="ctc" />اطلاعات کارگر
                    </div>
                    <RowGrid>
                      {p.position && <Row l="سمت" v={p.position} />}
                      {p.startDate && <Row l="تاریخ شروع" v={fmt.date(p.startDate)} />}
                      {p.salaryAmount && <Row l={`حقوق ${SALARY_TYPES.find(x => x[0] === p.salaryType)?.[1] || ''}`} v={fmt.money(p.salaryAmount)} />}
                      {p.insurance && <Row l="بیمه" v={t('label_has')} accent />}
                    </RowGrid>
                  </>
                )}

                {p.notes && (
                  <>
                    <div style={{ fontSize: 'var(--fs-base)', color: 'var(--text)', fontWeight: 700, letterSpacing: '.3px', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <OptionIcon icon={resolveCategoryIconKey('contact', 'note')} size={UI_TOKENS.icon.inlineHint} moduleId="ctc" />{t('label_notes')}
                    </div>
                    <div style={{ fontSize: 'var(--fs-sm)', lineHeight: 1.7, padding: 'var(--pad-normal)', background: 'var(--input-bg)', borderRadius: 'var(--r-sm)' }}>
                      {p.notes}
                    </div>
                  </>
                )}

                <CardActions actions={[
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
                ]} />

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
                  ]}
                />
              </ExpandableCard>
            );
          })}
        </>
      )}

      <MultiSelectBar ms={ms} deleteLabel={t('action_delete')} />
    </PageContainer>
  );
}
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
    git commit -m "feat(ctc): rewrite tab panel for stable UI, add ActionMenu, fix bdi and icons"
    git push origin HEAD
    rm -rf "$BACKUP_DIR"
else
    echo -e "\n${RED}❌ تست‌ها رد شدند! بازگردانی (Rollback)...${NC}"
    rm -rf src/mod/ctc
    cp -r "$BACKUP_DIR/ctc" src/mod/ctc
    echo -e "${GREEN}✅ بازگردانی انجام شد.${NC}"
    exit 1
fi
