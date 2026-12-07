import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { render, screen } from '@test-utils';
import PaymentRequestFormPage from './PaymentRequestFormPage';

const { billQuery } = vi.hoisted(() => ({ billQuery: vi.fn() }));

vi.mock('@/module/purchases/presentation/hooks/usePurchaseAccess', () => ({
  usePurchaseAccess: () => ({ can: () => true, isLoading: false }),
}));

vi.mock('@/module/purchases/presentation/hooks/usePurchaseQueries', () => ({
  useBill: billQuery,
  useOrder: () => ({ isLoading: false, isError: false, data: undefined }),
  usePaymentRequest: () => ({ isLoading: false, isError: false, data: undefined }),
}));

vi.mock(
  '@/module/purchases/presentation/components/paymentRequests/PaymentRequestFormBody',
  () => ({
    PaymentRequestFormBody: (props: Record<string, unknown>) => (
      <pre data-testid="form-props">{JSON.stringify(props)}</pre>
    ),
  })
);

describe('PaymentRequestFormPage', () => {
  beforeEach(() => {
    billQuery.mockReturnValue({
      data: {
        id: 'bill-dp',
        status: 'VERIFIED',
        requestableAmount: 754800,
        paymentStages: [{ kind: 'ADVANCE', label: 'Uang muka' }],
        vendor: { id: 'vendor-1', name: 'Vendor DP' },
      },
      isLoading: false,
      isError: false,
    });
  });

  it('passes a DP invoice source to the settlement form', () => {
    render(
      <MemoryRouter initialEntries={['/purchases/payments/new?bill=bill-dp']}>
        <Routes>
          <Route path="/purchases/payments/new" element={<PaymentRequestFormPage />} />
        </Routes>
      </MemoryRouter>
    );

    const props = JSON.parse(screen.getByTestId('form-props').textContent ?? '{}') as {
      advanceBillId?: string;
      initial: { kind: string; amounts: Record<string, number> };
    };
    expect(props.advanceBillId).toBe('bill-dp');
    expect(props.initial.kind).toBe('SETTLEMENT');
    expect(props.initial.amounts).toEqual({ 'bill-dp': 754800 });
  });

  it('leaves a regular bill on the settlement source', () => {
    billQuery.mockReturnValue({
      data: {
        id: 'bill-term',
        status: 'VERIFIED',
        requestableAmount: 900000,
        paymentStages: [{ kind: 'TERM', label: 'Pelunasan' }],
        vendor: { id: 'vendor-1', name: 'Vendor' },
      },
      isLoading: false,
      isError: false,
    });

    render(
      <MemoryRouter initialEntries={['/purchases/payments/new?bill=bill-term']}>
        <Routes>
          <Route path="/purchases/payments/new" element={<PaymentRequestFormPage />} />
        </Routes>
      </MemoryRouter>
    );

    const props = JSON.parse(screen.getByTestId('form-props').textContent ?? '{}') as {
      advanceBillId?: string;
    };
    expect(props.advanceBillId).toBeUndefined();
  });
});
