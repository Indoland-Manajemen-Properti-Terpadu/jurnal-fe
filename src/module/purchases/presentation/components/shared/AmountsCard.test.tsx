import { render, screen } from '@test-utils';
import { AmountsCard } from './AmountsCard';

describe('bill cost summary with retention', () => {
  it('explains the amount owed by showing the server retention before the payable', () => {
    render(
      <AmountsCard
        subtotal={48_000_000}
        discountAmount={0}
        taxAmount={5_280_000}
        retentionAmount={3_000_000}
        withholdingAmount={0}
        subtitle="Faktur termin"
        closing={{ label: 'Sisa hutang', value: 50_280_000 }}
      />
    );

    expect(screen.getByText('Retensi ditahan').parentElement).toHaveTextContent(/3\.000\.000/);
    expect(screen.getByText('Sisa hutang').parentElement).toHaveTextContent(/50\.280\.000/);
  });

  it('supports the bill summary labels and green balance band from the prototype', () => {
    render(
      <AmountsCard
        subtotal={8_520_000}
        discountAmount={0}
        taxAmount={937_200}
        withholdingAmount={0}
        subtotalLabel="DPP"
        taxLabel="PPN 11%"
        extra={[
          { label: 'Total yang harus dibayar', value: 'Rp 9.457.200,00' },
          { label: 'Sudah dibayar', value: 'Rp 9.457.200,00', tone: 'success' },
        ]}
        subtitle="Nilai tagihan dan sisa hutang"
        closing={{ label: 'Sisa hutang', value: 0, tone: 'success' }}
      />
    );

    expect(screen.getByText('DPP').parentElement).toHaveTextContent(/8\.520\.000/);
    expect(screen.getByText('PPN 11%').parentElement).toHaveTextContent(/937\.200/);
    expect(screen.getByText('Total yang harus dibayar').parentElement).toHaveTextContent(
      /9\.457\.200/
    );
    expect(screen.getByText('Sudah dibayar').parentElement).toHaveTextContent(/9\.457\.200/);
    expect(screen.getByText('Sisa hutang').parentElement).toHaveTextContent(/0/);
    expect(screen.getByText('Sisa hutang')).toHaveStyle({ color: 'var(--mantine-color-green-8)' });
  });
});
