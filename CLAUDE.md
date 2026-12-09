@AGENTS.md

## Biaya: Perlu tindakan

- Tampilkan daftar tindak lanjut Biaya melalui modal dari halaman Biaya. Modal memiliki filter Semua, Berlarut, Lewat batas, dan Baru, menampilkan maksimal lima baris per halaman, lalu memakai pagination untuk item berikutnya.
- Setiap baris menampilkan tindakan yang bisa dilakukan pengguna, seperti Verifikasi, Setujui, Ajukan pembayaran, atau Lihat payment request. Jangan mengganti label tindakan dengan tombol umum seperti Buka.
- Daftar hanya berisi tindakan yang boleh dilakukan role aktif berdasarkan grant dan keputusan workflow pada dokumen. Verifikasi dan persetujuan mengikuti hak approval Biaya serta `canVerify`/`canDecide`; pembayaran mengikuti hak membuat payment request dan saldo yang masih harus dibayar.
- Aksi pembayaran mengikuti status Payment Request: tanpa PR, arahkan ke pengajuan pembayaran; status `APPROVED` dengan hak membuat Payment Voucher menampilkan “Terbitkan Payment Voucher” dan membuka form PV dengan PR terpilih; status lain membuka detail PR.
- Angka total di modal, tab Semua, dan badge Biaya pada sidebar harus berasal dari kumpulan action item dan aturan izin yang sama untuk role aktif. Pagination atau filter tidak mengubah total keseluruhan. Super Admin mengikuti kewenangan default-nya untuk keputusan approval; item pembayaran tetap mengikuti hak payment request.
- Pertahankan sinkronisasi melalui query action Biaya yang sama agar perubahan data, role, atau grant tidak membuat badge sidebar dan modal berbeda.

## Persediaan: Perlu tindakan

- Gudang menampilkan tindak lanjut untuk setiap produk yang stoknya di bawah stok minimum di gudang aktif. Badge Gudang menghitung item stok-gudang yang sama, termasuk stok nol jika minimum sudah dikonfigurasi.
- Mutasi Stok menampilkan hanya perpindahan yang menunggu keputusan role aktif (`canDecide` dari workflow); Super Admin dapat memutuskan semua pengajuan.
- Stok Opname menampilkan hanya opname berstatus `pending_approval` yang dapat diputuskan role aktif (`canDecide`); Super Admin dapat memutuskan semua pengajuan.
- Ketiga halaman menggunakan modal daftar tindakan yang sama: tampilkan maksimal lima baris per halaman, label tombol harus menjelaskan tindak lanjutnya, dan gunakan pagination untuk sisanya.
- Modal inventory memakai filter Semua, Berlarut (menunggu lebih dari 7 hari), Lewat batas, dan Baru seperti modal Biaya. Filter hanya mengubah daftar yang terlihat, bukan total badge. Stok di bawah minimum tanpa tanggal mulai tercatat masuk kategori Baru; approval inventory yang belum punya jatuh tempo tidak dihitung Lewat batas.
- Total modal, badge pada menu Gudang/Mutasi Stok/Stok Opname, serta badge induk Persediaan harus memakai action item dan izin yang sama. Filter dan pagination tidak mengubah total.
