import { act } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { notifications } from '@mantine/notifications';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import { render, screen, waitFor } from '@test-utils';
import { useI18nStore } from '@/i18n/store';
import type { Budget } from '../../domain/budget';
import BudgetPlanningPage from './BudgetPlanningPage';

const testState = vi.hoisted(() => ({
  budget: null as Budget | null,
  canApprove: true,
  canImport: true,
  saveBudget: vi.fn(),
  budgetAction: vi.fn(),
  previewImport: vi.fn(),
  applyImport: vi.fn(),
  downloadTemplate: vi.fn(),
}));

vi.mock('@/components/AppShellLayout', () => ({
  AppShellLayout: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));
vi.mock('@mantine/dropzone', async (importOriginal) => {
  const original = await importOriginal<typeof import('@mantine/dropzone')>();
  const MockDropzone = Object.assign(
    ({ onDrop, children }: { onDrop: (files: File[]) => void; children: React.ReactNode }) => (
      <div>
        <input
          type="file"
          onChange={(event) => onDrop(Array.from(event.currentTarget.files ?? []))}
        />
        {children}
      </div>
    ),
    {
      Accept: () => null,
      Reject: () => null,
      Idle: ({ children }: { children: React.ReactNode }) => <>{children}</>,
    }
  );
  return {
    ...original,
    Dropzone: MockDropzone,
  };
});
vi.mock('@/module/approval-badges', () => ({
  useApprovalBadgeCounts: () => ({ data: { budget: 0 } }),
}));
vi.mock('@/module/user-management', () => ({
  useMyGrants: () => ({
    can: (menuId: string, right: string) =>
      (menuId !== 'JP-BUDGET-APR' || testState.canApprove) &&
      (menuId !== 'JP-BUDGET' || right !== 'create' || testState.canImport),
    isReady: true,
  }),
}));
vi.mock('../../infrastructure/budgetImportApi', () => ({
  previewBudgetImport: testState.previewImport,
  applyBudgetImport: testState.applyImport,
  downloadBudgetImportTemplate: testState.downloadTemplate,
  budgetImportError: (_error: unknown, fallback: string) => fallback,
}));
vi.mock('../hooks/useBudgets', () => ({
  useBudgets: () => ({
    data: testState.budget ? [testState.budget] : [],
    isLoading: false,
    isError: false,
  }),
  useBudget: () => ({ data: testState.budget ?? undefined, isLoading: false, isError: false }),
  useBudgetAccounts: () => ({
    data: {
      accounts: [
        { id: 'a1', name: 'Iklan', accountNumber: '6-1', categoryID: 'BOP' },
        { id: 'a2', name: 'Listrik', accountNumber: '6-2', categoryID: 'BOP' },
      ],
      precision: 2,
    },
    isError: false,
  }),
  useSaveBudget: () => ({ mutateAsync: testState.saveBudget, isPending: false }),
  useBudgetAction: () => ({ mutateAsync: testState.budgetAction, isPending: false }),
  useBudgetEvidence: () => ({ data: undefined, isLoading: false, isError: false }),
  useBudgetEvidenceForMonths: () => [],
}));

const renderPage = () =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <MemoryRouter>
        <BudgetPlanningPage />
      </MemoryRouter>
    </QueryClientProvider>
  );

