# Rancangan awal fitur Produksi

**Status:** draf untuk dibahas; belum menjadi kontrak FE/BE atau aturan jurnal yang disetujui.
**Tanggal:** 1 Desember 2026.
**Asumsi utama:** produksi berarti mengubah barang yang stoknya dilacak menjadi barang jadi yang juga stoknya dilacak.

## 1. Kondisi saat ini dan tujuan

Menu **Produksi** dan rute `/production` sudah ada, tetapi halamannya masih placeholder. Teks placeholder menyebut daftar bahan per produk jadi, pesanan produksi, pemakaian bahan, hasil, dan biaya per pesanan. Modul Produk sudah menyimpan barang yang dilacak stoknya beserta satuan dan akun persediaan. Modul Persediaan sudah memiliki gudang, mutasi, kartu stok, transfer, dan opname. Belum ditemukan resource produksi atau kontrak API produksi di `jurnal-be`.

Tujuannya: pengguna dapat merencanakan satu proses produksi, mengetahui bahan yang dibutuhkan dan tersedia, mencatat bahan yang benar-benar dipakai, memasukkan hasil jadi ke gudang, lalu menelusuri kuantitas, biaya, dan bukti jurnalnya. Angka realisasi harus berasal dari peristiwa yang tersimpan, bukan sekadar angka rencana.

## 2. Pilihan bentuk fitur

| Pilihan | Cocok bila | Konsekuensi |
| --- | --- | --- |
| **A. Barang jadi dari bahan baku** | Ada resep/perakitan dan hasil fisik yang masuk gudang | Perlu daftar bahan, pesanan, mutasi stok, perhitungan biaya, dan jurnal produksi. |
| **B. Pekerjaan/jasa** | Tim mencatat pekerjaan properti, tenaga kerja, dan bahan habis pakai tanpa barang jadi | Perlu work order dan biaya per pekerjaan; tidak ada penerimaan stok barang jadi. |
| **C. Keduanya sejak awal** | Dua alur itu sama-sama dibutuhkan segera | Model dan layar lebih rumit; sulit memvalidasi akuntansi tahap pertama. |

**Usulan:** mulai dari A karena itulah arah yang sudah tertulis pada placeholder dan letak menu di Operasional, berdampingan dengan Persediaan. Jika kebutuhan sebenarnya B, rancangan transaksi dan jurnal di bawah perlu diganti sebelum coding.

## 3. Alur pengguna yang diusulkan

1. **Siapkan produk.** Pilih produk jadi dan bahan dari katalog Produk; keduanya wajib berstatus stok terlacak dan memiliki satuan yang jelas. Pilih gudang sumber bahan dan gudang tujuan hasil.
2. **Susun daftar bahan (BOM/resep).** Untuk satu unit barang jadi, tentukan bahan dan kuantitas standar. Simpan versi resep agar pesanan lama tetap menunjukkan komposisi saat dibuat. Daftar bahan adalah rencana; menyimpannya tidak mengubah stok atau jurnal.
3. **Buat pesanan produksi.** Isi produk jadi, target kuantitas, resep/versi, gudang, tanggal, dan catatan. Sistem menampilkan kebutuhan bahan = kuantitas standar × target serta ketersediaan aktual per gudang. Draf dapat diedit tanpa efek stok.
4. **Mulai dan catat pemakaian bahan.** Pengguna mengonfirmasi kuantitas bahan yang benar-benar dikeluarkan. Backend memvalidasi stok, gudang yang sedang opname, periode, dan hak akses. Setelah pencatatan berhasil, mutasi keluar bahan muncul pada riwayat stok dan terhubung ke pesanan.
5. **Catat hasil produksi.** Pengguna mengisi kuantitas barang jadi yang benar-benar selesai. Backend memvalidasi selisih bahan/hasil, menghitung biaya berdasarkan aturan penilaian stok yang disepakati, lalu mencatat mutasi masuk barang jadi. Pesanan hanya berstatus selesai setelah pencatatan hasil dan jurnal yang diperlukan berhasil.
6. **Tinjau bukti.** Detail pesanan memperlihatkan target versus aktual, bahan yang dipakai, hasil, biaya total dan per unit, referensi mutasi stok, serta tautan ke jurnal. Pembatalan atas transaksi yang sudah dibukukan harus berupa pembalikan yang dapat ditelusuri, sesuai kemampuan backend.

**Status usulan:** Draf → Siap diproses → Dalam proses → Selesai. Tolak/batal hanya bila aturan stok dan jurnalnya sudah ditentukan. Nama dan transisi status final mengikuti kontrak BE yang disetujui.

## 4. Layar yang diperlukan

| Layar | Informasi utama | Aksi utama |
| --- | --- | --- |
| Daftar produksi | Nomor, tanggal, produk jadi, target/hasil, gudang, status, biaya bila berhak | Buat pesanan; cari/filter status, produk, tanggal |
| Form pesanan | Produk, target, versi resep, gudang, kebutuhan dan ketersediaan bahan | Simpan draf atau ajukan proses |
| Detail pesanan | Ringkasan target/aktual, bahan, hasil, selisih, biaya, linimasa peristiwa, referensi stok/jurnal | Catat pemakaian atau hasil sesuai status |
| Daftar resep | Produk jadi, versi, jumlah bahan, status aktif | Buat/ubah versi resep |
| Form resep | Bahan, satuan, kuantitas per unit, catatan | Simpan resep |

