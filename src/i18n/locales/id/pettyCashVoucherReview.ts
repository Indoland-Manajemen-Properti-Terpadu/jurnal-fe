/** Voucher tax declarations, thresholds and Finance review, merged into `pettyCash`. */
export const pettyCashVoucherReview = {
  workspace: {
    voucherDailyLimit: 'Batas harian per penerima',
    thresholdZeroHint: 'Nilai Rp0 berlaku untuk semua voucher.',
  },
  drawer: {
    pphDeclaration: 'Saya menyatakan transaksi ini tidak wajib PPh',
  },
  form: {
    taxNote: 'Nilai pajak ditampilkan berdasarkan hasil server.',
    serverThresholdNote: 'Ambang dan keputusan akhir mengikuti hasil server kas kecil.',
    zeroApprovalThreshold: 'Nilai Rp0 berarti semua voucher memerlukan persetujuan.',
    zeroAttachmentThreshold: 'Nilai Rp0 berarti semua voucher memerlukan bukti.',
    dailyLimitServerNote: 'Batas harian {{limit}} per penerima diperiksa oleh server.',
    taxInclusive: 'Pajak termasuk dalam nominal baris',
    taxInclusiveHint: 'Nilai pajak tetap mengikuti perhitungan server.',
    pphDeclaration: 'Saya menyatakan transaksi ini tidak wajib PPh',
    pphDeclarationHint: 'Pernyataan ini akan dikirim bersama voucher.',
    pphNotRequired: 'Dinyatakan tidak wajib PPh',
    issues: {
      TAX_INVOICE_NEEDS_TAX: 'Pilih kode pajak pada minimal satu baris untuk memakai nomor faktur',
      PPH_DECLARATION_REQUIRED: 'Nyatakan terlebih dahulu bahwa transaksi ini tidak wajib PPh',
    },
  },
  actions: {
    financeVerify: 'Verifikasi Finance',
    financeVerifyTitle: 'Verifikasi voucher {{number}}?',
    financeVerifyBody: 'Voucher akan ditandai sudah ditinjau oleh Finance.',
    financeReturn: 'Kembalikan ke pemegang kas',
    financeReturnTitle: 'Kembalikan voucher {{number}}?',
  },
  notify: {
    financeVerified: 'Voucher {{number}} diverifikasi Finance.',
    financeReturned: 'Voucher {{number}} dikembalikan ke pemegang kas.',
  },
  voucherStatuses: {
    PENDING_FINANCE_VERIFICATION: 'Menunggu verifikasi Finance',
    FINANCE_RETURNED: 'Dikembalikan Finance',
  },
};
