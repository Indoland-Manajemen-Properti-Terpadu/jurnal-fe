import { purchasesBills } from './purchasesBills';
import { purchasesCommon } from './purchasesCommon';
import { purchasesHub } from './purchasesHub';
import { purchasesOrders } from './purchasesOrders';
import { purchasesPaymentRequests } from './purchasesPaymentRequests';
import { purchasesPayments } from './purchasesPayments';
import { purchasesProcurement } from './purchasesProcurement';
import { purchasesReceipts } from './purchasesReceipts';
import { purchasesReports } from './purchasesReports';
import { purchasesRequests } from './purchasesRequests';
import { purchasesReturns } from './purchasesReturns';

export const purchases = {
  period: {
    label: 'Periode',
    from: 'Dari tanggal',
    to: 'Sampai tanggal',
    toSeparator: 's.d.',
    searchAllDates: 'Hasil pencarian dari semua tanggal.',
    outsideTitle: 'Di luar periode ini',
    outsideActions: '{count} tindakan di luar periode ini.',
    outsidePayables:
      '{count} faktur belum lunas senilai {amount} dan {actions} tindakan di luar periode ini.',
    options: {
      this_month: 'Bulan ini',
      last_month: 'Bulan lalu',
      this_quarter: 'Kuartal ini',
      this_year: 'Tahun ini',
      last_year: 'Tahun lalu',
      custom: 'Tanggal lain',
      all: 'Semua tanggal',
    },
  },
  exportMenu: {
    label: 'Ekspor',
    procurement: 'Pengadaan',
    pdf: 'Dokumen PDF (.pdf)',
    xlsx: 'Spreadsheet Excel (.xlsx)',
    csv: 'Data CSV (.csv)',
    count: 'Ekspor {count} dokumen sesuai filter',
    failed: 'Dokumen belum dapat diekspor. Silakan coba lagi.',
  },
  signature: {
    title: 'Verifikasi tanda tangan',
    verified: 'Tanda tangan terverifikasi',
    verifiedHint: 'Rincian tindakan ini tercatat pada sistem pembelian ProApps.',
    number: 'Nomor dokumen',
    action: 'Tindakan',
    name: 'Nama',
    role: 'Jabatan',
    at: 'Waktu (WIB)',
    source: 'Informasi ini berasal dari catatan persetujuan dokumen pembelian.',
    notFound: 'Tautan verifikasi tidak valid',
    notFoundHint: 'Periksa kembali kode QR pada dokumen yang Anda terima.',
    error: 'Verifikasi belum dapat ditampilkan',
    errorHint: 'Terjadi kendala saat mengambil rincian tanda tangan. Coba lagi.',
  },
  ...purchasesCommon,
  hub: purchasesHub,
  requests: purchasesRequests,
  procurement: purchasesProcurement,
  orders: purchasesOrders,
  receipts: purchasesReceipts,
  bills: purchasesBills,
  paymentRequests: purchasesPaymentRequests,
  payments: purchasesPayments,
  returns: purchasesReturns,
  reports: purchasesReports,
};
