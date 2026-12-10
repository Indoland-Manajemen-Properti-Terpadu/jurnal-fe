import type { ReactNode } from 'react';
import { render, screen, waitFor, within } from '@test-utils';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fetchContact, type Contact } from '@/module/contacts';
import type { PaymentRequest } from '@/module/purchases/domain/paymentRequest';
import {
  PaymentRequestPayeesCard,
  PaymentRequestFundingSourceCard,
} from './PaymentRequestFundingDetails';

vi.mock('@/module/contacts', () => ({ fetchContact: vi.fn() }));

const fetchContactMock = vi.mocked(fetchContact);

const makeDoc = (overrides: Partial<PaymentRequest> = {}): PaymentRequest =>
  ({
    status: 'PAID',
    vendor: { id: 'vendor-1', name: 'PT Contoh', paymentTermDays: null, npwp: null },
    vendorTotals: [],
    items: [
      {
        vendorId: 'vendor-1',
        bill: { id: 'bill-1', number: 'FKT/2026/12/0001' },
      },
    ],
    ...overrides,
  }) as unknown as PaymentRequest;

const contact = (bankAccounts: Contact['bankAccounts']): Contact => ({ bankAccounts }) as Contact;

const bill = (id: string, number: string) => ({
  id,
  number,
  vendorInvoiceNumber: '',
  dueDate: null,
  finalAmount: 0,
  remainingAmount: 0,
  status: 'VERIFIED',
});

const renderWithQueries = (ui: ReactNode) =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      {ui}
    </QueryClientProvider>
  );

describe('PaymentRequestFundingSourceCard', () => {
  it('shows the selected source account and current balance', () => {
    render(
      <PaymentRequestFundingSourceCard
        accountLabel="1-10004 · BCA Operasional"
        balance={1_250_000}
        showBalance
      />
    );

    expect(screen.getByText('Sumber pembayaran')).toBeInTheDocument();
    expect(screen.getByText('Rekening yang dipilih untuk membayar PR ini')).toBeInTheDocument();
    expect(screen.getByText('Dibayarkan dari')).toBeInTheDocument();
    expect(screen.getByText('1-10004 · BCA Operasional')).toBeInTheDocument();
    expect(screen.getByText('Saldo rekening saat ini')).toBeInTheDocument();
    expect(screen.getByText(/Rp\s*1\.250\.000/)).toBeInTheDocument();
  });

  it('does not turn a missing or hidden balance into zero', () => {
    const { rerender } = render(
      <PaymentRequestFundingSourceCard accountLabel="BCA Operasional" balance={null} showBalance />
    );

    expect(screen.getByText('Belum tersedia')).toBeInTheDocument();
    expect(screen.queryByText(/Rp\s*0/)).not.toBeInTheDocument();

    rerender(
      <PaymentRequestFundingSourceCard
        accountLabel="BCA Operasional"
        balance={750}
        showBalance={false}
      />
    );
    expect(screen.getByText('Belum tersedia')).toBeInTheDocument();
    expect(screen.queryByText(/Rp\s*750/)).not.toBeInTheDocument();
  });
});

describe('PaymentRequestPayeesCard', () => {
  beforeEach(() => {
    fetchContactMock.mockReset();
  });

  it('shows each vendor, its bills, and its single complete destination account', async () => {
    fetchContactMock.mockResolvedValue(
      contact([
        {
          bankName: 'Bank Contoh',
          accountNumber: '1234567890',
          accountHolder: 'PT Contoh',
        },
      ])
    );

    renderWithQueries(<PaymentRequestPayeesCard doc={makeDoc()} />);

    expect(screen.getByText('Penerima pembayaran')).toBeInTheDocument();
    expect(screen.getByText('Rekening tujuan untuk setiap vendor')).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Vendor' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Rekening tujuan' })).toBeInTheDocument();

    await screen.findByText('Bank Contoh · 1234567890');
    const row = screen.getByRole('row', { name: /PT Contoh/ });
    expect(within(row).getByText('FKT/2026/12/0001')).toBeInTheDocument();
    expect(within(row).getByText('Bank Contoh · 1234567890')).toBeInTheDocument();
    expect(within(row).getByText('a.n. PT Contoh')).toBeInTheDocument();
  });

  it('uses complete bank accounts already included in the request detail', () => {
    renderWithQueries(
      <PaymentRequestPayeesCard
        doc={makeDoc({
          vendorBankAccounts: [
            {
              vendorId: 'vendor-1',
              vendorName: 'PT Contoh',
              bankAccounts: [
                {
                  bankName: 'Bank Tersimpan',
                  accountNumber: '998877',
                  accountHolder: 'PT Contoh',
                  branch: '',
                },
              ],
            },
          ],
        })}
      />
    );

    expect(screen.getByText('Bank Tersimpan · 998877')).toBeInTheDocument();
    expect(fetchContactMock).not.toHaveBeenCalled();
  });

  it('groups bills per vendor and does not guess when a vendor has several complete accounts', async () => {
    fetchContactMock.mockImplementation(async (id) =>
      id === 'vendor-1'
        ? contact([
            { bankName: 'Bank A', accountNumber: '111', accountHolder: 'PT Contoh' },
            { bankName: 'Bank B', accountNumber: '222', accountHolder: 'PT Contoh' },
          ])
        : contact([{ bankName: 'Bank C', accountNumber: '333', accountHolder: 'CV Contoh' }])
    );

    renderWithQueries(
      <PaymentRequestPayeesCard
        doc={makeDoc({
          isMultiVendor: true,
          vendorTotals: [
            {
              vendorId: 'vendor-1',
              vendorName: 'PT Contoh',
              amount: 500,
              billCount: 2,
              voucher: null,
            },
            {
              vendorId: 'vendor-2',
              vendorName: 'CV Contoh',
              amount: 750,
              billCount: 1,
              voucher: null,
            },
          ],
          items: [
            {
              vendorId: 'vendor-1',
              bill: bill('bill-1', 'FKT/001'),
              amount: 0,
              paymentStages: [],
            },
            {
              vendorId: 'vendor-1',
              bill: bill('bill-2', 'FKT/002'),
              amount: 0,
              paymentStages: [],
            },
            {
              vendorId: 'vendor-2',
              bill: bill('bill-3', 'FKT/003'),
              amount: 0,
              paymentStages: [],
            },
          ],
        })}
      />
    );

    await screen.findByText('Beberapa rekening tersimpan');
    const rows = screen.getAllByRole('row');
    const firstVendor = within(rows[1]);
    const secondVendor = within(rows[2]);
    expect(firstVendor.getByText('PT Contoh')).toBeInTheDocument();
    expect(firstVendor.getByText('FKT/001, FKT/002')).toBeInTheDocument();
    expect(firstVendor.getByText('Beberapa rekening tersimpan')).toBeInTheDocument();
    expect(firstVendor.queryByText('111')).not.toBeInTheDocument();
    expect(firstVendor.queryByText('222')).not.toBeInTheDocument();
    expect(secondVendor.getByText('CV Contoh')).toBeInTheDocument();
    expect(secondVendor.getByText('Bank C · 333')).toBeInTheDocument();
    await waitFor(() => expect(fetchContactMock).toHaveBeenCalledTimes(2));
  });
});
