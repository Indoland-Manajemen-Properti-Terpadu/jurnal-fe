import { render, screen } from '@test-utils';
import { MemoryRouter } from 'react-router-dom';
import { BalanceSheetWarnings } from './BalanceSheetWarnings';

describe('BalanceSheetWarnings', () => {
  it('shows the account, date, period, balance and status of a comparison warning', () => {
    render(
      <MemoryRouter>
        <BalanceSheetWarnings
          precision={2}
          warnings={[
            {
              accountNumber: '1-99999',
              accountName: 'Contoh akun',
              date: '2026-10-31',
              period: 'comparison',
              balance: -0.25,
              status: 'Periksa akun',
            },
          ]}
        />
      </MemoryRouter>
    );

    expect(
      screen.getByText(/Periksa akun.*1-99999.*Contoh akun.*Pembanding.*31 Okt 2026.*0,25/)
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Buka Daftar Akun' })).toBeInTheDocument();
  });
});
