import type { ReactNode } from 'react';
import { render, screen } from '@test-utils';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import TagSettingPage from './TagSettingPage';

vi.mock('@/module/settings/presentation/components/SettingsLayout', () => ({
  default: ({ children }: { children: ReactNode }) => children,
}));
vi.mock('@/module/settings/presentation/hooks/useTags', () => {
  const mutation = () => ({ mutateAsync: vi.fn(), isPending: false });
  return {
    useTags: () => ({
      data: [
        { id: '1', name: 'Utilitas', productUsageCount: 3 },
        { id: '2', name: 'Rutin', productUsageCount: 0 },
      ],
      isLoading: false,
      refetch: vi.fn(),
    }),
    useCreateTag: mutation,
    useUpdateTag: mutation,
    useDeleteTag: mutation,
  };
});

describe('TagSettingPage product usage', () => {
  it('counts the products on each tag', () => {
    render(<TagSettingPage />);
    expect(screen.getByRole('row', { name: /Utilitas/ })).toHaveTextContent('3 produk');
    expect(screen.getByRole('row', { name: /Rutin/ })).toHaveTextContent('Belum dipakai');
  });

  it('says a used tag is taken off its products, which stay', async () => {
    render(<TagSettingPage />);
    await userEvent.click(screen.getByRole('button', { name: 'Hapus Tag: Utilitas' }));
    expect(
      await screen.findByText(/dilepas dari 3 produk\. Produknya tidak terhapus/)
    ).toBeInTheDocument();
  });
});
