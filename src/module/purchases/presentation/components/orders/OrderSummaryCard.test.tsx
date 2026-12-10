import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@test-utils';
import type {
  OrderAdvanceState,
  PurchaseBill,
  PurchaseOrder,
} from '@/module/purchases/domain/purchaseDocuments';
import { OrderSummaryCard } from './OrderSummaryCard';

const advanceState: OrderAdvanceState = {
  mode: 'BILL',
  amount: 3485400,
  paidAmount: 3485400,
  billed: true,
  paid: true,
  postedAmount: 3140000,
  recognizedAmount: 0,
  heldAmount: 3140000,
  step: 'PAID',
  stepLabel: 'DP sudah dibayar',
  canCreateBill: false,
  receiptAllowed: true,
  receiptBlockReason: null,
  bills: [{ id: 'advance-bill', number: 'FKT-DP/1', status: 'PAID' }],
  paymentRequests: [],
  paymentVouchers: [],
};

const order = {
  id: 'order-1',
  documentLabel: 'SPK',
  status: 'SENT',
  vendor: { name: 'Vendor' },
  date: '2026-12-01',
  expectedDate: null,
  purchaseRequestId: '',
  purchaseRequestNumber: '',
  paymentTermName: null,
  warranty: '',
  warehouse: null,
  deliveryAddress: '',
  withReceipt: true,
  isPriceIncludeTax: false,
  memo: '',
  sent: { byEmail: false, to: '', cc: [], note: '' },
  advance: { amount: 0, requested: 0, paid: 0, used: 0, available: 0 },
  advanceState,
  isService: true,
  items: [
    {
      id: 'order-advance-line',
      description: 'Uang muka',
      specification: '',
      quantity: 1,
      unitName: 'paket',
      unitPrice: 9000000,
      amount: 9000000,
      discountAmount: 0,
      taxAmount: 990000,
      tax: null,
      receivedQty: 0,
      billedQty: 1,
      billOnly: true,
      schedule: { kind: 'ADVANCE', seq: 1, of: 1, periodFrom: null, periodTo: null },
    },
  ],
} as unknown as PurchaseOrder;

const bill = (id: string, amount: number, discountAmount: number, taxAmount: number) =>
  ({
    id,
    items: [{ amount, discountAmount, taxAmount }],
  }) as unknown as PurchaseBill;

describe('OrderSummaryCard', () => {
  const renderCard = (element: React.ReactNode) =>
    render(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter>{element}</MemoryRouter>
      </QueryClientProvider>
    );

  it('shows the effective payment term returned after DP cancellation', () => {
    renderCard(
      <OrderSummaryCard
        order={{ ...order, effectivePaymentTermLabel: 'Pembayaran di akhir' }}
        orderBills={[]}
      />
    );

    expect(screen.getByText('Termin Pembayaran').parentElement).toHaveTextContent(
      'Pembayaran di akhir'
    );
  });

  it('uses matching advance bill lines for the breakdown and keeps paid and held amounts', () => {
    renderCard(
      <OrderSummaryCard
        order={order}
        orderBills={[
          bill('advance-bill', 3240000, 100000, 345400),
          bill('term-bill', 90000000, 0, 9900000),
        ]}
      />
    );

    expect(screen.getByText('Harga DP sebelum diskon').parentElement).toHaveTextContent(
      /3\.240\.000/
    );
    expect(screen.getByText('Diskon DP').parentElement).toHaveTextContent(/100\.000/);
    expect(screen.getByText('DPP DP setelah diskon').parentElement).toHaveTextContent(
      /3\.140\.000/
    );
    expect(screen.getByText('PPN DP').parentElement).toHaveTextContent(/345\.400/);
    expect(screen.getByText('DP sudah dibayar (100%)').parentElement).toHaveTextContent(
      /3\.485\.400/
    );
    expect(screen.getByText(/Belum dikompensasi/)).toHaveTextContent(/3\.140\.000/);
    expect(screen.getByRole('progressbar', { name: /DP sudah dibayar/ })).toHaveAttribute(
      'aria-valuenow',
      '100'
    );
  });
});
