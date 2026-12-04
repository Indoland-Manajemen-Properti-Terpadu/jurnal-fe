import { IconReceiptRefund } from '@tabler/icons-react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@test-utils';
import { RelatedDocsCard } from './RelatedDocsCard';

describe('RelatedDocsCard for purchase returns', () => {
  it('shows the return number as a link to its detail page', () => {
    render(
      <MemoryRouter>
        <RelatedDocsCard
          icon={IconReceiptRefund}
          title="Retur"
          subtitle="Retur dari faktur"
          count="1 retur"
          emptyText="Belum ada retur"
          docs={[
            {
              id: 'return-1',
              number: 'RB/2026/12/0001',
              status: 'POSTED',
              to: '/purchases/returns/return-1',
            },
          ]}
        />
      </MemoryRouter>
    );

    expect(screen.getByRole('link', { name: 'RB/2026/12/0001' })).toHaveAttribute(
      'href',
      '/purchases/returns/return-1'
    );
  });
});
