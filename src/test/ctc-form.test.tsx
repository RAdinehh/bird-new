import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import ContactFormModal from '../mod/ctc/components/ContactFormModal';

// Mock کردن هوک‌ها و ایمپورت‌های سنگین
vi.mock('../../shr/domain/dictionary', () => ({ t: (k: string) => k }));
vi.mock('../mod/ctc/store', () => ({
  useCtc: () => ({ contacts: [] }),
  ROLE_LABEL: { customer: 'مشتری', supplier: 'فروشنده', worker: 'کارگر' },
  CUSTOMER_TYPES: [['wholesale', 'عمده']],
  SUPPLIER_TYPES: [['feed', 'دان']],
  BANKS_BY_GROUP: { gov: [], private: [], other: [] },
  isBankCode: () => true,
  SALARY_TYPES: [['monthly', 'ماهانه']],
}));

describe('ContactFormModal', () => {
  it('should render base fields and NOT have "مثلاً" in placeholders', () => {
    const setForm = vi.fn();
    const emptyForm = {
      roles: ['customer'], name: '', phone: '', nationalId: '', customerTypes: [], supplierTypes: [], notes: ''
    };

    render(
      <ContactFormModal 
        open={true} 
        setOpen={vi.fn()} 
        form={emptyForm} 
        setForm={setForm} 
        err="" 
        onSave={vi.fn()} 
      />
    );

    // چک کردن وجود فیلدها
    expect(screen.getByText('نقش‌ها')).toBeInTheDocument();
    expect(screen.getByText('کد ملی / شناسه ملی')).toBeInTheDocument();
    
    // چک کردن اینکه کد ملی دیگر اجباری نیست (ستاره قرمز ندارد)
    const nationalIdLabel = screen.getByText('کد ملی / شناسه ملی');
    expect(nationalIdLabel.innerHTML).not.toContain('*');

    // چک کردن Placeholderها
    const nameInput = screen.getByPlaceholderText('نام شخص یا شرکت');
    expect(nameInput).toBeInTheDocument();
    expect(nameInput.getAttribute('placeholder')).not.toContain('مثلاً');
  });
});
