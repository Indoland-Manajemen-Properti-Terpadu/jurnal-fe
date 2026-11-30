import { cleanup, fireEvent, screen } from '@testing-library/react';
import type { ComponentProps } from 'react';
import { render } from '@test-utils';
import { afterEach } from 'vitest';
import { BillPriceChangeDialog } from './BillPriceChangeDialog';

afterEach(cleanup);

const renderDialog = (overrides: Partial<ComponentProps<typeof BillPriceChangeDialog>> = {}) => {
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
      initialInvoiceTotal={250}
      billLines={[
        {
          purchaseOrderItemId: 'item-1',
          description: 'Meja',
          quantity: 2,
          unitPrice: 100,
          taxRate: 0,
        },
      ]}
      isPriceIncludeTax={false}
      discountType={null}
      discountValue={0}
      withholdingType={null}
      withholdingValue={0}
      precision={2}
      orderLoading={false}
      orderError={false}
      loading={false}
      onRetryOrder={vi.fn()}
      onClose={vi.fn()}
      onSubmit={onSubmit}
      {...overrides}
    />
  );
  return onSubmit;
};

describe('BillPriceChangeDialog', () => {
  it('shows invoice quantity, price impact and matching total, then keeps the API payload', () => {
    const onSubmit = renderDialog();

    expect(screen.getByText('Qty ditagih')).toBeInTheDocument();
    expect(screen.getByText('2')).toBeInTheDocument();
    expect(screen.getByText(/Total setelah harga baru/)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Harga di invoice — Meja'), {
      target: { value: '125' },
    });
    expect(screen.getByRole('row', { name: /Meja/ })).toHaveTextContent(/\+Rp\s*50/);
    expect(screen.getByText('Cocok dengan invoice vendor.')).toBeInTheDocument();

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
  });

  it('shows the difference when the proposed total does not match the vendor invoice', () => {
    renderDialog({ initialInvoiceTotal: 275 });

    fireEvent.change(screen.getByLabelText('Harga di invoice — Meja'), {
      target: { value: '125' },
    });

    expect(screen.getByText(/Masih berbeda Rp\s*25/i)).toBeInTheDocument();
  });

  it('blocks submission when no item price changes or the invoice total is missing', () => {
    const onSubmit = renderDialog({ initialInvoiceTotal: '' });

    expect(screen.getByRole('textbox', { name: /Total invoice vendor/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Kirim pengajuan' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Kirim pengajuan' }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText(/Ubah harga minimal satu item/i)).toBeInTheDocument();
  });
});
