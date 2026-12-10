import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, fireEvent, waitFor } from '@testing-library/react';
import ConsumptionFormModal from '../mod/flk/components/ConsumptionFormModal';
import { useFlk } from '../mod/flk/store';
import { toastMsg } from '../cor/store/toast';

const makeFlock = (o: Record<string, unknown> = {}) => ({
  id: 'flock-cons-1',
  name: 'گله نمونه',
  type: 'layer',
  status: 'active',
  birdId: 'b1',
  breedId: 'br1',
  hallId: '',
  zoneId: '',
  initialCount: 200,
  currentCount: 200,
  maleCount: 20,
  femaleCount: 180,
  unknownCount: 0,
  genderSplitAt: '1405/08/01',
  startDate: '1405/01/01',
  hatchDate: '',
  purchaseDate: '',
  endDate: '',
  source: '',
  purchasePrice: 0,
  deliveryCost: 0,
  otherCosts: 0,
  notes: '',
  events: [],
  sexingEvents: [],
  sexBalanceEvents: [],
  createdAt: '2026-01-01',
  updatedAt: '2026-01-01',
  ...o,
});

describe('ConsumptionFormModal — سناریوهای مرزی و اعتبارسنجی (فاز ۵)', () => {
  beforeEach(() => {
    useFlk.setState({
      flocks: [makeFlock()],
      groups: [],
      groupMembers: [],
      consumptionEvents: [],
    });
    vi.restoreAllMocks();
  });

  it('مقدار صفر یا خالی → ثبت نمی‌شود و دکمه ثبت غیرفعال است', () => {
    const errSpy = vi.spyOn(toastMsg, 'error').mockImplementation(() => {});
    const onClose = vi.fn();
    const { getByText, getByPlaceholderText } = render(
      <ConsumptionFormModal open={true} onClose={onClose} flock={makeFlock()} />
    );

    const submitBtn = getByText('ثبت').closest('button') as HTMLButtonElement;
    expect(submitBtn.disabled).toBe(true);

    const amountInput = getByPlaceholderText('۰') as HTMLInputElement;
    fireEvent.change(amountInput, { target: { value: '0' } });
    fireEvent.blur(amountInput);
    expect(submitBtn.disabled).toBe(true);
    expect(useFlk.getState().consumptionEvents).toHaveLength(0);
    expect(errSpy).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('مقدار بسیار بزرگ (بیش از سقف مجاز دان) → دکمه ثبت غیرفعال و خطای سقف نمایش داده می‌شود', async () => {
    const onClose = vi.fn();
    const { getByText, getByPlaceholderText } = render(
      <ConsumptionFormModal open={true} onClose={onClose} flock={makeFlock()} />
    );

    const amountInput = getByPlaceholderText('۰') as HTMLInputElement;
    fireEvent.change(amountInput, { target: { value: '10000000000' } });
    fireEvent.blur(amountInput);

    const submitBtn = getByText('ثبت').closest('button') as HTMLButtonElement;
    expect(submitBtn.disabled).toBe(true);
    await waitFor(() => {
      const text = document.body.textContent || '';
      expect(text).toContain('حداکثر');
      expect(text).toContain('مجاز است');
    });
    expect(useFlk.getState().consumptionEvents).toHaveLength(0);
  });

  it('ثبت مقدار اعشاری فارسی و واحد دان → amount=12.5 و unit=kg', () => {
    const onClose = vi.fn();
    const { getByText, getByPlaceholderText, container } = render(
      <ConsumptionFormModal open={true} onClose={onClose} flock={makeFlock()} />
    );

    const amountInput = getByPlaceholderText('۰') as HTMLInputElement;
    fireEvent.change(amountInput, { target: { value: '۱۲٫۵' } });

    const selects = container.querySelectorAll('select');
    const sourceSelect = selects.length > 0 ? (selects[selects.length - 1] as HTMLSelectElement) : null;
    if (sourceSelect) {
      fireEvent.change(sourceSelect, { target: { value: 'sensor_level' } });
    }

    const submitBtn = getByText('ثبت').closest('button') as HTMLButtonElement;
    expect(submitBtn.disabled).toBe(false);
    fireEvent.click(submitBtn);

    const evs = useFlk.getState().consumptionEvents;
    expect(evs).toHaveLength(1);
    expect(evs[0].amount).toBe(12.5);
    expect(evs[0].unit).toBe('kg');
    expect(evs[0].type).toBe('feed');
    if (sourceSelect) {
      expect(evs[0].confidence).toBe('estimated');
    }
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
