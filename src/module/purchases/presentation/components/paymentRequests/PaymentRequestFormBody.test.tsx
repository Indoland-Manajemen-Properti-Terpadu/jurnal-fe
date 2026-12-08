import { MemoryRouter } from 'react-router-dom';
import { act, fireEvent, screen } from '@testing-library/react';
import { render } from '@test-utils';
import {
  emptyPaymentRequestForm,
  type PaymentRequest,
} from '@/module/purchases/domain/paymentRequest';
import { PaymentRequestFormBody } from './PaymentRequestFormBody';

vi.mock('@/module/purchases/presentation/components/shared/format', async (importOriginal) => {
  const actual =
    await importOriginal<
      typeof import('@/module/purchases/presentation/components/shared/format')
    >();
  return { ...actual, todayIso: () => '2026-11-30' };
});

const {
  create,
  createWithAttachments,
  update,
  upload,
  useOpenBillsOfVendors,
  useOrders,
  usePaymentRequestVendorOptions,
  usePaymentRequestFundingOptions,
} = vi.hoisted(() => ({
  create: vi.fn(),
  createWithAttachments: vi.fn(),
  update: vi.fn(),
  upload: vi.fn(),
  useOpenBillsOfVendors: vi.fn(),
  useOrders: vi.fn(),
  usePaymentRequestVendorOptions: vi.fn(),
  usePaymentRequestFundingOptions: vi.fn(),
}));

vi.mock('@/module/purchases/presentation/hooks/usePurchaseMutations', () => ({
  useCreatePaymentRequest: () => ({ isPending: false, mutateAsync: create }),
  useCreatePaymentRequestWithAttachments: () => ({
    isPending: false,
    mutateAsync: createWithAttachments,
  }),
  useUpdatePaymentRequest: () => ({ isPending: false, mutateAsync: update }),
  useUploadAttachments: () => ({ isPending: false, mutateAsync: upload }),
}));

vi.mock('@/module/purchases/presentation/hooks/usePurchaseQueries', () => ({
  useOpenBillsOfVendors,
  useOrders,
  usePaymentRequestVendorOptions,
  usePaymentRequestFundingOptions,
}));

vi.mock('@/module/contacts', () => ({
  fetchContact: vi.fn().mockResolvedValue({ displayName: 'Vendor', bankAccounts: [] }),
}));

vi.mock('@tanstack/react-query', () => ({
  keepPreviousData: vi.fn(),
  useQuery: () => ({ data: undefined, isLoading: false, isError: false }),
  useQueries: () => [],
}));

vi.mock(
  '@/module/purchases/presentation/components/paymentRequests/PaymentRequestAmountFields',
  () => ({
    PaymentRequestAmountFields: () => <div />,
  })
);

vi.mock(
  '@/module/purchases/presentation/components/paymentRequests/PaymentRequestProformaFiles',
  () => ({
    PaymentRequestProformaFiles: ({ onChange }: { onChange: (files: File[]) => void }) => (
      <button
        type="button"
        onClick={() =>
          onChange([new File(['proforma'], 'proforma.pdf', { type: 'application/pdf' })])
        }
      >
        Add proforma
      </button>
    ),
  })
);

vi.mock('@/module/purchases/presentation/components/shared/LookupSelects', () => ({
  SupplierSelect: () => <div />,
  SupplierMultiSelect: () => <div />,
}));

