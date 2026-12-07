import { act } from '@testing-library/react';
import { render, screen, within } from '@test-utils';
import { useI18nStore } from '@/i18n/store';
import {
  historyEvent,
  historyLines,
  pendingHistoryBudget,
} from '../../domain/budgetHistory.fixture';
import { BudgetHistory } from './BudgetHistory';

const props = {
  accountOptions: [{ value: 'a1', label: '4-10001 · Pend. IPL Ruang Apartemen - Town House' }],
  money: (value: number) => `Rp ${value.toLocaleString('id-ID')}`,
  currentLanguage: 'id',
};

describe('<BudgetHistory />', () => {
  beforeEach(() => act(() => useI18nStore.getState().setLanguage('id')));
  afterEach(() => act(() => useI18nStore.getState().setLanguage('id')));

  it('matches the reference for approved version 1 and a pending revision 2', () => {
    render(<BudgetHistory budget={pendingHistoryBudget()} {...props} />);
    const history = within(screen.getByRole('region', { name: 'Riwayat anggaran' }));
    expect(history.getByText('4 aktivitas')).toBeInTheDocument();
    expect(history.queryByText('Direvisi')).not.toBeInTheDocument();
    expect(history.getAllByText('Diajukan')).toHaveLength(2);
    expect(history.getByText('Anggaran awal · Admin Sistem · Superadmin')).toBeInTheDocument();
    expect(history.getByText('Revisi 2 · Maya Sari · Accounting')).toBeInTheDocument();
    expect(history.getAllByText('Catatan penyusunan')).toHaveLength(1);
    expect(history.getByText('Alasan revisi')).toBeInTheDocument();
    expect(history.getAllByText('target a')).toHaveLength(1);
    const approved = history.getByText('Perubahan disetujui · 1 akun');
    const submitted = history.getByText('Perubahan diajukan · 1 akun');
    expect(approved.parentElement).toHaveTextContent('+Rp 2');
    expect(submitted.parentElement).toHaveTextContent('+Rp 1.999.998');
    expect(
      history.getByText('Disetujui Building Manager').compareDocumentPosition(approved) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    expect(
      approved.compareDocumentPosition(submitted) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    expect(history.getByText('Persetujuan Chief Finance')).toBeInTheDocument();
    expect(history.getByText('Menunggu')).toBeInTheDocument();
    expect(history.getAllByText('Berlaku')).toHaveLength(1);
  });

  it('keeps both completed approval cycles and a zero account summary for a name-only revision', () => {
    const budget = pendingHistoryBudget();
    budget.lines = historyLines(2);
    budget.status = 'APPROVED';
    budget.approvalStage = null;
    budget.approvedVersion = { ...budget.approvedVersion!, revision: 2, lines: budget.lines };
    budget.approvalEvents!.push(
      historyEvent('APPROVED', 2, { levelName: 'Chief Finance' }),
      historyEvent('APPROVED', 2, { levelName: 'Building Manager' })
    );
    render(<BudgetHistory budget={budget} {...props} />);
    expect(screen.getByText('6 aktivitas')).toBeInTheDocument();
    expect(screen.getAllByText('Disetujui Building Manager')).toHaveLength(2);
    expect(screen.getByText('Perubahan disetujui · 0 akun')).toBeInTheDocument();
    expect(screen.getByText('Tidak ada perubahan nominal akun.')).toBeInTheDocument();
    expect(screen.queryByText('Menunggu')).not.toBeInTheDocument();
  });

  it('translates the revision and pending step to English', () => {
    act(() => useI18nStore.getState().setLanguage('en'));
    render(<BudgetHistory budget={pendingHistoryBudget()} {...props} currentLanguage="en" />);
    expect(screen.getByText('Chief Finance approval')).toBeInTheDocument();
    expect(screen.getByText('Revision reason')).toBeInTheDocument();
    expect(screen.getByText('Submitted changes · 1 accounts')).toBeInTheDocument();
    expect(screen.getByText('Waiting')).toBeInTheDocument();
  });
});
