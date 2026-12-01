# Rancangan awal fitur Pemenuhan

**Status:** draf untuk dibahas; belum menjadi kontrak FE/BE atau aturan akuntansi yang disetujui.
**Tanggal:** 1 Desember 2026.
**Asumsi utama:** Pemenuhan berarti menyiapkan dan menyerahkan barang dari Pesanan Penjualan kepada pelanggan, termasuk kirim sebagian.

## 1. Kondisi saat ini dan tujuan

Menu **Pemenuhan** dan rute `/fulfillment` sudah ada, tetapi halamannya masih placeholder. Teks placeholder menjanjikan pesanan siap dikirim, pengiriman dan surat jalan, status per pesanan, serta pemenuhan sebagian. Modul Penjualan sudah punya Pesanan Penjualan, pelanggan, alamat/catatan pengiriman, target selesai, dan faktur sebagian. Modul Persediaan sudah punya gudang, saldo, mutasi, dan penguncian saat opname. Belum ditemukan resource atau endpoint Pemenuhan/Pengiriman di `jurnal-be`.

**Masalah penting:** status `COMPLETED` pada Pesanan Penjualan saat ini berarti kuantitas pesanan sudah **difakturkan**, bukan sudah dikirim atau diterima. Kuantitas `invoicedQty` dan `remainingQty` adalah angka penagihan. Pemenuhan memerlukan progres sendiri (`orderedQty`, `dispatchedQty`, `receivedQty`, dan sisanya), supaya layar tidak menyebut pesanan selesai hanya karena faktur sudah terbit.

Tujuannya: tim dapat melihat pesanan barang yang perlu dipenuhi, menyiapkan kiriman dari gudang, menerbitkan surat jalan, mencatat penyerahan dan bukti terima, lalu menelusuri sisa yang belum dikirim. Pelanggan atau akuntansi dapat membedakan **dipesan**, **difakturkan**, **dikirim**, **diterima**, dan **dibayar**.

## 2. Pilihan bentuk fitur

| Pilihan | Cocok bila | Konsekuensi |
| --- | --- | --- |
| **A. Pengiriman barang dari pesanan** | Barang fisik keluar dari gudang menuju pelanggan | Perlu alokasi stok, surat jalan, kirim sebagian, bukti terima, dan aturan stok/akuntansi. |
| **B. Pemenuhan jasa** | Yang diserahkan adalah pekerjaan atau layanan | Perlu berita acara/serah terima jasa; stok dan surat jalan tidak selalu relevan. |
| **C. Satu alur untuk barang dan jasa** | Keduanya sama-sama mendesak | Kondisi per baris dan dokumen lebih rumit; berisiko menyamakan pengiriman fisik dengan layanan selesai. |

**Usulan:** mulai dari A, sesuai teks placeholder. Baris jasa dapat tampil di pesanan, tetapi cara menandainya terpenuhi harus diputuskan tersendiri; jangan membuat surat jalan barang palsu untuk jasa.

## 3. Alur pengguna yang diusulkan

1. **Lihat antrean.** Daftar Pemenuhan menampilkan pesanan yang sudah dikonfirmasi dan memiliki kuantitas barang yang belum dikirim. Status faktur tampil terpisah. Pesanan yang sepenuhnya difakturkan tetap muncul jika barangnya belum dikirim.
2. **Siapkan pengiriman.** Pilih satu pesanan, gudang asal, barang dan kuantitas yang akan dikirim (boleh sebagian), alamat tujuan, tanggal rencana, serta catatan. Tampilkan stok tersedia per gudang dan sisa kirim tiap baris. Draf tidak mengurangi stok.
3. **Konfirmasi keluar gudang.** Operator memeriksa barang dan mengonfirmasi pengeluaran. Backend memvalidasi kuantitas terhadap sisa pesanan, stok, gudang yang sedang opname, dan hak akses. Pada peristiwa ini, jika disepakati sebagai titik keluar stok, tercatat mutasi keluar dengan referensi pengiriman. Satu konfirmasi tidak boleh menghasilkan mutasi ganda.
4. **Surat jalan.** Dokumen bernomor yang memuat pesanan asal, pelanggan, alamat, tanggal, gudang, dan kuantitas yang benar-benar dikirim. PDF/print diterbitkan dari data pengiriman tersimpan; bukan dari draf yang belum disahkan.
5. **Catat penerimaan.** Masukkan tanggal diterima, penerima, kuantitas diterima, dan bukti/nomor referensi bila tersedia. Barang yang ditolak/hilang/kurang memerlukan alur pengecualian; jangan otomatis menganggap semua yang dikirim sudah diterima.
6. **Pantau sisa.** Detail pesanan menampilkan setiap pengiriman dan ringkasan kuantitas: dipesan, dikirim, diterima, serta belum dikirim. Pengiriman kedua hanya dapat mengambil sisa yang sah. Koreksi atau pembatalan kiriman yang sudah keluar harus punya alasan dan jejak pembalikan stok.

