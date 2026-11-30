import { screen } from '@testing-library/react';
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

  it('keeps the preview error visible without duplicating the price change action', () => {
    render(
      <BillPriceChangeState
        sourceIsManual={false}
        gate={gate}
        orderId="order-1"
        orderNumber="PO/01"
        previewReady={false}
        previewLoading={false}
        previewError
        previewErrorMessage="SPK memiliki baris yang belum siap ditagih."
        refreshLoading={false}
        onRefresh={vi.fn()}
      />
    );

    expect(screen.getByText(/Pratinjau faktur gagal dimuat/i)).toBeInTheDocument();
    expect(screen.getByText('SPK memiliki baris yang belum siap ditagih.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Ubah harga PO\/SPK/i })).not.toBeInTheDocument();
  });

  it('does not show a loading state when the preview was skipped for zero quantity', () => {
    render(
      <BillPriceChangeState
        sourceIsManual={false}
        gate={{ ...gate, canRequest: false, canSave: false }}
        orderNumber="PO/01"
        previewReady={false}
        previewLoading={false}
        previewError={false}
        refreshLoading={false}
        onRefresh={vi.fn()}
      />
    );

    expect(screen.queryByText('Memuat pratinjau terbaru dari sistem…')).not.toBeInTheDocument();
  });
});
