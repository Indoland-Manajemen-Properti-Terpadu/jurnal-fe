import { MemoryRouter } from 'react-router-dom';
import { render, screen } from '@test-utils';
import type { PaymentRequest } from '@/module/purchases/domain/paymentRequest';
import { PaymentRequestFundingTransfersCard } from './PaymentRequestFundingCards';

const renderCard = (statuses: string[]) =>
  render(
    <MemoryRouter>
      <PaymentRequestFundingTransfersCard
        doc={
          {
            fundingTransferRefs: statuses.map((status, index) => ({
              journalId: `journal-${index}`,
              transactionNumber: `JRN/${index}`,
              transactionDate: '2026-12-01',
              status,
              amount: 1000,
            })),
          } as PaymentRequest
        }
      />
    </MemoryRouter>
  );

describe('PaymentRequestFundingTransfersCard', () => {
  it('localizes active and void transfer journal statuses', () => {
    const { container } = renderCard(['ACTIVE', 'VOID']);

    const statusLines = [...container.querySelectorAll('p')].filter((line) =>
      line.textContent?.includes('Status jurnal')
    );
    expect(statusLines[0]).toHaveTextContent(/Status jurnal: Aktif/);
    expect(statusLines[1]).toHaveTextContent(/Status jurnal: Dibatalkan/);
    expect(screen.queryByText('ACTIVE')).not.toBeInTheDocument();
    expect(screen.queryByText('VOID')).not.toBeInTheDocument();
  });
});
