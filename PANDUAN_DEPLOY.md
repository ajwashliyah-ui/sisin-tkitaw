# Panduan Pasang: GitHub, Vercel, Google Sheets

Urutannya: Google Sheets dan Apps Script dulu, lalu GitHub, lalu Vercel, lalu buat akun admin.

## 1. Google Sheets dan Apps Script (database)
1. Masuk dengan akun Google milik sekolah, buat spreadsheet kosong. Jangan bagikan ke publik.
2. Di spreadsheet: **Ekstensi > Apps Script**.
3. Hapus semua isi `Code.gs`, tempel seluruh isi `apps-script/Kode.gs`. Hanya satu file ini.
4. **Setelan proyek** > centang "Tampilkan file manifes appsscript.json", lalu ganti isinya dengan `apps-script/appsscript.json`.
5. Pilih fungsi `setupDatabase`, klik **Jalankan**, setujui izin Sheets dan Drive.
6. **Deploy > Deployment baru > Aplikasi web**. Jalankan sebagai: **Saya**. Akses: **Siapa saja**.
7. Salin URL yang berakhiran `/exec`. Buka di browser, harus tampil `{"ok":true,"data":"API aktif"}`.

## 2. Isi config.js (cukup sekali)
Buka `config.js`, tempel URL tadi:

```js
window.APP_CONFIG = {
  GAS_WEBAPP_URL: 'https://script.google.com/macros/s/XXXX/exec'
};
```

Taruh file ini di dalam folder `web/`.

## 3. GitHub (penyimpanan kode)
1. Buat repositori baru, sebaiknya **Private**.
2. **Add file > Upload files**, lalu seret isi zip yang sudah diekstrak (folder `web`, `apps-script`, `gas`, `tools`, dan file `.md`). Pastikan `web/config.js` ikut.
3. Klik **Commit changes**.

## 4. Vercel (website)
1. Masuk ke vercel.com dengan akun GitHub, pilih **Add New > Project**, impor repositori tadi.
2. **Root Directory**: pilih `web`. Ini yang paling sering terlewat.
3. **Framework Preset**: Other. Build Command dan Output Directory dibiarkan kosong.
4. Klik **Deploy**.

Setelah itu setiap commit ke GitHub otomatis dipasang ulang oleh Vercel.

## 5. Buat akun admin asli
1. Buka alamat website. Muncul formulir **Buat akun admin**.
2. Buka spreadsheet, tab `PengaturanSekolah`, salin nilai `kode_aktivasi`.
3. Isi kode, nama, username, dan password. Selesai: kode langsung hangus.

Tidak ada akun contoh di website asli. Lupa password semua admin: jalankan fungsi `buatKodeAktivasi` di Apps Script, lalu di website pilih **Masuk > Punya kode aktivasi admin?**

## 6. Isi data awal (sebagai admin)
1. **Akun**: buat akun guru.
2. **Kelas**: ubah nama kelas sesuka hati, tambah atau hapus, pilih tingkat (A atau B) dan wali kelas.
3. **Siswa**: tambah murid. Akun orang tua bisa dibuat sekalian di formulir yang sama.
   Untuk banyak murid: **Siswa > Buat atau ganti password**, centang, proses, lalu unduh CSV atau cetak potongan per keluarga. Daftar password hanya tampil sekali.
4. **Sekolah**: periksa identitas dan tanggal tahun ajaran.

Semua yang disimpan di website langsung masuk ke tab spreadsheet: `Users`, `Kelas`, `Siswa`, `RiwayatKelas`, dan seterusnya.

Impor dari Dapodik: menu Siswa, kartu **Excel Dapodik**, **Impor berkas**. Buat kelasnya dulu di menu Kelas dengan nama yang sama seperti kolom Rombel. Data ganda ditanyakan sebelum disimpan. Maksimal 200 murid sekali impor. Setelah itu akun orang tua bisa dibuat bersamaan dari kartu **Akun orang tua sekaligus**.

**Tanda tangan rapor:** admin mengunggah di menu Sekolah (Kepala Sekolah dan semua guru). Guru juga bisa mengunggah sendiri lewat tombol **Tanda tangan** di kanan atas.

**Melihat password:** menu Akun, tombol **Lihat password**. Login tetap diperiksa dengan hash. Salinan yang bisa ditampilkan disimpan terenkripsi di kolom `password_enc`, dan kuncinya ada di Script Properties (`kunci_sandi`). Jangan hapus kunci itu, dan jangan bagikan akses editor Apps Script: siapa pun yang bisa membuka editor bisa membaca semua password. Beri tahu guru dan orang tua bahwa admin bisa melihat password mereka.

## 7. Cara update versi
**Tampilan (Vercel):**
1. Ekstrak zip versi baru.
2. Di GitHub: **Add file > Upload files**, seret semua isinya, **Commit changes**. File bernama sama otomatis tertimpa.
3. Jangan hapus folder `web` lebih dulu, karena `config.js` Anda ada di sana. Paket update tidak membawa `config.js`, jadi URL Anda aman.

**Server (Apps Script):**
1. `Kode.gs`: pilih semua, hapus, tempel yang baru, simpan.
2. Jalankan `setupDatabase` sekali. Fungsi ini hanya menambah tab dan kolom yang belum ada; data lama tidak dihapus.
3. **Deploy > Kelola deployment > Edit (ikon pensil) > Versi: Versi baru > Deploy**. URL tetap sama.

Bila website dan server berbeda versi, muncul peringatan di layar.

**Bila sebelumnya sudah memasang versi pertama:** lakukan langkah server di atas. Akun contoh lama (`admin`, `guru.a`, dan lainnya) masih ada di spreadsheet. Buat akun admin baru, masuk dengan akun itu, lalu hapus semua akun dan murid contoh. Password akun contoh pernah tertulis di kode.

## 8. Akhir tahun ajaran
1. Guru wali (atau admin) membuka **Naik Kelas** dan mengonfirmasi tiap anak.
   Tingkat A: lanjut ke tingkat B atau tinggal kelas. Tingkat B: lulus ke SD atau tinggal kelas.
2. Setelah semua terkonfirmasi, admin menekan **Proses kenaikan kelas** dan mengetik `NAIK KELAS`.
3. Buat salinan spreadsheet dulu dan cetak rapor lulusan. Proses ini tidak bisa dibatalkan.
4. **Murid yang lulus dihapus permanen** beserta rapor, kehadiran, asesmen, dan foto (foto masuk Sampah Drive). Akun orang tuanya tidak ikut terhapus; hapus di menu Akun bila tidak diperlukan.

Tidak ada kenaikan otomatis. Bila versi pertama pernah memasang trigger, jalankan `prosesKenaikanKelasOtomatis` sekali untuk mencabutnya.

## 9. Sebelum dipakai orang tua
- [ ] Minta persetujuan orang tua untuk foto anak. Foto di Drive bisa dibuka siapa pun yang memegang tautannya.
- [ ] Minta bidan atau petugas gizi memeriksa tabel `BATAS` di `Kode.gs`. Angkanya ringkasan dari standar WHO yang saya tulis dari ingatan, belum diverifikasi.
- [ ] Coba unduh Excel, lihat grafik pertumbuhan, unggah foto, dan cetak rapor di website asli.
