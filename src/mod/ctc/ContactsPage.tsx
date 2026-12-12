import { t } from '../../shr/domain/dictionary';
import { useAutoCenterTab } from '../../shr/hooks/useAutoCenterTab';
/**
 * ContactsPage — مخاطبین (carousel tabs مثل hal)
 */
import { useFormat, getGlobalFormat } from '../../shr/units/useFormat';

import { useState } from 'react';
import { useCtc, type Person, type Role, type Gender, type BankAccount, CUSTOMER_TYPES } from './store';
import { useCarousel } from '../../shr/hooks/useCarousel';
import { useFocusParam } from '../../shr/hooks/useFocusParam';
import { toFa, toEn } from '../../shr/utils/fa';
import { showConfirmAsync } from '../../cor/store/dialog';
import ContactFormModal, { type ContactModalValues } from './components/ContactFormModal';
import ContactTabPanel from './components/ContactTabPanel';
import HelpBanner from '../../shr/components/HelpBanner';

interface F {
  id?: string; name: string; phone: string; phone2: string; email: string;
  address: string; city: string; nationalId: string; roles: Role[]; notes: string;
  customerTypes: string[]; trustScore: string; defaultDiscount: string;
  supplierTypes: string[]; position: string; startDate: string; salaryType: string; salaryAmount: string; insurance: boolean;
  creditLimit?: number | null;
  gender?: Gender;
  bankAccount?: BankAccount;
}

const empty: F = {
  name: '', phone: '', phone2: '', email: '', address: '', city: '', nationalId: '', roles: ['customer'], notes: '', customerTypes: [], trustScore: '', defaultDiscount: '', supplierTypes: [],
  position: '', startDate: '', salaryType: 'monthly', salaryAmount: '', insurance: false,
  creditLimit: null,
  gender: 'unspecified',
  bankAccount: {},
};

type TabId = 'all' | 'customer' | 'supplier' | 'worker';

