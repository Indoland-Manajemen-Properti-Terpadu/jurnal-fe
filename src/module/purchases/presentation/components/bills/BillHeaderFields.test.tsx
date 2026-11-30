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
  it('marks the vendor number for verification and the total only for receipt bills', () => {
    const { rerender } = render(
      <BillHeaderFields
        source="RECEIPT"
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
    expect(screen.getByText(/Total invoice vendor/, { selector: 'label' })).toHaveAttribute(
      'data-required',
      'true'
    );
    expect(
      screen.getByText(/wajib saat verifikasi untuk tagihan dari penerimaan/i)
    ).toBeInTheDocument();

    rerender(
      <BillHeaderFields
        source="ORDER"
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
    expect(screen.getByText(/Total invoice vendor/, { selector: 'label' })).not.toHaveAttribute(
      'data-required',
      'true'
    );
    expect(screen.getByText(/Opsional\. Hanya untuk mencocokkan/i)).toBeInTheDocument();

    rerender(
      <BillHeaderFields
        source="MANUAL"
        values={emptyBillForm('2026-11-29')}
        errors={errors}
        showErrors={false}
        onChange={vi.fn()}
      />
    );

    expect(screen.getByText(/Total faktur vendor/, { selector: 'label' })).toBeInTheDocument();
    expect(
      screen.getByText(/menjadi total faktur vendor untuk tagihan manual ini/i)
    ).toBeInTheDocument();
    expect(screen.queryByText(/Hanya untuk mencocokkan/i)).not.toBeInTheDocument();
  });
});
