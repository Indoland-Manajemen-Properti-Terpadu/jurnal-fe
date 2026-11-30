import { render, screen } from '@test-utils';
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

    expect(
      screen.queryByText(/Total invoice vendor|Total faktur vendor/, { selector: 'label' })
    ).not.toBeInTheDocument();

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
    expect(
      screen.queryByText(/Total invoice vendor|Total faktur vendor/, { selector: 'label' })
    ).not.toBeInTheDocument();
  });

  it('keeps the manual total and editable due date on a manual bill', () => {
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
    expect(
      screen.getByText(/menjadi total faktur vendor untuk tagihan manual ini/i)
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Jatuh tempo' })).not.toHaveAttribute('readonly');
  });
});
