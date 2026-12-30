import { MemoryRouter } from 'react-router-dom';
import { render, screen, userEvent } from '@test-utils';
import { notifications } from '@mantine/notifications';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ContactMainPage } from './ContactMainPage';

const api = vi.hoisted(() => ({
  total: 0,
  exportContacts: vi.fn(),
  fetchContacts: vi.fn(),
}));

vi.mock('@/components/AppShellLayout', () => ({
  AppShellLayout: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));
vi.mock('@/module/profile', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/module/profile')>()),
  useMenuRight: () => true,
}));
vi.mock('../components/stats/ContactStatsGrid', () => ({ ContactStatsGrid: () => null }));
vi.mock('../components/tables/ContactTable', () => ({ ContactTable: () => null }));
vi.mock('../../infrastructure/contactApi', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../infrastructure/contactApi')>()),
  exportContacts: api.exportContacts,
  fetchContacts: api.fetchContacts,
  fetchAccountOptions: vi.fn(async () => []),
}));

const listAnswer = async () => ({
  items: [],
  pagination: { total: api.total, totalPages: 1, page: 1, limit: 10 },
});

const exportFromMenu = async (beforeExport?: () => Promise<void>) => {
  const user = userEvent.setup();
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>
        <ContactMainPage />
      </MemoryRouter>
    </QueryClientProvider>
  );
  // Let the list answer arrive before the menu is used.
  await new Promise<void>((resolve) => {
    setTimeout(resolve, 20);
  });
  await beforeExport?.();
  await user.click(screen.getByRole('button', { name: 'Aksi lainnya' }));
  // Role queries over the whole page are slow in jsdom, so look the menu entry up by its text.
  await user.click(await screen.findByText('Ekspor Data', {}, { timeout: 5000 }));
};

describe('contact export', () => {
  const show = vi.spyOn(notifications, 'show');

  beforeEach(() => {
    show.mockClear();
    api.exportContacts.mockReset().mockResolvedValue(undefined);
    api.fetchContacts.mockReset().mockImplementation(listAnswer);
  });

  it('does not download or report success when the list has no contact', async () => {
    api.total = 0;
    await exportFromMenu();

    expect(api.exportContacts).not.toHaveBeenCalled();
    expect(show).toHaveBeenCalledWith(
      expect.objectContaining({
        message: 'Tidak ada kontak yang cocok untuk diekspor. Ubah pencarian atau filter.',
      })
    );
  });

  it('still exports while an empty list is being fetched again', async () => {
    api.total = 0;
    await exportFromMenu(async () => {
      // A contact was just saved: the list is reloading and still shows the old zero.
      api.fetchContacts.mockImplementation(() => new Promise(() => {}));
      await userEvent.click(screen.getByRole('button', { name: 'Refresh kontak' }));
    });

    expect(api.exportContacts).toHaveBeenCalledTimes(1);
  });

  it('exports when the list has contacts', async () => {
    api.total = 3;
    await exportFromMenu();

    expect(api.exportContacts).toHaveBeenCalledTimes(1);
  });
});
