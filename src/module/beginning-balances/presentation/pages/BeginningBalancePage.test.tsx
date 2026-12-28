import { vi } from 'vitest';
import { act, fireEvent, render, screen, userEvent, waitFor, within } from '@test-utils';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import type { DraftBalance, SimpleAccount } from '../../domain/beginningBalance';
import { useInitialBalanceStore } from '../store/useInitialBalanceStore';
import BeginningBalancePage from './BeginningBalancePage';

const state = {
  accounts: [] as SimpleAccount[],
  draft: { status: false } as DraftBalance,
  logs: [] as unknown[],
  locked: false,
  closingEnd: undefined as string | undefined,
  firstDay: null as string | null,
};
const saveDraft = vi.fn();
const publish = vi.fn();

vi.mock('@/components/AppShellLayout', () => ({
  AppShellLayout: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));
vi.mock('mantine-datatable', () => ({
  DataTable: ({
    records,
    columns,
  }: {
    records: { id: string }[];
    columns: { accessor: string; render?: (r: never) => React.ReactNode }[];
  }) => (
    <div>
      {records.map((record) => (
        <div key={record.id}>
          {columns.map((col) => (
            <div key={col.accessor}>{col.render ? col.render(record as never) : null}</div>
          ))}
        </div>
      ))}
    </div>
  ),
}));
vi.mock('@/module/period-closing', () => ({
  useLatestClosingEnd: () => ({ endDate: state.closingEnd, isLoading: false }),
}));
vi.mock('@/module/user-management', () => ({
  useMyGrants: () => ({ isReady: true, can: () => true }),
}));
vi.mock('../components/OpeningBalanceImportModal', () => ({
  OpeningBalanceImportModal: ({
    opened,
    onApply,
  }: {
    opened: boolean;
    onApply: (result: unknown) => void;
  }) =>
    opened ? (
      <button
        type="button"
        onClick={() =>
          onApply({
            replaceAll: true,
            applied: 1,
            balances: [{ account: 'bank', debit: 50, credit: 0 }],
          })
        }
      >
        Masukkan hasil impor
      </button>
    ) : null,
}));
vi.mock('../hooks/useDraftBalance', () => ({
  useFirstJournalDay: () => ({ data: state.firstDay, isLoading: false }),
  useSimpleAccounts: () => ({
    data: state.accounts,
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
  useDraftAccount: () => ({ draftAccounts: state.draft, isLoading: false, refetch: vi.fn() }),
  useSetDraftBalance: () => ({ mutate: saveDraft, isPending: false }),
  usePublishDraftBalance: () => ({ mutate: publish, isPending: false }),
  useDateLocked: () => ({ data: state.locked }),
  useDraftBalanceLogs: () => ({ data: state.logs, isLoading: false, isError: false }),
}));

const acc = (id: string, accountNumber: string, name: string, type: 'debit' | 'credit') => ({
  id,
  accountNumber,
  name,
  type,
  isContra: false,
});

/** A data router, which the unsaved-changes guard (`useBlocker`) needs. */
const renderIntro = () => {
  const router = createMemoryRouter(
    [
      { path: '/', element: <BeginningBalancePage /> },
      { path: '*', element: <div>Halaman lain</div> },
    ],
    { initialEntries: ['/'] }
  );
  return { router, ...render(<RouterProvider router={router} />) };
};

/** The table, past the first-visit introduction when there is one. */
const renderPage = () => {
  const view = renderIntro();
  const start = screen.queryByRole('button', { name: 'Mulai isi saldo awal' });
  if (start) fireEvent.click(start);
  return view;
};

const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

beforeEach(() => {
  saveDraft.mockReset();
  publish.mockReset();
  state.accounts = [
    acc('kas', '1-10000', 'Kas', 'debit'),
    acc('bank', '1-10001', 'Bank', 'debit'),
    acc('modal', '3-10000', 'Modal', 'credit'),
  ];
  state.draft = { status: false };
  state.logs = [];
  state.locked = false;
  state.closingEnd = undefined;
  state.firstDay = null;
  useInitialBalanceStore.setState({ conversionDate: null });
});

describe('opening balance introduction', () => {
  it('explains the opening balance before any draft, and opens the table on start', () => {
    renderIntro();
    expect(screen.getByText('Mulai pembukuan dari posisi yang benar')).toBeInTheDocument();
    expect(screen.queryByLabelText('Debit (Rp) 1-10000')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Mulai isi saldo awal' }));
    expect(screen.getByLabelText('Debit (Rp) 1-10000')).toBeInTheDocument();
  });

  it('suggests the day before the first journal', () => {
    state.firstDay = '2024-04-15';
    renderIntro();
    expect(screen.getByText(/Disarankan 14\/04\/2024/)).toBeInTheDocument();
  });

  it('blocks the start when the closing covers the first journal', () => {
    state.closingEnd = '2025-12-31';
    state.firstDay = '2024-04-15';
    renderIntro();
    expect(screen.getByText('Saldo awal belum bisa diatur')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Mulai isi saldo awal' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Buka halaman Tutup Buku/ })).toBeInTheDocument();
  });

  it('skips the introduction once a draft with amounts exists', () => {
    state.draft = {
      id: 'd1',
      period: '2024-01-01',
      isPublished: false,
      accounts: [{ _id: 'kas', debit: 1000, credit: 0 }],
    };
    renderIntro();
    expect(screen.getByLabelText('Debit (Rp) 1-10000')).toBeInTheDocument();
  });
});

describe('opening balance page', () => {
  it('imports into editor only, replaces omitted accounts with zero and keeps the date', () => {
    renderPage();
    type('Debit (Rp) 1-10000', '100');
    const date = (screen.getByLabelText('Tanggal konversi') as HTMLInputElement).value;
    fireEvent.click(screen.getByRole('button', { name: 'Impor dari Excel' }));
    fireEvent.click(screen.getByRole('button', { name: 'Masukkan hasil impor' }));
    expect(screen.getByLabelText('Debit (Rp) 1-10000')).toHaveValue('');
    expect(screen.getByLabelText('Debit (Rp) 1-10001')).toHaveValue('50');
    expect((screen.getByLabelText('Tanggal konversi') as HTMLInputElement).value).toBe(date);
    expect(saveDraft).not.toHaveBeenCalled();
    expect(publish).not.toHaveBeenCalled();
  });

  it('lists every account of the simple list', () => {
    renderPage();
    expect(screen.getByLabelText('Debit (Rp) 1-10000')).toBeInTheDocument();
    expect(screen.getByLabelText('Kredit (Rp) 3-10000')).toBeInTheDocument();
    expect(screen.getByText('dari 3 akun')).toBeInTheDocument();
  });

  it('hides save draft and publish before anything is entered', () => {
    renderPage();
    expect(screen.queryByRole('button', { name: 'Simpan Draf' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Publikasikan' })).not.toBeInTheDocument();
  });

  it('can save an unbalanced draft', () => {
    renderPage();
    type('Debit (Rp) 1-10000', '1000');
    expect(screen.getByRole('button', { name: 'Simpan Draf' })).toBeEnabled();
    expect(screen.getAllByText(/Selisih/).length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('button', { name: 'Simpan Draf' }));
    expect(saveDraft.mock.calls[0][0].balances).toEqual([{ account: 'kas', debit: 1000 }]);
  });

  it('records an untraced difference to Ekuitas Saldo Awal when publishing, after saying so', async () => {
    state.accounts = [
      acc('kas', '1-10000', 'Kas', 'debit'),
      acc('eq', '3-10000', 'Ekuitas Saldo Awal', 'credit'),
    ];
    renderPage();
    type('Debit (Rp) 1-10000', '1.000');
    expect(screen.queryByText(/Seimbangkan ke Ekuitas/)).not.toBeInTheDocument();
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Publikasikan' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText(/dicatat ke akun Ekuitas Saldo Awal/)).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: /Publikasikan/ }));
    await waitFor(() => expect(publish).toHaveBeenCalledTimes(1));
    expect(publish.mock.calls[0][0].balances).toEqual([
      { account: 'kas', debit: 1000 },
      { account: 'eq', credit: 1000 },
    ]);
  });

  it('cannot publish a gap when the chart has no opening equity account', () => {
    state.accounts = [
      acc('kas', '1-10000', 'Kas', 'debit'),
      acc('x', '3-10001', 'Modal', 'credit'),
    ];
    renderPage();
    type('Debit (Rp) 1-10000', '1.000');
    expect(screen.queryByRole('button', { name: 'Publikasikan' })).not.toBeInTheDocument();
  });

  it('warns when revenue or expense accounts hold an amount', () => {
    state.accounts = [acc('jual', '4-10000', 'Penjualan', 'credit')];
    renderPage();
    expect(screen.queryByText('Akun pendapatan dan beban terisi')).not.toBeInTheDocument();
    type('Kredit (Rp) 4-10000', '500');
    expect(screen.getByText('Akun pendapatan dan beban terisi')).toBeInTheDocument();
  });

  it('saves only the accounts with an amount, each with one side, without a duplicate list', () => {
    renderPage();
    type('Debit (Rp) 1-10000', '1.000');
    type('Debit (Rp) 1-10001', '500');
    type('Kredit (Rp) 3-10000', '1.500');
    const save = screen.getByRole('button', { name: 'Simpan Draf' });
    expect(save).toBeEnabled();
    fireEvent.click(save);
    expect(saveDraft).toHaveBeenCalledTimes(1);
    const payload = saveDraft.mock.calls[0][0];
    expect(payload).toEqual({
      period: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
      balances: [
        { account: 'kas', debit: 1000 },
        { account: 'bank', debit: 500 },
        { account: 'modal', credit: 1500 },
      ],
    });
  });

  it('publishes the same payload after a confirm', async () => {
    renderPage();
    type('Debit (Rp) 1-10000', '2.000');
    type('Kredit (Rp) 3-10000', '2.000');
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Publikasikan' }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: /Publikasikan/ }));
    await waitFor(() => expect(publish).toHaveBeenCalledTimes(1));
    expect(publish.mock.calls[0][0].balances).toEqual([
      { account: 'kas', debit: 2000 },
      { account: 'modal', credit: 2000 },
    ]);
  });

  it('shows the saved draft amounts and has no Save Draft button once it is published', () => {
    state.draft = {
      id: 'd1',
      status: true,
      period: '2026-04-07T00:00:00.000Z',
      isPublished: true,
      accounts: [
        { _id: 'kas', debit: 700 },
        { _id: 'modal', credit: 700 },
      ],
    };
    renderPage();
    expect(screen.getByLabelText('Debit (Rp) 1-10000')).toHaveValue('700');
    expect(screen.queryByRole('button', { name: 'Simpan Draf' })).not.toBeInTheDocument();
    // nothing changed yet, so there is nothing to publish again
    expect(
      screen.queryByRole('button', { name: 'Perbarui & Publikasikan' })
    ).not.toBeInTheDocument();
  });

  it('shows the amounts of the last publish when the server has emptied the published draft', () => {
    state.draft = {
      id: 'd1',
      status: true,
      period: '2026-11-01T00:00:00.000Z',
      isPublished: true,
      accounts: [{ _id: 'kas', debit: 0, credit: 0 }],
    };
    state.logs = [
      {
        action: 'PUBLISH',
        createdAt: '2026-11-04T10:00:00.000Z',
        period: '2026-06-30T00:00:00.000Z',
        balances: [
          { account: { id: 'kas' }, debit: 900, credit: 0 },
          { account: { id: 'modal' }, debit: 0, credit: 900 },
        ],
      },
    ];
    renderPage();
    expect(screen.getByLabelText('Debit (Rp) 1-10000')).toHaveValue('900');
    expect(screen.getByLabelText('Kredit (Rp) 3-10000')).toHaveValue('900');
    expect(screen.getByText(/Tanggal konversi 30\/06\/2026/)).toBeInTheDocument();
    // nothing changed yet, so there is nothing to publish again
    expect(
      screen.queryByRole('button', { name: 'Perbarui & Publikasikan' })
    ).not.toBeInTheDocument();
    type('Debit (Rp) 1-10000', '1.000');
    type('Kredit (Rp) 3-10000', '1.000');
    expect(screen.getByRole('button', { name: 'Perbarui & Publikasikan' })).toBeEnabled();
  });

  it('does not let the user start on a date in a locked period', () => {
    state.locked = true;
    renderIntro();
    expect(screen.getByText(/periode akuntansi yang terkunci/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Mulai isi saldo awal' })).toBeDisabled();
  });

  it('hides save and publish and explains why when a saved draft sits in a locked period', () => {
    state.locked = true;
    state.draft = {
      id: 'd1',
      status: true,
      period: '2026-04-07',
      accounts: [
        { _id: 'kas', debit: 1000 },
        { _id: 'modal', credit: 1000 },
      ],
    };
    renderPage();
    expect(screen.getByText(/periode akuntansi yang terkunci/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Simpan Draf' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Publikasikan' })).not.toBeInTheDocument();
  });

  it('blocks a date after the first transaction when the server sends it', () => {
    state.draft = {
      id: 'd1',
      status: true,
      period: '2026-11-01',
      firstTransactionDate: '2026-07-01T00:00:00.000Z',
      accounts: [{ _id: 'kas', debit: 1000 }],
    };
    renderPage();
    expect(
      screen.getByText(/tidak boleh setelah transaksi pertama \(01\/07\/2026\)/)
    ).toBeInTheDocument();
  });

  it('blocks a date before the end of the latest closing, even outside any lock', () => {
    state.closingEnd = '2025-12-31';
    state.draft = {
      id: 'd1',
      status: true,
      period: '2024-01-01',
      accounts: [{ _id: 'kas', debit: 1000 }],
    };
    renderPage();
    expect(
      screen.getByText(/harus setelah tutup buku terakhir \(31\/12\/2025\)/)
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Simpan Draf' })).not.toBeInTheDocument();
  });

  it('filters by search and by the filled rows only', () => {
    state.draft = {
      id: 'd1',
      status: true,
      period: '2026-04-07',
      accounts: [{ _id: 'kas', debit: 5 }],
    };
    renderPage();
    fireEvent.change(screen.getByLabelText('Cari kode atau nama akun...'), {
      target: { value: 'modal' },
    });
    expect(screen.getByText('1 dari 3 akun')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Cari kode atau nama akun...'), {
      target: { value: '' },
    });
    fireEvent.click(screen.getByLabelText('Hanya yang terisi'));
    expect(screen.getByText('1 dari 3 akun')).toBeInTheDocument();
    expect(screen.getByLabelText('Debit (Rp) 1-10000')).toBeInTheDocument();
  });
});

describe('leaving with unsaved changes (PRO-77)', () => {
  it('asks first, keeps the amounts when the user stays, and leaves when the user agrees', async () => {
    const { router } = renderPage();
    type('Debit (Rp) 1-10000', '5000');

    await act(async () => {
      await router.navigate('/lain');
    });
    expect(screen.getByText('Perubahan belum disimpan', { selector: 'h2' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Tetap di halaman ini' }));
    expect(router.state.location.pathname).toBe('/');
    expect(screen.getByLabelText('Debit (Rp) 1-10000')).toHaveValue('5.000');

    await act(async () => {
      await router.navigate('/lain');
    });
    fireEvent.click(screen.getByRole('button', { name: 'Tinggalkan halaman' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/lain'));
  });

  it('lets the user go when nothing was changed', async () => {
    const { router } = renderPage();
    await act(async () => {
      await router.navigate('/lain');
    });
    expect(router.state.location.pathname).toBe('/lain');
  });
});
