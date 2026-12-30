import { MemoryRouter } from 'react-router-dom';
import { render, screen, userEvent } from '@test-utils';
import { PaySaleModal } from './PaySaleModal';

const idle = { data: undefined, isLoading: false, isError: false, isSuccess: false };
vi.mock('../hooks/useSaleQueries', () => ({
  useDepositAccounts: () => idle,
  useOverpaymentAccount: () => idle,
  usePaymentMethods: () => idle,
  useSaleDetail: () => idle,
}));
vi.mock('./shared/SaleTagField', () => ({ SaleTagField: () => null }));
vi.mock('./pay/PaymentAllocation', () => ({ PaymentAllocation: () => null }));

const sale = {
  id: 's1',
  remainingAmount: 50_000,
  transactionNumber: 'INV-1',
  finalAmount: 50_000,
  returnedAmount: 0,
  outstandingLateFee: 0,
  transactionDate: '2026-12-01',
  taxBreakdown: [],
  customer: { id: 'c1', displayName: 'PT Uji' },
  items: [],
};

describe('PaySaleModal amount', () => {
  it.each([
    ['10.000', '10.000'],
    ['2,5', '2,5'],
    // A lone minus used to reach the totals as NaN and took the whole page down.
    ['-', ''],
  ])('shows a typed %s as %s', async (typed, shown) => {
    render(
      <MemoryRouter>
        <PaySaleModal opened sale={sale} onClose={vi.fn()} onSubmit={vi.fn()} />
      </MemoryRouter>
    );
    const field = await screen.findByRole('textbox', { name: /Jumlah/ });

    await userEvent.clear(field);
    await userEvent.type(field, typed);

    expect(field).toHaveValue(shown);
  });
});
