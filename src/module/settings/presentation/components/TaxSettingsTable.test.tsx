import { render, screen } from '@test-utils';
import { TaxSettingsTable } from './TaxSettingsTable';

const labels = {
  name: 'Nama',
  rate: 'Tarif',
  impact: 'Dampak',
  salesAccount: 'Penjualan',
  purchaseAccount: 'Pembelian',
  status: 'Status',
  actions: 'Aksi',
  active: 'Aktif',
  inactive: 'Nonaktif',
  impactAdd: 'Menambah',
  impactDeduct: 'Memotong',
  edit: 'Ubah',
  activate: 'Aktifkan',
  deactivate: 'Nonaktifkan',
  delete: 'Hapus',
  dpp: 'DPP',
};

const tax = (id: string, dppNumerator?: number, dppDenominator?: number) => ({
  id,
  name: id,
  rate: 12,
  dppNumerator,
  dppDenominator,
});

describe('<TaxSettingsTable />', () => {
  it('shows the DPP fraction only for a tax that is not on the full price', () => {
    render(
      <TaxSettingsTable
        taxes={[tax('PPN 12%', 11, 12), tax('PPN penuh', 1, 1)]}
        isPpnTax={() => true}
        accountCell={() => null}
        labels={labels}
        onEdit={vi.fn()}
        onToggle={vi.fn()}
        onDelete={vi.fn()}
      />
    );
    expect(screen.getByText('DPP 11/12')).toBeInTheDocument();
    expect(screen.queryByText('DPP 1/1')).not.toBeInTheDocument();
  });
});
