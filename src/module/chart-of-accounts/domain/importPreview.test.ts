import { buildImportPreviewRows } from './importPreview';

const correct = [
  { accountNumber: '1-10001', name: 'Kas Kecil', categoryName: 'Kas & Bank' },
  { accountNumber: '4-10001', name: 'Penjualan', categoryName: 'Pendapatan' },
];
const wrong = [
  {
    item: { accountNumber: '1-10001', name: 'Duplikat', rowNumber: 6 },
    errorItem: ['accountNumber'],
  },
];
const messages = [['Row 6, Nomor akun duplikat']];

describe('buildImportPreviewRows', () => {
  it('uses the Excel row and matches errors by row number', () => {
    const rows = buildImportPreviewRows(correct, wrong, messages, 'all', '');
    expect(rows[2].errors).toEqual(['Row 6, Nomor akun duplikat']);
  });

  it('matches the reasons of one row only, in either wording of the server', () => {
    const rows = buildImportPreviewRows(
      [],
      [{ item: { accountNumber: '1', name: 'A', rowNumber: 1 }, errorItem: ['name'] }],
      [['Baris 1, A.', 'Baris 11, B.', 'Row 1, C.']],
      'all',
      ''
    );
    expect(rows[0].errors).toEqual(['Baris 1, A.', 'Row 1, C.']);
  });

  it('filters by status', () => {
    expect(buildImportPreviewRows(correct, wrong, messages, 'valid', '')).toHaveLength(2);
    expect(buildImportPreviewRows(correct, wrong, messages, 'invalid', '')).toHaveLength(1);
  });

  it('searches code, name and category case-insensitively and ignores a blank query', () => {
    expect(buildImportPreviewRows(correct, wrong, messages, 'all', 'PENJ')).toHaveLength(1);
    expect(buildImportPreviewRows(correct, wrong, messages, 'all', 'kas & bank')).toHaveLength(1);
    expect(buildImportPreviewRows(correct, wrong, messages, 'all', '1-10001')).toHaveLength(2);
    expect(buildImportPreviewRows(correct, wrong, messages, 'all', '   ')).toHaveLength(3);
  });
});
