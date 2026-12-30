import { MantineProvider, Table } from '@mantine/core';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { mapSaleDto } from '../../infrastructure/saleMapper';
import { formatIDR } from '../../domain/saleFormat';
import { SaleTableRow } from './SaleTableRow';
import { SalesPeriodFilter } from './shared/SalesPeriodFilter';

vi.mock('./list/SaleRowActions', () => ({ SaleRowActions: () => null }));

const show = (node: React.ReactNode, query = '') =>
  render(
    <MantineProvider>
      <MemoryRouter initialEntries={[`/?${query}`]}>{node}</MemoryRouter>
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
