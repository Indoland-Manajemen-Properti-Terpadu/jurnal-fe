import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@test-utils';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import OpeningStockFormPage from './OpeningStockFormPage';

vi.mock('@/components/AppShellLayout', () => ({
  AppShellLayout: ({ children }: React.PropsWithChildren) => children,
}));
vi.mock('@/module/user-management', () => ({
  useMyGrants: () => ({ can: () => true, grants: { isSuperAdmin: true }, isReady: true }),
}));
vi.mock('../hooks/inventoryKeys', () => ({
  useInventoryScope: () => 'site',
  inventoryKeys: { all: () => ['inventory'] },
}));
vi.mock('@/module/inventory/infrastructure/openingStockApi', () => ({
  openingOptions: async () => ({ warehouses: [], products: [] }),
  submitOpening: vi.fn(),
}));

describe('OpeningStockFormPage', () => {
  it('reads a dot as the thousands separator and a comma as the decimal one', async () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter>
          <OpeningStockFormPage />
        </MemoryRouter>
      </QueryClientProvider>
    );
    const quantity = screen.getByRole('textbox', { name: 'Jumlah' });
    const price = screen.getByRole('textbox', { name: 'Harga per satuan' });

    await userEvent.type(quantity, '1.000');
    await userEvent.type(price, '10.000');
    expect(quantity).toHaveValue('1.000');
    expect(price).toHaveValue('10.000');
    expect(screen.getAllByText(/10\.000\.000/).length).toBeGreaterThan(0);

    await userEvent.clear(quantity);
    await userEvent.type(quantity, '2,5');
    expect(screen.getAllByText(/25\.000/).length).toBeGreaterThan(0);
  });
});
