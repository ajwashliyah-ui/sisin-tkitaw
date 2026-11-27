/** Setup database. setupDatabase() aman dijalankan ulang: hanya menambah yang belum ada. */

var VERSI = '2.3';

var SKEMA = {
  PengaturanSekolah: ['key','value','keterangan'],
  Users: ['user_id','username','password_hash','role','nama_lengkap','no_hp','status_aktif','password_enc','ttd'],
  TahunAjaran: ['ta_id','nama_ta','tanggal_mulai','tanggal_selesai','status_aktif'],
  Siswa: ['siswa_id','nis','nama_anak','jenis_kelamin','tanggal_lahir','ortu_user_id','kelas_aktif','status_siswa','target_literasi_kelas_b','target_kustom'],
  RiwayatKelas: ['riwayat_id','siswa_id','ta_id','kelas','wali_kelas_id','status_akhir','tingkat','keputusan','kelas_tujuan','keputusan_oleh'],
  Kelas: ['kelas_id','nama_kelas','tingkat','wali_kelas_id','urutan','status_aktif'],
  Antropometri: ['log_id','siswa_id','ta_id','periode_bulan','usia_bulan','bb_kg','tb_cm','lk_cm','lila_cm','status_gizi_otomatis','kode_pemicu_tips','catatan_guru','updated_at'],
  UlasanOrtu: ['ulasan_id','siswa_id','ta_id','periode_bulan','pengirim_role','pengirim_nama','isi_pesan','created_at'],
  Master_Tips: ['tips_id','kategori_pemicu','kondisi_pemicu','judul_tips','isi_tips_ayah_bunda','aktif'],
  Bank_Materi_Harian: ['kode_item','bidang','level_track','kategori','label_kelompok','isi_item','pertanyaan_cek','aktif'],
  Log_Materi_Harian: ['id_log','tanggal','id_siswa','nama_siswa','kelas','bidang','kategori','kode_item','item_dipilih','halaman_iqra','status_penguasaan','catatan_guru','nama_guru','timestamp','ta_id'],
  Catatan_Harian: ['catatan_id','tanggal','siswa_id','ta_id','isi','guru_nama','updated_at'],
  KAIH_Harian: ['kaih_id','siswa_id','ta_id','tanggal','periode_bulan','bangun_pagi','beribadah','berolahraga','makan_sehat','gemar_belajar','bermasyarakat','tidur_cepat','updated_at'],
  KAIH_Foto: ['foto_id','siswa_id','ta_id','periode_bulan','aspek','foto_drive_id','foto_url','catatan','updated_at'],
  DaftarHadir: ['absen_id','tanggal','periode_bulan','semester','ta_id','siswa_id','nama_anak','kelas','status','diinput_oleh','updated_at'],
  Asesmen_Anekdot: ['anekdot_id','tanggal','periode_bulan','semester','ta_id','siswa_id','nama_anak','kelas','deskripsi_kejadian','analisis_nabp','analisis_jd','analisis_lmstrs','umpan_balik','guru_nama','updated_at'],
  Asesmen_HasilKarya: ['karya_id','tanggal','periode_bulan','semester','ta_id','siswa_id','nama_anak','kelas','foto_drive_id','foto_url','deskripsi_karya','analisis_nabp','analisis_jd','analisis_lmstrs','guru_nama','updated_at'],
  Asesmen_Ceklis: ['ceklis_id','tanggal','periode_bulan','semester','ta_id','siswa_id','nama_anak','kelas','elemen','kode_atp','tujuan_pembelajaran','konteks','status_muncul','kejadian_teramati','guru_nama','updated_at'],
  Master_ATP: ['atp_uid','kelompok','semester_target','elemen','kode_atp','tujuan_pembelajaran','aktif']
};

var NAMA_FOLDER_FOTO = 'Foto_KAIH_TK_IT_AL_WASHLIYAH';
var NAMA_FOLDER_KARYA = 'Foto_Hasil_Karya_TK_IT_AL_WASHLIYAH';

