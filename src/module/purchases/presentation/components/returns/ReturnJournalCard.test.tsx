import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@test-utils';
import { useJournalEntryDetail } from '@/module/journal-entries';
import { ReturnJournalCard } from './ReturnJournalCard';

vi.mock('@/module/journal-entries', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/module/journal-entries')>();
  return { ...actual, useJournalEntryDetail: vi.fn() };
});

const mockedUseJournalEntryDetail = vi.mocked(useJournalEntryDetail);

describe('ReturnJournalCard', () => {
  beforeEach(() => {
    mockedUseJournalEntryDetail.mockReset();
  });

  it('shows the journal detail lines fetched from the return journal reference', () => {
    mockedUseJournalEntryDetail.mockReturnValue({
      journalEntry: {
        transactionDetail: [
          {
            account: { id: 'account-1', accountNumber: '1-101', name: 'Persediaan' },
            description: 'Barang retur',
            debit: 0,
            credit: 250_000,
          },
          {
            account: { id: 'account-2', accountNumber: '2-201', name: 'Hutang Usaha' },
            description: 'Barang retur',
            debit: 250_000,
            credit: 0,
          },
        ],
      },
      isLoading: false,
      isError: false,
    });

    render(
      <MemoryRouter>
        <ReturnJournalCard journalId="journal-1" />
      </MemoryRouter>
    );

    expect(screen.getByText(/1-101 · Persediaan/)).toBeInTheDocument();
    expect(screen.getByText(/2-201 · Hutang Usaha/)).toBeInTheDocument();
    expect(screen.getByText('Debit')).toBeInTheDocument();
    expect(screen.getByText('Kredit')).toBeInTheDocument();
  });

  it('shows a translated error when the journal detail request fails', () => {
    mockedUseJournalEntryDetail.mockReturnValue({
      journalEntry: null,
      isLoading: false,
      isError: true,
    });

    render(
      <MemoryRouter>
        <ReturnJournalCard journalId="journal-1" />
      </MemoryRouter>
    );

    expect(screen.getByText('Jurnal retur gagal dimuat.')).toBeInTheDocument();
  });
});
