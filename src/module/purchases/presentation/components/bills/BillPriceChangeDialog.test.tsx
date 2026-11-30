import { cleanup, fireEvent, screen, within } from '@testing-library/react';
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
  it('calculates the invoice total from entered unit prices and sends the calculated amount', () => {
    const onSubmit = renderDialog();

    expect(screen.getByText('Qty ditagih')).toBeInTheDocument();
    expect(screen.getByText('2')).toBeInTheDocument();
    expect(screen.getByText('Harga satuan awal')).toBeInTheDocument();
    expect(screen.getByText('di PO/SPK')).toBeInTheDocument();
    expect(screen.getByText('Harga satuan baru')).toBeInTheDocument();
    expect(screen.getByText('di invoice vendor')).toBeInTheDocument();
    expect(screen.getByText('Total faktur dengan harga baru')).toBeInTheDocument();
    expect(screen.getByText(/Sebelumnya Rp\s*200,00/)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Harga satuan baru di invoice vendor — Meja'), {
      target: { value: '125' },
    });
    expect(screen.getByRole('row', { name: /Meja/ })).toHaveTextContent(/\+Rp\s*50/);
    expect(screen.getByText(/Rp\s*250,00/)).toBeInTheDocument();
    expect(screen.getByText(/Naik Rp\s*50,00/)).toBeInTheDocument();
    expect(
      screen.queryByRole('textbox', { name: /Total invoice vendor/i })
    ).not.toBeInTheDocument();

    const reasonLabel = screen.getByText('Alasan perubahan harga', { selector: 'label' });
    const reasonInput = document.getElementById(reasonLabel.getAttribute('for') ?? '');
    expect(reasonInput).not.toBeNull();
    fireEvent.change(reasonInput as HTMLTextAreaElement, {
      target: { value: 'Harga vendor berubah' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Ajukan approval' }));

    expect(onSubmit).toHaveBeenCalledWith({
      items: [{ purchaseOrderItem: 'item-1', newUnitPrice: 125 }],
      reason: 'Harga vendor berubah',
      vendorInvoiceNumber: 'INV-01',
      vendorInvoiceTotal: 250,
    });
  });

  it('shows a negative difference when the invoice price is lower than the PO/SPK price', () => {
    renderDialog();

    fireEvent.change(screen.getByLabelText('Harga satuan baru di invoice vendor — Meja'), {
      target: { value: '75' },
    });

    expect(
      within(screen.getByText('Total faktur dengan harga baru').parentElement!).getByText(
        /Rp\s*150,00/
      )
    ).toBeInTheDocument();
    expect(screen.getByText(/Turun Rp\s*50,00/)).toBeInTheDocument();
  });

  it('keeps submission disabled without a changed price or reason, without early error text', () => {
    const onSubmit = renderDialog();

    expect(screen.getByRole('button', { name: 'Ajukan approval' })).toBeDisabled();
    expect(screen.getByText('Belum ada perubahan')).toBeInTheDocument();
    expect(screen.queryByText('Alasan pengajuan wajib diisi.')).not.toBeInTheDocument();
    expect(screen.queryByText(/Ubah harga minimal satu item/i)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Ajukan approval' }));

    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('updates the tax-inclusive total as invoice unit prices are entered', () => {
    renderDialog({
      orderItems: [
        { id: 'paper', description: 'Kertas', quantity: 20, billedQty: 0, unitPrice: 60_000 },
        { id: 'pen', description: 'Pulpen', quantity: 10, billedQty: 0, unitPrice: 45_000 },
      ],
      billLines: [
        {
          purchaseOrderItemId: 'paper',
          description: 'Kertas',
          quantity: 20,
          unitPrice: 60_000,
          taxRate: 11,
        },
        {
          purchaseOrderItemId: 'pen',
          description: 'Pulpen',
          quantity: 10,
          unitPrice: 45_000,
          taxRate: 11,
        },
      ],
    });

    expect(screen.getByText(/Sebelumnya Rp\s*1\.831\.500,00/)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Harga satuan baru di invoice vendor — Kertas'), {
      target: { value: '65000' },
    });
    expect(
      within(screen.getByText('Total faktur dengan harga baru').parentElement!).getByText(
        /Rp\s*1\.942\.500,00/
      )
    ).toBeInTheDocument();
  });

  it('keeps its title and actions outside the scrollable body', () => {
    renderDialog();

    const body = document.querySelector('.mantine-Modal-body');
    const content = document.querySelector('.mantine-Modal-content');
    expect(content).not.toHaveStyle({ display: 'flex' });
    expect(body).toHaveStyle({ overflowY: 'auto' });
    expect(body).toContainElement(screen.getByText('Meja'));
    expect(body).not.toContainElement(screen.getByText('Ajukan ubah harga PO/SPK'));
    expect(body).not.toContainElement(screen.getByRole('button', { name: 'Ajukan approval' }));
    expect(body).not.toContainElement(screen.getByRole('button', { name: 'Batal' }));
  });
});
