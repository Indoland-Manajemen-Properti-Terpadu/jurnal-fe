# PRO-151 Import Excel COA dan Jurnal — Rencana Implementasi FE

**Tujuan:** Pengguna dapat mengunduh template, mempratinjau, memperbaiki, dan menyimpan impor akun atau jurnal secara massal melalui alur yang aman dan menampilkan hasil serta jejak impor.

**Status:** Implementasi FE selesai pada branch PRO-151. UAT yang menyimpan data belum dilakukan.

**Branch:** `PRO-151-jurnal-fe-be-impor-excel-untuk-daftar-akun-dan-jurnal-transaksi`

**Sumber:** [PRO-151](https://proapps1.atlassian.net/browse/PRO-151), [handoff BE](https://chatgpt.com/space/page_ca74a832cc3c8191b3515e9e9d0182c8), [Postman All Features](https://go.postman.co/collection/30956136-e8bf2dec-4d61-4eaf-9669-100bd9b51f7c), dan pemeriksaan API live pada Demo Site tanggal 12 Desember 2026. Contoh Postman bersifat sintetis; temuan live dicatat di bawah.

## Respons API live yang sudah diperiksa

- Login berhasil HTTP 200 dengan user pada **Demo Site**. Pemeriksaan hanya memanggil GET template, GET daftar, dan POST preview. Tidak ada commit impor atau perubahan data.
- `GET /v1/accounts/import/template`: HTTP 200, MIME XLSX, `Content-Disposition: attachment; filename="account-import-template.xlsx"`. Workbook berisi `Account Template`, `Reference & Options Guide`, `Category Reference`; header baris 5 dan data mulai baris 6.
- `GET /v1/journal/template/download`: HTTP 200, MIME XLSX, `Content-Disposition: attachment; filename="journals-template.xlsx"`. Workbook berisi `Journal Template`, `Reference & Options Guide`, `Account Reference`; header baris 5 dengan kolom `Journal Code *`, data mulai baris 6. Ini membuktikan template jurnal v2 sudah tersedia pada host yang diuji.
- Preview COA dengan satu akun sintetis valid: HTTP 200; `data` berupa array dengan key `totalData`, `correctData`, `wrongData`, `wrongMessages`, `summary`. `summary={totalRows:1,validRows:1,invalidRows:0,canImport:true}` dan token tersedia. `correctData[0].rowNumber=6`. Preview kode akun yang sudah ada: HTTP 200, `canImport:false`, token tidak tersedia, `wrongData[0].errorItem=["accountNumber"]`, pesan `Row 6, Nomor akun ... sudah dipakai akun lain`.
- Preview jurnal sintetis dua baris dengan `journalCode` sama dan debit/kredit 0,1: HTTP 200, `precision=2`, `validRows=2`, `validTransactions=1`, `canImport:true`, token tersedia, dan `rows[0].transactionNumber=null`. Preview jurnal tidak seimbang: HTTP 200, `invalidRows=2`, `invalidTransactions=1`, `canImport:false`, tanpa token; kedua baris kelompok mendapat error `field:"journal"`. Ini membuktikan respons preview v2 sudah tersedia pada host yang diuji.
- Respons **commit**, 409 unggah ulang, dan `importInfo` belum diuji live karena pemeriksaan ini sengaja tidak menyimpan data.

## Kontrak dan batasan

- COA: `GET /v1/accounts/import/template` (read), `POST /v1/accounts/import` (create), `POST /v1/accounts/commit/import` (create). Preview menerima multipart `attachments`; `data` berupa array bagian `{totalData}`, `{correctData}`, `{wrongData}`, `{wrongMessages}`, `{summary}` yang harus dicari berdasarkan key. Commit wajib mengirim **File asli yang sama** sebagai `attachments` dan `summary.previewToken` sebagai `previewToken` dalam multipart.
- Jurnal: `GET /v1/journal/template/download` (read), `POST /v1/journal/import/preview` (create), `POST /v1/journal/import` (create). Preview `data` berupa objek dengan `rows`, hitungan baris/transaksi, `precision`, `canImport`, dan `previewToken`. Commit memakai File asli dan token; respons sukses memetakan `journalCode` ke `id` dan `transactionNumber` sistem.
- File maksimal 5 MB dan 5000 baris. COA menerima `.xlsx`/`.xls`; jurnal juga `.csv`. Validasi bisnis, pengelompokan jurnal, saldo desimal, atomic commit, dan pencegahan impor ganda tetap milik backend. FE menampilkan hasilnya tanpa menghitung ulang sebagai otoritas.
- Simpan hanya saat `canImport === true`, token ada, baris valid > 0, baris salah = 0, dan hak `JP-GL:create` tersedia. Token berlaku 30 menit; preview harus dibuang ketika File, user, atau site berubah. Jangan tetapkan `Content-Type` multipart secara manual.
- HTTP 400 tampilkan kesalahan file/per baris atau minta preview ulang bila token tidak berlaku; 409 `IMPORT_ALREADY_COMPLETED` jelaskan file sudah pernah disimpan dan refresh daftar; 401/403 ikuti pola auth aplikasi. Saat koneksi terputus setelah commit, status hasil belum pasti: refresh daftar sebelum menawarkan pengiriman ulang.

## Temuan pada FE sekarang

- Wizard COA sudah ada di `chart-of-accounts`, tetapi `accountSettingApi.ts` membuang `summary`, mengandalkan posisi array, dan `commitAccountImport` mengirim JSON `{correctData}`. `ImportAccountWizardModal.tsx` membolehkan commit selama ada satu baris benar; `ImportPreviewStep.tsx` menampilkan kolom saldo yang tidak ada dalam template terbaru dan hanya label error, belum pesan per baris atau nomor baris Excel. `importPreview.ts` menaruh baris valid lebih dulu, bukan urutan `rowNumber`. `importFile.ts` masih menerima `.csv` untuk COA.
- `ImportDoneStep.tsx` memakai panjang `correctData`, belum hasil commit backend. Template download memakai nama file hardcoded. Alur COA tersembunyi di Atur Akun Standar; handoff meminta pintu **Import Excel** langsung dari daftar akun.
- `journal-entries` memiliki daftar, buat manual, detail, dan export, tetapi belum memiliki template/preview/commit impor. `JournalHistoryPage.tsx` baru menampilkan aksi Tambah Jurnal; `JournalEntryDetail` belum bertipe `importInfo`.
- `DetailAccountModel` dan halaman detail akun di `account-ledger` belum menampilkan `importInfo`. `useMyGrants` sudah dipakai pada halaman daftar jurnal dan dapat dipakai untuk gating aksi impor.

## Urutan pekerjaan

### 1. Lengkapi pemeriksaan kontrak dan layar referensi sebelum menulis UI

- Template dan preview COA/jurnal sudah diperiksa live pada Demo Site seperti dicatat di atas. Sebelum implementasi, cek ulang bila deployment backend berubah. Saat UAT terisolasi, periksa respons commit, 400/409, dan `importInfo` dengan data uji yang jelas; jangan menyimpan token/kredensial dalam repo/log.
- Buka layar Daftar Akun dan Jurnal Umum pada referensi `jurnalproapps.vercel.app` sesuai `docs/ui-guidelines.md`. Bila referensi tidak bisa diakses, gunakan pedoman desain repo dan arahan user untuk membuat alur sederhana, lalu catat bahwa perbandingan visual belum bisa dilakukan.
- Handoff memuat kalimat yang bertentangan tentang status push pembaruan jurnal, tetapi template dan preview `journalCode` v2 terbukti tersedia pada host yang diuji. Pastikan commit v2 pada UAT; bila hasil commit berbeda, koordinasikan dengan BE.

### 2. Perbaiki alur COA yang sudah ada

**Area:** `src/module/chart-of-accounts/domain/{settingAccount,importPreview,importFile}.ts`, `infrastructure/accountSettingApi.ts`, `presentation/hooks/useAccountSettings.ts`, komponen `settings/Import*.tsx`, `presentation/components/AccountListHeaderActions.tsx`, detail akun pada `src/module/account-ledger/`, terjemahan `chartOfAccounts` id/en, README modul.

- Tipekan respons preview dengan `summary` dan `rowNumber`; ambil bagian array berdasarkan key. Simpan objek File asli bersama token dan konteks user/site dalam satu state wizard. Reset pada file baru, kembali/ganti file, tutup modal, logout, atau pergantian site. Jika preview lama selesai setelah konteks berubah, abaikan hasilnya.
- Ganti commit menjadi multipart `attachments` + `previewToken`, lalu tampilkan angka `imported`, `importedLines`, dan `failed` dari respons server. Disable tombol selama preview/commit, cegah klik ganda, dan tidak izinkan sebagian file yang invalid tersimpan.
- Tampilkan tabel gabungan menurut `rowNumber` (nomor Excel), semua kolom template COA, pesan `wrongMessages` yang cocok dengan nomor baris, highlight `errorItem`, filter, dan halaman 100 baris. Hapus tampilan saldo palsu dari preview. Unduh template dengan nama dari header respons bila tersedia.
- Beri pintu Import Excel di daftar akun sesuai hak create; template download menurut hak read. Tambahkan `importInfo` opsional pada model dan tampilkan pembuat/waktu pada detail akun tanpa mengubah tampilan data manual.
- Uji parser array bagian yang diacak, token hilang, baris valid+invalid, reset file/user/site, multipart File identik, error 400/409, dan hasil commit. Perbarui test lama yang mengharapkan `{correctData}`.

### 3. Tambahkan alur impor jurnal

**Area:** endpoint di `src/lib/http/endpoints.ts`; tipe/normalisasi dan API baru di `src/module/journal-entries/{domain,infrastructure}/`; komponen wizard pada `presentation/components/`; entry point `presentation/pages/JournalHistoryPage.tsx`; hook/query invalidation; `JournalEntryDetailPage.tsx`/sidebar; terjemahan `journalEntries` id/en; README modul.

- Tambahkan unduh template sebagai blob, preview multipart, dan commit multipart. Tampilkan File asli, token, dan konteks dalam state wizard dengan lifecycle sama seperti COA.
- Preview menampilkan jumlah baris dan jumlah transaksi valid/invalid, `journalCode` sebagai **Kode Kelompok**, nomor baris sheet, tanggal, akun, deskripsi, debit/kredit dengan `precision` server, dan semua error per baris. Kelompokkan tampilan per `journalCode` supaya satu transaksi tetap terlihat utuh; paginasi 100 baris tanpa memecah konteks kelompok. Jangan menebak `transactionNumber` sebelum commit atau memakai `journalCode` sebagai `referenceNumber`.
- Setelah sukses, tampilkan angka jurnal dan baris dari server serta pasangan kode kelompok → nomor jurnal sistem, lalu invalidasi query daftar jurnal dan akun terkait. Tampilkan `importInfo` opsional pada detail jurnal.
- Tambahkan aksi impor menurut hak `JP-GL:create`, unduh template menurut `JP-GL:read`. Jaga satu aksi utama per region menurut pedoman UI.
- Uji kontrak `journalCode`, alias header lama, tanggal/akun salah, satu baris salah yang menggagalkan kelompok, desimal, token kedaluwarsa, 400 `JOURNAL_IMPORT_INVALID` dengan `data.details`, 409 duplikasi, double submit, dan hasil koneksi yang tidak pasti. Jangan memakai pembulatan FE untuk memutuskan keseimbangan jurnal.

### 4. Verifikasi dan UAT terisolasi

- Jalankan test Vitest terarah untuk domain/API/wizard dan paritas i18n, lalu `npm run typecheck`, lint/format file berubah, dan build. Periksa diff agar perubahan workspace lain tidak ikut tercampur.
- Pada Demo Site, uji template COA baru dan lama, baris kosong, kesalahan induk/duplikat/formula, file valid sampai commit, dan unggah ulang yang menghasilkan 409. Uji jurnal dua kelompok, desimal, jurnal tidak seimbang, periode terkunci, kode kelompok sama di file lain, hasil nomor otomatis, dan detail `importInfo`. Jangan gunakan data bisnis nyata.
- Bandingkan visual layar lokal dengan layar referensi yang setara; catat bila referensi tidak tersedia. Deployment production dan komentar penutupan tiket hanya setelah diminta serta sesudah UAT production benar-benar lulus. Status Jira Done saat ini tidak membuktikan bug FE sudah beres.

## Kondisi masuk implementasi

Login, template, dan preview live berhasil diverifikasi pada Demo Site. Respons commit, penolakan unggah ulang, dan `importInfo` masih perlu UAT setelah implementasi karena pemeriksaan saat ini tidak menyimpan data. Situs referensi tidak dapat dibuka oleh alat web pada sesi perencanaan ini.

## Hasil implementasi lokal, 12 Desember 2026

- Alur COA sekarang membaca seluruh bagian preview berdasarkan key, mempertahankan File dan token, menampilkan nomor baris Excel serta pesan kesalahan, dan mengirim commit multipart. Pintu Import Excel ada di daftar akun dan hak `JP-GL` diterapkan.
- Alur jurnal memiliki unduh template, preview berkelompok, error per baris, commit multipart, hasil nomor jurnal sistem, serta pintu Import Excel di Jurnal Umum. Detail akun dan jurnal menampilkan `importInfo` bila API menyediakannya.
- Verifikasi: 34 test terarah lulus, typecheck lulus, build lulus, lint ratchet tanpa regresi, dan Prettier pada file terakhir lulus. Build menghasilkan peringatan ukuran bundle yang sudah ada pada konfigurasi proyek. Perubahan lain yang sudah berada di worktree tidak disentuh.
- Batas verifikasi: API commit dan `importInfo` belum diuji live; situs referensi UI tidak dapat diakses oleh alat web. Langkah UAT Demo Site pada bagian 4 masih diperlukan sebelum rilis.
