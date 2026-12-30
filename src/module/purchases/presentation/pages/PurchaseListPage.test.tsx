import { render, screen, userEvent } from '@test-utils';
import type { PurchaseRequest } from '@/module/purchases/domain/purchaseRequest';
import PurchaseListPage from '@/module/purchases/presentation/pages/PurchaseListPage';

const { navigate, useRequests, can } = vi.hoisted(() => ({
  navigate: vi.fn(),
  useRequests: vi.fn(),
  can: vi.fn(() => true),
}));

vi.mock('react-router-dom', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react-router-dom')>();
  return { ...actual, useNavigate: () => navigate };
});
vi.mock('@tanstack/react-query', () => ({
  useIsFetching: () => 0,
  useQueryClient: () => ({ invalidateQueries: vi.fn() }),
}));
vi.mock('@/module/purchases/presentation/hooks/usePurchaseAccess', () => ({
  usePurchaseAccess: () => ({ isLoading: false, can }),
}));
vi.mock('@/module/purchases/presentation/hooks/usePurchaseScope', () => ({
  usePurchaseScope: () => ({}),
}));
vi.mock('@/module/purchases/presentation/components/shared/PageFrame', () => ({
  PageFrame: ({ actions, children }: { actions: React.ReactNode; children: React.ReactNode }) => (
    <div>
      <div>{actions}</div>
      {children}
    </div>
  ),
}));
vi.mock('@/module/purchases/presentation/components/hub/ListActionsDialog', () => ({
  ListActionsDialog: () => null,
}));
vi.mock('@/module/purchases/presentation/hooks/usePurchaseQueries', () => ({
  useRequests,
}));
vi.mock('@/module/purchases/presentation/components/lists/BillList', () => ({
  BillList: () => null,
}));
vi.mock('@/module/purchases/presentation/components/lists/OrderList', () => ({
  OrderList: () => null,
}));
vi.mock('@/module/purchases/presentation/components/lists/PaymentRequestList', () => ({
  PaymentRequestList: () => null,
}));
vi.mock('@/module/purchases/presentation/components/lists/ReceiptList', () => ({
  ReceiptList: () => null,
}));
vi.mock('@/module/purchases/presentation/components/lists/RequestList', () => ({
  RequestList: () => null,
}));
vi.mock('@/module/purchases/presentation/components/lists/ReturnList', () => ({
  ReturnList: () => null,
}));
vi.mock('@/module/purchases/presentation/components/receipts/OrderPickerDialog', () => ({
  OrderPickerDialog: () => null,
}));
vi.mock('@/module/purchases/presentation/components/requests/RequestImportModal', () => ({
  RequestImportModal: () => null,
}));
vi.mock('@/module/purchases/presentation/components/orders/ReorderDialog', () => ({
  ReorderDialog: () => null,
}));
vi.mock('@/module/purchases/presentation/components/returns/BillPickerDialog', () => ({
  BillPickerDialog: () => null,
}));

const request = (
  id: string,
  number: string,
  readyForOrder: boolean,
  orders: PurchaseRequest['orders'] = []
): PurchaseRequest =>
  ({
    id,
    number,
    purpose: `Permintaan ${number}`,
    status: 'IN_PROCUREMENT',
    statusLabel: 'Pengadaan disetujui',
    route: 'SINGLE',
    readyForOrder,
    orders,
  }) as unknown as PurchaseRequest;

const requestQuery = (items: PurchaseRequest[]) =>
  ({ data: { items }, isLoading: false, isFetching: false, isError: false }) as never;

const openNewOrderPicker = async () => {
  const user = userEvent.setup();
  await user.click(screen.getByRole('button', { name: 'Buat Pesanan' }));
  await user.click(await screen.findByRole('menuitem', { name: /Pesanan baru/ }));
};

describe('PurchaseListPage, new order', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    can.mockReturnValue(true);
    useRequests.mockReturnValue(requestQuery([]));
  });

  it('opens the price-change approval queue from Pesanan, not other list headers', async () => {
    const view = render(<PurchaseListPage tab="orders" />);
    await userEvent
      .setup()
      .click(screen.getByRole('button', { name: 'Persetujuan perubahan harga' }));
    expect(navigate).toHaveBeenCalledWith('/purchases/price-changes');
    view.rerender(<PurchaseListPage tab="requests" />);
    expect(screen.queryByRole('button', { name: 'Persetujuan perubahan harga' })).toBeNull();
  });

  it('opens approved requests without an order and routes the chosen request to its detail', async () => {
    useRequests.mockReturnValue(
      requestQuery([
        request('ready', 'FPPBJ/2026/11/0003', true),
        request('not-ready', 'FPPBJ/2026/11/0004', false),
        request('has-order', 'FPPBJ/2026/11/0005', true, [
          { id: 'po1', number: 'PO/2026/11/0001', isService: false, total: 100, status: 'DRAFT' },
        ]),
      ])
    );
    render(<PurchaseListPage tab="orders" />);

    await openNewOrderPicker();

    expect(await screen.findByText('PO · pilih pengadaan yang disetujui')).toBeInTheDocument();
    expect(useRequests).toHaveBeenCalledWith(
      expect.objectContaining({ hasPO: false, page: 1, limit: 50 }),
      true
    );
    expect(screen.getByRole('button', { name: /FPPBJ\/2026\/11\/0003/ })).toBeInTheDocument();
    expect(screen.queryByText('FPPBJ/2026/11/0004')).not.toBeInTheDocument();
    expect(screen.queryByText('FPPBJ/2026/11/0005')).not.toBeInTheDocument();

    await userEvent.setup().click(screen.getByRole('button', { name: /FPPBJ\/2026\/11\/0003/ }));

    expect(navigate).toHaveBeenCalledWith('/purchases/requests/ready');
  });

  it('explains when no approved request without an order is available', async () => {
    useRequests.mockReturnValue(requestQuery([]));
    render(<PurchaseListPage tab="orders" />);

    await openNewOrderPicker();

    expect(
      await screen.findByText('Belum ada pengadaan disetujui yang belum dibuat PO/SPK.')
    ).toBeInTheDocument();
  });
});