Daftar memakai pola tabel, filter, dan header modul yang sudah dipakai di Jurnal FE. Detail menunjukkan ringkasan terlebih dahulu; bukti mutasi dan jurnal dapat dibuka dari baris terkait. Satu aksi utama per area, tanpa angka contoh yang menyamar sebagai data nyata. Error validasi menyebut bahan/gudang/kuantitas yang perlu diperbaiki.

## 5. Data dan aturan inti yang perlu disepakati

- **Resep/BOM:** identitas produk jadi, versi, bahan, kuantitas per unit, satuan, masa berlaku/status. Pesanan menyimpan snapshot versi supaya perubahan resep tidak mengubah riwayat.
- **Pesanan:** nomor unik, tanggal, produk jadi, target, gudang sumber/tujuan, status, pembuat dan jejak waktu.
- **Realisasi:** setiap pemakaian bahan dan hasil jadi punya tanggal, kuantitas, pelaku, dan referensi mutasi. Rencana tidak dihitung sebagai realisasi.
- **Stok:** pengeluaran bahan dan penerimaan hasil harus atomik pada setiap langkah posting; operasi ulang tidak boleh membuat mutasi atau jurnal ganda. Produk yang sedang dihitung dalam opname mengikuti penguncian gudang yang sudah ada.
- **Biaya:** tampilkan sumber nilai bahan dari ledger stok yang sah. Perlakuan tenaga kerja, overhead, sisa bahan, susut, hasil gagal, dan pembulatan belum ditetapkan; jangan membuat total biaya dari harga beli katalog secara diam-diam.
- **Akuntansi:** secara konsep, nilai bahan yang keluar berpindah dari persediaan bahan ke proses produksi, lalu menjadi persediaan barang jadi saat hasil dibukukan. Akun perantara `Persediaan Produksi` sudah ada di pengaturan BE, tetapi pemetaan akun, saat posting, metode penilaian, pembatalan, serta bentuk jurnal **harus dikonfirmasi** dengan tim akuntansi dan kontrak BE. FE hanya menampilkan hasil dan preview yang dikirim BE.
- **Akses:** pisahkan hak melihat nilai biaya dari hak operasional mengisi kuantitas; hak membuat, memproses, menyelesaikan, dan membatalkan perlu didefinisikan di BE. Jangan mengandalkan tombol tersembunyi sebagai satu-satunya pengaman.

## 6. Lingkup tahap pertama

**Masuk tahap pertama:** satu produk jadi per pesanan, satu versi resep per pesanan, beberapa bahan, target dan hasil aktual, satu gudang sumber dan satu gudang tujuan, pengeluaran bahan, penerimaan hasil, rincian biaya dari BE, histori mutasi dan jurnal, pencarian serta filter daftar.

**Tahap berikutnya:** hasil parsial berkali-kali, beberapa tahap kerja, beberapa gudang sumber dalam satu pesanan, bahan pengganti, produk sampingan, produk cacat/susut, tenaga kerja dan overhead teralokasi, jadwal mesin, persetujuan bertingkat, serta perencanaan kebutuhan bahan otomatis. Fitur ini baru dipilih setelah contoh kasus operasional dan kebijakan akuntansi tersedia.

## 7. Bukti selesai tahap pertama

1. Menyimpan resep dan draf pesanan tidak mengubah stok maupun jurnal.
2. Pemakaian bahan yang berhasil tercatat satu kali di mutasi stok dan dapat ditelusuri dari pesanan; stok kurang atau gudang yang sedang opname ditolak dengan alasan jelas.
3. Hasil jadi yang dibukukan menambah stok produk jadi sesuai kuantitas aktual dan terhubung ke pesanan.
4. Nilai biaya pada pesanan cocok dengan nilai transaksi stok/jurnal yang diposting menurut aturan BE; total tidak dihitung ulang dengan harga katalog di FE.
5. Pesanan yang dibatalkan atau dikoreksi tetap menyimpan jejak peristiwa dan referensi pembalikannya.
6. Pengguna tanpa hak nilai biaya tidak menerima data nilainya dari API dan tidak melihatnya di layar.

## 8. Keputusan sebelum implementasi

1. Apakah proses bisnis yang dimaksud memang **bahan baku → barang jadi**, atau **pekerjaan/jasa** tanpa barang jadi?
2. Contoh nyata satu produk jadi: bahan apa, satuannya apa, di gudang mana, dan apakah hasil bisa kurang dari target?
3. Kapan bahan dianggap keluar: saat mulai pesanan atau setelah operator mengonfirmasi pemakaian? Usulan draf ini: setelah konfirmasi.
4. Bagaimana BE menilai bahan dan barang jadi, mencatat WIP/selisih, serta menangani retur, pembatalan, dan periode terkunci?
5. Siapa yang boleh melihat biaya, memproses, dan menyelesaikan pesanan; apakah perlu persetujuan?

## 9. Acuan repo

- `src/module/production/README.md` dan `src/i18n/locales/id/plannedModules.ts`: status placeholder dan cakupan yang pernah dijanjikan.
- `src/module/products/README.md` dan `src/module/inventory/README.md`: katalog produk, gudang, ledger stok, dan opname yang sudah ada.
- `docs/prd/products-and-inventory.md`: manufaktur dinyatakan di luar cakupan PRD Produk dan Persediaan, sehingga memerlukan spesifikasi tersendiri.
- `docs/accounting.md` dan `docs/ui-guidelines.md`: batas aturan finansial dan pola tampilan.