export default function ContactsPage() {
  const fmt = useFormat();
  const { contacts, add, update } = useCtc();
  const [tab, setTab] = useState<TabId>('all');
  useFocusParam();
  const tabsBarRef = useAutoCenterTab(tab);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<F>(empty);

  const openNew = () => { setForm(empty); setOpen(true); };

  const openEdit = (p: Person) => {
    setForm({
      creditLimit: p.creditLimit ?? null,
      id: p.id, name: p.name, phone: p.phone, phone2: p.phone2, email: p.email,
      address: p.address, city: p.city, nationalId: p.nationalId, roles: p.roles, notes: p.notes,
      customerTypes: p.customerTypes || (p.customerTypes?.[0] ? [p.customerTypes?.[0]] : []),
      trustScore: p.trustScore ? getGlobalFormat().code(p.trustScore) : '',
      defaultDiscount: p.defaultDiscount ? getGlobalFormat().code(p.defaultDiscount) : '',
      supplierTypes: p.supplierTypes || [],
      position: p.position, startDate: p.startDate,
      salaryType: p.salaryType || 'monthly',
      salaryAmount: p.salaryAmount ? getGlobalFormat().code(p.salaryAmount) : '',
      insurance: p.insurance,
      gender: p.gender || 'unspecified',
      bankAccount: p.bankAccount || {},
    });
    setOpen(true);
  };

  const num = (s: string) => s ? parseFloat(toEn(s).replace('٫', '.')) || null : null;

  const save = async (submitted?: ContactModalValues) => {
    const f = { ...form, ...submitted } as typeof form;
    const bkInput = f.bankAccount;

    if (!f.id) {
      const trimmedName = f.name.trim();
      const trimmedPhone = f.phone.trim();
      const nameDup = contacts.find(c => c.name.trim() === trimmedName);
      const phoneDup = trimmedPhone ? contacts.find(c => c.phone.trim() === trimmedPhone) : null;

      if (nameDup && phoneDup && nameDup.id === phoneDup.id) {
        const ok = await showConfirmAsync(
          `شخصی با همین نام و شماره تلفن قبلاً ثبت شده («${nameDup.name}»). باز هم اضافه شود؟`,
          'تکرار کامل',
        );
        if (!ok) return;
      } else if (nameDup) {
        const ok = await showConfirmAsync(
          `شخصی با نام «${nameDup.name}» قبلاً ثبت شده. باز هم اضافه شود؟`,
          'نام تکراری',
        );
        if (!ok) return;
      } else if (phoneDup) {
        const ok = await showConfirmAsync(
          `شخصی با این شماره تلفن قبلاً ثبت شده («${phoneDup.name}»). باز هم اضافه شود؟`,
          'تلفن تکراری',
        );
        if (!ok) return;
      }
    }

    const data: Omit<Person, 'id' | 'createdAt' | 'updatedAt'> = {
      name: f.name.trim(), phone: f.phone.trim(), phone2: f.phone2.trim(), email: f.email.trim(),
      address: f.address.trim(), city: f.city.trim(), nationalId: f.nationalId.trim(),
      roles: f.roles, notes: f.notes.trim(),
      customerTypes: f.customerTypes,
      trustScore: f.trustScore ? parseInt(toEn(f.trustScore)) || null : null,
      defaultDiscount: num(f.defaultDiscount), supplierTypes: f.supplierTypes,
      position: f.position.trim(), startDate: f.startDate.trim(), salaryType: f.salaryType,
      salaryAmount: num(f.salaryAmount), insurance: f.insurance,
      creditLimit: f.creditLimit ?? null,
      gender: f.gender || 'unspecified',
      bankAccount: (() => {
        const bk = f.bankAccount;
        if (!bk) return undefined;
        if (!bk.bank && !bk.accountHolder && !bk.accountNumber && !bk.cardNumber && !bk.shaba) return undefined;
        const result: BankAccount = {
          bank: bk.bank,
          accountHolder: bk.accountHolder?.trim() || undefined,
          accountNumber: bk.accountNumber || undefined,
          cardNumber: bk.cardNumber || undefined,
          shaba: bk.shaba || undefined,
        };
        return result;
      })(),
    };
    if (f.id) update(f.id, data); else add(data);
    setOpen(false);
  };

  const tabIds: TabId[] = ['all', 'customer', 'supplier', 'worker'];
  const { containerRef, trackRef, setInstant } = useCarousel(
    tabIds,
    tab,
    (id) => setTab(id as TabId),
  );

  
  const tabs: { id: TabId; label: string }[] = [
    { id: 'all', label: t('label_all') },
    { id: 'customer', label: 'مشتریان' },
    { id: 'supplier', label: 'فروشندگان' },
    { id: 'worker', label: 'کارگران' },
  ];

  return (
    <div>
      {/* Tab Bar */}
      <div ref={tabsBarRef} style={{ display: 'flex', gap: 0, borderBottom: '1px solid var(--border)',
        padding: '0 12px', background: 'var(--header-bg)', position: 'sticky',
        top: 52, zIndex: 11, overflowX: 'auto', scrollbarWidth: 'none',
      }}>
        {tabs.map(t => (
          <div
            key={t.id}
            data-tab-id={t.id}
            onClick={() => { setInstant(); setTab(t.id); }}
            style={{
              padding: '11px 12px',
              fontSize: 'var(--fs-base)',
              fontWeight: 600,
              color: tab === t.id ? 'var(--accent)' : 'var(--muted)',
              cursor: 'pointer',
              position: 'relative',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              display: 'flex',
              alignItems: 'center',
              gap: 5,
            }}
          >
            {t.label}
            
            {tab === t.id && (
              <div style={{
                position: 'absolute', bottom: 0,
                right: 12, left: 12, height: 3,
                background: 'var(--accent)',
                borderRadius: '3px 3px 0 0',
              }} />
            )}
          </div>
        ))}
      </div>

      {/* Carousel */}
      <div
        ref={containerRef}
        style={{
          overflow: 'hidden',
          overflowX: 'hidden',
          width: '100%',
          isolation: 'isolate',
          touchAction: 'pan-y',
        }}
      >
        <div
          ref={trackRef}
          style={{
            display: 'flex',
            direction: 'ltr',
            willChange: 'transform',
            touchAction: 'pan-y',
            width: '100%',
            minWidth: 0,
          }}
        >
          {tabIds.map(id => (
            <div
              key={id}
              style={{
                flex: '0 0 100%',
                width: '100%',
                minWidth: 0,
                maxWidth: '100%',
                direction: 'rtl',
                overflow: 'hidden',
                boxSizing: 'border-box',
                isolation: 'isolate',
              }}
            >
              <ContactTabPanel
                tab={id}
                active={tab === id}
                onEdit={openEdit}
                onAdd={openNew}
              />
            </div>
          ))}
        </div>
      </div>

      <ContactFormModal
        open={open}
        setOpen={setOpen}
        form={form}
        onSave={save}
      />
    </div>
  );
}
