# Daftar Peningkatan untuk Sistem Posyandu (`posyandu`)

Dokumen ini berisi hasil perbandingan antara sistem **SIKALANSIA** (`sistem-input-lansia`) dan sistem **Posyandu** (`posyandu`), berfokus pada **peningkatan kualitas, keamanan, performa, dan kerapian UI/UX** (bukan penambahan modul fitur baru) yang sudah diterapkan di `sistem-input-lansia` dan direkomendasikan untuk diadopsi di `posyandu`.

---

## 1. Keamanan & Database

### a. Aktivasi Row Level Security (RLS) & Tenant Isolation di Database
- **Kondisi di `posyandu`:** Belum ada file policy RLS di level database untuk mengisolasi akses langsung ke tabel-tabel aplikasi.
- **Peningkatan yang perlu dibangun (seperti di `sistem-input-lansia` → `database/rls_and_storage_policies.sql`):**
  - Aktifkan `ENABLE ROW LEVEL SECURITY` pada seluruh tabel di schema `public`.
  - Cabut akses langsung dari role `anon` (`REVOKE ALL ON TABLE ... FROM anon`) agar Supabase Data API / PostgREST publik tidak bisa membaca/mengubah data tabel secara langsung.
  - Tambahkan policy isolasi tenant berbasis `posyandu_id` (`auth.jwt() ->> 'posyanduId'`) untuk role `authenticated`.
  - Pastikan bucket Supabase Storage (jika digunakan) tidak bersifat `public`.

### b. Log Aktivitas Pengguna (Audit Log) Aktif Otomatis
- **Kondisi di `posyandu`:** UI **Log Aktivitas Pengguna (Audit Log)** sudah ada di `PengaturanModule`, namun di backend `auditLog.service` hanya dipanggil secara manual di beberapa endpoint (`auth` dan `owner`), sehingga aksi input/ubah/hapus data pelayanan, peserta, periode, dan kader belum tercatat otomatis.
- **Peningkatan yang perlu dibangun (seperti `server/src/shared/middlewares/audit.middleware.ts`):**
  - Tambahkan middleware `auditActivityMiddleware` yang otomatis mencatat setiap request mutasi (`POST`, `PUT`, `PATCH`, `DELETE`) yang berhasil (`statusCode < 400`) oleh pengguna terautentikasi ke tabel `audit_log` (lengkap dengan `posyanduId`, `kaderId`, `kaderNama`, label `action`, `details`, dan `ipAddress`).

### c. Hardening Auth, RBAC, & Dev Routes
- **Peningkatan yang perlu dibangun:**
  - Perketat pemisahan hak akses antara **Admin (`OWNER`)** dan **Operator (`KADER`)** pada endpoint sensitif (manajemen kader, hapus periode, backup/reset data) serta penamaan peran yang konsisten di UI.
  - Pastikan endpoint development/debug (`/dev`) terlindungi dan tidak terbuka sembarangan di production.

---

## 2. Manajemen Periode Pelayanan (Modal & Tombol Pilih Periode)

- **Kondisi di `posyandu`:**
  - Semua periode berstatus `SELESAI` masih menampilkan tombol **Pilih / Aktifkan**, padahal mengaktifkan bulan lama memicu peringatan periode outdated.
  - Periode yang sudah berisi data pemeriksaan masih bisa dihapus metadatanya, dan belum ada fitur **Edit** informasi periode.
  - Belum ada pembedaan yang jelas antara periode aktif berjalan dan melihat arsip periode lama secara *read-only*.
- **Peningkatan yang perlu dibangun (seperti `PeriodeModal.tsx` & `periode.service.ts`):**
  - Hitung & tampilkan badge **jumlah pemeriksaan** pada setiap periode di daftar modal.
  - **Aturan Hapus vs Edit:**
    - Periode bulan berjalan yang masih kosong (`0` pemeriksaan) → boleh **Edit** dan **Hapus**.
    - Periode bulan berjalan yang sudah memiliki data (`> 0` pemeriksaan) → hanya boleh **Edit** (nama periode, tanggal pelaksanaan, catatan); tombol **Hapus** disembunyikan & ditolak backend (HTTP 400).
    - Periode bulan yang sudah lewat → bersifat **Read-Only** (tidak ada tombol Edit maupun Hapus).
  - **Mode Lihat Data (Read-Only) untuk Periode Lama:**
    - Ganti tombol **Pilih / Aktifkan** pada periode bulan lama menjadi **Lihat Data** (mengubah tampilan data di sisi klien tanpa mengubah status `AKTIF` di server).
    - Saat melihat periode lama, halaman Pelayanan menampilkan banner **Mode Lihat Data (Read-Only)**, menonaktifkan seluruh input formulir (`<fieldset disabled>`), menyembunyikan tombol Simpan/Hapus/Edit record, dan menyediakan tombol **Pilih Periode Ini** pada periode bulan berjalan agar mudah kembali.

