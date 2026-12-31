import { salesCommon } from './salesCommon';
import { salesForm } from './salesForm';
import { salesList } from './salesList';
import { salesPay } from './salesPay';
import { salesPublic } from './salesPublic';
import { salesView } from './salesView';
import { salesOverview } from './salesOverview';

export const sales = {
  period: {
    label: 'Periode',
    month: 'Bulan ini',
    lastMonth: 'Bulan lalu',
    quarter: 'Kuartal ini',
    year: 'Tahun ini',
    lastYear: 'Tahun lalu',
    custom: 'Tanggal lain',
    all: 'Semua tanggal',
    from: 'Periode: dari tanggal',
    to: 'Periode: sampai tanggal',
    searchAll: 'Hasil pencarian dari semua tanggal.',
    reversed: 'Tanggal awal tidak boleh setelah tanggal akhir.',
    since: 'Sejak {date}',
    until: 'Sampai {date}',
    outside: '{count} faktur belum lunas senilai {amount} di luar periode ini.',
    salesTitle: 'Penjualan {period}',
    export: 'Ekspor',
    exportFailed: 'Ekspor gagal. Coba lagi.',
  },
  ...salesList,
  ...salesForm,
  ...salesPay,
  ...salesPublic,
  ...salesView,
  ...salesOverview,
  ...salesCommon,
};
