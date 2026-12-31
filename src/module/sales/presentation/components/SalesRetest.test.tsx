import { MantineProvider, Table } from '@mantine/core';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { SalesOverview } from '../../domain/salesOverview';
import { mapSaleDto } from '../../infrastructure/saleMapper';
import { formatIDR } from '../../domain/saleFormat';
import { SaleTableRow } from './SaleTableRow';
import { SalesOverviewHighlights, SalesOverviewReceivables } from './overview/SalesOverviewSummary';
import { SalesPeriodFilter } from './shared/SalesPeriodFilter';

vi.mock('./list/SaleRowActions', () => ({ SaleRowActions: () => null }));

function Address() {
  const { pathname, search } = useLocation();
  return <output>{pathname + search}</output>;
}
const address = () => screen.getByRole('status').textContent;

const show = (node: React.ReactNode, query = '') =>
  render(
    <MantineProvider>
      <MemoryRouter initialEntries={[`/?${query}`]}>
        {node}
        <Address />
      </MemoryRouter>
    </MantineProvider>
  );

describe('PRO-192 retest', () => {
  it('lists the invoice total as issued, not what is left after a return', () => {
    const sale = mapSaleDto({ id: 's1', finalAmount: 68284, returnedAmount: 9105 });
    show(
      <Table>
        <Table.Tbody>
          <SaleTableRow sale={sale} tab="issued" handlers={{} as never} />
        </Table.Tbody>
      </Table>
    );
    expect(screen.getByText(formatIDR(77389).replace(/\s/g, ' '))).toBeInTheDocument();
  });

  it('warns when the period starts after it ends', () => {
    show(<SalesPeriodFilter />, 'period=custom&from=2026-12-20&to=2026-12-10');
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Tanggal awal tidak boleh setelah tanggal akhir.'
    );
  });

  it('shows no warning for a valid period', () => {
    show(<SalesPeriodFilter />, 'period=custom&from=2026-12-10&to=2026-12-20');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});

describe('PRO-192 retest 31 Dec', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  const overview = {
    asOf: '2026-12-31T03:00:00.000Z',
    precision: 0,
    receivables: {
      amount: 10,
      count: 6,
      futureCount: 0,
      overdueCount: 0,
      overdue: 0,
      next7Days: 0,
    },
    actionCounts: { all: 0, warn: 0, stale: 0, ok: 0 },
    unsentInvoices: { count: 0, amount: 0 },
    cash: { amount: 11120000, count: 8 },
  } as unknown as SalesOverview;

  it('opens the unpaid invoices of the chosen period', () => {
    show(
      <SalesOverviewReceivables data={overview} />,
      'period=custom&from=2026-11-01&to=2026-11-30'
    );
    fireEvent.click(screen.getByRole('button', { name: 'Lihat faktur belum lunas' }));
    expect(address()).toBe(
      '/sales?tab=issued&status=open&period=custom&from=2026-11-01&to=2026-11-30'
    );
  });

  it.each([
    ['', 'Kas diterima Des 2026', 'month'],
    ['period=lastMonth', 'Kas diterima Bulan lalu', 'lastMonth'],
    ['period=year', 'Kas diterima Tahun ini', 'year'],
  ])('names the period of the cash received for "%s"', (query, title, period) => {
    show(<SalesOverviewHighlights data={overview} onShowActions={() => undefined} />, query);
    fireEvent.click(screen.getByText(title));
    expect(address()).toBe(`/sales/payments?period=${period}`);
  });

  it('applies a typed date once, after the typing pauses', () => {
    vi.useFakeTimers();
    show(<SalesPeriodFilter />, 'period=custom&from=2026-12-01&to=2026-12-31');
    const before = address();
    const from = screen.getByLabelText('Periode: dari tanggal');
    const type = (value: string) => {
      fireEvent.change(from, { target: { value } });
      act(() => vi.advanceTimersByTime(300));
    };
    // the year passes through 0002, 0020 and 0202
    ['0002-11-05', '0020-11-05', '0202-11-05'].forEach(type);
    act(() => vi.advanceTimersByTime(2000));
    expect(address()).toBe(before);
    type('2026-11-05');
    expect(address()).toBe(before);
    act(() => vi.advanceTimersByTime(300));
    expect(address()).toBe('/?period=custom&from=2026-11-05&to=2026-12-31');
  });

  it('ignores a half filled date and shows the applied one again on leaving', () => {
    vi.useFakeTimers();
    show(<SalesPeriodFilter />, 'period=custom&from=2026-12-01&to=2026-12-31');
    const before = address();
    const from = screen.getByLabelText('Periode: dari tanggal');
    Object.defineProperty(from, 'validity', { value: { badInput: true } });
    fireEvent.change(from, { target: { value: '' } });
    act(() => vi.advanceTimersByTime(2000));
    expect(address()).toBe(before);
    fireEvent.blur(from);
    expect(from).toHaveValue('2026-12-01');
  });

  it('applies a date emptied part by part on leaving, and keeps the other date', () => {
    show(<SalesPeriodFilter />, 'period=custom&from=2026-12-01&to=2026-12-31');
    const from = screen.getByLabelText('Periode: dari tanggal');
    const validity = vi.spyOn(from as HTMLInputElement, 'validity', 'get');
    validity.mockReturnValue({ badInput: true } as ValidityState);
    fireEvent.change(from, { target: { value: '' } });
    validity.mockReturnValue({ badInput: false } as ValidityState);
    fireEvent.blur(from);
    expect(address()).toBe('/?period=custom&to=2026-12-31');
  });
});
