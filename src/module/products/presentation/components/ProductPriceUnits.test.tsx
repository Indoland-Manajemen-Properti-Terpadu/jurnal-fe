import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@test-utils';
import { mapProduct } from '@/module/products/infrastructure/productMapper';
import { ProductTable } from './ProductTable';
import { ProductSettingsCards } from './ProductSettingsCards';

const product = mapProduct({
  id: 'imported',
  name: 'QA unit import',
  unit: { id: 'base', name: 'pcs' },
  buyingInfo: { isPurchased: true, unitPrice: 1000, unit: { id: 'buy', name: 'box' } },
  sellingInfo: { isSold: true, unitPrice: 1500.5, unit: { id: 'sell', name: 'pack' } },
});

describe('PRO-186 price labels', () => {
  it('shows sale price per pack and purchase price per box in the list', () => {
    render(
      <ProductTable
        products={[product]}
        isLoading={false}
        isFiltered={false}
        page={1}
        totalPages={1}
        total={1}
        limit={10}
        onPageChange={vi.fn()}
        onLimitChange={vi.fn()}
        onView={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        onCreate={vi.fn()}
      />
    );
    const row = screen.getByRole('row', { name: /QA unit import/ });
    const cells = within(row).getAllByRole('cell');
    expect(cells[2]).toHaveTextContent('/ pack');
    expect(cells[3]).toHaveTextContent('/ box');
    expect(cells[3]).not.toHaveTextContent('/ pcs');
  });

  it('uses the same transaction units on the detail cards', () => {
    render(
      <ProductSettingsCards product={product} accountLabel={() => '—'} taxLabel={() => '—'} />
    );
    expect(screen.getByText(/\/ box$/)).toHaveTextContent(/1[.,]000/);
    expect(screen.getByText(/\/ pack$/)).toBeInTheDocument();
  });
});
