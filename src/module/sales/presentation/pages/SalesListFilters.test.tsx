import { MantineProvider } from '@mantine/core';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SaleMainPage } from './SaleMainPage';
import { OrderListPage } from './OrderListPage';
import { QuoteListPage } from './QuoteListPage';

const queries = vi.hoisted(() => ({
  summary: vi.fn(() => ({})),
  sales: vi.fn(() => ({})),
  counts: vi.fn(() => ({})),
  exportMenu: vi.fn<[{ kind: string; params: Record<string, unknown> }], null>(() => null),
}));
vi.mock('@/components/AppShellLayout', () => ({
  AppShellLayout: ({ children }: React.PropsWithChildren) => children,
}));
vi.mock('@/module/user-management', () => ({ useMyGrants: () => ({ can: () => true }) }));
vi.mock('../components/SalesNeedActionsDialog', () => ({ SalesNeedActionsDialog: () => null }));
vi.mock('../components/InvoiceImportModal', () => ({ InvoiceImportModal: () => null }));
vi.mock('../components/PaySaleModal', () => ({ PaySaleModal: () => null }));
vi.mock('../components/shared/SaleListExportMenu', () => ({
  SaleListExportMenu: queries.exportMenu,
}));
vi.mock('../hooks/useSaleQueries', () => ({
  useSales: queries.sales,
  useSaleReceivables: queries.summary,
  useSaleStatusCounts: queries.counts,
}));
vi.mock('../hooks/useOrderQueries', () => ({ useOrders: () => ({}) }));
vi.mock('../hooks/useQuoteQueries', () => ({ useQuotes: () => ({}) }));
vi.mock('../hooks/useOrderActions', () => ({ useOrderActions: () => ({}) }));
vi.mock('../hooks/useQuoteActions', () => ({ useQuoteActions: () => ({}) }));

const show = (page: React.ReactNode, query: string) =>
  render(
    <MantineProvider>
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter initialEntries={[`/?${query}`]}>{page}</MemoryRouter>
      </QueryClientProvider>
    </MantineProvider>
  );

const period = 'period=custom&from=2026-12-01&to=2026-12-31';
const dates = { startDate: '2026-12-01', endDate: '2026-12-31' };
describe('sales list filters', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });
  it('searches invoices and tab counts globally without changing the receivables period', async () => {
    show(<SaleMainPage />, period);
    fireEvent.change(screen.getByPlaceholderText(/Cari nomor faktur/), {
      target: { value: ' FQ/01 ' },
    });
    await waitFor(() =>
      expect(queries.sales).toHaveBeenLastCalledWith(
        expect.objectContaining({ search: 'FQ/01', startDate: undefined, endDate: undefined })
      )
    );
    expect(queries.counts).toHaveBeenLastCalledWith({ search: 'FQ/01' });
    for (const call of queries.summary.mock.calls) expect(call).toEqual([dates]);
  });
  it('keeps the filter when only one date is filled', () => {
    show(<SaleMainPage />, 'period=custom&to=2026-11-01');
    expect(queries.sales).toHaveBeenLastCalledWith(
      expect.objectContaining({ startDate: undefined, endDate: '2026-11-01' })
    );
    expect(queries.counts).toHaveBeenLastCalledWith({ search: undefined, endDate: '2026-11-01' });
    expect(queries.summary).toHaveBeenLastCalledWith({ endDate: '2026-11-01' });
  });
  it('preserves the quote tab and status when searching across dates', async () => {
    show(<QuoteListPage />, `${period}&tab=finished&status=REJECTED`);
    fireEvent.change(screen.getByPlaceholderText(/Cari nomor penawaran/), {
      target: { value: 'PNW/001' },
    });
    await waitFor(() =>
      expect(queries.exportMenu.mock.lastCall?.[0].params).toEqual({
        tab: 'finished',
        status: 'REJECTED',
        search: 'PNW/001',
      })
    );
  });

  it.each([
    ['orders', <OrderListPage />, /Cari nomor pesanan/],
    ['quotes', <QuoteListPage />, /Cari nomor penawaran/],
  ] as const)(
    'exports %s with the list filters and no pagination or period token',
    async (kind, page, placeholder) => {
      const filters = () => queries.exportMenu.mock.lastCall![0];
      const view = show(page, 'period=all');
      expect(filters()).toMatchObject({ kind, params: { tab: 'running' } });
      expect(filters().params).toEqual({ tab: 'running' });
      view.unmount();
      show(page, period);
      expect(filters().params).toEqual({ tab: 'running', ...dates });
      fireEvent.change(screen.getByPlaceholderText(placeholder), { target: { value: ' DOC ' } });
      await waitFor(() => expect(filters().params).toEqual({ tab: 'running', search: 'DOC' }));
    }
  );
});
