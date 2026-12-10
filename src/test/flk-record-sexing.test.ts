import { describe, it, expect, beforeEach } from 'vitest';
import { useFlk } from '../mod/flk/store';

const makeFlock = (o: any = {}) => ({
  id: 'f-' + Math.random().toString(36).slice(2, 9),
  name: 'گله', type: 'layer', status: 'active',
  birdId: 'b1', breedId: 'br1', hallId: '', zoneId: '',
  initialCount: 100, currentCount: 100,
  maleCount: 0, femaleCount: 0, unknownCount: 100,
  layingStartDay: 140, vaccineScheduleId: '',
  hatchDate: '', purchaseDate: '', startDate: '1405/01/01', endDate: '',
  source: '', purchasePrice: 0, deliveryCost: 0, otherCosts: 0,
  notes: '', events: [], sexingEvents: [], sexBalanceEvents: [],
  genderSplitAt: null,
  createdAt: '2026-01-01', updatedAt: '2026-01-01',
  ...o,
});

beforeEach(() => {
  useFlk.setState({ flocks: [], groups: [], groupMembers: [], consumptionEvents: [] } as any);
});

describe('recordSexing — اولیه', () => {
  it('تفکیک اولیه ۵۰/۵۰ → sexingEvents=1، balanceEvents=1، genderSplitAt', () => {
    const f = makeFlock({ currentCount: 100, unknownCount: 100 });
    useFlk.setState({ flocks: [f] } as any);
    useFlk.getState().recordSexing(f.id, { male: 50, female: 50, unknown: 0, date: '1405/08/01' });
    const u = useFlk.getState().flocks[0];
    expect(u.maleCount).toBe(50);
    expect(u.femaleCount).toBe(50);
    expect(u.unknownCount).toBe(0);
    expect(u.genderSplitAt).toBeTruthy();
    expect(u.sexingEvents).toHaveLength(1);
    expect(u.sexBalanceEvents).toHaveLength(1);
    expect(u.sexingEvents![0].source).toBe('purchase');
    expect(u.sexingEvents![0].male).toBe(50);
    expect(u.sexBalanceEvents![0].type).toBe('sexing');
    expect(u.sexBalanceEvents![0].before).toEqual({ male: 0, female: 0, unknown: 100 });
    expect(u.sexBalanceEvents![0].after).toEqual({ male: 50, female: 50, unknown: 0 });
    expect(u.initialMaleCount).toBe(50);
    expect(u.initialFemaleCount).toBe(50);
  });

  it('تفکیک اولیه ناقص (unknown باقی می‌ماند) → source=partial', () => {
    const f = makeFlock({ currentCount: 100, unknownCount: 100 });
    useFlk.setState({ flocks: [f] } as any);
    useFlk.getState().recordSexing(f.id, { male: 20, female: 30, unknown: 50, date: '1405/08/01' });
    const u = useFlk.getState().flocks[0];
    expect(u.sexingEvents![0].source).toBe('partial');
    expect(u.unknownCount).toBe(50);
  });
});

describe('recordSexing — مجدد', () => {
  it('تفکیک مجدد → ۲ sexingEvents، قبلی حفظ شده', () => {
    const f = makeFlock({
      currentCount: 100, maleCount: 50, femaleCount: 50, unknownCount: 0,
      genderSplitAt: '1405/08/01',
      sexingEvents: [{
        id: 'se-1', date: '1405/08/01', male: 50, female: 50, unknown: 0,
        source: 'purchase' as const, createdAt: '2026-01-01',
      }],
    });
    useFlk.setState({ flocks: [f] } as any);
    useFlk.getState().recordSexing(f.id, { male: 60, female: 40, unknown: 0, date: '1405/08/05' });
    const u = useFlk.getState().flocks[0];
    expect(u.maleCount).toBe(60);
    expect(u.femaleCount).toBe(40);
    expect(u.sexingEvents).toHaveLength(2);
    expect(u.sexingEvents![0].id).toBe('se-1');
    expect(u.sexingEvents![1].male).toBe(60);
    expect(u.sexBalanceEvents).toHaveLength(1);
    expect(u.sexBalanceEvents![0].before).toEqual({ male: 50, female: 50, unknown: 0 });
    expect(u.sexBalanceEvents![0].after).toEqual({ male: 60, female: 40, unknown: 0 });
  });

  it('تفکیک مجدد تکمیل (unknown → 0) → source=final', () => {
    const f = makeFlock({
      currentCount: 100, maleCount: 20, femaleCount: 30, unknownCount: 50,
      genderSplitAt: '1405/08/01',
    });
    useFlk.setState({ flocks: [f] } as any);
    useFlk.getState().recordSexing(f.id, { male: 50, female: 50, unknown: 0, date: '1405/08/05' });
    const u = useFlk.getState().flocks[0];
    expect(u.sexingEvents![0].source).toBe('final');
    expect(u.unknownCount).toBe(0);
  });
});

