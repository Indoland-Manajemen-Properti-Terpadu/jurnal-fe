import type { ReactNode } from 'react';
import { act, fireEvent, screen } from '@testing-library/react';
import { render } from '@test-utils';
import type { BillSourceDoc } from '@/module/purchases/domain/billSources';
import type { BillPreview } from '@/module/purchases/infrastructure/purchaseBillPreview';
import type { BillPricing } from './useBillPricing';
import { BillFormBody } from './BillFormBody';

const mocks = vi.hoisted(() => ({
  create: vi.fn(),
  sources: vi.fn(),
  preview: vi.fn(),
  navigate: vi.fn(),
}));

vi.mock('@/i18n', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('react-router-dom', () => ({ useNavigate: () => mocks.navigate }));
vi.mock('@mantine/hooks', () => ({ useDebouncedValue: (value: unknown) => [value] }));
vi.mock('@/module/purchases/presentation/hooks/usePurchaseQueries', () => ({
  useBillSources: mocks.sources,
  useBillPreview: mocks.preview,
}));
vi.mock('@/module/purchases/presentation/hooks/purchaseErrorMessage', () => ({
  usePurchaseErrorMessage: () => () => 'Preview gagal',
}));
vi.mock('@/module/purchases/presentation/hooks/usePurchaseMutations', () => ({
  useCreateBill: (onDone: (doc: { id: string; number: string }) => void) => ({
    isPending: false,
    mutateAsync: async (input: unknown) => {
      const doc = await mocks.create(input);
      onDone(doc);
      return doc;
    },
  }),
  useUploadBillFiles: () => ({ isPending: false, mutateAsync: vi.fn() }),
  useVerifyBill: () => ({ isPending: false, mutateAsync: vi.fn() }),
}));
vi.mock('./useUpdateBill', () => ({
  useUpdateBill: () => ({ isPending: false, mutate: vi.fn() }),
}));
vi.mock('./useBillPriceChange', () => ({
  useBillPriceChange: () => ({ gate: { canSave: true } }),
}));
vi.mock('@/module/purchases/presentation/components/shared/format', () => ({
  todayIso: () => '2026-12-07',
}));
vi.mock('@/module/purchases/presentation/components/shared/FormFrame', () => ({
  FormFrame: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));
vi.mock('./BillWizardSteps', () => ({
  BillWizardSteps: ({ onStepClick }: { onStepClick: (step: number) => void }) => (
    <button type="button" onClick={() => onStepClick(2)}>
      Go to items
    </button>
  ),
}));
vi.mock('./BillItemsStep', () => ({
  BillItemsStep: ({
    preview,
    pricing,
    footer,
  }: {
    preview?: BillPreview;
    pricing: BillPricing;
    footer: ReactNode;
  }) => (
    <div>
      <output data-testid="preview-state">{preview ? 'shown' : 'hidden'}</output>
      <output data-testid="preview-error">{String(pricing.previewError)}</output>
      {footer}
    </div>
  ),
}));
vi.mock('@/module/purchases/presentation/components/shared/wizard/WizardActionBar', () => ({
  WizardActionBar: ({ secondary }: { secondary?: { label: string; onClick: () => void } }) =>
    secondary ? (
      <button type="button" onClick={secondary.onClick}>
        {secondary.label}
      </button>
    ) : null,
}));
vi.mock('./BillDraftHeaderForm', () => ({ BillDraftHeaderForm: () => null }));
vi.mock('./BillDataStep', () => ({ BillDataStep: () => null }));
vi.mock('./BillSourceStep', () => ({ BillSourceStep: () => null }));
vi.mock('./BillVarianceDialog', () => ({ BillVarianceDialog: () => null }));
vi.mock('./BillPriceChangeDialogContainer', () => ({ BillPriceChangeDialogContainer: () => null }));

const order: BillSourceDoc = {
  id: 'order-1',
  number: 'PO/1',
  date: '2026-12-01',
  vendor: { id: 'vendor-1', name: 'Vendor 1', paymentTermDays: null, npwp: null },
  kind: 'GOODS',
  orderId: 'order-1',
  orderNumber: 'PO/1',
  termKey: 'term-1',
  termName: 'Net 30',
  term: {
    name: 'Net 30',
    description: '',
    dueDays: null,
    dueBasis: '',
    hasDueTerm: false,
    dueText: '',
  },
  dueDate: null,
  isPriceIncludeTax: false,
  lines: [
    {
      purchaseOrderItemId: 'item-1',
      receiptItemId: '',
      description: 'Barang',
      openQty: 1,
      unitPrice: 1000,
      taxRate: 0,
      schedule: { kind: 'FULL', seq: 1, of: 1, periodFrom: null, periodTo: null },
    },
  ],
  orderLines: [],
  hasAdvance: false,
  advanceOnlyPriceChangeEligible: false,
  selected: true,
};

const preview: BillPreview = {
  taxBase: 1000,
  taxAmount: 0,
  total: 1000,
  withholdingAmount: 0,
  retentionAmount: 0,
  finalAmount: 1000,
  dueDate: null,
  precision: null,
  advanceOnlyPriceChangeEligible: false,
  priceChangePending: false,
  pendingPriceChange: null,
};

describe('BillFormBody', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.create.mockReset();
    mocks.sources.mockReturnValue({ data: [order] });
    mocks.preview.mockReturnValue({
      data: preview,
      isFetching: false,
      isPlaceholderData: false,
      isPending: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    });
  });

  it('hides a late preview while saving and restores it after a rejected draft save', async () => {
    let rejectSave!: (error: Error) => void;
    mocks.create.mockImplementation(
      () =>
        new Promise((_resolve, reject) => {
          rejectSave = reject;
        })
    );

    render(<BillFormBody initialSource="ORDER" preselect={{ order: 'order-1' }} />);
    fireEvent.click(screen.getByRole('button', { name: 'Go to items' }));
    expect(screen.getByTestId('preview-state')).toHaveTextContent('shown');

    fireEvent.click(screen.getByRole('button', { name: 'common.saveDraft' }));
    expect(mocks.create).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('preview-state')).toHaveTextContent('hidden');

    await act(async () => {
      rejectSave(new Error('request failed'));
      await Promise.resolve();
    });

    expect(screen.getByTestId('preview-state')).toHaveTextContent('shown');
  });

  it('opens the saved bill once without showing a late preview error', async () => {
    let resolveSave!: (doc: { id: string; number: string }) => void;
    mocks.create.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveSave = resolve;
        })
    );

    const { rerender } = render(
      <BillFormBody initialSource="ORDER" preselect={{ order: 'order-1' }} />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Go to items' }));
    fireEvent.click(screen.getByRole('button', { name: 'common.saveDraft' }));
    expect(screen.getByTestId('preview-state')).toHaveTextContent('hidden');

    await act(async () => {
      resolveSave({ id: 'bill-1', number: 'FKT/1' });
      await Promise.resolve();
    });
    mocks.preview.mockReturnValue({
      data: undefined,
      isFetching: false,
      isPlaceholderData: false,
      isPending: false,
      isError: true,
      error: new Error('Sisa 0'),
      refetch: vi.fn(),
    });
    rerender(
      <>
        <BillFormBody initialSource="ORDER" preselect={{ order: 'order-1' }} />
      </>
    );

    expect(mocks.navigate).toHaveBeenCalledTimes(1);
    expect(mocks.navigate).toHaveBeenCalledWith('/purchases/bills/bill-1');
    expect(screen.getByTestId('preview-error')).toHaveTextContent('false');
  });
});
