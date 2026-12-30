import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@test-utils';
import { mapProduct } from '@/module/products/infrastructure/productMapper';
import { ProductAuditPanel } from './ProductAuditPanel';
import { ProductTable } from './ProductTable';

const tagged = mapProduct({
  id: 'p',
  name: 'Listrik lobi',
  tags: [{ id: 't', name: 'Utilitas', color: '#10B981' }],
});

const table = (products = [tagged]) => (
  <ProductTable
    products={products}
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

describe('product tags on screen', () => {
  it('shows the tags in the list row', () => {
    render(table());
    expect(screen.getByRole('row', { name: /Listrik lobi/ })).toHaveTextContent('Utilitas');
  });

  it('shows the tags on the detail panel, or says there are none', () => {
    const { unmount } = render(<ProductAuditPanel product={tagged} imageUrl={null} />);
    expect(screen.getByText('Utilitas')).toBeInTheDocument();
    unmount();
    render(<ProductAuditPanel product={mapProduct({ id: 'q', name: 'Polos' })} imageUrl={null} />);
    expect(screen.getByText('Tanpa tag')).toBeInTheDocument();
  });
});