function setupDatabase() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  Object.keys(SKEMA).forEach(function (nama) {
    var sh = ss.getSheetByName(nama) || ss.insertSheet(nama);
    var kepala = sh.getLastRow() ? sh.getDataRange().getValues()[0].filter(String) : [];
    // Kolom baru ditambahkan di kanan; kolom lama tidak digeser atau dihapus.
    var baru = SKEMA[nama].filter(function (k) { return kepala.indexOf(k) < 0; });
    if (!baru.length) return;
    sh.getRange(1, kepala.length + 1, sh.getMaxRows(), baru.length).setNumberFormat('@');
    sh.getRange(1, kepala.length + 1, 1, baru.length).setValues([baru]).setFontWeight('bold').setBackground('#dcebdc');
    sh.setFrozenRows(1);
  });
  CACHE_BACA = {};
  seedPengaturan_();
  seedTahunAjaran_();
  seedKelas_();
  seedTips_();
  isiJikaKosong_('Bank_Materi_Harian', DATA_BANK);
  isiJikaKosong_('Master_ATP', DATA_ATP);
  CACHE_BACA = {};
  var pesan = 'Setup selesai, versi ' + VERSI;
  if (!adaAdmin_()) pesan += '. Kode aktivasi admin: ' + buatKodeAktivasi() + ' (juga ada di tab PengaturanSekolah)';
  console.log(pesan);
  return pesan;
}

function adaAdmin_() {
  return baca_('Users').some(function (u) { return u.role === 'ADMIN' && u.status_aktif === 'YA'; });
}

/**
 * Kode sekali pakai untuk membuat akun Admin dari website.
 * Jalankan lagi dari editor bila password semua admin terlupa.
 */
function buatKodeAktivasi() {
  CACHE_BACA = {};
  var kode = Utilities.getUuid().replace(/-/g, '').slice(0, 8).toUpperCase();
  setPengaturan_('kode_aktivasi', kode);
  console.log('Kode aktivasi: ' + kode);
  return kode;
}

function seedTahunAjaran_() {
  if (!baca_('TahunAjaran').length) {
    var hari = hariIni_();
    var awal = Number(hari.slice(0, 4)) - (Number(hari.slice(5, 7)) >= 7 ? 0 : 1);
    simpan_('TahunAjaran', { ta_id: 'TA' + awal, nama_ta: awal + '/' + (awal + 1), tanggal_mulai: awal + '-07-01', tanggal_selesai: (awal + 1) + '-06-30', status_aktif: 'YA' });
  }
  if (!pengaturan_().tahun_ajaran_aktif) {
    var t = baca_('TahunAjaran');
    setPengaturan_('tahun_ajaran_aktif', (t.filter(function (x) { return x.status_aktif === 'YA'; })[0] || t[0]).ta_id);
  }
}

// Dua kelas awal. Wali dari pengaturan lama ikut dipindahkan.
function seedKelas_() {
  if (baca_('Kelas').length) return;
  var p = pengaturan_();
  [['A', p.wali_kelas_a], ['B', p.wali_kelas_b]].forEach(function (k, i) {
    simpan_('Kelas', { kelas_id: 'KLS-' + k[0], nama_kelas: 'Kelas ' + k[0], tingkat: k[0], wali_kelas_id: k[1] || '', urutan: i + 1, status_aktif: 'YA' });
  });
}

function isiJikaKosong_(nama, baris) {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(nama);
  if (sh.getLastRow() > 1 || !baris.length) return;
  sh.getRange(2, 1, baris.length, baris[0].length).setValues(baris);
}

function folderFoto_() {
  var it = DriveApp.getFoldersByName(NAMA_FOLDER_FOTO);
  return it.hasNext() ? it.next() : DriveApp.createFolder(NAMA_FOLDER_FOTO);
}

function folder_(nama) {
  var it = DriveApp.getFoldersByName(nama);
  return it.hasNext() ? it.next() : DriveApp.createFolder(nama);
}

