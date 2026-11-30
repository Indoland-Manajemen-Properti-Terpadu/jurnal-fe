import { fireEvent, screen } from '@testing-library/react';
import { render } from '@test-utils';
import { BillPriceChangeDialog } from './BillPriceChangeDialog';

describe('BillPriceChangeDialog', () => {
  it('sends the invoice total as price-change context, not a bill-preview comparison', () => {
    const onSubmit = vi.fn();
    render(
      <BillPriceChangeDialog
        opened
        orderNumber="PO/01"
        orderItems={[
          {
            id: 'item-1',
            description: 'Meja',
            quantity: 2,
            billedQty: 0,
            unitPrice: 100,
          },
        ]}
        invoiceNumber="INV-01"
        orderLoading={false}
        orderError={false}
        loading={false}
        onRetryOrder={vi.fn()}
        onClose={vi.fn()}
        onSubmit={onSubmit}
      />
    );

    fireEvent.change(screen.getByLabelText('Harga usulan — Meja'), { target: { value: '125' } });
    const totalLabel = screen.getByText('Total invoice vendor', { selector: 'label' });
    const totalInput = document.getElementById(totalLabel.getAttribute('for') ?? '');
    expect(totalInput).not.toBeNull();
    fireEvent.change(totalInput as HTMLInputElement, { target: { value: '250' } });
    const reasonLabel = screen.getByText('Alasan wajib', { selector: 'label' });
    const reasonInput = document.getElementById(reasonLabel.getAttribute('for') ?? '');
    expect(reasonInput).not.toBeNull();
    fireEvent.change(reasonInput as HTMLTextAreaElement, {
      target: { value: 'Harga vendor berubah' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Kirim pengajuan' }));

    expect(onSubmit).toHaveBeenCalledWith({
      items: [{ purchaseOrderItem: 'item-1', newUnitPrice: 125 }],
      reason: 'Harga vendor berubah',
      vendorInvoiceNumber: 'INV-01',
      vendorInvoiceTotal: 250,
    });
    expect(screen.getByText(/tidak membandingkan/i)).toBeInTheDocument();
  });
});