---

## 3. Kerapian Tabel Riwayat & Aksi Dropdown

### a. Kerapian Baris & Kolom di Tabel Riwayat
- **Kondisi di `posyandu`:** Kolom di tabel riwayat dan tabel sesi pelayanan berpotensi meluber/kurang rapi ketika ada badge pemberian atau teks panjang.
- **Peningkatan yang perlu dibangun:**
  - Ekstrak komponen tabel riwayat yang reusable (`RiwayatPemeriksaanTable.tsx`) agar konsisten antara halaman Riwayat dan tab Riwayat di Profil Peserta.
  - Sembunyikan kolom/badge yang tidak diperlukan di ringkasan tabel sesi (misal alat/pemberian pada tabel catatan periode ini) agar baris tetap ringkas dan sejajar.
  - Jadikan nama peserta pada tabel maupun header formulir input bisa diklik langsung menuju halaman profil peserta.

### b. Dropdown Aksi (`ActionMenu.tsx`) Menggunakan React Portal
- **Kondisi di `posyandu`:** `ActionMenu.tsx` belum menggunakan `createPortal`, sehingga menu dropdown di dalam tabel dengan `overflow-x-auto` rawan terpotong (*clipped*) oleh container tabel atau tertutup baris di bawahnya.
- **Peningkatan yang perlu dibangun:**
  - Render menu dropdown menggunakan `createPortal(..., document.body)` dengan perhitungan koordinat viewport (`getBoundingClientRect()`), deteksi arah atas/bawah otomatis, dan auto-close saat scroll/klik luar/Escape.

---

## 4. Kerapian UI, Tema, & Responsivitas

### a. Light Mode sebagai Default & Konsistensi Dark Mode (`ThemeContext.tsx` & `globals.css`)
- **Kondisi di `posyandu`:**
  - `ThemeContext.tsx` masih menggunakan `"system"` sebagai default (`useState<ThemeMode>("system")`), sehingga pengguna dengan OS dark mode langsung mendapat tampilan gelap.
  - Aturan `html.dark` di `globals.css` belum lengkap (banyak utilitas seperti `bg-sky-*`, `bg-cyan-*`, `bg-violet-*`, `text-teal-700`, `text-emerald-700`, `text-amber-700`, `text-red-600`, `bg-gray-50/30`, `bg-gray-100/60`, `border-slate-200/80` belum ter-cover), sehingga beberapa badge, card, dan teks terlihat belang/kurang kontras saat Dark Mode aktif.
- **Peningkatan yang perlu dibangun:**
  - Ubah nilai awal `theme` di `ThemeContext.tsx` menjadi `"light"` (`useState<ThemeMode>("light")`), sambil tetap menghormati pilihan pengguna yang tersimpan di `localStorage`.
  - Lengkapi seluruh override `html.dark` di `globals.css` (serta class `dark:` di komponen) agar seluruh warna card, border, input, tabel, dan badge status tampil konsisten di mode terang maupun gelap.

### b. Responsivitas Overview / Dashboard di Lebar ~`1024px–1279px` (Misal `1027px`)
- **Kondisi di `posyandu`:** Pada lebar `1027px`, sidebar (`256px`) sudah terbuka sehingga area konten tinggal ~`771px`, namun `DashboardKpiGrid.tsx` menggunakan `lg:grid-cols-4` dengan tinggi tetap `h-36 sm:h-40`, dan `DashboardVisitsTable.tsx` menggunakan `lg:grid-cols-3`. Akibatnya teks KPI keluar dari card dan tombol **Lihat Semua di Riwayat →** terdesak keluar card.
- **Peningkatan yang perlu dibangun:**
  - Ubah `lg:grid-cols-4` pada KPI grid menjadi `xl:grid-cols-4` (sehingga di `1024px–1279px` tetap rapi 2×2) dan ganti tinggi tetap `h-36 sm:h-40` menjadi `min-h-[9rem] sm:min-h-[10rem]` dengan `min-w-0` & `flex-wrap`.
  - Ubah `lg:grid-cols-3` / `lg:col-span-2` pada `DashboardVisitsTable` & `DashboardCharts` menjadi `xl:grid-cols-3` / `xl:col-span-2`, serta gunakan `flex-wrap` + `min-w-0` pada header tabel riwayat.