**Status pengiriman usulan:** Draf → Siap dikirim → Dikirim → Diterima. Status tambahan seperti Diterima sebagian, Gagal kirim, Dikembalikan, atau Dibatalkan baru dipastikan setelah aturan operasionalnya disepakati. Status Pemenuhan pesanan dihitung dari peristiwa pengiriman, bukan dari status faktur.

## 4. Layar yang diperlukan

| Layar | Informasi utama | Aksi utama |
| --- | --- | --- |
| Daftar Pemenuhan | Nomor pesanan, pelanggan, target tanggal, jumlah baris/sisa kirim, status pemenuhan dan status faktur | Buka pesanan atau buat kiriman |
| Detail pemenuhan pesanan | Ringkasan dipesan/dikirim/diterima/sisa per barang, daftar kiriman, tautan pesanan dan faktur | Buat kiriman berikutnya |
| Form kiriman | Gudang, alamat, barang, kuantitas, stok tersedia, tanggal dan catatan | Simpan draf atau konfirmasi keluar |
| Detail kiriman | Status, linimasa, rincian barang, surat jalan, bukti terima, referensi mutasi stok | Cetak surat jalan atau catat penerimaan |

Gunakan pola header, filter, tabel, dan detail Jurnal FE. Tampilkan **satu baris per pesanan** pada daftar, lalu rincian barang saat dibuka agar mudah dibaca. Penanda status faktur dan status kirim harus punya label berbeda. Tombol mengikuti langkah yang sedang bisa dilakukan; kegagalan stok atau periode menjelaskan tindakan yang dibutuhkan.

## 5. Data dan aturan inti yang perlu disepakati

- **Sumber:** Pesanan Penjualan yang sah adalah sumber kuantitas dan pelanggan. Simpan referensi baris pesanan pada setiap baris kiriman. Alamat kirim dapat diambil dari pesanan lalu dikonfirmasi pengguna; perubahan alamat pada kiriman tidak menulis ulang pesanan lama.
- **Kuantitas:** `sisa kirim = kuantitas dipesan − kuantitas terkirim aktif` per baris, dihitung dan ditegakkan BE. Kuantitas difakturkan tidak mengurangi sisa kirim. Perlu aturan presisi satuan dan konversi sebelum mendukung satuan berbeda.
- **Stok:** tentukan satu titik posting stok yang pasti; usulan saat **konfirmasi keluar gudang**. Draf dan cetak surat jalan tidak mengubah stok. BE harus menolak stok kurang dan gudang yang sedang opname serta menjaga transaksi tetap atomik/idempoten.
- **Jurnal/HPP:** BE sekarang memposting jurnal penjualan saat faktur diterbitkan, sedangkan pengiriman belum memiliki alur stok. Waktu pengakuan HPP, akun persediaan, kaitan dengan faktur yang terbit sebelum/sesudah kiriman, retur, dan pembalikan perlu keputusan akuntansi dan perubahan kontrak BE. FE tidak boleh mengasumsikan jurnal penjualan berarti barang telah dikirim.
- **Bukti:** nomor surat jalan, tanggal/pelaku pengeluaran, tanggal/pelaku/penerima serah terima, bukti lampiran bila diperlukan, serta referensi mutasi/jurnal harus dapat ditelusuri dari pesanan dan kiriman.
- **Akses:** hak melihat, membuat draf, melepas stok, mencatat penerimaan, mengoreksi/membatalkan, dan melihat nilai biaya perlu dipisahkan dan divalidasi BE.
- **Pengecualian:** pesanan dibatalkan, faktur di-void, retur penjualan, barang rusak/hilang saat pengiriman, dan selisih diterima tidak boleh diam-diam mengubah kuantitas. Hubungan masing-masing perlu aturan sebelum diaktifkan.

