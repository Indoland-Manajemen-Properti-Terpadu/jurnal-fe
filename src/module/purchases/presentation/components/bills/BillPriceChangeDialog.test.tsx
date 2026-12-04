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
    expect(screen.getAllByText(/Rp\s*250,00/).length).toBeGreaterThan(0);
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

    expect(screen.getAllByText(/Rp\s*150,00/)[0]).toBeInTheDocument();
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
    expect(screen.getAllByText(/Rp\s*1\.942\.500,00/)[0]).toBeInTheDocument();
  });

  it('submits only the ADVANCE order item selected on the invoice', () => {
    const onSubmit = renderDialog({
      orderItems: [
        {
          id: 'advance-line',
          description: 'Uang muka',
          quantity: 1,
          billedQty: 0,
          unitPrice: 500_000,
        },
        {
          id: 'goods-line',
          description: 'Barang fisik',
          quantity: 4,
          billedQty: 0,
          unitPrice: 100_000,
        },
      ],
      billLines: [
        {
          purchaseOrderItemId: 'advance-line',
          description: 'Uang muka',
          quantity: 1,
          unitPrice: 500_000,
          taxRate: 0,
        },
      ],
    });

    expect(screen.getByText('Uang muka')).toBeInTheDocument();
    expect(screen.queryByText('Barang fisik')).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Harga satuan baru di invoice vendor — Uang muka'), {
      target: { value: '600000' },
    });
    const reasonLabel = screen.getByText('Alasan perubahan harga', { selector: 'label' });
    const reasonInput = document.getElementById(reasonLabel.getAttribute('for') ?? '');
    expect(reasonInput).not.toBeNull();
    fireEvent.change(reasonInput as HTMLTextAreaElement, {
      target: { value: 'Penyesuaian untuk DP' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Ajukan approval' }));

    expect(onSubmit).toHaveBeenCalledWith({
      items: [{ purchaseOrderItem: 'advance-line', newUnitPrice: 600_000 }],
      reason: 'Penyesuaian untuk DP',
      vendorInvoiceNumber: 'INV-01',
      vendorInvoiceTotal: 600_000,
    });
  });

  it('uses the CBD advance price and VAT to compare the vendor invoice total', () => {
    const onSubmit = renderDialog({
      orderItems: [
        {
          id: 'advance-line',
          description: 'Uang muka CBD 100%',
          quantity: 1,
          billedQty: 0,
          unitPrice: 3_000_000,
        },
        {
          id: 'goods-line',
          description: 'Barang fisik',
          quantity: 50,
          billedQty: 0,
          unitPrice: 0,
        },
      ],
      billLines: [
        {
          purchaseOrderItemId: 'advance-line',
          description: 'Uang muka CBD 100%',
          quantity: 1,
          unitPrice: 3_000_000,
          taxRate: 11,
        },
      ],
    });

    expect(screen.getByText(/Sebelumnya Rp\s*3\.330\.000,00/)).toBeInTheDocument();
    expect(screen.queryByText('Barang fisik')).not.toBeInTheDocument();
    fireEvent.change(
      screen.getByLabelText('Harga satuan baru di invoice vendor — Uang muka CBD 100%'),
      {
        target: { value: '3250000' },
      }
    );
    const reasonLabel = screen.getByText('Alasan perubahan harga', { selector: 'label' });
    const reasonInput = document.getElementById(reasonLabel.getAttribute('for') ?? '');
    fireEvent.change(reasonInput as HTMLTextAreaElement, {
      target: { value: 'Harga invoice vendor CBD berubah' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Ajukan approval' }));

    expect(onSubmit).toHaveBeenCalledWith({
      items: [{ purchaseOrderItem: 'advance-line', newUnitPrice: 3_250_000 }],
      reason: 'Harga invoice vendor CBD berubah',
      vendorInvoiceNumber: 'INV-01',
      vendorInvoiceTotal: 3_607_500,
    });
  });

  it('shows the proposed payable breakdown without changing the invoice comparison total', () => {
    const onSubmit = renderDialog({
      billLines: [
        {
          purchaseOrderItemId: 'item-1',
          description: 'Meja',
          quantity: 2,
          unitPrice: 100,
          taxRate: 11,
        },
      ],
      discountType: 'nominal',
      discountValue: 20,
      withholdingType: 'percentage',
      withholdingValue: 2,
      retentionAmount: 18,
      advanceDeductionAmount: 50,
    });

    fireEvent.change(screen.getByLabelText('Harga satuan baru di invoice vendor — Meja'), {
      target: { value: '125' },
    });

    expect(screen.getByText('DPP').parentElement).toHaveTextContent(/Rp\s*230,00/);
    expect(screen.getByText('PPN').parentElement).toHaveTextContent(/Rp\s*25,30/);
    expect(screen.getByText('Potongan DP').parentElement).toHaveTextContent(/Rp\s*50,00/);
    expect(screen.getByText('Retensi pada pratinjau').parentElement).toHaveTextContent(
      /Rp\s*18,00/
    );
    expect(screen.getByText('Potongan PPh').parentElement).toHaveTextContent(/Rp\s*4,60/);
    expect(screen.getByText('Perkiraan hutang ke vendor').parentElement).toHaveTextContent(
      /Rp\s*182,70/
    );

    const reasonLabel = screen.getByText('Alasan perubahan harga', { selector: 'label' });
    fireEvent.change(document.getElementById(reasonLabel.getAttribute('for') ?? '')!, {
      target: { value: 'Harga berubah' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Ajukan approval' }));
    expect(onSubmit.mock.calls[0][0].vendorInvoiceTotal).toBe(255.3);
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
