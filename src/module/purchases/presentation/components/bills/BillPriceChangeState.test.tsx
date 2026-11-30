import { fireEvent, screen } from '@testing-library/react';
import { render } from '@test-utils';
import type { BillPriceChangeGate } from '@/module/purchases/domain/billPriceChangeGate';
import { BillPriceChangeState } from './BillPriceChangeState';

describe('BillPriceChangeState', () => {
  const gate: BillPriceChangeGate = {
    priceChangePending: false,
    splitOrders: false,
    canSave: true,
    canRequest: true,
  };

  it('offers a price change action without comparing invoice totals', () => {
    const onRequest = vi.fn();
    render(
      <BillPriceChangeState
        sourceIsManual={false}
        gate={gate}
        orderId="order-1"
        orderNumber="PO/01"
        previewReady
        previewLoading={false}
        previewError={false}
        refreshLoading={false}
        requestDisabled={false}
        onRequest={onRequest}
        onRefresh={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Ajukan ubah harga PO/SPK' }));

    expect(onRequest).toHaveBeenCalledOnce();
    expect(screen.queryByText(/berbeda dari pratinjau sistem/i)).not.toBeInTheDocument();
  });
});