function seedPengaturan_() {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('PengaturanSekolah');
  var ada = sh.getDataRange().getValues().map(function (r) { return r[0]; });
  [
    ['nama_sekolah', 'TK IT AL-WASHLIYAH', 'Nama lembaga'],
    ['npsn', '69991416', 'Nomor Pokok Sekolah Nasional'],
    ['alamat_sekolah', 'Jl. Gunung Mangga, Kel. Sukamajukaler, Kec. Indihiang, Kota Tasikmalaya, Jawa Barat', 'Alamat pada kop rapor'],
    ['kota', 'Tasikmalaya', 'Kota pada tanda tangan'],
    ['kepala_sekolah', 'Obi Abdulah Sapari', 'Kepala sekolah'],
    ['kontak_sekolah', '', 'Telepon atau email sekolah'],
    ['tahun_ajaran_aktif', '', 'ta_id yang sedang berjalan'],
    ['folder_drive_id', folder_(NAMA_FOLDER_FOTO).getId(), 'Folder foto 7 KAIH'],
    ['folder_karya_id', folder_(NAMA_FOLDER_KARYA).getId(), 'Folder foto hasil karya']
  ].forEach(function (b) {
    if (ada.indexOf(b[0]) < 0) sh.getRange(sh.getLastRow() + 1, 1, 1, 3).setValues([b]);
  });
}

