import { MemoryRouter } from 'react-router-dom';
import { render, screen, within } from '@test-utils';
import { type JournalEntryDetail, useJournalEntryDetail } from '@/module/journal-entries';
import type { PaymentRequest } from '@/module/purchases/domain/paymentRequest';
import { PaymentRequestFundingTransfersCard } from './PaymentRequestFundingCards';

vi.mock('@/module/journal-entries', () => ({ useJournalEntryDetail: vi.fn() }));

const useJournalEntryDetailMock = vi.mocked(useJournalEntryDetail);

const renderCard = (statuses: string[]) =>
  render(
    <MemoryRouter>
      <PaymentRequestFundingTransfersCard
        doc={
          {
            fundingTransferRefs: statuses.map((status, index) => ({
              journalId: `journal-${index}`,
              transactionNumber: index === 0 ? '38808' : `JRN/${index}`,
              transactionDate: '2026-12-01',
              createdAt: index === 0 ? '2026-12-01T11:45:00+07:00' : null,
              status,
              amount: 1000,
            })),
          } as PaymentRequest
        }
      />
    </MemoryRouter>
  );

describe('PaymentRequestFundingTransfersCard', () => {
  beforeEach(() => {
    useJournalEntryDetailMock.mockImplementation((id) => ({
      journalEntry: {
        transactionDate: '2026-12-01',
        createdAt: id === 'journal-0' ? '2026-12-01T11:45:00+07:00' : null,
        transactionDetail: [
          {
            account: { accountNumber: '1-10004', name: 'BCA A/C' },
            debit: 0,
            credit: 1000,
          },
          {
            account: { accountNumber: '1-10000', name: 'Kas' },
            debit: 1000,
            credit: 0,
          },
        ],
      } as JournalEntryDetail,
      isLoading: false,
      isError: false,
    }));
  });

  it('shows accounts, date, amount, and a view action without journal number or status text', () => {
    renderCard(['ACTIVE']);

    expect(screen.getByRole('link', { name: 'Lihat jurnal' })).toBeInTheDocument();
    expect(screen.getByText('01 Des 2026, 11.45')).toBeInTheDocument();
    expect(screen.getByText(/Rp\s*1\.000/)).toBeInTheDocument();
    expect(screen.getByText('BCA A/C')).toBeInTheDocument();
    expect(screen.getByText('Kas')).toBeInTheDocument();
    expect(screen.queryByText(/Jurnal #38808/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Status jurnal/)).not.toBeInTheDocument();
    expect(screen.getByRole('table').getAttribute('style')).toContain('table-horizontal-spacing');
    expect(screen.getByRole('columnheader', { name: 'Dari' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Ke' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Tanggal' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Nominal' })).toBeInTheDocument();
  });

  it('keeps the calendar date when the journal has no time and hides its status', () => {
    renderCard(['ACTIVE', 'VOID']);

    expect(screen.queryByText(/Status jurnal/)).not.toBeInTheDocument();
    expect(screen.queryByText('Aktif')).not.toBeInTheDocument();
    expect(screen.queryByText('Dibatalkan')).not.toBeInTheDocument();
    const firstRow = within(screen.getByTestId('funding-transfer-row-0'));
    const secondRow = within(screen.getByTestId('funding-transfer-row-1'));
    expect(firstRow.getByText('01 Des 2026, 11.45')).toBeInTheDocument();
    expect(secondRow.getByText('01 Des 2026')).toBeInTheDocument();
    expect(secondRow.queryByText(/\d{2}\.\d{2}/)).not.toBeInTheDocument();
    expect(screen.queryByText('ACTIVE')).not.toBeInTheDocument();
    expect(screen.queryByText('VOID')).not.toBeInTheDocument();
  });
});
