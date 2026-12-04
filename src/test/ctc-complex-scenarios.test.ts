import { beforeEach, describe, expect, it } from 'vitest';
import { useCtc, setPartyCredit, type Person } from '../mod/ctc/store';
import { useTra, computePartyCredit } from '../mod/tra/store';
import { useFlk } from '../mod/flk/store';

function makePerson(overrides: Partial<Person> = {}): Omit<Person, 'id' | 'createdAt' | 'updatedAt'> {
  return {
    name: 'مخاطب تست',
    phone: '۰۹۱۲۳۴۵۶۷۸۹',
    phone2: '',
    email: '',
    address: '',
    city: 'تهران',
    nationalId: '0012345678',
    roles: ['customer'],
    notes: '',
    customerType: 'wholesale',
    customerTypes: ['wholesale'],
    trustScore: 8,
    creditLimit: 5000000,
    defaultDiscount: 0,
    supplierTypes: [],
    position: '',
    startDate: '',
    salaryType: 'monthly',
    salaryAmount: null,
    insurance: false,
    creditBalance: 0,
    gender: 'unspecified',
    ...overrides,
  };
}

describe('سناریوهای پیچیده و نادر مخاطبین (ctc + تعامل با tra و flk)', () => {
  beforeEach(() => {
    useCtc.setState({ contacts: [], isLoading: false });
    useTra.setState({ invoices: [], deals: [], partyPayments: [], allocations: [] } as any);
    useFlk.setState({ flocks: [] } as any);
  });

  it('مخاطب چندنقشی با پیش‌پرداخت استفاده‌نشده و همگام‌سازی creditBalance', () => {
    useCtc.getState().add(makePerson({ name: 'آرش چندنقشی', roles: ['customer', 'supplier', 'worker'] }));
    const person = useCtc.getState().contacts[0];

    useTra.setState({
      invoices: [
        {
          id: 'inv-1',
          partyId: person.id,
          type: 'sale',
          total: 200000,
          payments: [{ amount: 50000 }],
        },
      ],
      partyPayments: [
        {
          id: 'pp-adv-1',
          partyId: person.id,
          type: 'advance',
          amount: 120000,
          status: 'cleared',
        },
      ],
      allocations: [],
    } as any);

    const st = useTra.getState() as any;
    const computed = computePartyCredit(person.id, st.invoices, st.allocations);
    setPartyCredit(person.id, computed);

    const updated = useCtc.getState().contacts.find(c => c.id === person.id);
    expect(updated?.creditBalance).toBe(computed);
    expect(updated?.roles).toEqual(['customer', 'supplier', 'worker']);
    expect(updated?.nationalId).toBe('0012345678');
  });

  it('تغییر طرف معامله در ویرایش فاکتور اعتبار هر دو مخاطب را مستقل و دقیق به‌روز می‌کند', () => {
    useCtc.getState().add(makePerson({ name: 'طرف اول' }));
    useCtc.getState().add(makePerson({ name: 'طرف دوم' }));
    const [p1, p2] = useCtc.getState().contacts;

    useTra.getState().addInvoice({
      type: 'sale',
      date: '1405/08/10',
      partyId: p1.id,
      category: 'egg',
      total: 300000,
      items: [],
      payments: [],
    } as any);

    const invId = (useTra.getState() as any).invoices[0].id;
    expect(useCtc.getState().contacts.find(c => c.id === p1.id)?.creditBalance).toBe(-300000);

    (useTra.getState() as any).updateInvoice(invId, { partyId: p2.id });
    expect(useCtc.getState().contacts.find(c => c.id === p1.id)?.creditBalance).toBe(0);
    expect(useCtc.getState().contacts.find(c => c.id === p2.id)?.creditBalance).toBe(-300000);
  });

  it('جلوگیری از حذف مخاطبی که در dealData گله نقش فعال دارد و حفظ سایر مخاطبین', () => {
    useCtc.getState().add(makePerson({ name: 'شریک گله' }));
    useCtc.getState().add(makePerson({ name: 'مخاطب آزاد' }));
    const [partner, freeContact] = useCtc.getState().contacts;

    useFlk.setState({
      flocks: [
        {
          id: 'flock-1',
          name: 'گله ۱',
          dealData: { partnerId: partner.id },
        },
      ],
    } as any);

    expect(useCtc.getState().remove(partner.id)).toBe(false);
    expect(useCtc.getState().contacts.some(c => c.id === partner.id)).toBe(true);

    expect(useCtc.getState().remove(freeContact.id)).toBe(true);
    expect(useCtc.getState().contacts.some(c => c.id === freeContact.id)).toBe(false);
  });

  it('مهاجرت نسخه قدیمی استور (version < 2) لیست people و customerType را به شکل امن نرمال می‌کند', () => {
    const persistOpts = (useCtc as any).persist;
    const migrated = persistOpts?.getOptions?.().migrate?.(
      {
        people: [
          {
            id: 'legacy-1',
            name: 'مخاطب قدیمی',
            customerType: 'retail',
          },
        ],
      },
      1,
    ) as any;

    expect(Array.isArray(migrated?.contacts)).toBe(true);
    expect(migrated.contacts[0].id).toBe('legacy-1');
    expect(migrated.contacts[0].customerTypes).toEqual(['retail']);
  });

  it('پشتیبانی از چند نوع مشتری (customerTypes) در کنار فیلد قدیمی customerType', () => {
    useCtc.getState().add(
      makePerson({
        name: 'مشتری ترکیبی',
        roles: ['customer'],
        customerType: 'retail',
        customerTypes: ['wholesale', 'retail'],
        creditLimit: 2500000,
      }),
    );
    const created = useCtc.getState().contacts[0];
    expect(created.customerTypes).toEqual(['wholesale', 'retail']);
    expect(created.creditLimit).toBe(2500000);
  });
});