### c. Filter Bulan & Tahun Langsung di Dashboard Overview (`DashboardModule.tsx`)
- **Kondisi di `posyandu`:** Dashboard Overview belum memiliki filter bulan & tahun sendiri — seluruh metrik KPI, grafik aktivitas, dan distribusi kehadiran terkunci mengikuti `activePeriode`.
- **Peningkatan yang perlu dibangun:**
  - Tambahkan state & kontrol dropdown `selectedBulan` dan `selectedTahun` langsung di `DashboardModule.tsx` (tetap sinkron awal dengan `activePeriode`), lalu teruskan ke `getSummary`, `getAktivitasKunjungan`, `getDistribusiKehadiran`, dan query riwayat tindak lanjut agar admin/kader bisa mengecek statistik bulan mana pun langsung dari Overview.

### d. Perbaikan Ukuran Logo Mobile & Sticky Queue di Pelayanan
- **Logo Header di Menu Modul:** Pastikan class ukuran logo menggunakan utilitas Tailwind v3 yang valid (hindari `w-13 h-13` yang tidak ada di Tailwind v3 karena membuat gambar tampil dalam ukuran asli yang sangat besar di mobile; gunakan `w-10 h-10 sm:w-16 sm:h-16`).
- **Panel Pilih Peserta Sticky:** Tambahkan `lg:sticky lg:top-24` dan `lg:max-h-[calc(100vh-7rem)]` pada panel antrian kiri di halaman Pelayanan agar tetap mudah diakses saat formulir di kanan di-scroll.

### d. Perbaikan Modal & Konsistensi UI Lainnya
- Dukung prop `maxWidth` pada komponen `Modal.tsx` agar modal yang berisi form/tabel lebar tidak terlalu sempit.
- Standarkan ukuran tombol login Google dan konsistensi label peran (**Admin (Owner)** & **Operator**).
- Lengkapi `OdooMenuPage.tsx` (halaman launcher modul dengan pencarian cepat) dan lengkapi metadata SEO + favicon `.webp` di `PageHelmet.tsx` & `layout.tsx`.

---

## 5. Performa, Storage, & Arsitektur Frontend/Backend

### a. Optimasi Loading Notifikasi (Backend & Frontend)
- **Kondisi di `posyandu`:** `notification.service.ts` menjalankan belasan query Prisma secara sekuensial (termasuk loop N+1 `findFirst` + `create` dan beberapa `deleteMany`) pada setiap request `GET /notifications`, dan UI menampilkan spinner penuh setiap kali ikon lonceng diklik.
- **Peningkatan yang perlu dibangun:**
  - **Backend:** Jalankan query baca awal secara paralel dengan `Promise.all`, cek duplikasi di memori menggunakan `Set`, lalu lakukan `deleteMany` dan `createMany` secara paralel hanya jika memang ada perubahan.
  - **Frontend:** Simpan notifikasi di `clientDataCache` dan gunakan pembaruan latar belakang (*silent refresh*) saat dropdown dibuka agar daftar notifikasi tampil instan tanpa spinner memblokir.

### b. Routing Per-Halaman Next.js App Router & Cache Data
- **Kondisi di `posyandu`:** Seluruh modul aplikasi utama masih dimuat di `client/src/app/page.tsx` (single-page switch state) selain `login`, `publik`, `puskesmas`, dan `reset-password`.
- **Peningkatan yang perlu dibangun:**
  - Pisahkan tiap modul ke route Next.js App Router masing-masing (`/overview`, `/pelayanan`, `/riwayat`, `/laporan`, `/pengaturan`, dll.) agar URL deskriptif, navigasi browser (*back/forward*) berfungsi alami, dan bundle tiap halaman lebih ringan.
  - Gunakan `cache: "no-store"` pada fetch API yang sensitif terhadap kesegaran data serta helper `clientDataCache` yang terstruktur untuk mencegah tampilan kedip (*flicker*) saat berpindah halaman.

### c. Perbaikan Laporan PDF, Cetak Individu, & Supabase Storage
- Rapikan tata letak PDF laporan (hindari duplikasi prefix nama posyandu, perbaiki penomoran/padding tabel) dan tambahkan cetak kartu/laporan hasil individu (`KartuPemeriksaanPrint.tsx`) dari profil peserta maupun modul Laporan.
- Gunakan format gambar `.webp` untuk logo agar ukuran aset lebih kecil dan cepat dimuat.

