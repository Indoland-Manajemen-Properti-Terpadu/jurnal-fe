import { render, screen } from '@test-utils';
import { MemoryRouter } from 'react-router-dom';
import { Table } from '@mantine/core';
import { describe, expect, it } from 'vitest';
import { AccountTableRow } from './AccountTableRow';

const show = (isContra: boolean, isDebit = true) =>
  render(
    <MemoryRouter>
      <Table>
        <Table.Tbody>
          <AccountTableRow
            node={{
              account: {
                id: '1',
                name: 'Cadangan Kerugian Piutang',
                accountNumber: '1-10201',
                category: { name: 'Akun Piutang', isDebit },
                isContra,
                amount: 0,
                debit: 0,
                credit: 0,
              },
              children: [],
              matched: true,
            }}
            depth={0}
            expanded={false}
            selection={{ selectable: 1, selected: 0 }}
            onToggleExpand={() => {}}
            onToggleSelect={() => {}}
          />
        </Table.Tbody>
      </Table>
    </MemoryRouter>
  );

describe('account list balance side (PRO-160)', () => {
  it('flips the side of a contra account', () => {
    show(true);

    expect(screen.getByText('Kredit')).toBeInTheDocument();
  });

  it('keeps the category side of an ordinary account', () => {
    show(false);

    expect(screen.getByText('Debit')).toBeInTheDocument();
  });
});
