import { render, screen, waitFor } from '@test-utils';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ProductsPage } from './ProductsPage';

const state = vi.hoisted(() => ({
  listParams: vi.fn(),
  list: { total: 0 },
}));

vi.mock('@/module/profile', () => ({ PRODUCTS_MENU_ID: 'p', useMenuRight: () => true }));
vi.mock('@/components/ui/MasterImport/MasterImportMenu', () => ({ MasterImportMenu: () => null }));
vi.mock('@/module/products/presentation/hooks/useProductQueries', () => {
  const query = (data: unknown) => ({
    data,
    isLoading: false,
    isFetching: false,
    refetch: vi.fn(),
  });
  return {
    useProducts: (params: unknown) => {
      state.listParams(params);
      return query({ items: [], pagination: { total: state.list.total } });
    },
    useAllProducts: () => query({ items: [], pagination: { total: 40 } }),
    useCategories: () => query(undefined),
    useUnits: () => query(undefined),
    useTagOptions: () =>
      query([
        { id: 'a', name: 'Air', color: null },
        { id: 'b', name: 'Gas', color: null },
      ]),
    useSaveProduct: () => ({ isPending: false, mutateAsync: vi.fn() }),
    useDeleteProduct: () => ({ isPending: false, mutateAsync: vi.fn() }),
    useProductImport: () => ({}),
  };
});

function Url() {
  return <output data-testid="url">{useLocation().search}</output>;
}

const open = (url: string) =>
  render(
    <MemoryRouter initialEntries={[url]}>
      <ProductsPage />
      <Url />
    </MemoryRouter>
  );

describe('ProductsPage tag filter', () => {
  beforeEach(() => {
    state.listParams.mockClear();
    state.list.total = 0;
  });

  it('asks for products with any of the picked tags and keeps them in the address', async () => {
    open('/products?page=3');
    const filter = screen.getByRole('textbox', { name: 'Saring berdasarkan tag' });
    await userEvent.click(filter);
    await userEvent.click(await screen.findByRole('option', { name: 'Air', hidden: true }));
    await userEvent.click(screen.getByRole('option', { name: 'Gas', hidden: true }));
    expect(state.listParams).toHaveBeenLastCalledWith(
      expect.objectContaining({ page: 1, tag: ['a', 'b'] })
    );
    expect(screen.getByTestId('url')).toHaveTextContent('?tag=a&tag=b');
  });

  it('counts only the filtered products and says none match', () => {
    open('/products?tag=a');
    expect(screen.getByText('Belum Ada Produk yang Cocok')).toBeInTheDocument();
    expect(screen.getByText(/dari 0 /)).toBeInTheDocument();
  });

  it('drops a tag that no longer exists from the address', async () => {
    open('/products?tag=gone&tag=b');
    await waitFor(() => expect(screen.getByTestId('url')).toHaveTextContent(/^\?tag=b$/));
    expect(state.listParams).toHaveBeenLastCalledWith(expect.objectContaining({ tag: ['b'] }));
  });
});
