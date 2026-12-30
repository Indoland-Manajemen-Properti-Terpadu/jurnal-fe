import { fireEvent, render, screen } from '@test-utils';
import { describe, expect, it, vi } from 'vitest';
import { emptyBillForm } from '@/module/purchases/domain/billForm';
import type { BillFormErrors } from '@/module/purchases/domain/billForm';
import { BillHeaderFields } from './BillHeaderFields';

vi.mock('@/module/purchases/presentation/hooks/usePurchaseQueries', () => ({
  useTagOptions: () => ({ data: [] }),
}));

const errors: BillFormErrors = { fields: {}, lines: {} };

describe('BillHeaderFields', () => {
  it('keeps the PO invoice header compact and shows the term-calculated due date as read-only', () => {
    const { rerender } = render(
      <BillHeaderFields
        source="RECEIPT"
        values={emptyBillForm('2026-11-29')}
        errors={errors}
        showErrors={false}
        calculatedDueDate="2026-11-22"
        onChange={vi.fn()}
      />
    );

    expect(screen.getByText(/Nomor faktur vendor/, { selector: 'label' })).toHaveAttribute(
      'data-required',
      'true'
    );
    expect(screen.getByText(/Tanggal faktur/, { selector: 'label' })).toHaveAttribute(
      'data-required',
      'true'
    );
    const dueDate = screen.getByRole('textbox', { name: 'Jatuh tempo' });
    expect(dueDate).toHaveAttribute('readonly');
    expect(dueDate).not.toHaveValue('');

    expect(screen.getByText(/Total faktur vendor/, { selector: 'label' })).toBeInTheDocument();

    rerender(
      <BillHeaderFields
        source="ORDER"
        values={emptyBillForm('2026-11-29')}
        errors={errors}
        showErrors={false}
        calculatedDueDate="2026-11-30"
        onChange={vi.fn()}
      />
    );
    expect(screen.getByRole('textbox', { name: 'Jatuh tempo' })).toHaveAttribute('readonly');
    expect(screen.getByText(/Total faktur vendor/, { selector: 'label' })).toBeInTheDocument();
  });

  it('uses the same compact header layout for a new bill without a PO', () => {
    render(
      <BillHeaderFields
        source="MANUAL"
        values={emptyBillForm('2026-11-29')}
        errors={errors}
        showErrors={false}
        onChange={vi.fn()}
      />
    );

    expect(screen.getByText(/Nomor faktur vendor/, { selector: 'label' })).toHaveAttribute(
      'data-required',
      'true'
    );
    expect(screen.getByText(/Total faktur vendor/, { selector: 'label' })).toBeInTheDocument();
    expect(screen.queryByText(/Jenis Diskon|Jenis Potongan PPh/i)).not.toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Potongan PPh' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Jatuh tempo' })).not.toHaveAttribute('readonly');
  });

  it('uses one percentage field for PPh on a receipt bill', () => {
    const onChange = vi.fn();
    render(
      <BillHeaderFields
        source="RECEIPT"
        values={emptyBillForm('2026-11-29')}
        errors={errors}
        showErrors={false}
        onChange={onChange}
      />
    );

    expect(screen.queryByRole('textbox', { name: 'Jenis Potongan PPh' })).not.toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: 'Kode pajak' })).not.toBeInTheDocument();
    fireEvent.change(screen.getByRole('textbox', { name: 'Potongan PPh' }), {
      target: { value: '2' },
    });
    expect(onChange).toHaveBeenCalledWith('withholdingKind', 'percentage');
    expect(onChange).toHaveBeenCalledWith('withholdingValue', 2);
  });

  it('writes a PPh percentage with a comma', () => {
    render(
      <BillHeaderFields
        source="RECEIPT"
        values={{
          ...emptyBillForm('2026-11-29'),
          withholdingKind: 'percentage',
          withholdingValue: 2.5,
        }}
        errors={errors}
        showErrors={false}
        onChange={vi.fn()}
      />
    );

    expect(screen.getByDisplayValue('2,5 %')).toBeInTheDocument();
  });
});