describe('<BudgetPlanningPage />', () => {
  afterEach(() => {
    testState.budget = null;
    testState.canApprove = true;
    testState.canImport = true;
    testState.saveBudget.mockReset().mockResolvedValue(undefined);
    testState.budgetAction.mockReset().mockResolvedValue(undefined);
    testState.previewImport.mockReset();
    testState.applyImport.mockReset();
    testState.downloadTemplate.mockReset();
    vi.restoreAllMocks();
    act(() => useI18nStore.getState().setLanguage('id'));
  });

  it('opens a new annual budget form', async () => {
    renderPage();
    expect(
      screen.getByText('Belum ada anggaran yang disetujui untuk tahun ini.')
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /Susun anggaran/ }));
    expect(screen.getByLabelText(/Nama anggaran/)).toBeInTheDocument();
    expect(screen.getByText('Belum ada akun')).toBeInTheDocument();
  });

  it('hides import without the budget create grant on an editable revision', async () => {
    testState.canImport = false;
    testState.budget = {
      id: 'b1',
      year: new Date().getFullYear(),
      name: 'Operasional',
      status: 'APPROVED',
      note: '',
      rejectionReason: '',
      approvalStage: null,
      approvalPlan: [],
      pendingApprovers: [],
      canDecide: false,
      canEdit: true,
      approvedVersion: null,
      revision: 2,
      updatedAt: '',
      precision: 2,
      lines: [],
      history: [],
      rows: [],
    };
    renderPage();
    await userEvent.click(screen.getByRole('button', { name: 'Revisi anggaran' }));
    expect(screen.queryByRole('button', { name: 'Impor dari Excel' })).not.toBeInTheDocument();
  });

  it('uses English copy when the language changes', () => {
    act(() => useI18nStore.getState().setLanguage('en'));
    renderPage();
    expect(screen.getByRole('heading', { name: 'Budget Planning' })).toBeInTheDocument();
  });

  it('shows approval actions to a Super Admin for a pending budget', async () => {
    // The budget API is the source of truth for whether this Super Admin can decide.
    testState.canApprove = false;
    testState.budget = {
      id: 'b1',
      year: new Date().getFullYear(),
      name: 'Operasional',
      status: 'PENDING_APPROVAL',
      note: '',
      rejectionReason: '',
      approvalStage: 0,
      approvalPlan: [{ name: 'Finance', mode: 'ANY', roles: [] }],
      pendingApprovers: [{ level: 0, name: 'Finance', roles: [], assignees: ['Hendra Wijaya'] }],
      canDecide: true,
      canEdit: false,
      approvedVersion: null,
      revision: 1,
      updatedAt: '2026-11-11T00:00:00.000Z',
      precision: 2,
      lines: [{ account: 'a1', month: 1, amount: 100 }],
      history: [],
      rows: [],
    };

    renderPage();

    expect(screen.getByText('Perlu keputusan Anda')).toBeInTheDocument();
    expect(screen.getByText('Finance')).toBeInTheDocument();
    expect(screen.getByText('Hendra Wijaya')).toBeInTheDocument();
    expect(screen.getByText('Pratinjau anggaran')).toBeInTheDocument();
    expect(screen.getByText('Beban operasional')).toBeInTheDocument();
    expect(screen.getAllByText('Rp 100,00', { selector: 'td' })).toHaveLength(2);
    expect(screen.getByRole('button', { name: 'Setujui' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Kembalikan' })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /Lihat rincian bulanan/ }));
    expect(screen.getByText('Januari')).toBeInTheDocument();
  });

  it('shows the submit action for a draft and waits for the approval flow', () => {
    testState.budget = {
      id: 'b1',
      year: new Date().getFullYear(),
      name: 'Operasional',
      status: 'DRAFT',
      note: '',
      rejectionReason: '',
      approvalStage: null,
      approvalPlan: [],
      pendingApprovers: [],
      canDecide: false,
      canEdit: true,
      approvedVersion: null,
      revision: 1,
      updatedAt: '',
      precision: 2,
      lines: [{ account: 'a1', month: 1, amount: 100 }],
      history: [],
      rows: [],
    };

    renderPage();

    expect(screen.getByRole('button', { name: 'Ajukan persetujuan' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Setujui' })).not.toBeInTheDocument();
  });

  it('reports that a saved draft still needs submission when the approval request fails', async () => {
    const year = new Date().getFullYear();
    const notification = vi.spyOn(notifications, 'show');
    testState.budget = {
      id: 'b1',
      year,
      name: 'Operasional',
      status: 'DRAFT',
      note: '',
      rejectionReason: '',
      approvalStage: null,
      approvalPlan: [],
      pendingApprovers: [],
      canDecide: false,
      canEdit: true,
      approvedVersion: null,
      revision: 2,
      updatedAt: '',
      precision: 2,
      lines: [{ account: 'a1', month: 1, amount: 100 }],
      history: [],
      rows: [],
    };
    testState.budgetAction.mockRejectedValue(new Error('Approval service unavailable'));

    renderPage();
    await userEvent.click(screen.getByRole('button', { name: 'Revisi anggaran' }));
    expect(screen.getByRole('button', { name: 'Simpan draf' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Ajukan persetujuan' }));

    expect(testState.saveBudget).toHaveBeenCalledOnce();
    expect(testState.budgetAction).toHaveBeenCalledWith({ year, action: 'submit' });
    await waitFor(() =>
      expect(notification).toHaveBeenCalledWith(
        expect.objectContaining({
          color: 'orange',
          message:
            'Draf tersimpan, tetapi belum diajukan untuk persetujuan. Coba ajukan kembali dari halaman anggaran.',
        })
      )
    );
  });

  it('shows approval history even when the approved budget has no revisions', () => {
    testState.budget = {
      id: 'b1',
      year: new Date().getFullYear(),
      name: 'Operasional',
      status: 'APPROVED',
      note: '',
      rejectionReason: '',
      approvalStage: null,
      approvalPlan: [{ name: 'Chief Finance', mode: 'ANY', roles: [] }],
      pendingApprovers: [],
      canDecide: false,
      canEdit: false,
      approvedVersion: null,
      revision: 1,
      updatedAt: '2026-11-11T00:00:00.000Z',
      precision: 2,
      lines: [],
      history: [],
      approvalEvents: [
        {
          id: 'submitted',
          type: 'SUBMITTED',
          at: '2026-11-11T00:00:00.000Z',
          actorName: 'Admin Sistem',
          note: 'Catatan penyusunan tes',
        },
        {
          id: 'finance',
          type: 'APPROVED',
          at: '2026-11-11T00:00:00.000Z',
          actorName: 'Admin Sistem',
          levelName: 'Chief Finance',
        },
      ],
      rows: [],
    };

    renderPage();

    expect(screen.getByText('Riwayat anggaran')).toBeInTheDocument();
    expect(screen.getByText('Diajukan')).toBeInTheDocument();
    expect(screen.getByText('Disetujui Chief Finance')).toBeInTheDocument();
    expect(screen.getByText('Catatan penyusunan tes')).toBeInTheDocument();
  });

  it('keeps the report visible and opens account details when data has an invalid month', async () => {
    testState.budget = {
      id: 'b1',
      year: new Date().getFullYear(),
      name: 'Operasional',
      status: 'APPROVED',
      note: '',
      rejectionReason: '',
      approvalStage: null,
      approvalPlan: [],
      pendingApprovers: [],
      canDecide: false,
      canEdit: false,
      approvedVersion: null,
      revision: 1,
      updatedAt: '',
      precision: 2,
      lines: [],
      history: [],
      rows: [
        {
          account: 'a1',
          accountNumber: '6-1',
          accountName: 'Iklan',
          categoryID: 'BOP',
          month: 0,
          planned: 100,
          actual: 50,
          variance: 50,
          utilizationPercent: 50,
          warning: false,
        },
      ],
    };
    renderPage();
    expect(screen.queryByRole('button', { name: 'Revisi anggaran' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Buka rincian 6-1 Iklan' }));
    expect(await screen.findByText('Rincian per bulan')).toBeInTheDocument();
    expect(screen.getByText(/Anggaran dan realisasi .* untuk akun ini/)).toBeInTheDocument();
  });

  it('shows each account once and opens the side drawer with monthly details', async () => {
    testState.budget = {
      id: 'b1',
      year: new Date().getFullYear(),
      name: 'Operasional',
      status: 'APPROVED',
      note: '',
      rejectionReason: '',
      approvalStage: null,
      approvalPlan: [],
      pendingApprovers: [],
      canDecide: false,
      canEdit: true,
      approvedVersion: null,
      revision: 1,
      updatedAt: '',
      precision: 2,
      lines: [],
      history: [],
      rows: ['a1', 'a2'].flatMap((account, index) =>
        Array.from({ length: 12 }, (_, month) => ({
          account,
          accountNumber: `6-${index + 1}`,
          accountName: index === 0 ? 'Iklan' : 'Listrik',
          categoryID: 'BOP',
          month: month + 1,
          planned: 100,
          actual: 0,
          variance: 100,
          utilizationPercent: 0,
          warning: false,
        }))
      ),
    };
    renderPage();
    expect(screen.getByText('Rincian per akun')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /Buka rincian 6-/ })).toHaveLength(2);
    await userEvent.click(screen.getByRole('button', { name: 'Buka rincian 6-1 Iklan' }));
    expect(await screen.findByText('Rincian per bulan')).toBeInTheDocument();
    expect(screen.getAllByText('Januari').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Desember').length).toBeGreaterThan(0);
  });
});