vi.mock('@/module/purchases/presentation/components/shared/FormFrame', () => ({
  FormFrame: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

describe('PaymentRequestFormBody', () => {
  beforeEach(() => {
    create.mockReset().mockResolvedValue({ id: 'request-1' });
    createWithAttachments.mockReset().mockResolvedValue({ id: 'request-1' });
    update.mockReset().mockResolvedValue({ id: 'request-1' });
    upload.mockReset().mockResolvedValue(undefined);
    useOpenBillsOfVendors.mockReturnValue({ items: [] });
    usePaymentRequestVendorOptions.mockReturnValue({ data: [], isLoading: false, isError: false });
    usePaymentRequestFundingOptions.mockReturnValue({
      data: { precision: 2, accounts: [] },
      isLoading: false,
      isError: false,
    });
    useOrders.mockReturnValue({
      data: {
        items: [
          {
            id: 'order-1',
            advance: { available: 250000 },
            advanceState: { mode: 'REQUEST', paid: false },
          },
        ],
      },
    });
  });

  it('creates a new DP with selected proforma files in one mutation', async () => {
    usePaymentRequestFundingOptions.mockReturnValue({
      data: {
        precision: 2,
        accounts: [
          {
            account: { id: 'bank-1', name: 'Bank', accountNumber: '1' },
            balance: 200000,
            needed: 120000,
            shortage: 0,
            sufficient: true,
          },
        ],
      },
      isLoading: false,
      isError: false,
    });
    render(
      <MemoryRouter>
        <PaymentRequestFormBody
          initial={{
            ...emptyPaymentRequestForm('DP'),
            purchaseOrderId: 'order-1',
            advanceAmount: 120000,
            paymentSchedule: '2026-12-08',
            depositAccountId: 'bank-1',
          }}
          initialVendor={{ id: 'vendor-1', name: 'Vendor', npwp: null, paymentTermDays: null }}
        />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Lanjut' }));
    fireEvent.click(screen.getByRole('button', { name: 'Lanjut' }));
    fireEvent.click(screen.getByRole('button', { name: 'Add proforma' }));
    fireEvent.click(screen.getByRole('button', { name: 'Simpan Payment Request' }));

    expect(
      await screen.findByRole('button', { name: 'Simpan Payment Request' })
    ).toBeInTheDocument();
    expect(createWithAttachments).toHaveBeenCalledWith({
      input: expect.objectContaining({ kind: 'DP', purchaseOrder: 'order-1', amount: 120000 }),
      files: [expect.objectContaining({ name: 'proforma.pdf' })],
    });
    expect(create).not.toHaveBeenCalled();
    expect(upload).not.toHaveBeenCalled();
  });

  it('shows bill selection in step one and moves to amount allocation in step two', () => {
    useOpenBillsOfVendors.mockReturnValue({
      isLoading: false,
      items: [
        {
          id: 'bill-1',
          number: 'FKT/2026/11/0001',
          vendorInvoiceNumber: 'INV-1',
          dueDate: '2026-12-01',
          displayStatus: 'UNPAID',
          displayStatusLabel: 'Belum dibayar',
          statusLabel: 'Terverifikasi',
          status: 'VERIFIED',
          remainingAmount: 500000,
          requestableAmount: 500000,
          vendor: { id: 'vendor-1', name: 'Vendor' },
        },
      ],
    });

    render(
      <MemoryRouter>
        <PaymentRequestFormBody
          initial={emptyPaymentRequestForm('SETTLEMENT')}
          initialVendor={{ id: 'vendor-1', name: 'Vendor', npwp: null, paymentTermDays: null }}
        />
      </MemoryRouter>
    );

    expect(screen.getByRole('columnheader', { name: 'Sisa hutang' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('checkbox', { name: 'Pilih faktur FKT/2026/11/0001' }));
    fireEvent.click(screen.getByRole('button', { name: 'Lanjut' }));

    expect(screen.getAllByText('Nominal').length).toBeGreaterThan(1);
  });

  it('keeps the final action disabled when the selected account is underfunded', () => {
    usePaymentRequestFundingOptions.mockReturnValue({
      data: {
        precision: 2,
        accounts: [
          {
            account: { id: 'bank-1', name: 'Bank', accountNumber: '1' },
            balance: 0,
            needed: 120000,
            shortage: 120000,
            sufficient: false,
          },
        ],
      },
      isLoading: false,
      isError: false,
    });
    render(
      <MemoryRouter>
        <PaymentRequestFormBody
          initial={{
            ...emptyPaymentRequestForm('DP'),
            purchaseOrderId: 'order-1',
            advanceAmount: 120000,
            paymentSchedule: '2026-12-08',
            depositAccountId: 'bank-1',
          }}
          initialVendor={{ id: 'vendor-1', name: 'Vendor', npwp: null, paymentTermDays: null }}
        />
      </MemoryRouter>
    );
    fireEvent.click(screen.getByRole('button', { name: 'Lanjut' }));
    fireEvent.click(screen.getByRole('button', { name: 'Lanjut' }));
    expect(screen.getByRole('button', { name: 'Simpan Payment Request' })).toBeDisabled();
    expect(create).not.toHaveBeenCalled();
  });

  it('requires a proforma file for an advance request', () => {
    usePaymentRequestFundingOptions.mockReturnValue({
      data: {
        precision: 2,
        accounts: [
          {
            account: { id: 'bank-1', name: 'Bank', accountNumber: '1' },
            balance: 200000,
            needed: 120000,
            shortage: 0,
            sufficient: true,
          },
        ],
      },
      isLoading: false,
      isError: false,
    });
    render(
      <MemoryRouter>
        <PaymentRequestFormBody
          initial={{
            ...emptyPaymentRequestForm('DP'),
            purchaseOrderId: 'order-1',
            advanceAmount: 120000,
            paymentSchedule: '2026-12-08',
            depositAccountId: 'bank-1',
          }}
          initialVendor={{ id: 'vendor-1', name: 'Vendor', npwp: null, paymentTermDays: null }}
        />
      </MemoryRouter>
    );
    fireEvent.click(screen.getByRole('button', { name: 'Lanjut' }));
    fireEvent.click(screen.getByRole('button', { name: 'Lanjut' }));
    expect(screen.getByRole('button', { name: 'Simpan Payment Request' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Add proforma' }));
    expect(screen.getByRole('button', { name: 'Simpan Payment Request' })).toBeEnabled();
  });

  it('keeps the original transaction date when editing a draft', async () => {
    usePaymentRequestFundingOptions.mockReturnValue({
      data: {
        precision: 2,
        accounts: [
          {
            account: { id: 'bank-1', name: 'Bank', accountNumber: '1' },
            balance: 200000,
            needed: 120000,
            shortage: 0,
            sufficient: true,
          },
        ],
      },
      isLoading: false,
      isError: false,
    });
    const editing = {
      id: 'request-1',
      number: 'PR/01',
      date: '2026-11-21',
      kind: 'DP',
      status: 'DRAFT',
      amount: 120000,
      vendorTotals: [],
      items: [],
      attachments: [{ id: 'file-1', name: 'proforma.pdf', url: '/proforma.pdf' }],
    } as unknown as PaymentRequest;

    render(
      <MemoryRouter>
        <PaymentRequestFormBody
          initial={{
            ...emptyPaymentRequestForm('DP'),
            purchaseOrderId: 'order-1',
            advanceAmount: 120000,
            paymentSchedule: '2026-12-08',
            depositAccountId: 'bank-1',
          }}
          initialVendor={{ id: 'vendor-1', name: 'Vendor', npwp: null, paymentTermDays: null }}
          editing={editing}
        />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Lanjut' }));
    fireEvent.click(screen.getByRole('button', { name: 'Lanjut' }));
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Simpan Perubahan' }));
      await Promise.resolve();
    });

    expect(update).toHaveBeenCalledWith({
      id: 'request-1',
      input: expect.objectContaining({ transactionDate: '2026-11-21' }),
    });
  });
});