function seedTips_() {
  var t = [
    ['ANTRO_BB_KURANG','Tambah gizi sedikit demi sedikit','Tawarkan 3 kali makan utama dan 2 selingan padat gizi seperti telur, ikan, tempe, atau pisang. Konsultasikan ke Puskesmas atau Posyandu bila berat belum naik.'],
    ['ANTRO_BB_LEBIH','Gerak bersama, camilan lebih sehat','Ganti minuman manis dengan air putih, sediakan buah sebagai camilan, dan ajak anak bermain aktif setiap hari. Hindari diet ketat tanpa arahan tenaga kesehatan.'],
    ['ANTRO_TB_PENDEK','Dukung pertumbuhan tinggi badan','Utamakan protein hewani setiap hari, tidur yang cukup, dan periksakan pertumbuhan ke tenaga kesehatan untuk penilaian lebih lengkap.'],
    ['ANTRO_LILA_LK_PERHATIAN','Perlu pemeriksaan lanjutan','Hasil lingkar lengan atau lingkar kepala perlu dipastikan. Silakan ukur ulang di Posyandu, Puskesmas, atau dokter anak.'],
    ['ANTRO_TREN_STAGNAN','Pantau nafsu makan bulan ini','Berat badan belum bertambah dari bulan lalu. Perhatikan porsi makan, jam tidur, dan keluhan sakit. Konsultasikan bila berlanjut.'],
    ['ANTRO_NORMAL','Pertumbuhan sesuai, pertahankan','Lanjutkan makan beragam, aktivitas fisik, dan tidur teratur. Ukur rutin setiap bulan.'],
    ['LIT_A_HURUF_LOW','Kenalkan huruf lewat benda sekitar','Pilih 2 sampai 3 huruf per minggu. Cari bersama huruf itu pada kemasan makanan atau nama anggota keluarga.'],
    ['LIT_A_SUKUKATA_LOW','Bermain suku kata','Ucapkan ba-bi-bu sambil bertepuk. Susun kartu suku kata menjadi kata sederhana seperti ma-ma atau bu-ku.'],
    ['LIT_A_HIGH','Lanjutkan dengan membaca bersama','Bacakan buku cerita 10 menit setiap hari dan minta anak menunjuk huruf atau suku kata yang sudah dikenalnya.'],
    ['LIT_B_TRACK1_LOW','Perkuat huruf dan suku kata dasar','Latihan singkat 5 sampai 10 menit dengan kartu huruf. Puji setiap usaha, bukan hanya hasil.'],
    ['LIT_B_TRACK1_HIGH','Siap naik ke suku kata lanjutan','Mulai kenalkan kata dengan huruf mati di akhir seperti ma-kan dan ti-dur.'],
    ['LIT_B_TRACK2_LOW','Latih bunyi gabungan','Pilih satu pola per minggu, misalnya ng, ny, atau ai, lalu cari contohnya dalam buku cerita.'],
    ['LIT_B_TRACK2_HIGH','Coba kalimat pendek','Ajak anak membaca kalimat tiga kata dan menjelaskan artinya dengan bahasanya sendiri.'],
    ['LIT_B_TRACK3_LOW','Baca pelan, pahami bersama','Baca satu kalimat bergantian, lalu tanyakan siapa dan sedang apa.'],
    ['LIT_B_TRACK3_HIGH','Lanjut ke paragraf pendek','Pilih cerita 3 sampai 4 kalimat dan minta anak menceritakan bagian yang disukainya.'],
    ['LIT_B_TRACK4_LOW','Bantu menceritakan kembali','Setelah membaca, gunakan pertanyaan awal, tengah, dan akhir cerita sebagai panduan.'],
    ['LIT_B_TRACK4_HIGH','Jadikan anak pendongeng','Beri kesempatan anak membacakan cerita untuk keluarga dan membuat akhir cerita versinya.'],
    ['LIT_B_KUSTOM','Dampingi target pribadi','Lihat target dari guru pada laporan literasi, latih sedikit tetapi rutin, dan sampaikan perkembangannya lewat ulasan.'],
    ['KAIH_BANGUN_PAGI_LOW','Pagi yang lebih mudah','Majukan jam tidur 15 menit, buka tirai saat pagi, dan sambut anak dengan kegiatan yang ia sukai.'],
    ['KAIH_BERIBADAH_LOW','Beribadah bersama','Ajak anak shalat bersama tanpa paksaan, mulai dari satu waktu yang paling mudah, dan beri teladan.'],
    ['KAIH_BEROLAHRAGA_LOW','Bergerak sambil bermain','Sisihkan 30 menit untuk bersepeda, lompat tali, atau berjalan sore bersama.'],
    ['KAIH_MAKAN_SEHAT_LOW','Kenalkan makanan tanpa memaksa','Libatkan anak mencuci sayur atau menata piring. Sajikan porsi kecil untuk makanan baru.'],
    ['KAIH_GEMAR_BELAJAR_LOW','Belajar yang menyenangkan','Jadikan 10 menit sehari untuk membaca, berhitung benda, atau menjawab rasa ingin tahu anak.'],
    ['KAIH_BERMASYARAKAT_LOW','Latih bersosialisasi','Biasakan memberi salam kepada tetangga, berbagi, dan bermain bersama teman sebaya.'],
    ['KAIH_TIDUR_CEPAT_LOW','Rutinitas sebelum tidur','Matikan gawai 1 jam sebelum tidur, lalu sikat gigi, berdoa, dan membaca cerita dengan urutan tetap.'],
    ['KAIH_ALL_HIGH','Kebiasaan baik sudah terbentuk','Apresiasi anak secara spesifik dan pertahankan rutinitas keluarga yang sudah berjalan.'],
    ['AGAMA_SURAT_LOW','Murajaah surat pendek','Putar atau bacakan satu surat yang sama selama sepekan, terutama menjelang tidur.'],
    ['AGAMA_SURAT_HIGH','Jaga hafalan surat','Minta anak membaca surat yang sudah lancar saat shalat bersama.'],
    ['AGAMA_DOA_LOW','Doa pada waktunya','Ucapkan doa bersama tepat saat kegiatannya, misalnya sebelum makan.'],
    ['AGAMA_DOA_HIGH','Biarkan anak memimpin doa','Beri anak giliran memimpin doa di rumah.'],
    ['AGAMA_IQRA_LOW','Iqra sebentar tetapi rutin','Dampingi 5 sampai 10 menit setiap hari dan ulangi halaman terakhir sebelum melanjutkan.'],
    ['AGAMA_IQRA_HIGH','Pertahankan kelancaran Iqra','Ulangi halaman sebelumnya secara berkala agar bacaan tetap tepat.'],
    ['AGAMA_HADITS_LOW','Hadits lewat contoh nyata','Sebutkan satu hadits saat situasinya muncul, misalnya hadits senyum ketika menyambut tamu.'],
    ['AGAMA_HADITS_HIGH','Amalkan hadits yang dihafal','Ajak anak menceritakan satu perbuatan hari ini yang sesuai dengan haditsnya.']
  ];
  isiJikaKosong_('Master_Tips', t.map(function (r, i) {
    return ['T' + ('00' + (i + 1)).slice(-3), r[0].split('_')[0], r[0], r[1], r[2], 'YA'];
  }));
}
