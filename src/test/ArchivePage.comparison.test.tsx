import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ArchivePage from '../mod/arc/ArchivePage';
import {
  COMPARISON_UI_COPY,
  FIXTURE_ARCHIVED_SUMMARIES,
  FIXTURE_ACTIVE_FLOCKS,
  FIXTURE_ACTIVE_LOGS,
} from './comparisonFixtures';

vi.mock('../cor/storage/historyArchive', async () => {
  const actual = await vi.importActual<typeof import('../cor/storage/historyArchive')>(
    '../cor/storage/historyArchive'
  );
  return {
    ...actual,
    listFlockSummaries: vi.fn(async () => FIXTURE_ARCHIVED_SUMMARIES),
    listArchived: vi.fn(async () => []),
  };
});

vi.mock('../mod/flk/store', () => ({
  SOURCE_LABEL: { hatch: 'جوجه‌کشی', purchase: 'خرید' },
  getAgeDays: () => 25,
  calcCosts: () => ({ totalCost: 4000000, totalRevenue: 5000000, netProfit: 1000000 }),
  formatAge: (d: number) => `${d} روز`,
  useFlk: () => ({
    flocks: [
      ...FIXTURE_ACTIVE_FLOCKS,
      {
        id: 'arc-medium-ok',
        name: 'گله مرجع ۸۰ روزه',
        status: 'archived',
        breedId: 'hy-line',
        initialCount: 1000,
        startDate: '2026-01-01',
      },
    ],
    restore: vi.fn(),
    remove: vi.fn(),
  }),
}));

vi.mock('../mod/dlg/store', () => ({
  useDlg: () => ({
    logs: FIXTURE_ACTIVE_LOGS,
    restoreArchived: vi.fn(),
    restoreFlockLogs: vi.fn(),
  }),
}));

vi.mock('../mod/brd/store', () => ({
  useBrd: () => ({ birds: [], breeds: [] }),
}));

vi.mock('../mod/hal/store', () => ({
  useHal: () => ({ halls: [] }),
}));

vi.mock('../mod/whs/store', () => ({
  useWhs: () => ({ restoreMovements: vi.fn() }),
}));

vi.mock('../mod/tra/store', () => ({
  restoreTraInvoices: vi.fn(async () => 0),
}));

vi.mock('../mod/inc/store', () => ({
  restoreIncBatches: vi.fn(async () => 0),
}));

describe('ArchivePage - تست جامع UI/UX مقایسه گله‌ها بر اساس نسخه واحد', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const renderPage = () =>
    render(
      <MemoryRouter>
        <ArchivePage />
      </MemoryRouter>
    );

  it('UX باز/بسته شدن پنل و نمایش سناریوی چندگله شامل گله فعال و آرشیوشده', async () => {
    renderPage();

    const toggleBtn = await screen.findByRole('button', {
      name: COMPARISON_UI_COPY.openBtn,
    });
    fireEvent.click(toggleBtn);

    expect(
      screen.getByRole('button', { name: COMPARISON_UI_COPY.closeBtn })
    ).toBeInTheDocument();

    const baselineLabel = await screen.findByText('انتخاب گله مرجع');
    const baselineBtn = baselineLabel.nextElementSibling as HTMLButtonElement;
    expect(baselineBtn).toBeTruthy();

    fireEvent.click(baselineBtn);

    await waitFor(() => {
      expect(screen.getAllByText(/گله فعال/).length).toBeGreaterThan(0);
      expect(screen.getAllByText(/آرشیو شده است/).length).toBeGreaterThan(0);
    });
  });

  it('UX تغییر گله مرجع (Baseline) از طریق مودال انتخاب', async () => {
    renderPage();

    fireEvent.click(
      await screen.findByRole('button', { name: COMPARISON_UI_COPY.openBtn })
    );

    const baselineLabel = await screen.findByText('انتخاب گله مرجع');
    fireEvent.click(baselineLabel.nextElementSibling as HTMLButtonElement);

    const targetItems = await screen.findAllByText(/گله کوتاه ۳۰ روزه ناقص/);
    fireEvent.click(targetItems[targetItems.length - 1]);

    await waitFor(() => {
      expect(
        screen.getAllByText((_, el) =>
          Boolean(el?.textContent?.includes('مرجع: گله کوتاه ۳۰ روزه ناقص'))
        ).length
      ).toBeGreaterThan(0);
    });
  });
});