## 6. Lingkup tahap pertama

**Masuk tahap pertama (usulan):** pengiriman barang dari satu Pesanan Penjualan per surat jalan; satu gudang asal; beberapa baris barang; kirim sebagian; draf dan konfirmasi keluar; nomor serta PDF surat jalan; catat penerimaan penuh; riwayat dan sisa kirim per baris; tautan ke pesanan, mutasi stok, dan jurnal bila ada.

**Tahap berikutnya:** gabung beberapa pesanan dalam satu kiriman, beberapa gudang, picking/packing terpisah, reservasi stok, pelacakan kurir, ongkir, penerimaan sebagian, bukti tanda tangan digital, retur dari pengiriman, dan pemenuhan jasa. Tahap pertama jangan menjanjikan hal-hal ini melalui tombol atau status yang belum ada.

## 7. Bukti selesai tahap pertama

1. Pesanan yang sudah difakturkan tetapi belum dikirim tetap terlihat sebagai belum terpenuhi.
2. Menyimpan draf kiriman tidak mengubah stok, jurnal, atau angka sudah dikirim.
3. Konfirmasi kiriman menambah kuantitas dikirim dan membuat tepat satu mutasi stok untuk setiap baris barang; percobaan ulang tidak menggandakan mutasi.
4. Kirim sebagian menyisakan kuantitas yang tepat dan pengiriman berikutnya tidak dapat melebihi sisa pesanan.
5. Surat jalan menampilkan kuantitas kiriman yang sudah dikonfirmasi; detail menunjukkan siapa dan kapan barang keluar serta diterima.
6. Stok kurang, gudang opname, pembatalan yang tidak sah, atau periode terkunci ditolak BE dengan alasan yang dapat dipahami pengguna.

## 8. Keputusan sebelum implementasi

1. Pemenuhan di bisnis ini terutama **pengiriman barang**, **serah terima jasa**, atau keduanya? Apa satu contoh nyata pesanan yang perlu dipenuhi?
2. Apakah barang dianggap terpenuhi saat **keluar gudang** atau saat **pelanggan mengonfirmasi terima**? Usulan: tampilkan keduanya sebagai dua tonggak yang berbeda.
3. Apakah faktur boleh diterbitkan sebelum pengiriman? Alur Penjualan saat ini mengizinkannya; kalau dipertahankan, hubungan HPP dan stok harus dijelaskan.
4. Siapa yang berwenang melepas stok dan mengonfirmasi penerimaan, dan bukti terima minimum apa yang wajib?
5. Bagaimana menangani selisih kirim/terima, retur, pembatalan, dan pesanan yang berisi jasa?

## 9. Acuan repo

- `src/module/fulfillment/README.md` dan `src/i18n/locales/id/plannedModules.ts`: status placeholder dan cakupan yang tertulis.
- `src/module/sales/README.md` serta `jurnal-be/src/modules/saleOrder/`: status pesanan, kuantitas difakturkan, alamat pengiriman, dan kaitan faktur.
- `src/module/inventory/README.md` serta `jurnal-be/src/modules/stock/`: gudang, mutasi, opname, dan pengeluaran stok.
- `docs/prd/products-and-inventory.md`: pengiriman berada di luar cakupan PRD Persediaan dan membutuhkan spesifikasi tersendiri.
- `docs/accounting.md` dan `docs/ui-guidelines.md`: aturan finansial dan pola layar.
