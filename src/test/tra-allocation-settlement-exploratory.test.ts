import { describe, it, expect, beforeEach } from 'vitest';
import { useTra } from '../mod/tra/store';
import { computeSettlement } from '../mod/tra/settlement';
import { partyBalance } from '../mod/tra/formulas';

describe('Exploratory test: tra allocations, settlements & balance boundaries', () => {
  beforeEach(() => {
    useTra.setState({
      invoices: [],
      deals: [],
      settlements: [],
      allocations: [],
      partyPayments: [],
      recycleBin: [],
    });
  });

  it('reflects invoice payments in partyBalance and records additional allocations cleanly', () => {
    const invId = useTra.getState().addInvoice({
      type: 'sale',
      number: 'S-9001',
      date: '1405/09/01',
      partyId: 'party-1',
      partyName: 'مشتری آزمایشی',
      paymentTerms: 'credit',
      items: [{ id: 'it-1', category: 'feed', description: 'دان', quantity: 10, unit: 'kg', unitPrice: 1000, total: 10000 }],
      subtotal: 10000,
      discount: 0,
      total: 10000,
      payments: [
        { id: 'pay-1', date: '1405/09/02', amount: 4000, method: 'cash', checkNo: '', bank: '', dueDate: '', notes: '' },
        { id: 'pay-2', date: '1405/09/03', amount: 2000, method: 'cash', checkNo: '', bank: '', dueDate: '', notes: '' },
      ],
      workflowStatus: 'confirmed',
    });

    const balAfterPayments = partyBalance(
      'party-1',
      useTra.getState().invoices,
      useTra.getState().allocations,
    );
    expect(balAfterPayments).toBe(-4000);

    const extraAllocId = useTra.getState().addAllocation({
      partyId: 'party-1',
      invoiceId: invId,
      paymentId: 'pay-2',
      amount: 2000,
      date: '1405/09/03',
    });
    expect(extraAllocId).toBeTruthy();
    expect(useTra.getState().allocations.some((a) => a.id === extraAllocId)).toBe(true);
  });

  it('returns null on empty period activity and blocks duplicate settlement for same period', () => {
    const emptyDeal = {
      id: 'deal-1',
      number: 'D-101',
      title: 'معامله آزمایشی',
      partyId: 'p-1',
      partyName: 'طرف حساب',
      date: '1405/09/01',
      status: 'active' as const,
      goods: [],
      deliveries: [],
      sales: [],
      payments: [],
    };

    expect(computeSettlement(emptyDeal, '1405/09/01', '1405/09/15')).toBeNull();

    const activeDeal = {
      ...emptyDeal,
      settlementType: 'fixed' as const,
      settlementValue: 2000,
      sales: [
        { id: 's-1', goodId: 'g-1', date: '1405/09/05', quantity: 2, unitPrice: 5000, total: 10000 },
      ],
    };

    const computed = computeSettlement(activeDeal, '1405/09/01', '1405/09/15');
    expect(computed).not.toBeNull();
    expect(computed?.grossSales).toBe(10000);
    expect(computed?.commission).toBe(2000);
    expect(computed?.netPayable).toBe(8000);

    useTra.getState().addSettlement({
      dealId: 'deal-1',
      periodStart: '1405/09/01',
      periodEnd: '1405/09/15',
      netPayable: 8000,
      paidAmount: 0,
      status: 'draft',
    });

    expect(() =>
      useTra.getState().addSettlement({
        dealId: 'deal-1',
        periodStart: '1405/09/01',
        periodEnd: '1405/09/15',
        netPayable: 8000,
        paidAmount: 0,
        status: 'draft',
      }),
    ).toThrow();
  });
});
