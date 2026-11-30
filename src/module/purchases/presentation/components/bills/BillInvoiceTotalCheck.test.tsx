import { render, screen } from '@test-utils';
import { BillInvoiceTotalCheck } from './BillInvoiceTotalCheck';

describe('BillInvoiceTotalCheck', () => {
  it('keeps an empty optional total quiet until the person enters one', () => {
    render(
      <BillInvoiceTotalCheck value="" expectedTotal={1_243_200} precision={2} onChange={vi.fn()} />
    );

    expect(screen.getByRole('textbox', { name: /Cek dengan invoice vendor/i })).toBeInTheDocument();
    expect(
      screen.getByText(/Isi angka total di invoice vendor hanya kalau mau dicocokkan/i)
    ).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('shows a calm match state when the totals match at server precision', () => {
    render(
      <BillInvoiceTotalCheck
        value={1_243_200}
        expectedTotal={1_243_200.004}
        precision={2}
        onChange={vi.fn()}
      />
    );

    expect(screen.getByText(/Total invoice sesuai/i)).toBeInTheDocument();
  });

  it('shows the direction and size of a mismatch without changing the expected total', () => {
    render(
      <BillInvoiceTotalCheck
        value={1_400_000}
        expectedTotal={1_243_200}
        precision={2}
        onChange={vi.fn()}
      />
    );

    expect(screen.getByRole('alert')).toHaveTextContent(/Invoice vendor lebih besar/i);
    expect(screen.getByRole('alert')).toHaveTextContent(/Rp 156\.800/);
  });

  it('does not compare against a local estimate while the server preview is unavailable', () => {
    render(
      <BillInvoiceTotalCheck
        value={1_400_000}
        expectedTotal={null}
        precision={2}
        onChange={vi.fn()}
      />
    );

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.queryByText(/Total invoice sesuai/i)).not.toBeInTheDocument();
  });
});
