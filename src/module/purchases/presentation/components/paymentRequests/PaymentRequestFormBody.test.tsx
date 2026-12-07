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
} = vi.hoisted(() => ({
  create: vi.fn(),
  createWithAttachments: vi.fn(),
  update: vi.fn(),
  upload: vi.fn(),
  useOpenBillsOfVendors: vi.fn(),
  useOrders: vi.fn(),
  usePaymentRequestVendorOptions: vi.fn(),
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
}));

vi.mock('@/module/contacts', () => ({
  fetchContact: vi.fn().mockResolvedValue({ displayName: 'Vendor', bankAccounts: [] }),
}));

vi.mock('@tanstack/react-query', () => ({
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
    render(
      <MemoryRouter>
        <PaymentRequestFormBody
          initial={{
            ...emptyPaymentRequestForm('DP'),
            purchaseOrderId: 'order-1',
            advanceAmount: 120000,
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

  it('shows a DP invoice source but creates a settlement for that bill', async () => {
    const vendor = { id: 'vendor-advance', name: 'Vendor DP', npwp: null, paymentTermDays: null };
    useOpenBillsOfVendors.mockReturnValue({
      isLoading: false,
      items: [
        {
          id: 'bill-dp',
          number: 'FKT/2026/12/0029',
          vendorInvoiceNumber: 'INV-DP',
          dueDate: '2026-12-15',
          displayStatus: 'UNPAID',
          displayStatusLabel: 'Belum dibayar',
          statusLabel: 'Terverifikasi',
          status: 'VERIFIED',
          remainingAmount: 754800,
          requestableAmount: 754800,
          paymentStages: [{ kind: 'ADVANCE', label: 'Uang muka' }],
          vendor: { id: vendor.id, name: vendor.name },
        },
        {
          id: 'bill-term',
          number: 'FKT/2026/12/0030',
          vendorInvoiceNumber: 'INV-TERM',
          dueDate: '2026-12-16',
          displayStatus: 'UNPAID',
          displayStatusLabel: 'Belum dibayar',
          statusLabel: 'Terverifikasi',
          status: 'VERIFIED',
          remainingAmount: 900000,
          requestableAmount: 900000,
          paymentStages: [{ kind: 'TERM', label: 'Pelunasan' }],
          vendor: { id: vendor.id, name: vendor.name },
        },
      ],
    });
    usePaymentRequestVendorOptions.mockImplementation((source: string) => ({
      data: source === 'ADVANCE' ? [vendor] : [],
      isLoading: false,
      isError: false,
    }));

    render(
      <MemoryRouter>
        <PaymentRequestFormBody
          initial={{
            ...emptyPaymentRequestForm('SETTLEMENT'),
            amounts: { 'bill-dp': 754800 },
          }}
          initialVendor={vendor}
          advanceBillId="bill-dp"
        />
      </MemoryRouter>
    );

    expect(screen.getByRole('button', { name: /Uang muka \(DP\)/ })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    expect(screen.getByText('Pembayaran faktur DP')).toBeInTheDocument();
    expect(screen.getAllByText('FKT/2026/12/0029').length).toBeGreaterThan(0);
    expect(screen.queryByText('FKT/2026/12/0030')).not.toBeInTheDocument();
    expect(usePaymentRequestVendorOptions).toHaveBeenCalledWith('REGULAR', false);
    expect(usePaymentRequestVendorOptions).toHaveBeenCalledWith('ADVANCE');

    fireEvent.click(screen.getByRole('button', { name: 'Lanjut' }));
    fireEvent.click(screen.getByRole('button', { name: 'Lanjut' }));
    fireEvent.click(screen.getByRole('button', { name: 'Simpan Payment Request' }));

    expect(
      await screen.findByRole('button', { name: 'Simpan Payment Request' })
    ).toBeInTheDocument();
    expect(create).toHaveBeenCalledWith({
      kind: 'SETTLEMENT',
      transactionDate: '2026-11-30',
      items: [{ bill: 'bill-dp', amount: 754800 }],
      vendors: ['vendor-advance'],
    });
  });

  it('keeps the original transaction date when editing a draft', async () => {
    const editing = {
      id: 'request-1',
      number: 'PR/01',
      date: '2026-11-21',
      kind: 'DP',
      status: 'DRAFT',
      amount: 120000,
      vendorTotals: [],
      items: [],
      attachments: [],
    } as unknown as PaymentRequest;

    render(
      <MemoryRouter>
        <PaymentRequestFormBody
          initial={{
            ...emptyPaymentRequestForm('DP'),
            purchaseOrderId: 'order-1',
            advanceAmount: 120000,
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