describe('recordSexing — validation', () => {
  it('sum != currentCount → throw', () => {
    const f = makeFlock({ currentCount: 100, unknownCount: 100 });
    useFlk.setState({ flocks: [f] } as any);
    expect(() => {
      useFlk.getState().recordSexing(f.id, { male: 40, female: 40, unknown: 0, date: '1405/08/01' });
    }).toThrow(/اختلاف/);
    expect(useFlk.getState().flocks[0].genderSplitAt).toBeNull();
  });

  it('male+female=0 → throw', () => {
    const f = makeFlock({ currentCount: 100, unknownCount: 100 });
    useFlk.setState({ flocks: [f] } as any);
    expect(() => {
      useFlk.getState().recordSexing(f.id, { male: 0, female: 0, unknown: 100, date: '1405/08/01' });
    }).toThrow(/حداقل یکی/);
  });

  it('flock ناموجود → no-op بدون throw', () => {
    expect(() => {
      useFlk.getState().recordSexing('nonexistent', { male: 50, female: 50, unknown: 0, date: '1405/08/01' });
    }).not.toThrow();
  });

  it('male منفی → ۰ (Math.max)', () => {
    const f = makeFlock({ currentCount: 100, unknownCount: 100 });
    useFlk.setState({ flocks: [f] } as any);
    useFlk.getState().recordSexing(f.id, { male: -10, female: 100, unknown: 0, date: '1405/08/01' });
    const u = useFlk.getState().flocks[0];
    expect(u.maleCount).toBe(0);
    expect(u.femaleCount).toBe(100);
  });
});
describe('recordSexing — سناریوهای نادر و چرخه‌ای (فاز ۱)', () => {
  it('بازشماری با unknown > 0 روی گله تفکیک‌شده → source=correction و حفظ تاریخچه قبلی', () => {
    const f = makeFlock({
      currentCount: 100,
      maleCount: 50,
      femaleCount: 50,
      unknownCount: 0,
      genderSplitAt: '1405/08/01',
      initialMaleCount: 50,
      initialFemaleCount: 50,
      sexingEvents: [{
        id: 'se-init',
        date: '1405/08/01',
        male: 50,
        female: 50,
        unknown: 0,
        source: 'purchase' as const,
        createdAt: '2026-01-01',
      }],
    });
    useFlk.setState({ flocks: [f] } as any);
    useFlk.getState().recordSexing(f.id, {
      male: 40,
      female: 40,
      unknown: 20,
      date: '1405/08/10',
      note: 'بازشماری با ۲۰ نامشخص',
    });
    const u = useFlk.getState().flocks[0];
    expect(u.maleCount).toBe(40);
    expect(u.femaleCount).toBe(40);
    expect(u.unknownCount).toBe(20);
    expect(u.sexingEvents).toHaveLength(2);
    expect(u.sexingEvents![0].id).toBe('se-init');
    expect(u.sexingEvents![1].source).toBe('correction');
    expect(u.sexingEvents![1].note).toBe('بازشماری با ۲۰ نامشخص');
    expect(u.initialMaleCount).toBe(50);
    expect(u.initialFemaleCount).toBe(50);
    expect((u.maleCount ?? 0) + (u.femaleCount ?? 0) + (u.unknownCount ?? 0)).toBe(u.currentCount);
  });

  it('تفکیک سپس تلفات و سپس بازشماری مجدد مطابق موجودی جدید → اینوریانت و تاریخچه پایدار', () => {
    const f = makeFlock({
      currentCount: 100,
      maleCount: 0,
      femaleCount: 0,
      unknownCount: 100,
    });
    useFlk.setState({ flocks: [f] } as any);

    useFlk.getState().recordSexing(f.id, { male: 40, female: 60, unknown: 0, date: '1405/08/01' });
    useFlk.getState().addEvent(f.id, { date: '1405/08/03', type: 'death', count: 10, sex: 'female', notes: '' });
    // اکنون currentCount = 90 و ماده = 50 و نر = 40
    useFlk.getState().recordSexing(f.id, { male: 45, female: 45, unknown: 0, date: '1405/08/05' });

    const u = useFlk.getState().flocks[0];
    expect(u.currentCount).toBe(90);
    expect(u.maleCount).toBe(45);
    expect(u.femaleCount).toBe(45);
    expect(u.unknownCount).toBe(0);
    expect(u.sexingEvents).toHaveLength(2);
    expect(u.sexBalanceEvents).toHaveLength(3);
    expect((u.maleCount ?? 0) + (u.femaleCount ?? 0) + (u.unknownCount ?? 0)).toBe(u.currentCount);
  });

  it('خطای اعتبارسنجی روی گله تفکیک‌شده → هیچ تغییری در شمارنده‌ها یا رویدادها اعمال نمی‌شود', () => {
    const f = makeFlock({
      currentCount: 100,
      maleCount: 40,
      femaleCount: 60,
      unknownCount: 0,
      genderSplitAt: '1405/08/01',
      sexingEvents: [{
        id: 'se-1',
        date: '1405/08/01',
        male: 40,
        female: 60,
        unknown: 0,
        source: 'purchase' as const,
        createdAt: '2026-01-01',
      }],
    });
    useFlk.setState({ flocks: [f] } as any);

    expect(() => {
      useFlk.getState().recordSexing(f.id, { male: 50, female: 60, unknown: 0, date: '1405/08/05' });
    }).toThrow(/اختلاف/);

    const u = useFlk.getState().flocks[0];
    expect(u.maleCount).toBe(40);
    expect(u.femaleCount).toBe(60);
    expect(u.unknownCount).toBe(0);
    expect(u.sexingEvents).toHaveLength(1);
  });
});
