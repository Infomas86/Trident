# Pagar Nusa Kota Batam (Trident) — Sistem Manajemen & UKT

Aplikasi web & Android (Capacitor) untuk manajemen perguruan Pencak Silat Nahdlatul Ulama Pagar Nusa Kota Batam, mencakup informasi perguruan, warta resmi, donasi digital, serta Ujian Kenaikan Tingkat (UKT) berbasis Supabase.

---

## 🥋 Tingkatan Sabuk (Belt Hierarchy)

Perguruan menggunakan hierarki tingkatan sabuk berjenjang:
1. **Sabuk Hijau Strip Putih**
2. **Sabuk Hijau Strip Kuning**
3. **Sabuk Hijau Strip Merah**
4. **Sabuk Hijau Strip Biru**
5. **Sabuk Hijau Strip Cokelat**
6. **Sabuk Hijau Strip Hitam**

---

## 🛡️ Modul Utama

1. **Visi, Misi, Sejarah & Tempat Latihan**:
   - Pilar perjuangan, statistik perguruan, garis masa sejarah, dan direktori tempat latihan (PAR) beserta kontak pelatih (WhatsApp). Admin Pusat dapat menyunting seluruh konten ini langsung dari UI.
2. **Berita & Warta Resmi**:
   - Filter kategori (*Pengumuman*, *Prestasi*, *Perguruan*), pencarian real-time, unggah foto terkompresi (WebP), serta modal pembaca warta.
3. **Program Donasi & Gotong Royong**:
   - Visualisasi ketercapaian target, QRIS & rekening bank, unggah bukti transfer terverifikasi admin, riwayat donasi pribadi, serta resi digital siap cetak (`window.print()`).
4. **Ujian Kenaikan Tingkat (UKT Rubrik Resmi per PAC)**:
   - Admin Pusat atau Admin PAC membuat acara UKT per PAC dan menghasilkan kode penguji unik per acara (otomatis dibersihkan H+7 via `pg_cron`).
   - Penilaian model **Rubrik Resmi (Predikat A–E per Materi I–IV)** sesuai tingkat sabuk (Putih→Kuning hingga Pendadaran Cokelat→Hitam), atomik di database sehingga multi-penguji tidak saling menimpa.
   - **Mode Offline & Auto-Sync**: Ketukan predikat langsung tersimpan di perangkat (`localStorage`), tetap bertahan saat sinyal hilang atau aplikasi ditutup, dan otomatis disinkronkan ke Supabase ketika koneksi kembali.
   - **Impor & Ekspor CSV Peserta/Hasil** (dengan proteksi CSV formula injection) dan cetak lembar hasil resmi (`SertifikatUkt`).
5. **Gerbang Kode Pendaftaran & Kelola Akun**:
   - Pendaftaran mandiri anggota baru wajib memakai kode pendaftaran aktif dari Admin PAC/Pusat (divalidasi di trigger database `handle_new_user`), otomatis menetapkan PAC dan nomor registrasi `PNKB-YYYY-NNNN`.
   - Admin Pusat mengelola pengguna penuh melalui Edge Function `manage-user`; Admin PAC mengelola kode pendaftaran & acara UKT PAC-nya sendiri.
6. **Saklar Fitur (`src/config.js`)**:
   - Tab opsional (*Agenda Kegiatan*, *Prestasi*) dapat dinyalakan/dimatikan terpusat lewat `FEATURES`.

---

## 🚀 Menjalankan Aplikasi Secara Lokal

```bash
# Masuk ke direktori
cd trident-app

# Instalasi dependencies
npm install

# Jalankan server pengembangan
npm run dev
```

Buka peramban pada URL `http://127.0.0.1:5173/`.

---

## Backend Supabase

Data (profil, UKT, donasi) disimpan di Supabase. Region proyek: Tokyo (`ap-northeast-1`).

### 1. Setup `.env.local`

Buat `.env.local` di akar proyek (sudah di-git-ignore, jangan pernah di-commit). Variabel yang dipakai:

- `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` - dipakai aplikasi.
- `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_DB_URL`, `SUPABASE_DB_PASSWORD`, `SUPABASE_PROJECT_REF`, `SUPABASE_ACCESS_TOKEN` - hanya untuk skrip/CLI di komputer admin.
- `DEV_*` - akun uji untuk `npm run test:rls`.

Variabel `VITE_` ikut **ter-build** ke dalam aplikasi (web dan APK). Jangan taruh rahasia di variabel berawalan `VITE_`; ubah nilainya berarti harus build ulang.

### 2. Menghubungkan CLI dan migrasi database

`npx supabase` **tidak membaca `.env.local`**. Muat dulu variabelnya ke sesi terminal:

```powershell
# PowerShell
Get-Content .env.local | ForEach-Object { if ($_ -match '^\s*([^#=\s]+)\s*=\s*(.*)$') { Set-Item "env:$($Matches[1])" $Matches[2].Trim('"') } }
```

```bash
# Git Bash
set -a; . ./.env.local; set +a
```

Sekali per komputer, hubungkan CLI ke proyek: `npx supabase link --project-ref <ref>`. Lalu:

```bash
npx supabase db push --remote --yes
```

(`--remote` memang flag yang valid: target proyek yang ter-link.) `npm run backup` dan `npm run test:rls` sudah memuat `.env.local` sendiri.

### 3. Deploy Edge Function

```bash
npx supabase functions deploy login --no-verify-jwt --project-ref <ref>
npx supabase functions deploy manage-user --project-ref <ref>
```

Kedua fungsi ini hanya menerima permintaan dari origin yang diizinkan: `capacitor://localhost`, `https://localhost` (APK), `http://localhost:5173` dan `http://127.0.0.1:5173` (dev). Bila aplikasi web dipasang di domain sendiri (mis. Cloudflare Pages), tambahkan origin-nya (pisahkan dengan koma bila lebih dari satu), tanpa perlu deploy ulang:

```bash
npx supabase secrets set ALLOWED_ORIGINS=https://<domain> --project-ref <ref>
```

Tanpa itu proses masuk (login) dan halaman Kelola Akun akan gagal (galat CORS) di domain tersebut.

### 4. Membuat admin pertama

1. Dashboard Supabase -> Authentication -> Add user (isi email dan password).
2. Salin `id` user, lalu jalankan di SQL Editor:

```sql
insert into profiles (id, full_name, role) values ('<id>', '<nama>', 'admin');
```

Admin berikutnya dikelola lewat halaman Akun di aplikasi.

Catatan: menonaktifkan akun **tidak langsung** mengeluarkan pengguna; token login yang sedang dipakai tetap berlaku hingga 1 jam. Untuk mencabut hak seketika, ubah dulu perannya menjadi `anggota`, baru nonaktifkan.

### 5. Backup bulanan

```bash
npm run backup
```

Hasil: `backups/<YYYY-MM-DD>/` berisi `schema.sql`, `data.sql`, `auth.sql` (data `auth.users` beserta hash kata sandi), `donation-proofs/` (semua bukti donasi), dan `public-images/` (foto berita, prestasi, tempat latihan, QRIS). Lakukan **sebulan sekali**, simpan salinannya di tempat aman. Folder `backups/` di-git-ignore. `supabase db dump` butuh Docker/Podman yang sedang berjalan.

### 6. Restore proyek yang berhenti (paused)

Proyek free dijeda otomatis bila tidak aktif. Buka Dashboard Supabase -> pilih proyek -> **Restore project**, tunggu hingga status aktif. Selama masih dalam masa pemulihan, data tetap ada.

Bila harus memulihkan ke proyek **baru** dari hasil backup, urutannya:

1. Jalankan migrasi: `npx supabase db push --remote --yes` (membuat tabel, kebijakan RLS, bucket).
2. Muat `auth.sql` (mengisi `auth.users`; `profiles.id` mereferensikannya). Hash kata sandi ikut terbawa, jadi pengguna tetap memakai kata sandi lama.
3. Muat `data.sql` (isi tabel `public`). Pada CLI saat ini `data.sql` juga memuat ulang baris `auth`, sehingga baris itu akan gagal karena duplikat; abaikan galat tersebut (jangan pakai `ON_ERROR_STOP`), atau muat lewat SQL Editor/`psql` per bagian `public`.
4. Unggah ulang berkas dari folder `donation-proofs/` ke bucket `donation-proofs` dan folder `public-images/` ke bucket `public-images` dengan path yang sama (Dashboard -> Storage).

### 7. Build ulang APK

```powershell
npm run android            # vite build + cap sync
cd android
$env:JAVA_HOME = "<folder JDK 21>"
.\gradlew.bat assembleDebug
```

APK ada di `android/app/build/outputs/apk/debug/`. Karena variabel `VITE_` ter-build, ulangi langkah ini setiap kali nilainya berubah.

### 8. Akun uji DEV

Ada akun uji `dev-anggota@trident.test`, `dev-penguji@trident.test`, `dev-admin@trident.test` (kata sandi di `DEV_*` pada `.env.local`). Hapus sebelum produksi: Dashboard -> Authentication -> Users -> hapus ketiganya (baris `profiles` ikut terhapus), atau lewat halaman Akun di aplikasi sebagai admin.
