# PRO-208 Tag Produk (Frontend) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Produk & Jasa bisa diberi banyak tag, tagnya tampil berwarna, daftar bisa disaring per tag, dan Pengaturan → Tag Transaksi ikut menghitung produk.

**Architecture:** Modul `products` membawa `tags: {id,name,color}[]` dari API, mengirim nama tag saat menyimpan, dan membaca pilihan tag sendiri dari `/v1/tags` (pola yang sama dengan `assets`). Lencana tag jadi komponen bersama di `src/components`. Modul `settings` diperbaiki supaya memuat semua tag dan menampilkan pemakaian produk.

**Tech Stack:** React, Mantine 8.3 (`TagsInput`, `MultiSelect`), TanStack Query, Vitest.

**Spec:** [PRO-208](https://proapps1.atlassian.net/browse/PRO-208) dan komentar 10751–10753; prototipe `Web-Jurnal-Proapps@ce5950c`; backend `jurnal-be@893189c` + `80f046d`.

## Global Constraints

- Cabang kerja `feat/pro-208-product-tags` dari `origin/dev`, di worktree baru. Checkout utama masih berisi perubahan PRO-159 yang belum di-commit; jangan disentuh.
- Backend baru ada di `dev` dan `staging`. **Jangan promosikan ke `main-frontend` sebelum backend produksi punya field `tags`** (form selalu mengirimnya).
- `POST/PUT /v1/products`: field multipart `tags` = JSON array **nama**. `[]` melepas semua; field tidak dikirim mempertahankan yang lama.
- Daftar/detail mengembalikan `tags: [{id,name,color}]`. Saringan: `?tag=id1&tag=id2` (OR), tanpa `[]`.
- Nama tag: tidak kosong, maksimal 40 karakter, tanpa koma; sama bila beda huruf besar-kecil atau spasi di ujung.
- Tag tidak wajib, boleh lebih dari satu, dan tidak masuk ke faktur atau jurnal.
- Teks layar profesional, tanpa istilah teknis; kunci i18n `id` dan `en` identik.
- Tidak ada commit atau push sebelum user menyetujui tampilan.

## Review Focus

1. Tag lebih dari 10 (batas bawaan API): semua harus muncul di pilihan, saringan, dan Pengaturan.
2. Saringan aktif: angka total dan jumlah halaman harus mengikuti hasil saringan, bukan seluruh katalog.
3. Tag lama di Pengaturan yang berkoma atau lebih dari 40 karakter: tidak ditawarkan, karena simpan produk akan ditolak.
4. Enter di kolom Tag kosong tidak boleh menyimpan form; teks yang belum di-Enter lalu klik Simpan tetap menjadi tag.
5. URL saringan berisi id tag yang sudah dihapus: diabaikan, daftar tidak kosong tanpa sebab.

---

### Task 1: Data tag di modul produk

**Files:**

- Modify: `src/module/products/domain/{product,productRules}.ts`, `infrastructure/{productDto,productMapper,productApi}.ts`, `presentation/hooks/useProductQueries.ts`
- Test: `domain/productRules.test.ts`, `infrastructure/{productApi,productMapper}.test.ts`

**Interfaces (Produces):**

- `type ProductTag = { id: string; name: string; color: string | null }`
- `Product.tags: ProductTag[]`, `ProductFormValues.tags: string[]` (nama), `ProductListParams.tag?: string[]`
- `MAX_TAG_LENGTH = 40`, `isValidTagName(name: string): boolean`
- `cleanTagNames(values: string[], known?: ProductTag[]): string[]` — pisah di koma, trim, buang kosong dan yang lebih dari 40, dedupe tanpa beda huruf, pakai ejaan tag yang sudah ada
- `fetchTagOptions(): Promise<ProductTag[]>` — semua halaman, `limit=100`
- `useTagOptions()`, query key `['products','tag-options']`

- [ ] **Step 1: Tes gagal**

```ts
expect(
  cleanTagNames(
    [' listrik', 'Listrik ', 'Air,Gas', '', 'a'.repeat(41)],
    [{ id: '1', name: 'Listrik', color: null }]
  )
).toEqual(['Listrik', 'Air', 'Gas']);
expect(mapProduct({ id: 'p' }).tags).toEqual([]);
// createProduct / updateProduct
expect(form.get('tags')).toBe('["Listrik","Rutin"]'); // tanpa tag: '[]'
// fetchProducts({ page: 1, limit: 10, tag: ['a','b'] })
expect(config).toMatchObject({ params: { tag: ['a', 'b'] }, paramsSerializer: { indexes: null } });
// fetchTagOptions dengan totalPages 2 → dua request, hasil digabung
```

- [ ] **Step 2:** `npx vitest run src/module/products` → FAIL.
- [ ] **Step 3:** Implementasi sesuai Interfaces. `toInitialValues` mengisi `tags` dengan nama dari `product.tags`. `tag` kosong tidak dikirim.
- [ ] **Step 4:** Tes PASS.

### Task 2: Kolom Tag di form tambah dan ubah

**Files:**

- Create: `presentation/components/ProductTagField.tsx` + `.test.tsx`
- Modify: `ProductFormSections.tsx` (`GeneralSection`, satu baris penuh di bawah Kategori), `useProductForm.ts`, `ProductForm.tsx`, `src/i18n/locales/{id,en}/products.ts`

**Interfaces:** Consumes `useTagOptions`, `cleanTagNames`, `isValidTagName`. Produces `ProductTagField({ form }: { form: ProductFormApi })`.

`TagsInput` dengan `splitChars={[',']}`, `acceptValueOnBlur`, `maxLength={40}`, `clearable`; pilihan hanya nama yang lolos `isValidTagName`; `onChange` lewat `cleanTagNames`. Teks bantuan: "Pilih tag yang sudah ada atau ketik tag baru, lalu Enter. Dipakai untuk menyaring daftar."

- [ ] **Step 1: Tes gagal** — tag lama terisi saat ubah; ketik `listrik` + Enter saat `Listrik` sudah dipilih tetap satu; lepas tag lalu simpan mengirim daftar tanpa tag itu; Enter di kolom kosong tidak memanggil `onSubmit`; pilihan gagal dimuat, form tetap bisa disimpan dengan tag lama.
- [ ] **Step 2:** FAIL. **Step 3:** Implementasi; setelah simpan, invalidasi juga `['settings','tags']`. **Step 4:** PASS.

### Task 3: Lencana tag di daftar dan detail

**Files:**

- Create: `src/components/TagBadge/TagBadge.tsx` + `.test.tsx`
- Modify: `ProductTable.tsx` (di bawah nama/SKU, tanpa kolom baru), `ProductAuditPanel.tsx` (`DetailField` "Tag" setelah Kategori, kosong: "Tanpa tag")

**Interfaces:** Produces `TagBadges({ tags }: { tags: { id: string; name: string; color?: string | null }[] })`. Warna seperti prototipe: latar `color-mix(in srgb, C 12%, white)`, teks `color-mix(in srgb, C 60%, black)`, warna bawaan `palette.blue[500]`.

- [ ] **Step 1: Tes gagal** — nama tag tampil di baris daftar dan panel detail; produk tanpa tag tidak menampilkan lencana dan tidak error.
- [ ] **Step 2:** FAIL. **Step 3:** Implementasi. **Step 4:** PASS.

### Task 4: Saring daftar dengan beberapa tag

**Files:**

- Modify: `useProductListParams.ts`, `ProductListToolbar.tsx`, `ProductsPage.tsx`, `ProductTable.tsx`, locale
- Test: `useProductListParams.test.tsx`, `ProductsPage.test.tsx`

**Interfaces:** `useProductListParams()` menambah `tags: string[]` dan `setTags(ids: string[])` (parameter URL `tag` berulang; halaman kembali ke 1). Toolbar menerima `tagOptions: ProductTag[]`, `selectedTags`, `onTagsChange`.

`MultiSelect` lebar 240, bisa dicari; placeholder "Semua tag", atau "Belum ada tag" dan nonaktif bila belum ada tag.

- [ ] **Step 1: Tes gagal** — memilih dua tag meminta `tag=[a,b]`; total memakai `pagination.total` hasil saringan (bukan `unfilteredTotal`); hasil kosong menampilkan teks "tidak ditemukan", bukan ajakan menambah produk pertama; id di URL yang tidak ada di pilihan dibuang setelah pilihan dimuat; kembali dari detail mempertahankan saringan.
- [ ] **Step 2:** FAIL. **Step 3:** Implementasi; `isFiltered = pencarian || tags.length`. **Step 4:** PASS.

### Task 5: Pengaturan → Tag Transaksi

**Files:**

- Modify: `settings/domain/{settingTypes,settingRules}.ts`, `infrastructure/settingApi.ts`, `presentation/hooks/useTags.ts`, `pages/TagSettingPage.tsx`, locale `settings`
- Test: `settingRules.test.ts`, tes baru `TagSettingPage.test.tsx`

**Interfaces:** `Tag.productUsageCount?: number`; `validateTagName` menambah `'validation.tagNameTooLong' | 'validation.tagNameComma'`; `fetchTags` membaca semua halaman.

- [ ] **Step 1: Tes gagal** — 12 tag dalam 2 halaman API tampil semua; kolom "Dipakai produk" berisi "3 produk" / "Belum dipakai"; konfirmasi hapus tag terpakai menyebut akan dilepas dari 3 produk dan produknya tidak terhapus; nama berkoma atau 41 karakter ditolak; nama ganda menampilkan "Nama tag sudah digunakan".
- [ ] **Step 2:** FAIL.
- [ ] **Step 3:** Implementasi. Pesan gagal simpan/hapus memakai `describeApiError` (`src/lib/http/apiError`) agar penolakan "sudah digunakan pada penjualan" terbaca. Ubah/hapus tag menginvalidasi `['products']`.
- [ ] **Step 4:** PASS.

### Task 6: Dokumen dan verifikasi

- [ ] Update `src/module/products/README.md` dan `src/module/settings/README.md`.
- [ ] `npm test` (typecheck, prettier, lint, vitest, build) → PASS.
- [ ] Jalankan lokal ke API dev, lakukan keenam uji penerimaan tiket, bandingkan dengan prototipe pada lebar 1500px. Data uji dibiarkan.
- [ ] Tunjukkan ke user. Setelah disetujui: commit, PR ke `dev`, lalu komentar Jira dan pindah ke Need to Test setelah live.
