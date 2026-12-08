import { screen } from '@testing-library/react';
import { render } from '@test-utils';
import {
  emptyPaymentRequestForm,
  type PaymentRequestFundingTransfer,
} from '@/module/purchases/domain/paymentRequest';
import { PaymentRequestSummary } from './PaymentRequestSummary';

const usePaymentRequestFundingTransfers = vi.fn();
vi.mock('./usePaymentRequestFundingTransfers', () => ({
  usePaymentRequestFundingTransfers: (...args: unknown[]) =>
    usePaymentRequestFundingTransfers(...args),
}));

const transfer = (journalId: string, amount: number): PaymentRequestFundingTransfer => ({
  journalId,
  transactionNumber: `TR/${journalId}`,
  transactionDate: '2026-12-08',
  status: 'ACTIVE',
  amount,
});

const values = {
  ...emptyPaymentRequestForm('SETTLEMENT'),
  depositAccountId: 'bank-1',
  fundingTransferJournalIds: ['journal-1', 'journal-2'],
};

describe('PaymentRequestSummary funding detail', () => {
  it('shows the sum of selected posted transfers separately from the vendor total', () => {
    usePaymentRequestFundingTransfers.mockReturnValue({
      transfers: [transfer('journal-1', 100000), transfer('journal-2', 50000)],
      isLoading: false,
      isError: false,
    });

    render(<PaymentRequestSummary values={values} total={120000} bills={[]} fundingOptions={[]} />);

    expect(screen.getByText('Pemindahan pembukuan')).toBeInTheDocument();
    expect(screen.getByText(/150\.000,00/)).toBeInTheDocument();
    expect(screen.getByText(/120\.000,00/)).toBeInTheDocument();
  });

  it('does not present a partial amount while a linked journal is unresolved', () => {
    usePaymentRequestFundingTransfers.mockReturnValue({
      transfers: [transfer('journal-1', 100000)],
      isLoading: true,
      isError: false,
    });

    render(<PaymentRequestSummary values={values} total={120000} bills={[]} fundingOptions={[]} />);

    expect(screen.getByText('Memuat nominal jurnal…')).toBeInTheDocument();
    expect(screen.queryByText(/100\.000,00/)).not.toBeInTheDocument();
  });
});
