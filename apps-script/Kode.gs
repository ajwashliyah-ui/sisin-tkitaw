// Dibuat otomatis dari folder gas/. Untuk update: hapus semua isi editor, lalu tempel file ini.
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

/** Web App API Laporan Perkembangan Anak. Skema sheet ada di Setup.gs. */

var ASPEK_KAIH = ['bangun_pagi','beribadah','berolahraga','makan_sehat','gemar_belajar','bermasyarakat','tidur_cepat'];
var TRACK = ['TRACK_1','TRACK_2','TRACK_3','TRACK_4','KUSTOM'];
var STATUS_KUASAI = ['Belum Mengenal','Mulai Mengenal','Perlu Latihan','Lancar'];
var SESI_MS = 12 * 60 * 60 * 1000;

// Setiap aksi menyebut peran yang boleh memanggilnya.
var RUTE = {
  publicInfo: [null, apiPublicInfo_],
  login: [null, apiLogin_],
  me: ['ADMIN,GURU,ORTU', apiMe_],
  logout: ['ADMIN,GURU,ORTU', apiLogout_],
  changePassword: ['ADMIN,GURU,ORTU', apiChangePassword_],
  listSiswa: ['ADMIN,GURU,ORTU', apiListSiswa_],
  getReport: ['ADMIN,GURU,ORTU', apiGetReport_],
  addUlasan: ['GURU,ORTU', apiAddUlasan_],
  saveAntro: ['GURU', apiSaveAntro_],
  adminData: ['ADMIN', apiAdminData_],
  rekap: ['ADMIN', apiRekap_],
  saveSettings: ['ADMIN', apiSaveSettings_],
  saveUser: ['ADMIN', apiSaveUser_],
  saveSiswa: ['ADMIN', apiSaveSiswa_],
  saveTA: ['ADMIN', apiSaveTA_],
  saveTips: ['ADMIN', apiSaveTips_]
};

function doGet() {
  return json_({ ok: true, data: 'API aktif' });
}

function doPost(e) {
  try {
    var req = JSON.parse(e.postData.contents);
    var rute = Object.prototype.hasOwnProperty.call(RUTE, req.action) ? RUTE[req.action] : null;
    if (!rute) throw galat_('Aksi tidak dikenal.');
    var user = null;
    if (rute[0]) {
      user = userDariToken_(req.token);
      if (!user) return json_({ ok: false, code: 'SESI', error: 'Sesi berakhir. Silakan masuk kembali.' });
      if (rute[0].indexOf(user.role) < 0) throw galat_('Anda tidak berhak melakukan aksi ini.');
    }
    var tulis = /^(save|add|change|naik|login|logout|hapus|pindah|aktivasi)/.test(req.action);
    CACHE_BACA = {};
    var kunci = tulis ? LockService.getScriptLock() : null;
    if (kunci) kunci.waitLock(20000);
    try {
      return json_({ ok: true, data: rute[1](req.payload || {}, user, req.token) });
    } finally {
      if (kunci) kunci.releaseLock();
    }
  } catch (err) {
    if (!err.aman) console.error(err.stack || err);
    return json_({ ok: false, error: err.aman ? err.message : 'Terjadi kesalahan di server.' });
  }
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function galat_(pesan) {
  var e = new Error(pesan);
  e.aman = true;
  return e;
}

function sheet_(nama) {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(nama);
  if (!sh) throw galat_('Sheet ' + nama + ' belum ada. Jalankan setupDatabase().');
  return sh;
}

function teks_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, 'Asia/Jakarta', 'yyyy-MM-dd');
  return v === null || v === undefined ? '' : String(v);
}

var CACHE_BACA = {};

// Satu permintaan membaca tiap sheet sekali saja; penulisan mengosongkan simpanannya.
function baca_(nama) {
  if (!CACHE_BACA[nama]) {
    var data = sheet_(nama).getDataRange().getValues();
    var kol = data.shift();
    CACHE_BACA[nama] = data.map(function (r, i) {
      var o = { _baris: i + 2 };
      kol.forEach(function (k, j) { o[k] = teks_(r[j]); });
      return o;
    }).filter(function (o) { return o[kol[0]] !== ''; });
  }
  return CACHE_BACA[nama].map(function (o) { return Object.assign({}, o); });
}

// Apostrof di depan mencegah isian pengguna dijalankan sebagai rumus.
function amankan_(v) {
  var s = teks_(v);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function simpan_(nama, obj) {
  var sh = sheet_(nama);
  // Urutan mengikuti kepala sheet yang nyata, bukan urutan di kode.
  var baris = sh.getDataRange().getValues()[0].map(function (k) { return amankan_(obj[k]); });
  var no = obj._baris || sh.getLastRow() + 1;
  // Sheet tidak bertambah sendiri saat barisnya penuh.
  if (no > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), 500);
  var rentang = sh.getRange(no, 1, 1, baris.length);
  rentang.setNumberFormat('@');
  rentang.setValues([baris]);
  obj._baris = no;
  delete CACHE_BACA[nama];
  return obj;
}

function hapus_(nama, obj) {
  sheet_(nama).deleteRow(obj._baris);
  delete CACHE_BACA[nama];
}

function cari_(nama, kriteria) {
  return baca_(nama).filter(function (o) {
    return Object.keys(kriteria).every(function (k) { return o[k] === kriteria[k]; });
  });
}

function satu_(nama, kriteria) {
  return cari_(nama, kriteria)[0] || null;
}

function idBaru_(awalan) {
  return awalan + Utilities.getUuid().replace(/-/g, '').slice(0, 12);
}

function pengaturan_() {
  var o = {};
  baca_('PengaturanSekolah').forEach(function (r) { o[r.key] = r.value; });
  return o;
}

function setPengaturan_(key, value) {
  var r = satu_('PengaturanSekolah', { key: key }) || { key: key, keterangan: '' };
  r.value = value;
  simpan_('PengaturanSekolah', r);
}

function hariIni_() {
  return Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyy-MM-dd');
}

function periodeKini_() {
  return hariIni_().slice(0, 7);
}

function hariSekolah_(tanggal) {
  var h = new Date(tanggal + 'T00:00:00Z').getUTCDay();
  return h >= 1 && h <= 5;
}

function semester_(tanggal) {
  return Number(tanggal.slice(5, 7)) >= 7 ? 'Semester 1' : 'Semester 2';
}

function geserBulan_(periode, n) {
  var p = periode.split('-');
  var t = Number(p[0]) * 12 + Number(p[1]) - 1 + n;
  return Math.floor(t / 12) + '-' + ('0' + (t % 12 + 1)).slice(-2);
}

function wajib_(v, label, maks) {
  var s = teks_(v).trim();
  if (!s) throw galat_(label + ' wajib diisi.');
  if (s.length > (maks || 200)) throw galat_(label + ' terlalu panjang.');
  return s;
}

function bebas_(v) {
  return teks_(v).trim().slice(0, 1000);
}

function pilihan_(v, daftar, label) {
  if (daftar.indexOf(v) < 0) throw galat_(label + ' tidak valid.');
  return v;
}

function tanggal_(v, label) {
  var s = wajib_(v, label, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s) || isNaN(Date.parse(s))) throw galat_(label + ' harus berformat YYYY-MM-DD.');
  return s;
}

function sha256_(s) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8)
    .map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('');
}

function buatHash_(password) {
  var salt = Utilities.getUuid().slice(0, 8);
  return salt + '$' + sha256_(salt + password);
}

function cocok_(password, tersimpan) {
  var p = String(tersimpan).split('$');
  return p.length === 2 && sha256_(p[0] + password) === p[1];
}

function profil_(u) {
  return { user_id: u.user_id, username: u.username, role: u.role, nama_lengkap: u.nama_lengkap };
}

function userDariToken_(token) {
  if (!token) return null;
  var props = PropertiesService.getScriptProperties();
  var key = 'sesi_' + sha256_(String(token));
  var s = JSON.parse(props.getProperty(key) || 'null');
  if (!s || s.exp < Date.now()) return null;
  var u = satu_('Users', { user_id: s.uid });
  // Sidik hash membuat sesi lama gugur setelah password diganti.
  return u && u.status_aktif === 'YA' && u.password_hash.slice(-12) === s.v ? u : null;
}

function bersihkanSesi_() {
  var props = PropertiesService.getScriptProperties();
  var semua = props.getProperties();
  Object.keys(semua).forEach(function (k) {
    if (k.indexOf('sesi_') === 0 && JSON.parse(semua[k]).exp < Date.now()) props.deleteProperty(k);
  });
}

function buatSesi_(u) {
  var token = Utilities.getUuid() + Utilities.getUuid();
  PropertiesService.getScriptProperties().setProperty('sesi_' + sha256_(token),
    JSON.stringify({ uid: u.user_id, exp: Date.now() + SESI_MS, v: u.password_hash.slice(-12) }));
  return token;
}

function apiPublicInfo_() {
  var p = pengaturan_();
  var ta = satu_('TahunAjaran', { ta_id: p.tahun_ajaran_aktif });
  return {
    nama_sekolah: p.nama_sekolah, alamat_sekolah: p.alamat_sekolah, kontak_sekolah: p.kontak_sekolah,
    npsn: p.npsn, kota: p.kota, kepala_sekolah: p.kepala_sekolah,
    ta_id: p.tahun_ajaran_aktif, nama_ta: ta ? ta.nama_ta : '', periode: periodeKini_(), hari_ini: hariIni_(), versi: VERSI,
    perlu_admin: !adaAdmin_()
  };
}

function apiLogin_(d) {
  var username = wajib_(d.username, 'Username', 50).toLowerCase();
  var cache = CacheService.getScriptCache();
  var gagal = Number(cache.get('gagal_' + username) || 0);
  if (gagal >= 5) throw galat_('Terlalu banyak percobaan. Coba lagi 10 menit lagi.');
  var u = satu_('Users', { username: username });
  if (!u || u.status_aktif !== 'YA' || !cocok_(String(d.password || ''), u.password_hash)) {
    cache.put('gagal_' + username, String(gagal + 1), 600);
    throw galat_('Username atau password salah.');
  }
  cache.remove('gagal_' + username);
  // Akun yang dibuat sebelum versi 2.2 baru punya salinan setelah masuk sekali.
  if (!bacaSandi_(u)) {
    u.password_enc = kunciTeks_(String(d.password));
    simpan_('Users', u);
  }
  bersihkanSesi_();
  return { token: buatSesi_(u), user: profil_(u) };
}

function apiMe_(d, user) {
  return profil_(user);
}

function apiLogout_(d, user, token) {
  PropertiesService.getScriptProperties().deleteProperty('sesi_' + sha256_(String(token)));
  return true;
}

function apiChangePassword_(d, user) {
  if (!cocok_(String(d.lama || ''), user.password_hash)) throw galat_('Password lama salah.');
  if (String(d.baru || '').length < 8) throw galat_('Password baru minimal 8 karakter.');
  setSandi_(user, String(d.baru));
  simpan_('Users', user);
  return { token: buatSesi_(user) };
}

function bolehAkses_(user, siswa) {
  if (user.role === 'ADMIN') return true;
  if (user.role === 'ORTU') return siswa.ortu_user_id === user.user_id;
  return siswa.status_siswa === 'Aktif' && kelasGuru_(user).indexOf(siswa.kelas_aktif) >= 0;
}

function siswaBoleh_(user, id) {
  var s = satu_('Siswa', { siswa_id: String(id || '') });
  if (!s || !bolehAkses_(user, s)) throw galat_('Data siswa tidak tersedia untuk akun ini.');
  return s;
}

function bersih_(o) {
  var h = {};
  Object.keys(o).forEach(function (k) { if (['_baris', 'password_hash', 'password_enc', 'ttd'].indexOf(k) < 0) h[k] = o[k]; });
  return h;
}

function apiListSiswa_(d, user) {
  var users = baca_('Users');
  var nama = function (id) { return (users.filter(function (u) { return u.user_id === id; })[0] || {}).nama_lengkap || ''; };
  var semua = daftarKelas_();
  var wali = {};
  semua.forEach(function (k) { wali[k.nama_kelas] = nama(k.wali_kelas_id); });
  return {
    siswa: baca_('Siswa').filter(function (s) { return bolehAkses_(user, s); }).map(siswaKirim_),
    kelas: user.role === 'GURU' ? kelasGuru_(user) : semua.map(function (k) { return k.nama_kelas; }),
    wali: wali,
    tahun: baca_('TahunAjaran').map(bersih_)
  };
}

function usiaBulan_(lahir, periode) {
  var l = lahir.split('-'), p = periode.split('-');
  // Usia dihitung pada akhir bulan periode.
  var akhir = new Date(Date.UTC(Number(p[0]), Number(p[1]), 0)).getUTCDate();
  var n = (p[0] - l[0]) * 12 + (p[1] - l[1]) - (akhir < Number(l[2]) ? 1 : 0);
  return Math.max(0, n);
}

// Batas penyaringan sederhana per usia (bulan), diringkas dari tabel WHO. Bukan alat diagnosis.
// Kolom: usia, BB -2SD, BB +2SD, TB -2SD, LK -2SD
var BATAS = {
  L: [[36,11.3,18.3,88.7,46.8],[48,12.7,21.2,94.9,47.5],[60,14.1,24.2,100.7,47.9],[72,15.9,27.1,106.1,48.3],[84,17.7,30.7,111.2,48.6]],
  P: [[36,10.8,18.1,87.4,45.7],[48,12.3,21.5,94.1,46.5],[60,13.7,24.9,99.9,47.0],[72,15.3,27.8,104.9,47.4],[84,16.8,31.4,109.9,47.7]]
};

function batas_(jk, usia) {
  var t = BATAS[jk] || BATAS.L;
  var u = Math.min(Math.max(usia, t[0][0]), t[t.length - 1][0]);
  var i = 0;
  while (i < t.length - 2 && u > t[i + 1][0]) i++;
  var f = (u - t[i][0]) / (t[i + 1][0] - t[i][0]);
  return t[i].map(function (v, k) { return v + (t[i + 1][k] - v) * f; });
}

function analisisAntro_(jk, usia, bb, tb, lk, lila, bbLalu) {
  var b = batas_(jk, usia), status = [], kode = [];
  if (tb < b[3]) { status.push('TB Pendek'); kode.push('ANTRO_TB_PENDEK'); }
  if (bb < b[1]) { status.push('BB Kurang'); kode.push('ANTRO_BB_KURANG'); }
  if (lila < 12.5 || lk < b[4]) { status.push('LiLA/LK Perlu Perhatian'); kode.push('ANTRO_LILA_LK_PERHATIAN'); }
  if (bb > b[2]) { status.push('BB Lebih'); kode.push('ANTRO_BB_LEBIH'); }
  if (bbLalu !== null && bb - bbLalu < 0.05) { status.push('Tren Stagnan'); kode.push('ANTRO_TREN_STAGNAN'); }
  return { status: status.join(', ') || 'Normal', kode: kode[0] || 'ANTRO_NORMAL' };
}

function urutPeriode_(a, b) {
  return a.periode_bulan < b.periode_bulan ? -1 : a.periode_bulan > b.periode_bulan ? 1 : 0;
}

function terakhir_(list, periode) {
  var l = list.filter(function (x) { return x.periode_bulan <= periode; }).sort(urutPeriode_);
  return l[l.length - 1] || null;
}

function skor_(status) {
  return STATUS_KUASAI.indexOf(status) + 1;
}

function rataRata_(logs) {
  return logs.length ? logs.reduce(function (t, x) { return t + skor_(x.status_penguasaan); }, 0) / logs.length : 0;
}

function kodeLiterasi_(siswa, logs) {
  if (!logs.length) return null;
  var rendah = function (list) { return list.length && rataRata_(list) < 3.5; };
  if (tingkat_(siswa.kelas_aktif) === 'A') {
    if (rendah(logs.filter(function (x) { return x.kategori === 'Huruf'; }))) return 'LIT_A_HURUF_LOW';
    return rendah(logs) ? 'LIT_A_SUKUKATA_LOW' : 'LIT_A_HIGH';
  }
  var track = siswa.target_literasi_kelas_b || 'TRACK_1';
  if (track === 'KUSTOM') return 'LIT_B_KUSTOM';
  return 'LIT_B_' + track.replace('_', '') + (rendah(logs) ? '_LOW' : '_HIGH');
}

function kodeKaih_(hari) {
  if (!hari.length) return null;
  var min = null;
  ASPEK_KAIH.forEach(function (a) {
    var n = hari.filter(function (h) { return h[a] === 'YA'; }).length / hari.length;
    if (!min || n < min.n) min = { a: a, n: n };
  });
  return min.n >= 0.8 ? 'KAIH_ALL_HIGH' : 'KAIH_' + min.a.toUpperCase() + '_LOW';
}

function kodeAgama_(logs) {
  if (!logs.length) return null;
  var x = logs.slice().sort(function (a, b) { return skor_(a.status_penguasaan) - skor_(b.status_penguasaan); })[0];
  var kat = { 'Surat Pendek': 'SURAT', 'Doa Harian': 'DOA', 'Hadits Pendek': 'HADITS' }[x.kategori] || 'IQRA';
  return 'AGAMA_' + kat + (x.status_penguasaan === 'Lancar' ? '_HIGH' : '_LOW');
}

function tips_(siswa, antro) {
  var bulan = periodeKini_();
  var logs = cari_('Log_Materi_Harian', { id_siswa: siswa.siswa_id }).filter(function (x) { return x.tanggal.slice(0, 7) === bulan; });
  var kode = [
    antro ? antro.kode_pemicu_tips : null,
    kodeLiterasi_(siswa, logs.filter(function (x) { return x.bidang === 'Literasi'; })),
    kodeKaih_(cari_('KAIH_Harian', { siswa_id: siswa.siswa_id, periode_bulan: bulan })),
    kodeAgama_(logs.filter(function (x) { return x.bidang !== 'Literasi'; }))
  ];
  var master = cari_('Master_Tips', { aktif: 'YA' });
  return kode.map(function (k) {
    return master.filter(function (t) { return t.kondisi_pemicu === k; })[0];
  }).filter(Boolean).map(bersih_);
}

// Dipakai layar Tumbuh, Diskusi, dan Tips.
function apiGetReport_(d, user) {
  var s = siswaBoleh_(user, d.siswa_id);
  var p = pengaturan_();
  var riwayat = cari_('RiwayatKelas', { siswa_id: s.siswa_id });
  var tahun = baca_('TahunAjaran');
  var taId = riwayat.some(function (r) { return r.ta_id === d.ta_id; }) ? d.ta_id
    : (riwayat[riwayat.length - 1] || { ta_id: p.tahun_ajaran_aktif }).ta_id;
  var periode = /^\d{4}-\d{2}$/.test(d.periode || '') ? d.periode : periodeKini_();
  var q = { siswa_id: s.siswa_id, ta_id: taId };
  var antro = cari_('Antropometri', q).sort(urutPeriode_).map(bersih_);
  return {
    siswa: siswaKirim_(s), ta_id: taId, periode: periode,
    arsip: taId !== p.tahun_ajaran_aktif || s.status_siswa !== 'Aktif',
    riwayat: riwayat.map(function (r) {
      var t = tahun.filter(function (x) { return x.ta_id === r.ta_id; })[0] || {};
      return { ta_id: r.ta_id, nama_ta: t.nama_ta || r.ta_id, tanggal_mulai: t.tanggal_mulai, tanggal_selesai: t.tanggal_selesai, kelas: r.kelas, status_akhir: r.status_akhir };
    }),
    antro: antro,
    ulasan: cari_('UlasanOrtu', q).filter(function (x) { return x.periode_bulan === periode; }).map(bersih_),
    tips: tips_(s, antro[antro.length - 1])
  };
}

/** Validasi bersama untuk penulisan bulanan: siswa aktif, tahun ajaran aktif, periode tidak di masa depan. */
function konteksTulis_(d, user) {
  var s = siswaBoleh_(user, d.siswa_id);
  if (s.status_siswa !== 'Aktif') throw galat_('Data arsip hanya bisa dibaca.');
  var ta = satu_('TahunAjaran', { ta_id: pengaturan_().tahun_ajaran_aktif });
  var periode = String(d.periode || '');
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(periode) || periode > periodeKini_()) throw galat_('Periode tidak valid.');
  if (!ta || periode < ta.tanggal_mulai.slice(0, 7) || periode > ta.tanggal_selesai.slice(0, 7)) {
    throw galat_('Periode berada di luar tahun ajaran aktif.');
  }
  return { siswa: s, ta_id: ta.ta_id, periode: periode };
}

function angka_(v, min, maks, label) {
  var n = Number(String(v).replace(',', '.'));
  if (!isFinite(n) || n < min || n > maks) throw galat_(label + ' harus antara ' + min + ' dan ' + maks + '.');
  return n;
}

function apiSaveAntro_(d, user) {
  var k = konteksTulis_(d, user);
  var bb = angka_(d.bb_kg, 5, 60, 'Berat badan');
  var tb = angka_(d.tb_cm, 60, 160, 'Tinggi badan');
  var lk = angka_(d.lk_cm, 35, 65, 'Lingkar kepala');
  var lila = angka_(d.lila_cm, 8, 35, 'LiLA');
  var semua = cari_('Antropometri', { siswa_id: k.siswa.siswa_id });
  var lalu = semua.filter(function (x) { return x.periode_bulan < k.periode; }).sort(urutPeriode_).pop();
  var usia = usiaBulan_(k.siswa.tanggal_lahir, k.periode);
  var h = analisisAntro_(k.siswa.jenis_kelamin, usia, bb, tb, lk, lila, lalu ? Number(lalu.bb_kg) : null);
  var r = semua.filter(function (x) { return x.periode_bulan === k.periode && x.ta_id === k.ta_id; })[0] || { log_id: idBaru_('AN') };
  simpan_('Antropometri', Object.assign(r, {
    siswa_id: k.siswa.siswa_id, ta_id: k.ta_id, periode_bulan: k.periode, usia_bulan: usia,
    bb_kg: bb, tb_cm: tb, lk_cm: lk, lila_cm: lila, status_gizi_otomatis: h.status,
    kode_pemicu_tips: h.kode, catatan_guru: bebas_(d.catatan_guru), updated_at: new Date().toISOString()
  }));
  return h;
}

function simpanFoto_(base64, namaFile, kunciFolder, namaFolder) {
  var m = /^data:image\/jpeg;base64,([A-Za-z0-9+\/=]+)$/.exec(String(base64));
  if (!m || m[1].length > 2000000) throw galat_('Foto harus JPEG dan berukuran di bawah 1,5 MB.');
  var id = pengaturan_()[kunciFolder];
  var folder = id ? DriveApp.getFolderById(id) : folder_(namaFolder);
  var file = folder.createFile(Utilities.newBlob(Utilities.base64Decode(m[1]), 'image/jpeg', namaFile + '.jpg'));
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return file.getId();
}

function urlFoto_(id) {
  return 'https://drive.google.com/thumbnail?id=' + id + '&sz=w1000';
}

function buangFile_(id) {
  if (!id) return;
  try { DriveApp.getFileById(id).setTrashed(true); } catch (e) { console.warn(e); }
}

function apiAddUlasan_(d, user) {
  var s = siswaBoleh_(user, d.siswa_id);
  var ta = pengaturan_().tahun_ajaran_aktif;
  if (s.status_siswa !== 'Aktif' || d.ta_id !== ta) throw galat_('Diskusi pada arsip hanya bisa dibaca.');
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(d.periode || '')) throw galat_('Periode tidak valid.');
  simpan_('UlasanOrtu', {
    ulasan_id: idBaru_('UL'), siswa_id: s.siswa_id, ta_id: ta, periode_bulan: d.periode,
    pengirim_role: user.role, pengirim_nama: user.nama_lengkap,
    isi_pesan: wajib_(d.isi_pesan, 'Pesan', 1000), created_at: new Date().toISOString()
  });
  return true;
}

function apiAdminData_() {
  var urut = function (n) { return baca_(n).map(bersih_); };
  var p = pengaturan_();
  delete p.kode_aktivasi;
  delete p.ttd_kepala;
  return {
    pengaturan: p, users: urut('Users'), siswa: urut('Siswa'), kelas: daftarKelas_().map(bersih_),
    tahun: urut('TahunAjaran'), bank: urut('Bank_Materi_Harian'), tips: urut('Master_Tips')
  };
}

function apiRekap_(d) {
  var tanggal = /^\d{4}-\d{2}-\d{2}$/.test(d.tanggal || '') ? d.tanggal : hariIni_();
  var ada = function (nama, kolomSiswa, kriteria) {
    var o = {};
    cari_(nama, kriteria).forEach(function (x) { o[x[kolomSiswa]] = true; });
    return o;
  };
  var h = ada('DaftarHadir', 'siswa_id', { tanggal: tanggal }), m = ada('Log_Materi_Harian', 'id_siswa', { tanggal: tanggal });
  var k = ada('KAIH_Harian', 'siswa_id', { tanggal: tanggal }), a = ada('Antropometri', 'siswa_id', { periode_bulan: tanggal.slice(0, 7) });
  return {
    tanggal: tanggal,
    baris: cari_('Siswa', { status_siswa: 'Aktif' }).map(function (s) {
      return { nama_anak: s.nama_anak, kelas: s.kelas_aktif, hadir: !!h[s.siswa_id], materi: !!m[s.siswa_id], kaih: !!k[s.siswa_id], antro: !!a[s.siswa_id] };
    })
  };
}

function apiSaveSettings_(d) {
  var nilai = { nama_sekolah: wajib_(d.nama_sekolah, 'Nama sekolah') };
  ['npsn', 'alamat_sekolah', 'kota', 'kepala_sekolah', 'kontak_sekolah', 'folder_drive_id', 'folder_karya_id'].forEach(function (k) {
    nilai[k] = bebas_(d[k]);
  });
  Object.keys(nilai).forEach(function (k) { setPengaturan_(k, nilai[k]); });
  return true;
}

function apiSaveTA_(d) {
  var t = d.ta_id ? satu_('TahunAjaran', { ta_id: d.ta_id }) : null;
  var mulai = tanggal_(d.tanggal_mulai, 'Tanggal mulai');
  var selesai = tanggal_(d.tanggal_selesai, 'Tanggal selesai');
  if (selesai <= mulai) throw galat_('Tanggal selesai harus setelah tanggal mulai.');
  t = t || { ta_id: idBaru_('TA'), status_aktif: 'TIDAK' };
  Object.assign(t, { nama_ta: wajib_(d.nama_ta, 'Nama tahun ajaran', 20), tanggal_mulai: mulai, tanggal_selesai: selesai });
  simpan_('TahunAjaran', t);
  return true;
}

function apiSaveTips_(d) {
  var t = satu_('Master_Tips', { tips_id: String(d.tips_id) });
  if (!t) throw galat_('Tips tidak ditemukan.');
  simpan_('Master_Tips', Object.assign(t, {
    judul_tips: wajib_(d.judul_tips, 'Judul'), isi_tips_ayah_bunda: wajib_(d.isi_tips_ayah_bunda, 'Isi', 1000),
    aktif: pilihan_(d.aktif, ['YA', 'TIDAK'], 'Status')
  }));
  return true;
}


/** Materi harian, catatan, daftar hadir, dan 7 KAIH harian. */

var STATUS_HADIR = ['HADIR','SAKIT','IZIN','ALPA'];

Object.assign(RUTE, {
  getHarian: ['ADMIN,GURU,ORTU', apiGetHarian_],
  saveMateriHarian: ['GURU', apiSaveMateriHarian_],
  hapusLog: ['GURU', apiHapusLog_],
  saveCatatan: ['GURU', apiSaveCatatan_],
  saveTarget: ['GURU', apiSaveTarget_],
  saveBank: ['ADMIN,GURU', apiSaveBank_],
  getHadir: ['ADMIN,GURU', apiGetHadir_],
  saveHadir: ['ADMIN,GURU', apiSaveHadir_],
  rekapHadir: ['ADMIN,GURU', apiRekapHadir_],
  getKaih: ['ADMIN,GURU,ORTU', apiGetKaih_],
  saveKaihHari: ['ORTU', apiSaveKaihHari_],
  saveKaihFoto: ['ORTU', apiSaveKaihFoto_],
  saveKaihCatatan: ['ORTU', apiSaveKaihCatatan_]
});

function tanggalIsian_(v) {
  var t = tanggal_(v, 'Tanggal');
  if (t > hariIni_()) throw galat_('Tanggal belum tiba.');
  return t;
}

function taAktif_(tanggal) {
  var ta = satu_('TahunAjaran', { ta_id: pengaturan_().tahun_ajaran_aktif });
  if (!ta || tanggal < ta.tanggal_mulai || tanggal > ta.tanggal_selesai) throw galat_('Tanggal berada di luar tahun ajaran aktif.');
  return ta.ta_id;
}

/** Penulisan harian oleh guru: siswa aktif, Senin sampai Jumat, tidak di masa depan. */
function konteksHarian_(d, user) {
  var s = siswaBoleh_(user, d.siswa_id);
  if (s.status_siswa !== 'Aktif') throw galat_('Data arsip hanya bisa dibaca.');
  var t = tanggalIsian_(d.tanggal);
  if (!hariSekolah_(t)) throw galat_('Laporan harian hanya untuk Senin sampai Jumat.');
  return { siswa: s, tanggal: t, ta_id: taAktif_(t) };
}

function bankAktif_() {
  return baca_('Bank_Materi_Harian').filter(function (b) { return b.aktif.toUpperCase() === 'TRUE'; }).map(bersih_);
}

function apiGetHarian_(d, user) {
  var s = siswaBoleh_(user, d.siswa_id);
  var t = /^\d{4}-\d{2}-\d{2}$/.test(d.tanggal || '') ? d.tanggal : hariIni_();
  var sejak = new Date(Date.parse(t + 'T00:00:00Z') - 6 * 86400000).toISOString().slice(0, 10);
  var dalam = function (x) { return x.tanggal >= sejak && x.tanggal <= t; };
  var hadir = satu_('DaftarHadir', { siswa_id: s.siswa_id, tanggal: t });
  return {
    siswa: siswaKirim_(s), tanggal: t,
    log: cari_('Log_Materi_Harian', { id_siswa: s.siswa_id }).filter(dalam).map(bersih_),
    catatan: cari_('Catatan_Harian', { siswa_id: s.siswa_id }).filter(dalam).map(bersih_),
    hadir: hadir ? hadir.status : '',
    bank: user.role === 'ORTU' ? [] : bankAktif_()
  };
}

function apiSaveMateriHarian_(d, user) {
  var k = konteksHarian_(d, user);
  var status = pilihan_(d.status_penguasaan, STATUS_KUASAI, 'Status penguasaan');
  var bank = bankAktif_();
  var entri = Array.isArray(d.entri) ? d.entri.slice(0, 40) : [];
  // Semua entri diperiksa dulu agar tidak ada yang tersimpan separuh.
  var siap = entri.map(function (e) {
    var b = bank.filter(function (x) { return x.kode_item === e.kode_item; })[0];
    if (!b) throw galat_('Materi tidak ditemukan di bank.');
    var sah = b.isi_item.split('|');
    var item = (e.item || []).filter(function (i) { return sah.indexOf(i) >= 0; });
    if (!item.length) throw galat_('Pilih minimal satu item pada ' + b.label_kelompok + '.');
    return { b: b, item: item, halaman: bebas_(e.halaman).slice(0, 20) };
  });
  if (!siap.length) throw galat_('Belum ada materi yang dipilih.');
  siap.forEach(function (x) {
    var lama = cari_('Log_Materi_Harian', { id_siswa: k.siswa.siswa_id, tanggal: k.tanggal, kode_item: x.b.kode_item });
    var sama = null;
    // Satu item hanya boleh punya satu status per hari.
    lama.reverse().forEach(function (r) {
      if (r.status_penguasaan === status) { sama = r; return; }
      var sisa = r.item_dipilih.split(', ').filter(function (i) { return x.item.indexOf(i) < 0; });
      if (!sisa.length) hapus_('Log_Materi_Harian', r);
      else { r.item_dipilih = sisa.join(', '); simpan_('Log_Materi_Harian', r); }
    });
    sama = satu_('Log_Materi_Harian', { id_siswa: k.siswa.siswa_id, tanggal: k.tanggal, kode_item: x.b.kode_item, status_penguasaan: status });
    var item = sama ? sama.item_dipilih.split(', ') : [];
    x.item.forEach(function (i) { if (item.indexOf(i) < 0) item.push(i); });
    simpan_('Log_Materi_Harian', Object.assign(sama || { id_log: idBaru_('LG') }, {
      tanggal: k.tanggal, id_siswa: k.siswa.siswa_id, nama_siswa: k.siswa.nama_anak, kelas: k.siswa.kelas_aktif,
      bidang: x.b.bidang, kategori: x.b.kategori, kode_item: x.b.kode_item, item_dipilih: item.join(', '),
      halaman_iqra: x.b.kategori === 'Iqra' ? x.halaman || (sama ? sama.halaman_iqra : '') : '',
      status_penguasaan: status, catatan_guru: bebas_(d.catatan_guru) || (sama ? sama.catatan_guru : ''),
      nama_guru: user.nama_lengkap, timestamp: new Date().toISOString(), ta_id: k.ta_id
    }));
  });
  return true;
}

function apiHapusLog_(d, user) {
  var r = satu_('Log_Materi_Harian', { id_log: String(d.id_log) });
  if (!r) throw galat_('Catatan tidak ditemukan.');
  konteksHarian_({ siswa_id: r.id_siswa, tanggal: r.tanggal }, user);
  hapus_('Log_Materi_Harian', r);
  return true;
}

function apiSaveCatatan_(d, user) {
  var k = konteksHarian_(d, user);
  var q = { siswa_id: k.siswa.siswa_id, tanggal: k.tanggal };
  var r = satu_('Catatan_Harian', q) || Object.assign({ catatan_id: idBaru_('C') }, q);
  simpan_('Catatan_Harian', Object.assign(r, { ta_id: k.ta_id, isi: bebas_(d.isi), guru_nama: user.nama_lengkap, updated_at: new Date().toISOString() }));
  return true;
}

function apiSaveTarget_(d, user) {
  var s = siswaBoleh_(user, d.siswa_id);
  if (tingkat_(s.kelas_aktif) !== 'B') throw galat_('Target individual hanya untuk Kelas B.');
  s.target_literasi_kelas_b = pilihan_(d.track, TRACK, 'Track');
  s.target_kustom = d.track === 'KUSTOM' ? wajib_(d.target_kustom, 'Target kustom', 500) : '';
  simpan_('Siswa', s);
  return true;
}

function apiSaveBank_(d) {
  var kategori = {
    Literasi: ['Huruf','Suku Kata','Kata','Kalimat','Paragraf'],
    Hijaiyah_Iqra: ['Hijaiyah','Iqra'],
    Ibadah: ['Surat Pendek','Doa Harian','Hadits Pendek']
  };
  var r = d.kode_item ? satu_('Bank_Materi_Harian', { kode_item: String(d.kode_item) }) : null;
  r = r || { kode_item: idBaru_('CST-') };
  var bidang = pilihan_(d.bidang, Object.keys(kategori), 'Bidang');
  var kat = pilihan_(d.kategori, kategori[bidang], 'Kategori untuk bidang ini');
  var isi = wajib_(d.isi_item, 'Isi materi', 1000).split('|').map(function (x) { return x.trim().replace(/,/g, kat === 'Kalimat' || kat === 'Paragraf' ? '،' : ''); }).filter(String);
  simpan_('Bank_Materi_Harian', Object.assign(r, {
    bidang: bidang, kategori: kat, level_track: wajib_(d.level_track, 'Level', 60),
    label_kelompok: wajib_(d.label_kelompok, 'Nama kelompok'), isi_item: isi.join('|'),
    pertanyaan_cek: kat === 'Paragraf' ? bebas_(d.pertanyaan_cek) : '',
    aktif: pilihan_(d.aktif || 'TRUE', ['TRUE','FALSE'], 'Status')
  }));
  return true;
}

function siswaKelas_(user, kelas) {
  return baca_('Siswa').filter(function (s) {
    return s.status_siswa === 'Aktif' && bolehAkses_(user, s) && (!kelas || s.kelas_aktif === kelas);
  }).sort(function (a, b) { return a.nama_anak.localeCompare(b.nama_anak); });
}

function apiGetHadir_(d, user) {
  var t = /^\d{4}-\d{2}-\d{2}$/.test(d.tanggal || '') ? d.tanggal : hariIni_();
  var ada = {};
  cari_('DaftarHadir', { tanggal: t }).forEach(function (r) { ada[r.siswa_id] = r.status; });
  return {
    tanggal: t, hari_sekolah: hariSekolah_(t),
    baris: siswaKelas_(user, d.kelas).map(function (s) {
      return { siswa_id: s.siswa_id, nis: s.nis, nama_anak: s.nama_anak, kelas: s.kelas_aktif, status: ada[s.siswa_id] || '' };
    })
  };
}

// Satu baris per anak per tanggal: pengisian ulang menimpa baris yang sama.
function apiSaveHadir_(d, user) {
  var t = tanggalIsian_(d.tanggal);
  if (!hariSekolah_(t)) throw galat_('Daftar hadir hanya untuk Senin sampai Jumat.');
  var ta = taAktif_(t);
  var siap = (d.baris || []).map(function (b) {
    var s = siswaBoleh_(user, b.siswa_id);
    return { s: s, status: pilihan_(b.status, STATUS_HADIR, 'Status hadir') };
  });
  siap.forEach(function (x) {
    var r = satu_('DaftarHadir', { siswa_id: x.s.siswa_id, tanggal: t }) || { absen_id: idBaru_('H') };
    simpan_('DaftarHadir', Object.assign(r, {
      tanggal: t, periode_bulan: t.slice(0, 7), semester: semester_(t), ta_id: ta, siswa_id: x.s.siswa_id,
      nama_anak: x.s.nama_anak, kelas: x.s.kelas_aktif, status: x.status, diinput_oleh: user.nama_lengkap, updated_at: new Date().toISOString()
    }));
  });
  return siap.length;
}

function hitungHadir_(list) {
  var n = { H: 0, S: 0, I: 0, A: 0 };
  list.forEach(function (r) { n[r.status.charAt(0)]++; });
  n.total = list.length;
  n.persen = list.length ? Math.round(n.H * 1000 / list.length) / 10 : 0;
  return n;
}

function apiRekapHadir_(d, user) {
  var semester = d.mode === 'semester';
  var q = semester
    ? { semester: pilihan_(d.semester, ['Semester 1','Semester 2'], 'Semester'), ta_id: String(d.ta_id) }
    : { periode_bulan: String(d.periode || periodeKini_()) };
  var semua = cari_('DaftarHadir', q);
  var riwayat = baca_('RiwayatKelas');
  var siswa = baca_('Siswa');
  var kelasBoleh = user.role === 'GURU' ? kelasGuru_(user) : null;
  var aktifTa = pengaturan_().tahun_ajaran_aktif;
  var baris = siswa.map(function (s) {
    var milik = semua.filter(function (r) { return r.siswa_id === s.siswa_id; });
    // Kelas mengikuti riwayat tahun ajaran, sehingga arsip tetap benar setelah naik kelas atau ganti nama kelas.
    var ta = semester ? q.ta_id : milik.length ? milik[milik.length - 1].ta_id : aktifTa;
    var rw = riwayat.filter(function (r) { return r.siswa_id === s.siswa_id && r.ta_id === ta; })[0];
    var kelas = rw ? rw.kelas : s.kelas_aktif;
    var aktifKini = s.status_siswa === 'Aktif' && (!semester || riwayat.some(function (r) { return r.siswa_id === s.siswa_id && r.ta_id === q.ta_id; }));
    if ((kelasBoleh && kelasBoleh.indexOf(kelas) < 0) || (d.kelas && kelas !== d.kelas) || (!milik.length && !aktifKini)) return null;
    return Object.assign({ nis: s.nis, nama_anak: s.nama_anak, kelas: kelas }, hitungHadir_(milik));
  }).filter(Boolean).sort(function (a, b) { return a.kelas.localeCompare(b.kelas) || a.nama_anak.localeCompare(b.nama_anak); });
  return { baris: baris };
}

function apiGetKaih_(d, user) {
  var s = siswaBoleh_(user, d.siswa_id);
  var periode = /^\d{4}-\d{2}$/.test(d.periode || '') ? d.periode : periodeKini_();
  var q = { siswa_id: s.siswa_id, periode_bulan: periode };
  var foto = cari_('KAIH_Foto', q).map(bersih_);
  return {
    periode: periode, hari_ini: hariIni_(), aktif: s.status_siswa === 'Aktif',
    hari: cari_('KAIH_Harian', q).map(bersih_),
    foto: foto.filter(function (f) { return f.aspek !== 'catatan'; }),
    catatan: (foto.filter(function (f) { return f.aspek === 'catatan'; })[0] || {}).catatan || ''
  };
}

// Orang tua mengisi tanggal mana pun pada bulan berjalan, termasuk akhir pekan.
function konteksKaih_(d, user) {
  var s = siswaBoleh_(user, d.siswa_id);
  if (s.status_siswa !== 'Aktif') throw galat_('Data arsip hanya bisa dibaca.');
  return { siswa: s, ta_id: pengaturan_().tahun_ajaran_aktif, periode: periodeKini_() };
}

function apiSaveKaihHari_(d, user) {
  var k = konteksKaih_(d, user);
  var t = tanggalIsian_(d.tanggal);
  if (t.slice(0, 7) !== k.periode) throw galat_('Ceklis hanya bisa diisi untuk bulan berjalan.');
  var q = { siswa_id: k.siswa.siswa_id, tanggal: t };
  var r = satu_('KAIH_Harian', q) || Object.assign({ kaih_id: idBaru_('K') }, q);
  ASPEK_KAIH.forEach(function (a) { r[a] = (d.aspek || []).indexOf(a) >= 0 ? 'YA' : ''; });
  simpan_('KAIH_Harian', Object.assign(r, { ta_id: k.ta_id, periode_bulan: k.periode, updated_at: new Date().toISOString() }));
  return true;
}

function apiSaveKaihFoto_(d, user) {
  var k = konteksKaih_(d, user);
  var aspek = pilihan_(d.aspek, ASPEK_KAIH, 'Aspek');
  var q = { siswa_id: k.siswa.siswa_id, periode_bulan: k.periode, aspek: aspek };
  var r = satu_('KAIH_Foto', q) || Object.assign({ foto_id: idBaru_('F') }, q);
  var lama = r.foto_drive_id;
  r.foto_drive_id = simpanFoto_(d.foto_base64, k.siswa.siswa_id + '_' + k.periode + '_' + aspek, 'folder_drive_id', NAMA_FOLDER_FOTO);
  simpan_('KAIH_Foto', Object.assign(r, { ta_id: k.ta_id, foto_url: urlFoto_(r.foto_drive_id), updated_at: new Date().toISOString() }));
  // File lama dibuang setelah baris baru tersimpan agar foto tidak hilang bila penyimpanan gagal.
  buangFile_(lama);
  return true;
}

function apiSaveKaihCatatan_(d, user) {
  var k = konteksKaih_(d, user);
  var q = { siswa_id: k.siswa.siswa_id, periode_bulan: k.periode, aspek: 'catatan' };
  var r = satu_('KAIH_Foto', q) || Object.assign({ foto_id: idBaru_('F') }, q);
  simpan_('KAIH_Foto', Object.assign(r, { ta_id: k.ta_id, catatan: bebas_(d.catatan), updated_at: new Date().toISOString() }));
  return true;
}

/** Rapor bulanan berbintang dan rapor semester. */

Object.assign(RUTE, {
  getRaporBulanan: ['ADMIN,GURU,ORTU', getRaporBulanan_],
  getRaporSatuKelas: ['ADMIN,GURU', getRaporSatuKelas_],
  getRaporSemester: ['ADMIN,GURU,ORTU', getRaporSemester_]
});

function periodeRapor_(d) {
  var b = Number(d.bulan), t = Number(d.tahun);
  if (!(b >= 1 && b <= 12 && t >= 2000 && t <= 2100)) throw galat_('Bulan atau tahun tidak valid.');
  return t + '-' + ('0' + b).slice(-2);
}

function bulat_(n) {
  return Math.round(n * 100) / 100;
}

function unik_(list) {
  return list.filter(function (x, i) { return list.indexOf(x) === i; });
}

function kelompokKategori_(logs, urutan) {
  return urutan.map(function (kat) {
    var l = logs.filter(function (x) { return x.kategori === kat; });
    if (!l.length) return null;
    var item = [];
    l.forEach(function (x) { item = item.concat(x.item_dipilih.split(', ')); });
    return { kategori: kat, item: unik_(item), rata: bulat_(rataRata_(l)) };
  }).filter(Boolean);
}

function raporSiswa_(s, periode) {
  var logs = cari_('Log_Materi_Harian', { id_siswa: s.siswa_id })
    .filter(function (x) { return x.tanggal.slice(0, 7) === periode; })
    .sort(function (a, b) { return a.tanggal.localeCompare(b.tanggal) || a.timestamp.localeCompare(b.timestamp); });
  var literasi = logs.filter(function (x) { return x.bidang === 'Literasi'; });
  var iqra = logs.filter(function (x) { return x.bidang === 'Hijaiyah_Iqra'; });
  var ibadah = logs.filter(function (x) { return x.bidang === 'Ibadah'; });
  // Skor keseluruhan mengikuti dua bidang pada spesifikasi: Literasi dan Hijaiyah/Iqra.
  var inti = literasi.concat(iqra);
  var halaman = iqra.map(function (x) { return Number((/\d+/.exec(x.halaman_iqra) || [])[0]); }).filter(Boolean);
  var bank = {};
  baca_('Bank_Materi_Harian').forEach(function (b) { bank[b.kode_item] = b.level_track; });
  var jilid = iqra.filter(function (x) { return x.kategori === 'Iqra'; }).pop();
  var catatan = cari_('Catatan_Harian', { siswa_id: s.siswa_id })
    .filter(function (x) { return x.tanggal.slice(0, 7) === periode && x.isi; })
    .sort(function (a, b) { return a.tanggal.localeCompare(b.tanggal); }).pop();
  var catatanLog = logs.filter(function (x) { return x.catatan_guru; }).pop();

  // Item yang status terakhirnya belum lancar menjadi saran latihan di rumah.
  var terakhir = {};
  logs.forEach(function (x) {
    x.item_dipilih.split(', ').forEach(function (i) { terakhir[x.kode_item + '|' + i] = { item: i, kategori: x.kategori, status: x.status_penguasaan }; });
  });
  var latihan = Object.keys(terakhir).map(function (k) { return terakhir[k]; })
    .filter(function (x) { return x.status === 'Perlu Latihan' || x.status === 'Mulai Mengenal'; }).slice(0, 8);

  var minggu = [1, 2, 3, 4, 5].map(function (m) {
    var l = inti.filter(function (x) { return Math.ceil(Number(x.tanggal.slice(8)) / 7) === m; });
    return l.length ? { minggu: m, rata: bulat_(rataRata_(l)) } : null;
  }).filter(Boolean);

  var riwayat = baca_('RiwayatKelas').filter(function (r) { return r.siswa_id === s.siswa_id; });
  var tahun = baca_('TahunAjaran').filter(function (t) { return periode >= t.tanggal_mulai.slice(0, 7) && periode <= t.tanggal_selesai.slice(0, 7); })[0];
  var r = tahun && riwayat.filter(function (x) { return x.ta_id === tahun.ta_id; })[0];
  return {
    siswa: siswaKirim_(s), periode: periode,
    kelas: r ? r.kelas : s.kelas_aktif,
    tingkat: r && r.tingkat ? r.tingkat : tingkat_(r ? r.kelas : s.kelas_aktif),
    nama_ta: tahun ? tahun.nama_ta : '',
    wali: wali_(r ? r.wali_kelas_id : ''),
    ttd: ttdRapor_(r ? r.wali_kelas_id : ''),
    total_sesi: unik_(logs.map(function (x) { return x.tanggal; })).length,
    jilid: jilid ? bank[jilid.kode_item] || '' : '',
    halaman: halaman.length ? { awal: halaman[0], akhir: halaman[halaman.length - 1] } : null,
    literasi: { kategori: kelompokKategori_(literasi, ['Huruf','Suku Kata','Kata','Kalimat','Paragraf']), rata: bulat_(rataRata_(literasi)) },
    iqra: { kategori: kelompokKategori_(iqra, ['Hijaiyah','Iqra']), rata: bulat_(rataRata_(iqra)) },
    ibadah: { kategori: kelompokKategori_(ibadah, ['Surat Pendek','Doa Harian','Hadits Pendek']), rata: bulat_(rataRata_(ibadah)) },
    rata: bulat_(rataRata_(inti)), minggu: minggu, latihan: latihan,
    catatan: catatan ? catatan.isi : catatanLog ? catatanLog.catatan_guru : '',
    hadir: hitungHadir_(cari_('DaftarHadir', { siswa_id: s.siswa_id, periode_bulan: periode }))
  };
}

function wali_(id) {
  return id ? (satu_('Users', { user_id: id }) || {}).nama_lengkap || '' : '';
}

function getRaporBulanan_(d, user) {
  return raporSiswa_(siswaBoleh_(user, d.id_siswa), periodeRapor_(d));
}

function getRaporSatuKelas_(d, user) {
  pilihan_(d.kelas, daftarKelas_().map(function (k) { return k.nama_kelas; }), 'Kelas');
  var periode = periodeRapor_(d);
  return siswaKelas_(user, d.kelas).map(function (s) { return raporSiswa_(s, periode); });
}

function getRaporSemester_(d, user) {
  var s = siswaBoleh_(user, d.id_siswa);
  var q = { siswa_id: s.siswa_id, ta_id: String(d.ta_id), semester: pilihan_(d.semester, ['Semester 1','Semester 2'], 'Semester') };
  var r = satu_('RiwayatKelas', { siswa_id: s.siswa_id, ta_id: q.ta_id });
  var t = satu_('TahunAjaran', { ta_id: q.ta_id });
  if (!r || !t) throw galat_('Anak ini tidak terdaftar pada tahun ajaran tersebut.');
  return {
    siswa: siswaKirim_(s), kelas: r.kelas, nama_ta: t.nama_ta, semester: q.semester, wali: wali_(r.wali_kelas_id), ttd: ttdRapor_(r.wali_kelas_id),
    presensi: hitungHadir_(cari_('DaftarHadir', q)),
    ceklis: cari_('Asesmen_Ceklis', q).map(bersih_)
  };
}

/** Catatan anekdot, hasil karya, dan ceklis ATP. */

var KUOTA_KARYA = 3;
var ELEMEN = ['NABP','JD','LMSTRS'];

Object.assign(RUTE, {
  getAsesmen: ['ADMIN,GURU,ORTU', apiGetAsesmen_],
  saveAnekdot: ['GURU', apiSaveAnekdot_],
  saveKarya: ['GURU', apiSaveKarya_],
  saveCeklis: ['GURU', apiSaveCeklis_],
  hapusAsesmen: ['GURU', apiHapusAsesmen_]
});

var JENIS_ASESMEN = {
  anekdot: ['Asesmen_Anekdot', 'anekdot_id'],
  karya: ['Asesmen_HasilKarya', 'karya_id'],
  ceklis: ['Asesmen_Ceklis', 'ceklis_id']
};

function apiGetAsesmen_(d, user) {
  var s = siswaBoleh_(user, d.siswa_id);
  var milik = function (nama) {
    return cari_(nama, { siswa_id: s.siswa_id }).map(bersih_).sort(function (a, b) { return b.tanggal.localeCompare(a.tanggal); });
  };
  // Orang tua hanya menerima galeri karya.
  if (user.role === 'ORTU') return { karya: milik('Asesmen_HasilKarya'), anekdot: [], ceklis: [], atp: [] };
  var kelompok = tingkat_(s.kelas_aktif);
  return {
    karya: milik('Asesmen_HasilKarya'), anekdot: milik('Asesmen_Anekdot'), ceklis: milik('Asesmen_Ceklis'),
    atp: baca_('Master_ATP').filter(function (a) { return a.kelompok === kelompok && a.aktif.toUpperCase() === 'TRUE'; }).map(bersih_)
  };
}

function barisAsesmen_(jenis, d, user) {
  var s = siswaBoleh_(user, d.siswa_id);
  if (s.status_siswa !== 'Aktif') throw galat_('Data arsip hanya bisa dibaca.');
  var t = tanggalIsian_(d.tanggal);
  var def = JENIS_ASESMEN[jenis];
  var lama = null;
  if (d.id) {
    var q = { siswa_id: s.siswa_id };
    q[def[1]] = String(d.id);
    lama = satu_(def[0], q);
    if (!lama) throw galat_('Data tidak ditemukan.');
  }
  var r = lama || {};
  if (!lama) r[def[1]] = idBaru_(jenis.charAt(0).toUpperCase());
  return Object.assign(r, {
    tanggal: t, periode_bulan: t.slice(0, 7), semester: semester_(t), ta_id: taAktif_(t), siswa_id: s.siswa_id,
    nama_anak: s.nama_anak, kelas: s.kelas_aktif, guru_nama: user.nama_lengkap, updated_at: new Date().toISOString()
  });
}

function apiSaveAnekdot_(d, user) {
  var r = barisAsesmen_('anekdot', d, user);
  r.deskripsi_kejadian = wajib_(d.deskripsi_kejadian, 'Deskripsi kejadian', 2000);
  ['analisis_nabp','analisis_jd','analisis_lmstrs','umpan_balik'].forEach(function (k) { r[k] = bebas_(d[k]); });
  simpan_('Asesmen_Anekdot', r);
  return true;
}

function apiSaveKarya_(d, user) {
  var r = barisAsesmen_('karya', d, user);
  var lain = cari_('Asesmen_HasilKarya', { siswa_id: r.siswa_id, periode_bulan: r.periode_bulan })
    .filter(function (x) { return x.karya_id !== r.karya_id; });
  if (lain.length >= KUOTA_KARYA) throw galat_('Batas ' + KUOTA_KARYA + ' hasil karya bulan ini sudah penuh. Ganti atau hapus salah satu.');
  r.deskripsi_karya = wajib_(d.deskripsi_karya, 'Deskripsi karya', 2000);
  ['analisis_nabp','analisis_jd','analisis_lmstrs'].forEach(function (k) { r[k] = bebas_(d[k]); });
  var lama = '';
  if (d.foto_base64) {
    lama = r.foto_drive_id;
    r.foto_drive_id = simpanFoto_(d.foto_base64, r.siswa_id + '_' + r.tanggal, 'folder_karya_id', NAMA_FOLDER_KARYA);
    r.foto_url = urlFoto_(r.foto_drive_id);
  } else if (d.url_drive) {
    var m = /^https:\/\/drive\.google\.com\/(?:file\/d\/|thumbnail\?id=|open\?id=|uc\?id=)([\w-]+)/.exec(String(d.url_drive).trim());
    if (!m) throw galat_('Tautan harus berupa file Google Drive.');
    lama = r.foto_drive_id;
    // File tempelan milik guru tidak dicatat sebagai ID, jadi tidak ikut terhapus.
    r.foto_drive_id = '';
    r.foto_url = urlFoto_(m[1]);
  }
  if (!r.foto_url) throw galat_('Pilih foto karya atau tempel tautan Drive.');
  simpan_('Asesmen_HasilKarya', r);
  buangFile_(lama);
  return true;
}

function apiSaveCeklis_(d, user) {
  var r = barisAsesmen_('ceklis', d, user);
  var atp = satu_('Master_ATP', { atp_uid: String(d.atp_uid) });
  if (!atp || atp.kelompok !== tingkat_(r.kelas)) throw galat_('Tujuan pembelajaran tidak sesuai kelompok anak.');
  r.semester = pilihan_(d.semester, ['Semester 1','Semester 2'], 'Semester');
  if (atp.semester_target !== 'Semester 1 & 2' && atp.semester_target !== r.semester) throw galat_('Indikator ini bukan untuk ' + r.semester + '.');
  Object.assign(r, {
    elemen: atp.elemen, kode_atp: atp.kode_atp, tujuan_pembelajaran: atp.tujuan_pembelajaran,
    konteks: wajib_(d.konteks, 'Konteks', 200),
    status_muncul: pilihan_(d.status_muncul, ['Belum Muncul','Sudah Muncul'], 'Status'),
    kejadian_teramati: wajib_(d.kejadian_teramati, 'Kejadian yang teramati', 2000)
  });
  simpan_('Asesmen_Ceklis', r);
  return true;
}

function apiHapusAsesmen_(d, user) {
  var def = JENIS_ASESMEN[pilihan_(d.jenis, Object.keys(JENIS_ASESMEN), 'Jenis')];
  var q = {};
  q[def[1]] = String(d.id);
  var r = satu_(def[0], q);
  if (!r) throw galat_('Data tidak ditemukan.');
  siswaBoleh_(user, r.siswa_id);
  hapus_(def[0], r);
  if (d.jenis === 'karya') buangFile_(r.foto_drive_id);
  return true;
}

/** Akun, siswa, kelas custom, kenaikan kelas, dan ringkasan untuk beranda. */

Object.assign(RUTE, {
  aktivasiAdmin: [null, apiAktivasiAdmin_],
  saveUser: ['ADMIN', apiSaveUser_],
  hapusUser: ['ADMIN', apiHapusUser_],
  saveAkunOrtuMassal: ['ADMIN', apiSaveAkunOrtuMassal_],
  saveSiswa: ['ADMIN', apiSaveSiswa_],
  saveImporSiswa: ['ADMIN', apiSaveImporSiswa_],
  hapusSiswa: ['ADMIN', apiHapusSiswa_],
  saveKelas: ['ADMIN', apiSaveKelas_],
  hapusKelas: ['ADMIN', apiHapusKelas_],
  pindahKelas: ['ADMIN', apiPindahKelas_],
  getKenaikan: ['ADMIN,GURU', apiGetKenaikan_],
  saveKeputusan: ['ADMIN,GURU', apiSaveKeputusan_],
  naikKelas: ['ADMIN', apiNaikKelas_],
  getBeranda: ['ADMIN,GURU,ORTU', apiGetBeranda_],
  getTaman: ['GURU', apiGetTaman_]
});

var SHEET_SISWA = [
  ['RiwayatKelas', 'siswa_id'], ['Antropometri', 'siswa_id'], ['UlasanOrtu', 'siswa_id'], ['Log_Materi_Harian', 'id_siswa'],
  ['Catatan_Harian', 'siswa_id'], ['KAIH_Harian', 'siswa_id'], ['KAIH_Foto', 'siswa_id'], ['DaftarHadir', 'siswa_id'],
  ['Asesmen_Anekdot', 'siswa_id'], ['Asesmen_HasilKarya', 'siswa_id'], ['Asesmen_Ceklis', 'siswa_id']
];

function daftarKelas_() {
  return baca_('Kelas').filter(function (k) { return k.status_aktif !== 'TIDAK'; })
    .sort(function (a, b) { return Number(a.urutan) - Number(b.urutan) || a.nama_kelas.localeCompare(b.nama_kelas); });
}

function kelasBernama_(nama) {
  return daftarKelas_().filter(function (k) { return k.nama_kelas === nama; })[0] || null;
}

// Tingkat A atau B menentukan track literasi, kelompok ATP, dan pilihan kenaikan.
function tingkat_(nama) {
  var k = kelasBernama_(nama);
  if (k) return k.tingkat;
  return nama === 'Lulus' || /\bB\b/.test(nama) ? 'B' : 'A';
}

function kelasGuru_(user) {
  return daftarKelas_().filter(function (k) { return k.wali_kelas_id === user.user_id; })
    .map(function (k) { return k.nama_kelas; });
}

function siswaKirim_(s) {
  return Object.assign(bersih_(s), { tingkat: tingkat_(s.kelas_aktif) });
}

function setRiwayat_(siswaId, taId, kelas) {
  var r = satu_('RiwayatKelas', { siswa_id: siswaId, ta_id: taId })
    || { riwayat_id: idBaru_('R'), siswa_id: siswaId, ta_id: taId, status_akhir: 'Berjalan' };
  var k = kelasBernama_(kelas);
  // Keputusan lama tidak berlaku lagi bila anak pindah kelas.
  if (r.kelas !== kelas) { r.keputusan = ''; r.kelas_tujuan = ''; r.keputusan_oleh = ''; }
  r.kelas = kelas;
  r.tingkat = k.tingkat;
  r.wali_kelas_id = k.wali_kelas_id;
  simpan_('RiwayatKelas', r);
}

function akunBaru_(d, role) {
  var username = wajib_(d.username, 'Username', 50).toLowerCase();
  if (!/^[a-z0-9._-]{3,}$/.test(username)) throw galat_('Username minimal 3 karakter: huruf, angka, titik, atau garis.');
  if (satu_('Users', { username: username })) throw galat_('Username sudah dipakai.');
  if (String(d.password || '').length < 8) throw galat_('Password minimal 8 karakter.');
  var u = {
    user_id: idBaru_('U'), username: username, role: role,
    nama_lengkap: wajib_(d.nama_lengkap, 'Nama lengkap'), no_hp: bebas_(d.no_hp), status_aktif: 'YA'
  };
  setSandi_(u, String(d.password));
  return u;
}

function apiAktivasiAdmin_(d) {
  var cache = CacheService.getScriptCache();
  var gagal = Number(cache.get('gagal_aktivasi') || 0);
  if (gagal >= 5) throw galat_('Terlalu banyak percobaan. Coba lagi 10 menit lagi.');
  var kode = pengaturan_().kode_aktivasi;
  if (!kode || String(d.kode || '').trim().toUpperCase() !== kode) {
    cache.put('gagal_aktivasi', String(gagal + 1), 600);
    throw galat_('Kode aktivasi salah. Lihat tab PengaturanSekolah di Google Sheets.');
  }
  var u = simpan_('Users', akunBaru_(d, 'ADMIN'));
  setPengaturan_('kode_aktivasi', '');
  return { token: buatSesi_(u), user: profil_(u) };
}

function apiSaveUser_(d, admin) {
  var u = d.user_id ? satu_('Users', { user_id: d.user_id }) : null;
  var role = pilihan_(d.role, ['ADMIN', 'GURU', 'ORTU'], 'Peran');
  if (!u) {
    simpan_('Users', akunBaru_(d, role));
    return true;
  }
  var username = wajib_(d.username, 'Username', 50).toLowerCase();
  var sama = satu_('Users', { username: username });
  if (sama && sama.user_id !== u.user_id) throw galat_('Username sudah dipakai.');
  if (d.password) {
    if (String(d.password).length < 8) throw galat_('Password minimal 8 karakter.');
    setSandi_(u, String(d.password));
  }
  var aktif = pilihan_(d.status_aktif, ['YA', 'TIDAK'], 'Status');
  if (u.user_id === admin.user_id && (role !== 'ADMIN' || aktif !== 'YA')) throw galat_('Anda tidak bisa menonaktifkan akun sendiri.');
  var lamaRole = u.role;
  simpan_('Users', Object.assign(u, {
    username: username, role: role, status_aktif: aktif,
    nama_lengkap: wajib_(d.nama_lengkap, 'Nama lengkap'), no_hp: bebas_(d.no_hp)
  }));
  if (lamaRole !== role) lepasTautan_(u.user_id, lamaRole);
  return true;
}

// Tanpa huruf yang mudah tertukar (l, o) dan tanpa angka 0 atau 1.
function passwordAcak_() {
  var huruf = 'abcdefghijkmnpqrstuvwxyz23456789';
  var heks = Utilities.getUuid().replace(/-/g, '').slice(-12);
  var hasil = '';
  for (var i = 0; i < 8; i++) hasil += huruf.charAt(parseInt(heks.charAt(i) + heks.charAt(i + 4), 16) % huruf.length);
  return hasil;
}

function usernameOrtu_(s) {
  var dasar = 'ortu.' + (s.nama_anak.toLowerCase().split(/\s+/)[0].replace(/[^a-z0-9]/g, '') || 'murid');
  var calon = dasar;
  for (var i = 2; satu_('Users', { username: calon }); i++) calon = dasar + i;
  return calon;
}

// Membuat akun yang belum ada dan mengganti password yang sudah ada, sekali jalan.
function apiSaveAkunOrtuMassal_(d) {
  var sama = String(d.password || '');
  if (sama && sama.length < 8) throw galat_('Password minimal 8 karakter.');
  var pilihan = (d.siswa_ids || []).map(function (id) {
    var s = satu_('Siswa', { siswa_id: String(id) });
    if (!s) throw galat_('Ada murid yang tidak ditemukan. Muat ulang halaman.');
    return s;
  });
  if (!pilihan.length) throw galat_('Centang minimal satu murid.');
  var hasil = [], perAkun = {};
  pilihan.forEach(function (s) {
    var u = s.ortu_user_id ? satu_('Users', { user_id: s.ortu_user_id, role: 'ORTU' }) : null;
    // Kakak beradik memakai satu akun, jadi passwordnya cukup diganti sekali.
    if (u && perAkun[u.user_id]) {
      perAkun[u.user_id].anak += ', ' + s.nama_anak;
      return;
    }
    var password = sama || passwordAcak_();
    var baru = !u;
    if (baru) {
      u = akunBaru_({ username: usernameOrtu_(s), password: password, nama_lengkap: 'Orang Tua ' + s.nama_anak }, 'ORTU');
    } else {
      setSandi_(u, password);
    }
    simpan_('Users', u);
    if (baru) {
      s.ortu_user_id = u.user_id;
      simpan_('Siswa', s);
    }
    CacheService.getScriptCache().remove('gagal_' + u.username);
    perAkun[u.user_id] = {
      anak: s.nama_anak, kelas: s.kelas_aktif, username: u.username, password: password,
      keterangan: baru ? 'Akun baru' : u.status_aktif === 'YA' ? 'Password diganti' : 'Password diganti, akun masih nonaktif'
    };
    hasil.push(perAkun[u.user_id]);
  });
  return hasil;
}

// Lepaskan hubungan akun sebagai orang tua atau wali kelas.
function lepasTautan_(userId, role) {
  if (role === 'ORTU') {
    cari_('Siswa', { ortu_user_id: userId }).forEach(function (s) { s.ortu_user_id = ''; simpan_('Siswa', s); });
  }
  if (role === 'GURU') {
    cari_('Kelas', { wali_kelas_id: userId }).forEach(function (k) { k.wali_kelas_id = ''; simpan_('Kelas', k); });
  }
}

function apiHapusUser_(d, admin) {
  var u = satu_('Users', { user_id: String(d.user_id) });
  if (!u) throw galat_('Akun tidak ditemukan.');
  if (u.role === 'ADMIN') throw galat_('Akun Admin tidak bisa dihapus. Nonaktifkan lewat tombol Ubah bila perlu.');
  if (String(d.konfirmasi || '').trim().toLowerCase() !== u.username) throw galat_('Ketik username akun untuk mengonfirmasi.');
  lepasTautan_(u.user_id, u.role);
  hapus_('Users', satu_('Users', { user_id: u.user_id }));
  return true;
}

function apiSaveSiswa_(d) {
  var s = d.siswa_id ? satu_('Siswa', { siswa_id: d.siswa_id }) : null;
  var baru = !s;
  var ta = pengaturan_().tahun_ajaran_aktif;
  if (d.ortu_user_id && !satu_('Users', { user_id: d.ortu_user_id, role: 'ORTU' })) throw galat_('Akun orang tua tidak ditemukan.');
  if (baru) s = { siswa_id: idBaru_('S'), target_literasi_kelas_b: '', target_kustom: '' };
  var kelas = pilihan_(d.kelas_aktif, daftarKelas_().map(function (k) { return k.nama_kelas; }), 'Kelas');
  var nis = wajib_(d.nis, 'NIS', 30);
  var kembar = satu_('Siswa', { nis: nis });
  if (kembar && kembar.siswa_id !== s.siswa_id) throw galat_('NIS sudah dipakai ' + kembar.nama_anak + '.');
  Object.assign(s, {
    nis: nis, nama_anak: wajib_(d.nama_anak, 'Nama anak'),
    jenis_kelamin: pilihan_(d.jenis_kelamin, ['L', 'P'], 'Jenis kelamin'),
    tanggal_lahir: tanggal_(d.tanggal_lahir, 'Tanggal lahir'),
    ortu_user_id: d.ortu_user_id || '', kelas_aktif: kelas,
    status_siswa: 'Aktif'
  });
  // Akun orang tua bisa dibuat sekalian; diperiksa sebelum ada yang disimpan.
  if (d.ortu_username) {
    var ortu = akunBaru_({ username: d.ortu_username, password: d.ortu_password, nama_lengkap: d.ortu_nama, no_hp: d.ortu_hp }, 'ORTU');
    simpan_('Users', ortu);
    s.ortu_user_id = ortu.user_id;
  }
  simpan_('Siswa', s);
  setRiwayat_(s.siswa_id, ta, kelas);
  // Akun otomatis dibuat setelah murid tersimpan; passwordnya hanya dikirim sekali ke Admin.
  if (d.ortu_otomatis === 'YA' && !s.ortu_user_id) return apiSaveAkunOrtuMassal_({ siswa_ids: [s.siswa_id] });
  return true;
}

// Murid dianggap sama bila NIS-nya sama, atau nama dan tanggal lahirnya sama.
function kembaran_(b) {
  var nis = String(b.nis || '').trim(), nama = String(b.nama_anak || '').trim().toLowerCase();
  return baca_('Siswa').filter(function (s) {
    return (nis && s.nis === nis) || (s.nama_anak.trim().toLowerCase() === nama && s.tanggal_lahir === b.tanggal_lahir);
  })[0] || null;
}

function apiSaveImporSiswa_(d) {
  var baris = d.baris || [];
  if (!baris.length || baris.length > 200) throw galat_('Impor 1 sampai 200 murid sekali jalan.');
  var hasil = { baru: 0, diperbarui: 0, dilewati: 0, gagal: [] };
  baris.forEach(function (b) {
    var s = kembaran_(b);
    if (s && (d.duplikat !== 'PERBARUI' || s.status_siswa !== 'Aktif')) { hasil.dilewati++; return; }
    try {
      apiSaveSiswa_({
        siswa_id: s ? s.siswa_id : '', nis: b.nis, nama_anak: b.nama_anak, jenis_kelamin: b.jenis_kelamin,
        tanggal_lahir: b.tanggal_lahir, kelas_aktif: b.kelas_aktif, ortu_user_id: s ? s.ortu_user_id : ''
      });
      hasil[s ? 'diperbarui' : 'baru']++;
    } catch (e) {
      hasil.gagal.push((b.nama_anak || 'Tanpa nama') + ': ' + e.message);
    }
  });
  return hasil;
}

// Menulis ulang sisa baris sekali jalan, jauh lebih cepat daripada menghapus satu per satu.
function buangBaris_(nama, kolom, ids) {
  var sh = sheet_(nama);
  var data = sh.getDataRange().getValues();
  var kepala = data[0];
  var i = kepala.indexOf(kolom);
  var buang = [], sisa = [];
  data.slice(1).forEach(function (r) { (ids[teks_(r[i])] ? buang : sisa).push(r); });
  if (!buang.length) return [];
  if (sh.getMaxRows() <= data.length) sh.insertRowsAfter(sh.getMaxRows(), 1);
  if (sisa.length) sh.getRange(2, 1, sisa.length, kepala.length).setValues(sisa.map(function (r) { return r.map(amankan_); }));
  sh.deleteRows(sisa.length + 2, buang.length);
  delete CACHE_BACA[nama];
  return buang.map(function (r) {
    var o = {};
    kepala.forEach(function (k, j) { o[k] = teks_(r[j]); });
    return o;
  });
}

// RiwayatKelas dihapus paling akhir agar proses yang terputus bisa diulang.
function buangSiswa_(ids) {
  SHEET_SISWA.filter(function (x) { return x[0] !== 'RiwayatKelas'; }).forEach(function (x) {
    buangBaris_(x[0], x[1], ids).forEach(function (r) { buangFile_(r.foto_drive_id); });
  });
  buangBaris_('Siswa', 'siswa_id', ids);
  buangBaris_('RiwayatKelas', 'siswa_id', ids);
}

function apiHapusSiswa_(d) {
  var s = satu_('Siswa', { siswa_id: String(d.siswa_id) });
  if (!s) throw galat_('Siswa tidak ditemukan.');
  if (String(d.konfirmasi || '').trim().toLowerCase() !== s.nama_anak.trim().toLowerCase()) throw galat_('Ketik nama anak persis untuk mengonfirmasi.');
  var ids = {};
  ids[s.siswa_id] = true;
  buangSiswa_(ids);
  // Akun orang tua ikut dihapus hanya bila diminta dan tidak punya anak lain.
  if (d.hapus_ortu === 'YA' && s.ortu_user_id && !satu_('Siswa', { ortu_user_id: s.ortu_user_id })) {
    var u = satu_('Users', { user_id: s.ortu_user_id, role: 'ORTU' });
    if (u) hapus_('Users', u);
  }
  return true;
}

function apiSaveKelas_(d) {
  var semua = daftarKelas_();
  var k = d.kelas_id ? satu_('Kelas', { kelas_id: String(d.kelas_id) }) : null;
  var nama = wajib_(d.nama_kelas, 'Nama kelas', 30).replace(/\s+/g, ' ');
  if (/[,|*]/.test(nama) || nama.toLowerCase() === 'lulus') throw galat_('Nama kelas tidak boleh memakai tanda , | * atau kata Lulus.');
  if (semua.some(function (x) { return x.nama_kelas.toLowerCase() === nama.toLowerCase() && (!k || x.kelas_id !== k.kelas_id); })) {
    throw galat_('Nama kelas sudah ada.');
  }
  var tingkat = pilihan_(d.tingkat, ['A', 'B'], 'Tingkat');
  var wali = String(d.wali_kelas_id || '');
  if (wali && !satu_('Users', { user_id: wali, role: 'GURU' })) throw galat_('Wali kelas harus akun Guru.');
  var lama = k ? k.nama_kelas : '';
  if (k && k.tingkat !== tingkat && satu_('Siswa', { kelas_aktif: lama, status_siswa: 'Aktif' })) {
    throw galat_('Pindahkan dulu murid di kelas ini sebelum mengubah tingkatnya.');
  }
  k = k || { kelas_id: idBaru_('KLS-'), status_aktif: 'YA', urutan: semua.reduce(function (n, x) { return Math.max(n, Number(x.urutan)); }, 0) + 1 };
  simpan_('Kelas', Object.assign(k, { nama_kelas: nama, tingkat: tingkat, wali_kelas_id: wali }));
  if (!lama) return true;
  var ta = pengaturan_().tahun_ajaran_aktif;
  if (lama !== nama) cari_('Siswa', { kelas_aktif: lama }).forEach(function (s) { s.kelas_aktif = nama; simpan_('Siswa', s); });
  // Riwayat tahun ajaran lampau dibiarkan memakai nama saat itu.
  cari_('RiwayatKelas', { ta_id: ta }).forEach(function (r) {
    if (r.kelas !== lama && r.kelas_tujuan !== lama) return;
    if (r.kelas === lama) { r.kelas = nama; r.tingkat = tingkat; r.wali_kelas_id = wali; }
    if (r.kelas_tujuan === lama) r.kelas_tujuan = nama;
    simpan_('RiwayatKelas', r);
  });
  return true;
}

function apiHapusKelas_(d) {
  var k = satu_('Kelas', { kelas_id: String(d.kelas_id) });
  if (!k) throw galat_('Kelas tidak ditemukan.');
  if (satu_('Siswa', { kelas_aktif: k.nama_kelas, status_siswa: 'Aktif' })) throw galat_('Kelas masih berisi murid. Pindahkan dulu.');
  if (daftarKelas_().length < 2) throw galat_('Minimal harus ada satu kelas.');
  cari_('RiwayatKelas', { ta_id: pengaturan_().tahun_ajaran_aktif, kelas_tujuan: k.nama_kelas }).forEach(function (r) {
    r.keputusan = ''; r.kelas_tujuan = ''; r.keputusan_oleh = '';
    simpan_('RiwayatKelas', r);
  });
  hapus_('Kelas', satu_('Kelas', { kelas_id: k.kelas_id }));
  return true;
}

function apiPindahKelas_(d) {
  var tujuan = kelasBernama_(String(d.kelas));
  if (!tujuan) throw galat_('Kelas tujuan tidak ditemukan.');
  var siap = (d.siswa_ids || []).map(function (id) {
    var s = satu_('Siswa', { siswa_id: String(id), status_siswa: 'Aktif' });
    if (!s) throw galat_('Ada murid yang tidak aktif atau tidak ditemukan.');
    return s;
  }).filter(function (s) { return s.kelas_aktif !== tujuan.nama_kelas; });
  var ta = pengaturan_().tahun_ajaran_aktif;
  siap.forEach(function (s) {
    if (tingkat_(s.kelas_aktif) !== tujuan.tingkat) {
      s.target_literasi_kelas_b = tujuan.tingkat === 'B' ? 'TRACK_1' : '';
      s.target_kustom = '';
    }
    s.kelas_aktif = tujuan.nama_kelas;
    simpan_('Siswa', s);
    setRiwayat_(s.siswa_id, ta, tujuan.nama_kelas);
  });
  return siap.length;
}

function pilihanKeputusan_(tingkat) {
  return tingkat === 'A' ? ['NAIK', 'TINGGAL'] : ['LULUS', 'TINGGAL'];
}

function kelasTujuan_(keputusan) {
  var tingkat = keputusan.tingkat;
  var target = keputusan.nilai === 'NAIK' ? 'B' : tingkat;
  return daftarKelas_().filter(function (k) { return k.tingkat === target; }).map(function (k) { return k.nama_kelas; });
}

// Murid aktif yang terdaftar pada tahun ajaran berjalan beserta riwayatnya.
function pesertaKenaikan_(taId) {
  var riwayat = cari_('RiwayatKelas', { ta_id: taId });
  return cari_('Siswa', { status_siswa: 'Aktif' }).map(function (s) {
    var r = riwayat.filter(function (x) { return x.siswa_id === s.siswa_id; })[0];
    if (!r) return null;
    r.tingkat = r.tingkat || tingkat_(r.kelas);
    return { s: s, r: r };
  }).filter(Boolean);
}

function keputusanSah_(r) {
  if (pilihanKeputusan_(r.tingkat).indexOf(r.keputusan) < 0) return false;
  return r.keputusan === 'LULUS' || kelasTujuan_({ tingkat: r.tingkat, nilai: r.keputusan }).indexOf(r.kelas_tujuan) >= 0;
}

function apiGetKenaikan_(d, user) {
  var p = pengaturan_();
  var ta = satu_('TahunAjaran', { ta_id: p.tahun_ajaran_aktif });
  var semua = pesertaKenaikan_(p.tahun_ajaran_aktif);
  return {
    ta_id: p.tahun_ajaran_aktif, nama_ta: ta ? ta.nama_ta : '', tanggal_selesai: ta ? ta.tanggal_selesai : '',
    total: semua.length,
    siap: semua.filter(function (x) { return keputusanSah_(x.r); }).length,
    kelas: daftarKelas_().map(bersih_),
    baris: semua.filter(function (x) { return bolehAkses_(user, x.s); }).map(function (x) {
      return {
        siswa_id: x.s.siswa_id, nama_anak: x.s.nama_anak, kelas: x.r.kelas, tingkat: x.r.tingkat,
        keputusan: keputusanSah_(x.r) ? x.r.keputusan : '', kelas_tujuan: x.r.kelas_tujuan, oleh: x.r.keputusan_oleh
      };
    }).sort(function (a, b) { return a.kelas.localeCompare(b.kelas) || a.nama_anak.localeCompare(b.nama_anak); })
  };
}

function apiSaveKeputusan_(d, user) {
  var ta = pengaturan_().tahun_ajaran_aktif;
  if (d.ta_id !== ta) throw galat_('Tahun ajaran sudah berubah. Muat ulang halaman.');
  var siap = (d.baris || []).map(function (b) {
    var s = siswaBoleh_(user, b.siswa_id);
    var r = satu_('RiwayatKelas', { siswa_id: s.siswa_id, ta_id: ta });
    if (!r) throw galat_(s.nama_anak + ' belum terdaftar di tahun ajaran ini.');
    r.tingkat = r.tingkat || tingkat_(r.kelas);
    var k = pilihan_(b.keputusan, pilihanKeputusan_(r.tingkat), 'Keputusan untuk ' + s.nama_anak);
    var tujuan = '';
    if (k !== 'LULUS') {
      var boleh = kelasTujuan_({ tingkat: r.tingkat, nilai: k });
      tujuan = b.kelas_tujuan || (k === 'TINGGAL' ? r.kelas : boleh.length === 1 ? boleh[0] : '');
      if (boleh.indexOf(tujuan) < 0) throw galat_('Pilih kelas tujuan untuk ' + s.nama_anak + '.');
    }
    return Object.assign(r, { keputusan: k, kelas_tujuan: tujuan, keputusan_oleh: user.nama_lengkap });
  });
  siap.forEach(function (r) { simpan_('RiwayatKelas', r); });
  return siap.length;
}

function apiNaikKelas_(d) {
  if (d.konfirmasi !== 'NAIK KELAS') throw galat_('Ketik NAIK KELAS untuk mengonfirmasi.');
  var p = pengaturan_();
  // ta_asal mencegah klik ganda atau tab lama menaikkan kelas dua kali.
  if (d.ta_asal !== p.tahun_ajaran_aktif) throw galat_('Tahun ajaran sudah berubah. Muat ulang halaman.');
  var lama = satu_('TahunAjaran', { ta_id: p.tahun_ajaran_aktif });
  if (!lama) throw galat_('Tahun ajaran aktif tidak ditemukan.');
  var peserta = pesertaKenaikan_(lama.ta_id);
  var belum = peserta.filter(function (x) { return !keputusanSah_(x.r); });
  if (belum.length) throw galat_(belum.length + ' murid belum dikonfirmasi, misalnya ' + belum[0].s.nama_anak + '.');

  var tahun = Number(lama.tanggal_mulai.slice(0, 4)) + 1;
  var nama = tahun + '/' + (tahun + 1);
  var baru = satu_('TahunAjaran', { nama_ta: nama }) || {
    ta_id: 'TA' + tahun, nama_ta: nama, tanggal_mulai: tahun + '-07-01', tanggal_selesai: (tahun + 1) + '-06-30'
  };
  var hasil = { naik: 0, tinggal: 0, lulus: 0, tahun_baru: nama };
  var label = { NAIK: 'Naik Kelas', TINGGAL: 'Tinggal Kelas', LULUS: 'Lulus' };
  peserta.forEach(function (x) {
    var s = x.s, r = x.r, k = r.keputusan;
    r.status_akhir = label[k];
    simpan_('RiwayatKelas', r);
    if (k === 'LULUS') {
      s.kelas_aktif = 'Lulus';
      s.status_siswa = 'Lulus';
    } else {
      s.kelas_aktif = r.kelas_tujuan;
      if (k === 'NAIK') {
        s.target_literasi_kelas_b = 'TRACK_1';
        s.target_kustom = '';
        hasil.naik++;
      } else hasil.tinggal++;
      setRiwayat_(s.siswa_id, baru.ta_id, r.kelas_tujuan);
    }
    simpan_('Siswa', s);
  });
  // Dibaca dari riwayat supaya lulusan dari percobaan yang terputus ikut terhapus.
  var lulusan = {};
  cari_('RiwayatKelas', { ta_id: lama.ta_id, status_akhir: 'Lulus' }).forEach(function (r) { lulusan[r.siswa_id] = true; });
  hasil.lulus = Object.keys(lulusan).length;
  if (hasil.lulus) buangSiswa_(lulusan);
  lama.status_aktif = 'TIDAK';
  simpan_('TahunAjaran', lama);
  baru.status_aktif = 'YA';
  simpan_('TahunAjaran', baru);
  setPengaturan_('tahun_ajaran_aktif', baru.ta_id);
  return hasil;
}

/** Kenaikan kini wajib dikonfirmasi; fungsi ini hanya mencabut trigger otomatis versi lama. */
function prosesKenaikanKelasOtomatis() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'prosesKenaikanKelasOtomatis') ScriptApp.deleteTrigger(t);
  });
}

// Angka bulan berjalan yang menggerakkan adegan tumbuh di beranda.
function apiGetBeranda_(d, user) {
  var s = siswaBoleh_(user, d.siswa_id);
  var bulan = periodeKini_();
  var logs = cari_('Log_Materi_Harian', { id_siswa: s.siswa_id })
    .filter(function (x) { return x.tanggal.slice(0, 7) === bulan; });
  var kaih = cari_('KAIH_Harian', { siswa_id: s.siswa_id, periode_bulan: bulan });
  var centang = kaih.reduce(function (n, h) { return n + ASPEK_KAIH.filter(function (a) { return h[a] === 'YA'; }).length; }, 0);
  var hadir = hitungHadir_(cari_('DaftarHadir', { siswa_id: s.siswa_id, periode_bulan: bulan }));
  var hariKe = Number(hariIni_().slice(8));
  return {
    periode: bulan,
    materi: { rata: bulat_(rataRata_(logs)), sesi: unik_(logs.map(function (x) { return x.tanggal; })).length },
    kaih: { centang: centang, maks: 7 * hariKe, hari: kaih.length },
    hadir: { H: hadir.H, total: hadir.total }
  };
}

function apiGetTaman_(d, user) {
  var t = hariIni_();
  var ada = function (nama, kolom) {
    var o = {};
    cari_(nama, { tanggal: t }).forEach(function (x) { o[x[kolom]] = true; });
    return o;
  };
  var h = ada('DaftarHadir', 'siswa_id'), m = ada('Log_Materi_Harian', 'id_siswa');
  return {
    tanggal: t, hari_sekolah: hariSekolah_(t),
    murid: siswaKelas_(user).map(function (s) {
      return { siswa_id: s.siswa_id, nama_anak: s.nama_anak, hadir: !!h[s.siswa_id], materi: !!m[s.siswa_id] };
    })
  };
}

/** Password yang bisa dilihat Admin dan gambar tanda tangan rapor. */

// Login tetap memakai hash. Salinan terenkripsi hanya untuk ditampilkan ke Admin;
// kuncinya di Script Properties, jadi isi spreadsheet saja tidak cukup untuk membacanya.
function kunciSandi_() {
  var props = PropertiesService.getScriptProperties();
  var k = props.getProperty('kunci_sandi');
  if (!k) {
    k = Utilities.getUuid() + Utilities.getUuid();
    props.setProperty('kunci_sandi', k);
  }
  return k;
}

function acakSandi_(kodeKarakter, nonce) {
  var aliran = '';
  for (var i = 0; aliran.length < kodeKarakter.length * 2; i++) aliran += sha256_(kunciSandi_() + nonce + i);
  return kodeKarakter.map(function (c, n) { return c ^ parseInt(aliran.substr(n * 2, 2), 16); });
}

function kunciTeks_(teks) {
  var nonce = Utilities.getUuid().replace(/-/g, '');
  var asal = encodeURIComponent(teks).split('').map(function (c) { return c.charCodeAt(0); });
  return nonce + '.' + acakSandi_(asal, nonce).map(function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
}

// Mengembalikan '' bila belum tersimpan atau tidak cocok lagi dengan hash-nya.
function bacaSandi_(u) {
  var p = String(u.password_enc || '').split('.');
  if (p.length !== 2) return '';
  var isi = (p[1].match(/../g) || []).map(function (h) { return parseInt(h, 16); });
  try {
    var teks = decodeURIComponent(String.fromCharCode.apply(null, acakSandi_(isi, p[0])));
    return cocok_(teks, u.password_hash) ? teks : '';
  } catch (e) {
    return '';
  }
}

function setSandi_(u, password) {
  u.password_hash = buatHash_(password);
  u.password_enc = kunciTeks_(password);
}

function apiLihatSandi_(d, admin) {
  var cache = CacheService.getScriptCache();
  var kunci = 'gagal_lihat_' + admin.user_id;
  var gagal = Number(cache.get(kunci) || 0);
  if (gagal >= 5) throw galat_('Terlalu banyak percobaan. Coba lagi 10 menit lagi.');
  // Diminta lagi agar sesi yang tertinggal di komputer bersama tidak membuka semua password.
  if (!cocok_(String(d.password || ''), admin.password_hash)) {
    cache.put(kunci, String(gagal + 1), 600);
    throw galat_('Password Anda salah.');
  }
  cache.remove(kunci);
  return baca_('Users').map(function (u) {
    return { user_id: u.user_id, nama_lengkap: u.nama_lengkap, username: u.username, role: u.role, password: bacaSandi_(u) };
  });
}

// Satu sel Google Sheets menampung paling banyak 50.000 karakter.
function gambarTtd_(data) {
  var s = String(data || '');
  if (s && (s.length > 45000 || !/^data:image\/png;base64,[A-Za-z0-9+\/]+=*$/.test(s))) {
    throw galat_('Gambar tanda tangan tidak valid atau terlalu besar.');
  }
  return s;
}

function ttdUser_(id) {
  return id ? (satu_('Users', { user_id: id }) || {}).ttd || '' : '';
}

function ttdRapor_(waliId) {
  return { wali: ttdUser_(waliId), kepala: pengaturan_().ttd_kepala || '' };
}

function apiSaveTtd_(d, user) {
  var gambar = gambarTtd_(d.data);
  if (d.target === 'KEPALA') {
    if (user.role !== 'ADMIN') throw galat_('Hanya Admin yang bisa mengatur tanda tangan Kepala Sekolah.');
    setPengaturan_('ttd_kepala', gambar);
    return true;
  }
  var id = user.role === 'ADMIN' ? String(d.target) : user.user_id;
  var u = satu_('Users', { user_id: id });
  if (!u || u.role !== 'GURU') throw galat_('Akun guru tidak ditemukan.');
  u.ttd = gambar;
  simpan_('Users', u);
  return true;
}

function apiGetTtd_(d, user) {
  if (user.role === 'GURU') return { saya: user.ttd || '' };
  return {
    kepala: pengaturan_().ttd_kepala || '',
    guru: cari_('Users', { role: 'GURU' }).map(function (u) { return { user_id: u.user_id, nama_lengkap: u.nama_lengkap, ttd: u.ttd || '' }; })
  };
}

Object.assign(RUTE, {
  lihatSandi: ['ADMIN', apiLihatSandi_],
  saveTtd: ['ADMIN,GURU', apiSaveTtd_],
  getTtd: ['ADMIN,GURU', apiGetTtd_]
});

var DATA_BANK = [
  ["HRF-01", "Literasi", "Kelas A / Track 1", "Huruf", "Huruf Vokal", "a|i|u|e|o", "", "TRUE"],
  ["HRF-02", "Literasi", "Kelas A / Track 1", "Huruf", "Konsonan Dasar 1", "b|c|d|f|g", "", "TRUE"],
  ["HRF-03", "Literasi", "Kelas A / Track 1", "Huruf", "Konsonan Dasar 2", "h|j|k|l|m", "", "TRUE"],
  ["HRF-04", "Literasi", "Kelas A / Track 1", "Huruf", "Konsonan Dasar 3", "n|p|r|s|t", "", "TRUE"],
  ["HRF-05", "Literasi", "Kelas A / Track 1", "Huruf", "Konsonan Lanjutan", "v|w|x|y|z|q", "", "TRUE"],
  ["HRF-06", "Literasi", "Kelas A / Track 1", "Huruf", "Pembedaan Huruf Mirip", "b - d|p - q|m - n|u - n|f - t", "", "TRUE"],
  ["HRF-07", "Literasi", "Kelas A / Track 1", "Huruf", "Pasangan Kapital & Kecil", "Aa|Bb|Cc|Dd|Ee|Ff|Gg|Hh|Ii|Jj|Kk|Ll|Mm|Nn|Oo|Pp|Qq|Rr|Ss|Tt|Uu|Vv|Ww|Xx|Yy|Zz", "", "TRUE"],
  ["SKM-01", "Literasi", "Kelas A / Track 1", "Suku Kata", "Suku Kata B & C", "ba|bi|bu|be|bo|ca|ci|cu|ce|co", "", "TRUE"],
  ["SKM-02", "Literasi", "Kelas A / Track 1", "Suku Kata", "Suku Kata D & F", "da|di|du|de|do|fa|fi|fu|fe|fo", "", "TRUE"],
  ["SKM-03", "Literasi", "Kelas A / Track 1", "Suku Kata", "Suku Kata G & H", "ga|gi|gu|ge|go|ha|hi|hu|he|ho", "", "TRUE"],
  ["SKM-04", "Literasi", "Kelas A / Track 1", "Suku Kata", "Suku Kata J & K", "ja|ji|ju|je|jo|ka|ki|ku|ke|ko", "", "TRUE"],
  ["SKM-05", "Literasi", "Kelas A / Track 1", "Suku Kata", "Suku Kata L & M", "la|li|lu|le|lo|ma|mi|mu|me|mo", "", "TRUE"],
  ["SKM-06", "Literasi", "Kelas A / Track 1", "Suku Kata", "Suku Kata N & P", "na|ni|nu|ne|no|pa|pi|pu|pe|po", "", "TRUE"],
  ["SKM-07", "Literasi", "Kelas A / Track 1", "Suku Kata", "Suku Kata R & S", "ra|ri|ru|re|ro|sa|si|su|se|so", "", "TRUE"],
  ["SKM-08", "Literasi", "Kelas A / Track 1", "Suku Kata", "Suku Kata T & W", "ta|ti|tu|te|to|wa|wi|wu|we|wo", "", "TRUE"],
  ["SKM-09", "Literasi", "Kelas A / Track 1", "Suku Kata", "Suku Kata Y, V, Z", "ya|yi|yu|ye|yo|va|vi|vu|ve|vo|za|zi|zu|ze|zo", "", "TRUE"],
  ["KTM-01", "Literasi", "Kelas A / Track 1", "Kata", "Pola Vokal + KV", "i-bu|i-ni|i-tu|a-pi|u-bi|a-ku|a-pa|o-ba|i-ka|e-sa", "", "TRUE"],
  ["KTM-02", "Literasi", "Kelas A / Track 1", "Kata", "Suku Kata Kembar", "ma-ma|pa-pa|pi-pi|da-da|ku-ku|gi-gi|cu-cu|ba-ba|su-su|ki-ki", "", "TRUE"],
  ["KTM-03", "Literasi", "Kelas A / Track 1", "Kata", "Anggota Tubuh & Keluarga", "ma-ta|ka-ki|ja-ri|da-hi|ba-hu|bi-bi|a-di|ka-ka|da-gu|lu-ka", "", "TRUE"],
  ["KTM-04", "Literasi", "Kelas A / Track 1", "Kata", "Benda & Makanan", "bo-la|ba-ju|bu-ku|me-ja|to-pi|ro-ti|gu-la|ko-pi|sa-te|ka-ca", "", "TRUE"],
  ["KTM-05", "Literasi", "Kelas A / Track 1", "Kata", "Hewan & Alam", "ku-da|ru-sa|sa-pi|le-le|ku-tu|ba-tu|ka-yu|ma-du|la-bu|pa-di", "", "TRUE"],
  ["KTM-06", "Literasi", "Kelas A / Track 1", "Kata", "Kata Kerja Sederhana", "ba-ca|be-li|cu-ci|bu-ka|lu-pa|la-ri|da-ri|ka-si|pu-ja|ti-ru", "", "TRUE"],
  ["KTL-01", "Literasi", "Kelas B / Track 2", "Kata", "3 Suku Kata Terbuka", "se-pa-tu|ke-la-pa|ke-me-ja|ke-re-ta|le-ma-ri|pe-pa-ya|ka-me-ra|se-pe-da", "", "TRUE"],
  ["KTL-02", "Literasi", "Kelas B / Track 2", "Kata", "Akhiran Mati -n & -m", "i-kan|ba-lon|ma-kan|ja-lan|hu-jan|a-yam|mi-num|ko-lam|ta-nam|ma-lam", "", "TRUE"],
  ["KTL-03", "Literasi", "Kelas B / Track 2", "Kata", "Akhiran Mati -r & -l", "pa-sar|a-ir|ti-dur|mo-tor|ka-pal|a-pel|mo-bil|bo-tol|be-tul|sa-yur", "", "TRUE"],
  ["KTL-04", "Literasi", "Kelas B / Track 2", "Kata", "Akhiran Mati -s, -t, -h", "ge-las|be-ras|ti-kus|se-mut|la-ngit|sa-kit|ru-mah|ga-jah|bu-ah|me-rah", "", "TRUE"],
  ["KTL-05", "Literasi", "Kelas B / Track 2", "Kata", "Akhiran Mati -k & -p", "be-bek|ka-kak|a-dik|je-ruk|ci-cak|a-sap|a-tap|ti-up|tu-tup|si-ap", "", "TRUE"],
  ["KTL-06", "Literasi", "Kelas B / Track 2", "Kata", "Huruf Mati di Tengah", "ban-tal|pin-tu|lam-pu|man-di|kun-ci|kam-bing|rum-put|san-dal|tas-bih|mas-jid", "", "TRUE"],
  ["KTL-07", "Literasi", "Kelas B / Track 2", "Kata", "Gabungan ng", "bu-nga|si-nga|u-ngu|ta-ngan|pi-sang|ku-cing|bu-rung|pa-yung|to-peng|ba-ngun", "", "TRUE"],
  ["KTL-08", "Literasi", "Kelas B / Track 2", "Kata", "Gabungan ny", "nya-muk|nya-nyi|pe-nyu|ba-nyak|ta-nya|pu-nya|su-nyi|me-nya-pu|bu-nyi", "", "TRUE"],
  ["KTL-09", "Literasi", "Kelas B / Track 2", "Kata", "Diftong ai, au, oi", "pan-tai|san-tai|ca-bai|pu-lau|hi-jau|ker-bau|pi-sau|da-nau|am-boi|se-poi", "", "TRUE"],
  ["KTL-10", "Literasi", "Kelas B / Track 2", "Kata", "Gabungan kh, sy & Klaster", "kha-bar|syu-kur|sya-rat|truk|pra-mu-ka|stro-be-ri|se-ko-lah|kra-yon|plas-tik", "", "TRUE"],
  ["KLM-01", "Literasi", "Kelas B / Track 3", "Kalimat", "Kalimat 3 Kata Terbuka", "Ini buku baru.|Ibu beli roti.|Budi suka bola.|Siti cuci baju.|Rina baca buku.", "", "TRUE"],
  ["KLM-02", "Literasi", "Kelas B / Track 3", "Kalimat", "Kalimat 3-4 Kata Berhuruf Mati", "Ayah minum kopi panas.|Adik makan buah apel.|Bola merah di kamar.|Kakak pergi ke pasar.|Kami shalat di masjid.", "", "TRUE"],
  ["KLM-03", "Literasi", "Kelas B / Track 3", "Kalimat", "Kalimat dengan ng & ny", "Bunga mawar warna ungu.|Kucing putih makan ikan.|Adik bangun pagi sekali.|Ibu menyapu halaman rumah.|Burung terbang tinggi di langit.", "", "TRUE"],
  ["KLM-04", "Literasi", "Kelas B / Track 3", "Kalimat", "Kalimat Kebiasaan Baik & Islami", "Aku berdoa sebelum makan.|Siti membantu ibu mencuci piring.|Ali rajin mengaji setiap sore.|Kami berbagi mainan dengan teman.|Tidur cepat agar badan sehat.", "", "TRUE"],
  ["KLM-05", "Literasi", "Kelas B / Track 3", "Kalimat", "Kalimat Tanya & Seru", "Siapa nama teman barumu?|Di mana sepatu sekolahku?|Ayo kita cuci tangan dulu!|Wah, gambar pohonmu bagus sekali!", "", "TRUE"],
  ["PRG-01", "Literasi", "Kelas B / Track 4 (Next Level)", "Paragraf", "Pagi Hari di Rumah", "Pagi ini cuaca sangat cerah. Ali bangun tidur lalu merapikan bantalnya. Setelah mandi, Ali sarapan nasi dan telur bersama ayah dan ibu.", "Apa yang Ali lakukan setelah bangun tidur?", "TRUE"],
  ["PRG-02", "Literasi", "Kelas B / Track 4 (Next Level)", "Paragraf", "Kucing Kecil Milik Rina", "Rina punya seekor kucing kecil bernama Miu. Bulu Miu berwarna putih dan lembut. Setiap sore, Rina memberi Miu makan ikan dan air minum.", "Siapa nama kucing Rina dan apa warnanya?", "TRUE"],
  ["PRG-03", "Literasi", "Kelas B / Track 4 (Next Level)", "Paragraf", "Pergi ke Masjid", "Suara adzan Maghrib sudah terdengar. Hasan segera mengambil air wudhu. Ia memakai baju koko dan peci, lalu berjalan ke masjid bersama ayah.", "Kapan Hasan pergi ke masjid dan bersama siapa?", "TRUE"],
  ["PRG-04", "Literasi", "Kelas B / Track 4 (Next Level)", "Paragraf", "Kebun Buah Kakek", "Hari Minggu kami berkunjung ke rumah kakek. Di belakang rumah ada pohon mangga dan pepaya. Kami memetik buah yang sudah matang dengan gembira.", "Buah apa saja yang ada di kebun kakek?", "TRUE"],
  ["PRG-05", "Literasi", "Kelas B / Track 4 (Next Level)", "Paragraf", "Berbagi Bekal di Sekolah", "Saat jam istirahat, Siti membuka kotak bekalnya. Ia membawa roti isi dan potongan buah jeruk. Siti berbagi sepotong roti dengan temannya yang lupa membawa bekal.", "Sikap baik apa yang dilakukan Siti kepada temannya?", "TRUE"],
  ["PRG-06", "Literasi", "Kelas B / Track 4 (Next Level)", "Paragraf", "Menjaga Kebersihan", "Halaman sekolah hari ini penuh daun kering. Ibu guru mengajak semua murid bekerja bakti. Sampah daun dimasukkan ke tempat sampah agar sekolah bersih dan nyaman.", "Mengapa kita harus membuang sampah pada tempatnya?", "TRUE"],
  ["HIJ-01", "Hijaiyah_Iqra", "Pra-Iqra", "Hijaiyah", "Kelompok 1 (Alif - Tsa)", "ا (Alif)|ب (Ba)|ت (Ta)|ث (Tsa)", "", "TRUE"],
  ["HIJ-02", "Hijaiyah_Iqra", "Pra-Iqra", "Hijaiyah", "Kelompok 2 (Jim - Kha)", "ج (Jim)|ح (Ha)|خ (Kha)", "", "TRUE"],
  ["HIJ-03", "Hijaiyah_Iqra", "Pra-Iqra", "Hijaiyah", "Kelompok 3 (Dal - Zai)", "د (Dal)|ذ (Dzal)|ر (Ra)|ز (Zai)", "", "TRUE"],
  ["HIJ-04", "Hijaiyah_Iqra", "Pra-Iqra", "Hijaiyah", "Kelompok 4 (Sin - Dhad)", "س (Sin)|ش (Syin)|ص (Shad)|ض (Dhad)", "", "TRUE"],
  ["HIJ-05", "Hijaiyah_Iqra", "Pra-Iqra", "Hijaiyah", "Kelompok 5 (Tha - Ghain)", "ط (Tha)|ظ (Zha)|ع (Ain)|غ (Ghain)", "", "TRUE"],
  ["HIJ-06", "Hijaiyah_Iqra", "Pra-Iqra", "Hijaiyah", "Kelompok 6 (Fa - Lam)", "ف (Fa)|ق (Qaf)|ك (Kaf)|ل (Lam)", "", "TRUE"],
  ["HIJ-07", "Hijaiyah_Iqra", "Pra-Iqra", "Hijaiyah", "Kelompok 7 (Mim - Ya)", "م (Mim)|ن (Nun)|و (Wau)|هـ (Ha)|ء (Hamzah)|ي (Ya)", "", "TRUE"],
  ["IQR-1A", "Hijaiyah_Iqra", "Iqra 1", "Iqra", "Fathah Awal (Hal. 1-7)", "اَ (A)|بَ (Ba)|تَ (Ta)|ثَ (Tsa)|جَ (Ja)|حَ (Ha)|خَ (Kha)", "", "TRUE"],
  ["IQR-1B", "Hijaiyah_Iqra", "Iqra 1", "Iqra", "Fathah Tengah 1 (Hal. 8-15)", "دَ (Da)|ذَ (Dza)|رَ (Ra)|زَ (Za)|سَ (Sa)|شَ (Sya)|صَ (Sha)|ضَ (Dha)", "", "TRUE"],
  ["IQR-1C", "Hijaiyah_Iqra", "Iqra 1", "Iqra", "Fathah Tengah 2 (Hal. 16-23)", "طَ (Tha)|ظَ (Zha)|عَ ('A)|غَ (Gha)|فَ (Fa)|قَ (Qa)|كَ (Ka)|لَ (La)", "", "TRUE"],
  ["IQR-1D", "Hijaiyah_Iqra", "Iqra 1", "Iqra", "Fathah Akhir & EBTA (Hal. 24-32)", "مَ (Ma)|نَ (Na)|وَ (Wa)|هَـ (Ha)|ءَ (A)|يَ (Ya)|Latihan 3 Huruf Acak|EBTA Iqra 1", "", "TRUE"],
  ["IQR-2A", "Hijaiyah_Iqra", "Iqra 2", "Iqra", "Huruf Sambung Awal-Tengah-Akhir (Hal. 1-14)", "Sambung 2 Huruf (بَتَ)|Sambung 3 Huruf (جَلَسَ)|Sambung 3 Huruf (كَتَبَ)|Latihan Sambung Fathah", "", "TRUE"],
  ["IQR-2B", "Hijaiyah_Iqra", "Iqra 2", "Iqra", "Mad Thabi'i Alif (Hal. 15-24)", "Panjang Alif 2 Harakat (بَا)|Pembedaan Pendek-Panjang (تَا / تَ)|Bacaan Sambung Mad (قَالَ)", "", "TRUE"],
  ["IQR-2C", "Hijaiyah_Iqra", "Iqra 2", "Iqra", "Fathah Tegak & Evaluasi (Hal. 25-30)", "Fathah Tegak|Campuran Panjang-Pendek|EBTA Iqra 2", "", "TRUE"],
  ["IQR-3A", "Hijaiyah_Iqra", "Iqra 3", "Iqra", "Harakat Kasrah & Mad Ya (Hal. 1-13)", "Bunyi Kasrah (بِ تِ ثِ)|Mad Ya 2 Harakat (فِي / قِيلَ)|Campuran Fathah-Kasrah", "", "TRUE"],
  ["IQR-3B", "Hijaiyah_Iqra", "Iqra 3", "Iqra", "Harakat Dhammah & Mad Wau (Hal. 14-23)", "Bunyi Dhammah (بُ تُ ثُ)|Mad Wau 2 Harakat (يَقُولُ / نُورُ)|Campuran 3 Harakat", "", "TRUE"],
  ["IQR-3C", "Hijaiyah_Iqra", "Iqra 3", "Iqra", "Evaluasi Jilid 3 (Hal. 24-30)", "Kelancaran Fathah-Kasrah-Dhammah|Panjang-Pendek 3 Harakat|EBTA Iqra 3", "", "TRUE"],
  ["IQR-4A", "Hijaiyah_Iqra", "Iqra 4", "Iqra", "Tanda Tanwin", "Fathatain (بًا - an)|Kasratain (بٍ - in)|Dhammatain (بٌ - un)", "", "TRUE"],
  ["IQR-4B", "Hijaiyah_Iqra", "Iqra 4", "Iqra", "Huruf Sukun Dasar", "Ya/Wau Lin (أَوْ / أَيْ)|Mim Sukun (عَلَيْهِمْ)|Nun Sukun Dasar (أَنْعَمْتَ)", "", "TRUE"],
  ["IQR-4C", "Hijaiyah_Iqra", "Iqra 4", "Iqra", "Qalqalah & Evaluasi Jilid 4", "Qalqalah (ب ج د ط ق sukun)|Latihan Sukun Campuran|EBTA Iqra 4", "", "TRUE"],
  ["IQR-5A", "Hijaiyah_Iqra", "Iqra 5", "Iqra", "Alif Lam & Waqaf", "Alif Lam Qamariyah (اَلْحَمْدُ)|Alif Lam Syamsiyah (اَلشَّمْسُ)|Cara Waqaf Akhir Kata", "", "TRUE"],
  ["IQR-5B", "Hijaiyah_Iqra", "Iqra 5", "Iqra", "Tasydid & Ghunnah", "Huruf Bertanda Tasydid|Ghunnah Nun & Mim Tasydid (إِنَّ / ثُمَّ)", "", "TRUE"],
  ["IQR-5C", "Hijaiyah_Iqra", "Iqra 5", "Iqra", "Idgham, Lafzul Jalalah & Mad", "Idgham Bighunnah/Bilaghunnah|Lafzul Jalalah (اللّٰه)|Mad Wajib & Jaiz 4-5 Harakat|EBTA Iqra 5", "", "TRUE"],
  ["IQR-6A", "Hijaiyah_Iqra", "Iqra 6", "Iqra", "Hukum Nun Sukun & Tanwin", "Idgham|Iqlab|Ikhfa Haqiqi", "", "TRUE"],
  ["IQR-6B", "Hijaiyah_Iqra", "Iqra 6", "Iqra", "Tanda Waqaf & Huruf Muqatha'ah", "Tanda Waqaf Al-Qur'an|Huruf Muqatha'ah (الم / يس / حم)", "", "TRUE"],
  ["IQR-6C", "Hijaiyah_Iqra", "Iqra 6", "Iqra", "Latihan Ayat & EBTA Jilid 6", "Rangkaian Ayat Pendek|Evaluasi Tajwid Dasar|EBTA Iqra 6 (Siap Al-Qur'an)", "", "TRUE"],
  ["SRT-01", "Ibadah", "Semua Level", "Surat Pendek", "Surat Pendek", "QS. Al-Fatihah|QS. An-Nas|QS. Al-Falaq|QS. Al-Ikhlas|QS. Al-Lahab|QS. An-Nasr|QS. Al-Kafirun|QS. Al-Kautsar|QS. Al-Ma'un|QS. Quraisy|QS. Al-Fil|QS. Al-Asr|QS. At-Takatsur|QS. Al-Qari'ah", "", "TRUE"],
  ["DOA-01", "Ibadah", "Semua Level", "Doa Harian", "Doa Harian", "Sebelum Belajar|Sebelum Makan|Sesudah Makan|Untuk Kedua Orang Tua|Sebelum Tidur|Bangun Tidur|Masuk Kamar Mandi|Keluar Kamar Mandi|Keluar Rumah|Naik Kendaraan|Kebaikan Dunia & Akhirat|Bercermin|Masuk Masjid|Keluar Masjid", "", "TRUE"],
  ["HDT-01", "Ibadah", "Semua Level", "Hadits Pendek", "Hadits Pendek", "Kebersihan|Senyum adalah Sedekah|Kasih Sayang|Larangan Marah|Adab Makan & Minum|Menuntut Ilmu|Surga di Bawah Telapak Kaki Ibu|Sesama Muslim Bersaudara|Berkata Baik atau Diam|Keutamaan Belajar & Mengajarkan Al-Qur'an", "", "TRUE"]
];

var DATA_ATP = [
  ["A-NABP.1.1", "A", "Semester 1 & 2", "NABP", "NABP.1.1", "Murid menyebutkan nama Tuhan sebagai pencipta dirinya dan benda-benda ciptaan Tuhan di lingkungan sekitar.", "TRUE"],
  ["A-NABP.1.2", "A", "Semester 1 & 2", "NABP", "NABP.1.2", "Murid mengenal nama agamanya dan tempat ibadah atau kegiatan keagamaan yang biasa dilakukan di keluarga.", "TRUE"],
  ["A-NABP.1.3", "A", "Semester 1 & 2", "NABP", "NABP.1.3", "Murid mengenal simbol-simbol dan atribut sederhana yang berkaitan dengan agamanya.", "TRUE"],
  ["A-NABP.1.4", "A", "Semester 1 & 2", "NABP", "NABP.1.4", "Murid meniru ucapan doa harian sederhana (sebelum/sesudah makan, belajar) dan gerakan ibadah dengan contoh pendidik.", "TRUE"],
  ["A-NABP.1.5", "A", "Semester 1 & 2", "NABP", "NABP.1.5", "Murid terbiasa mengucapkan doa harian sebelum dan sesudah melakukan kegiatan sehari-hari.", "TRUE"],
  ["A-NABP.1.6", "A", "Semester 1 & 2", "NABP", "NABP.1.6", "Murid menunjukkan perilaku kasih sayang kepada sesama sebagai wujud pengenalan ajaran agamanya.", "TRUE"],
  ["A-NABP.2.1", "A", "Semester 1", "NABP", "NABP.2.1", "Murid membedakan kondisi tubuh atau tangan saat bersih dan kotor.", "TRUE"],
  ["A-NABP.2.2", "A", "Semester 1", "NABP", "NABP.2.2", "Murid mempraktikkan cara mencuci tangan dengan sabun dan menggosok gigi dengan bimbingan pendidik.", "TRUE"],
  ["A-NABP.2.3", "A", "Semester 1", "NABP", "NABP.2.3", "Murid mengenal makanan dan minuman sehat yang baik untuk pertumbuhan tubuhnya.", "TRUE"],
  ["A-NABP.2.4", "A", "Semester 1", "NABP", "NABP.2.4", "Murid menceritakan cara merawat tubuh (seperti makan buah/sayur dan tidur siang/istirahat).", "TRUE"],
  ["A-NABP.2.5", "A", "Semester 2", "NABP", "NABP.2.5", "Murid mengenali situasi, benda tajam/panas, atau tempat yang membahayakan keselamatan dirinya.", "TRUE"],
  ["A-NABP.2.6", "A", "Semester 2", "NABP", "NABP.2.6", "Murid bersedia menghindari benda/situasi berbahaya dengan arahan pendidik sebagai wujud rasa syukur atas tubuhnya.", "TRUE"],
  ["A-NABP.3.1", "A", "Semester 1", "NABP", "NABP.3.1", "Murid mengamati dan menyebutkan perbedaan fisik sederhana (seperti bentuk rambut atau tinggi badan) antara dirinya dan teman.", "TRUE"],
  ["A-NABP.3.2", "A", "Semester 1", "NABP", "NABP.3.2", "Murid mau bersikap ramah dan bermain bersama teman yang memiliki perbedaan fisik atau latar belakang.", "TRUE"],
  ["A-NABP.3.3", "A", "Semester 1", "NABP", "NABP.3.3", "Murid meniru ucapan 4 kata santun (maaf, tolong, terima kasih, permisi) dalam interaksi sehari-hari.", "TRUE"],
  ["A-NABP.3.4", "A", "Semester 2", "NABP", "NABP.3.4", "Murid terbiasa mengucapkan terima kasih saat menerima bantuan dan meminta maaf saat bersalah.", "TRUE"],
  ["A-NABP.3.5", "A", "Semester 2", "NABP", "NABP.3.5", "Murid menunjukkan sikap mau berbagi benda atau membantu teman yang mengalami kesulitan ringan.", "TRUE"],
  ["A-NABP.3.6", "A", "Semester 2", "NABP", "NABP.3.6", "Murid mendengarkan ketika teman atau pendidik sedang berbicara di kelas.", "TRUE"],
  ["A-NABP.4.1", "A", "Semester 1", "NABP", "NABP.4.1", "Murid mengenal tanaman dan hewan peliharaan sebagai sesama makhluk ciptaan Tuhan YME.", "TRUE"],
  ["A-NABP.4.2", "A", "Semester 2", "NABP", "NABP.4.2", "Murid menceritakan cara sederhana menyayangi hewan dan tidak merusak tanaman.", "TRUE"],
  ["A-NABP.4.3", "A", "Semester 1", "NABP", "NABP.4.3", "Murid mempraktikkan kegiatan menyiram tanaman dan memberi makan hewan peliharaan bersama teman/pendidik.", "TRUE"],
  ["A-NABP.4.4", "A", "Semester 2", "NABP", "NABP.4.4", "Murid terbiasa membuang sampah pada tempatnya setelah selesai makan atau berkegiatan.", "TRUE"],
  ["A-NABP.4.5", "A", "Semester 2", "NABP", "NABP.4.5", "Murid mengenali kondisi lingkungan yang bersih dan yang kotor/berantakan.", "TRUE"],
  ["A-NABP.4.6", "A", "Semester 2", "NABP", "NABP.4.6", "Murid ikut serta dalam kegiatan merapikan dan menjaga kebersihan lingkungan kelasnya.", "TRUE"],
  ["A-JD.1.1", "A", "Semester 1", "JD", "JD.1.1", "Murid menyebutkan nama panggilan, usia, jenis kelamin, dan ciri fisik dirinya secara sederhana.", "TRUE"],
  ["A-JD.1.2", "A", "Semester 1", "JD", "JD.1.2", "Murid mengenal anggota keluarga intinya (ayah, ibu, kakak/adik) dan panggilan dalam keluarganya.", "TRUE"],
  ["A-JD.1.3", "A", "Semester 1", "JD", "JD.1.3", "Murid menunjukkan dan menyebutkan mainan atau warna yang disukainya.", "TRUE"],
  ["A-JD.1.4", "A", "Semester 1", "JD", "JD.1.4", "Murid menyampaikan kebutuhan fisiknya secara langsung (seperti haus, lapar, mau ke toilet).", "TRUE"],
  ["A-JD.1.5", "A", "Semester 1", "JD", "JD.1.5", "Murid mengenali bahwa dirinya dan temannya memiliki kesukaan atau mainan favorit yang berbeda.", "TRUE"],
  ["A-JD.1.6", "A", "Semester 1", "JD", "JD.1.6", "Murid memilih kegiatan bermain yang ingin dilakukannya dari beberapa pilihan yang disediakan.", "TRUE"],
  ["A-JD.2.1", "A", "Semester 1", "JD", "JD.2.1", "Murid menceritakan kegiatan atau kebiasaan rutin yang dilakukan di rumahnya bersama keluarga.", "TRUE"],
  ["A-JD.2.2", "A", "Semester 1", "JD", "JD.2.2", "Murid mengenali urutan kegiatan harian di sekolah (penyambutan, jurnal pagi, bermain, makan, penutup).", "TRUE"],
  ["A-JD.2.3", "A", "Semester 1", "JD", "JD.2.3", "Murid mengikuti pembiasaan baik di sekolah (melepas sepatu, menaruh tas di tempatnya).", "TRUE"],
  ["A-JD.2.4", "A", "Semester 2", "JD", "JD.2.4", "Murid mencoba antre dan menunggu giliran saat bermain perosotan atau menggunakan fasilitas sekolah.", "TRUE"],
  ["A-JD.2.5", "A", "Semester 2", "JD", "JD.2.5", "Murid membedakan perilaku yang boleh dan tidak boleh dilakukan di dalam kelas.", "TRUE"],
  ["A-JD.2.6", "A", "Semester 2", "JD", "JD.2.6", "Murid merapikan kembali mainan ke tempat semula setelah selesai digunakan.", "TRUE"],
  ["A-JD.3.1", "A", "Semester 1", "JD", "JD.3.1", "Murid mengenali dan menyebutkan emosi dasar yang sedang dirasakannya (senang, sedih, marah, takut).", "TRUE"],
  ["A-JD.3.2", "A", "Semester 1", "JD", "JD.3.2", "Murid mengekspresikan emosi melalui wajah, kata-kata, atau tindakan yang aman bagi dirinya dan orang lain.", "TRUE"],
  ["A-JD.3.3", "A", "Semester 1", "JD", "JD.3.3", "Murid mau ditenangkan oleh pendidik saat merasa sedih, kecewa, atau marah.", "TRUE"],
  ["A-JD.3.4", "A", "Semester 2", "JD", "JD.3.4", "Murid melakukan kontak mata dan merespon ajakan teman untuk bermain bersama.", "TRUE"],
  ["A-JD.3.5", "A", "Semester 2", "JD", "JD.3.5", "Murid mau bergantian menggunakan alat main bersama teman tanpa berebut.", "TRUE"],
  ["A-JD.3.6", "A", "Semester 2", "JD", "JD.3.6", "Murid mencoba mengatasi rasa tidak nyaman dengan meminta bantuan pendidik atau menggunakan kata-kata sederhana.", "TRUE"],
  ["A-JD.4.1", "A", "Semester 1", "JD", "JD.4.1", "Murid memahami bahwa dirinya adalah anak di rumah dan murid di sekolah.", "TRUE"],
  ["A-JD.4.2", "A", "Semester 1", "JD", "JD.4.2", "Murid mengenali dan menjalankan aturan kelas sederhana (seperti berbicara bergantian).", "TRUE"],
  ["A-JD.4.3", "A", "Semester 1", "JD", "JD.4.3", "Murid membedakan cara bersikap saat berada di kelas, taman bermain, dan perpustakaan.", "TRUE"],
  ["A-JD.4.4", "A", "Semester 1", "JD", "JD.4.4", "Murid mengenali warna bendera negara Indonesia (Merah Putih).", "TRUE"],
  ["A-JD.4.5", "A", "Semester 2", "JD", "JD.4.5", "Murid berdiri tertib saat menyanyikan lagu kebangsaan atau penghormatan bendera.", "TRUE"],
  ["A-JD.4.6", "A", "Semester 2", "JD", "JD.4.6", "Murid mengenal bahwa ada anak-anak lain di daerah atau tempat yang berbeda melalui gambar/buku cerita.", "TRUE"],
  ["A-JD.5.1", "A", "Semester 1", "JD", "JD.5.1", "Murid melakukan gerakan motorik kasar dasar (berjalan di garis lurus, berlari, melompat dengan dua kaki).", "TRUE"],
  ["A-JD.5.2", "A", "Semester 1", "JD", "JD.5.2", "Murid menirukan gerakan binatang atau olahraga sederhana untuk melatih keseimbangan tubuh.", "TRUE"],
  ["A-JD.5.3", "A", "Semester 1", "JD", "JD.5.3", "Murid meraba dan meremas berbagai tekstur (halus, kasar, basah, kering, pasir, busa) dengan indera peraba.", "TRUE"],
  ["A-JD.5.4", "A", "Semester 2", "JD", "JD.5.4", "Murid melakukan gerakan motorik halus dasar (meremas kertas, merobek, meronce manik-manik besar, memegang krayon).", "TRUE"],
  ["A-JD.5.5", "A", "Semester 2", "JD", "JD.5.5", "Murid mempraktikkan keterampilan bina diri dasar (memakai kaus kaki, melepas sepatu, makan sendiri).", "TRUE"],
  ["A-JD.5.6", "A", "Semester 2", "JD", "JD.5.6", "Murid mengoordinasikan tangan dan mata untuk menggunting garis lurus pendek atau menempel gambar.", "TRUE"],
  ["A-LMSTRS.1.1", "A", "Semester 1", "LMSTRS", "LMSTRS.1.1", "Murid menyimak dan mendengarkan ketika pendidik membaca buku cerita atau memberikan arahan lisan.", "TRUE"],
  ["A-LMSTRS.1.2", "A", "Semester 1", "LMSTRS", "LMSTRS.1.2", "Murid melaksanakan instruksi sederhana 1–2 langkah (seperti: \"ambil tasmu lalu duduk di karpet\").", "TRUE"],
  ["A-LMSTRS.1.3", "A", "Semester 1", "LMSTRS", "LMSTRS.1.3", "Murid menjawab pertanyaan sederhana tentang pengalaman atau cerita yang baru didengarkan.", "TRUE"],
  ["A-LMSTRS.1.4", "A", "Semester 2", "LMSTRS", "LMSTRS.1.4", "Murid menunjukkan minat pada buku dengan membalik-balik halaman dan mengamati gambar.", "TRUE"],
  ["A-LMSTRS.1.5", "A", "Semester 2", "LMSTRS", "LMSTRS.1.5", "Murid menceritakan kembali isi gambar pada buku cerita menggunakan bahasanya sendiri.", "TRUE"],
  ["A-LMSTRS.1.6", "A", "Semester 2", "LMSTRS", "LMSTRS.1.6", "Murid mencoret bebas, meniru bentuk garis/simbol, atau mencoba meniru tulisan huruf awal namanya.", "TRUE"],
  ["A-LMSTRS.2.1", "A", "Semester 1", "LMSTRS", "LMSTRS.2.1", "Murid membilang secara berurutan angka 1 sampai 10 (rote counting).", "TRUE"],
  ["A-LMSTRS.2.2", "A", "Semester 1", "LMSTRS", "LMSTRS.2.2", "Murid menghitung jumlah benda konkret 1 sampai 5 dengan menunjuk satu per satu (korespondensi 1-ke-1).", "TRUE"],
  ["A-LMSTRS.2.3", "A", "Semester 1", "LMSTRS", "LMSTRS.2.3", "Murid membedakan kelompok benda yang jumlahnya \"banyak\" dan \"sedikit\" secara visual.", "TRUE"],
  ["A-LMSTRS.2.4", "A", "Semester 2", "LMSTRS", "LMSTRS.2.4", "Murid mengenali dan menyebutkan bentuk geometri dasar 2D (lingkaran, segitiga, persegi).", "TRUE"],
  ["A-LMSTRS.2.5", "A", "Semester 2", "LMSTRS", "LMSTRS.2.5", "Murid membedakan posisi benda sederhana (atas-bawah, dalam-luar, depan-belakang).", "TRUE"],
  ["A-LMSTRS.2.6", "A", "Semester 2", "LMSTRS", "LMSTRS.2.6", "Murid membandingkan dua benda berdasarkan ukuran (besar-kecil, panjang-pendek) dan mengenal urutan waktu (pagi, siang, malam).", "TRUE"],
  ["A-LMSTRS.3.1", "A", "Semester 1", "LMSTRS", "LMSTRS.3.1", "Murid mengamati benda, tanaman, atau hewan di sekitar menggunakan inderanya.", "TRUE"],
  ["A-LMSTRS.3.2", "A", "Semester 1", "LMSTRS", "LMSTRS.3.2", "Murid mengenali hubungan sebab-akibat langsung sederhana (seperti: \"kalau air tumpah, meja jadi basah\").", "TRUE"],
  ["A-LMSTRS.3.3", "A", "Semester 1", "LMSTRS", "LMSTRS.3.3", "Murid mengutarakan alasan sederhana mengapa ia memilih suatu mainan atau makanan.", "TRUE"],
  ["A-LMSTRS.3.4", "A", "Semester 2", "LMSTRS", "LMSTRS.3.4", "Murid mencoba menyelesaikan masalah kecil saat bermain (seperti menumpuk balok agar tidak roboh).", "TRUE"],
  ["A-LMSTRS.3.5", "A", "Semester 2", "LMSTRS", "LMSTRS.3.5", "Murid menunjukkan rasa ingin tahu dengan bertanya \"apa ini?\" atau \"mengapa begitu?\".", "TRUE"],
  ["A-LMSTRS.3.6", "A", "Semester 2", "LMSTRS", "LMSTRS.3.6", "Murid melakukan pencampuran warna atau percobaan sederhana (terapung-tenggelam) dengan bimbingan.", "TRUE"],
  ["A-LMSTRS.4.1", "A", "Semester 1", "LMSTRS", "LMSTRS.4.1", "Murid mengenali nama dan fungsi alat/teknologi sederhana sehari-hari (sendok, garpu, gunting tumpul, krayon, sapu).", "TRUE"],
  ["A-LMSTRS.4.2", "A", "Semester 1", "LMSTRS", "LMSTRS.4.2", "Murid mencoba menggunakan alat sederhana (sendok saat makan, kuas saat melukis) sesuai fungsinya.", "TRUE"],
  ["A-LMSTRS.4.3", "A", "Semester 1", "LMSTRS", "LMSTRS.4.3", "Murid membawa dan memegang alat sederhana (seperti gunting tumpul) dengan cara yang aman.", "TRUE"],
  ["A-LMSTRS.4.4", "A", "Semester 2", "LMSTRS", "LMSTRS.4.4", "Murid menyusun atau menggabungkan bahan loose parts / kardus bekas menjadi suatu bentuk kreasi.", "TRUE"],
  ["A-LMSTRS.4.5", "A", "Semester 2", "LMSTRS", "LMSTRS.4.5", "Murid mengamati tayangan gambar/video edukatif sederhana dengan pendampingan pendidik.", "TRUE"],
  ["A-LMSTRS.4.6", "A", "Semester 2", "LMSTRS", "LMSTRS.4.6", "Murid mematikan kran air atau merapikan kembali alat yang telah selesai digunakan.", "TRUE"],
  ["A-LMSTRS.5.1", "A", "Semester 1", "LMSTRS", "LMSTRS.5.1", "Murid mengeksplorasi berbagai media seni visual (krayon, cat jari/finger painting, playdough, bahan alam).", "TRUE"],
  ["A-LMSTRS.5.2", "A", "Semester 1", "LMSTRS", "LMSTRS.5.2", "Murid mendengarkan musik, menyanyikan lagu anak-anak sederhana, dan menepuk irama.", "TRUE"],
  ["A-LMSTRS.5.3", "A", "Semester 1", "LMSTRS", "LMSTRS.5.3", "Murid menggerakkan tubuh mengikuti irama musik atau menirukan gerakan tarian sederhana.", "TRUE"],
  ["A-LMSTRS.5.4", "A", "Semester 2", "LMSTRS", "LMSTRS.5.4", "Murid mengekspresikan gagasannya melalui gambar coretan, bentuk cetakan, atau bangunan balok.", "TRUE"],
  ["A-LMSTRS.5.5", "A", "Semester 2", "LMSTRS", "LMSTRS.5.5", "Murid bermain peran sederhana (seperti berpura-pura menjadi dokter, koki, atau penjual).", "TRUE"],
  ["A-LMSTRS.5.6", "A", "Semester 2", "LMSTRS", "LMSTRS.5.6", "Murid menunjukkan rasa senang dan memberikan tepuk tangan/pujian atas hasil karya dirinya dan teman.", "TRUE"],
  ["B-NABP.1.1", "B", "Semester 1 & 2", "NABP", "NABP.1.1", "Murid mengenal nama Tuhan YME sebagai pencipta dirinya, makhluk hidup lain, dan alam semesta.", "TRUE"],
  ["B-NABP.1.2", "B", "Semester 1 & 2", "NABP", "NABP.1.2", "Murid mengenal nama agama, hari besar keagamaan, dan tempat ibadah sesuai agama/kepercayaannya.", "TRUE"],
  ["B-NABP.1.3", "B", "Semester 1 & 2", "NABP", "NABP.1.3", "Murid membedakan simbol, atribut, dan kitab suci yang berkaitan dengan agama yang dianutnya.", "TRUE"],
  ["B-NABP.1.4", "B", "Semester 1 & 2", "NABP", "NABP.1.4", "Murid meniru ucapan doa harian dan gerakan ibadah dengan bimbingan pendidik (scaffolding).", "TRUE"],
  ["B-NABP.1.5", "B", "Semester 1 & 2", "NABP", "NABP.1.5", "Murid mempraktikkan kegiatan ibadah harian dan doa sebelum/sesudah berkegiatan secara mandiri.", "TRUE"],
  ["B-NABP.1.6", "B", "Semester 1 & 2", "NABP", "NABP.1.6", "Murid menerapkan nilai-nilai ajaran agama dalam interaksi dan perilaku bermain sehari-hari.", "TRUE"],
  ["B-NABP.2.1", "B", "Semester 1", "NABP", "NABP.2.1", "Murid mengenali kondisi tubuhnya saat bersih dan kotor serta memahami pentingnya bina diri.", "TRUE"],
  ["B-NABP.2.2", "B", "Semester 1", "NABP", "NABP.2.2", "Murid menerapkan kebiasaan hidup bersih (cuci tangan, sikat gigi, toilet training) secara mandiri.", "TRUE"],
  ["B-NABP.2.3", "B", "Semester 1", "NABP", "NABP.2.3", "Murid mengenali ciri-ciri tubuh sehat dan memilih makanan/minuman bergizi seimbang.", "TRUE"],
  ["B-NABP.2.4", "B", "Semester 1", "NABP", "NABP.2.4", "Murid menerapkan kebiasaan merawat kesehatan tubuh, olahraga, dan istirahat yang cukup.", "TRUE"],
  ["B-NABP.2.5", "B", "Semester 2", "NABP", "NABP.2.5", "Murid mengidentifikasi benda, situasi, dan perilaku yang membahayakan keselamatan dirinya.", "TRUE"],
  ["B-NABP.2.6", "B", "Semester 2", "NABP", "NABP.2.6", "Murid menerapkan tindakan pencegahan bahaya keselamatan diri dan merefleksikan rasa syukur atas karunia tubuh dari Tuhan YME.", "TRUE"],
  ["B-NABP.3.1", "B", "Semester 1", "NABP", "NABP.3.1", "Murid mengenali persamaan dan perbedaan ciri fisik maupun non-fisik antara dirinya dengan orang lain.", "TRUE"],
  ["B-NABP.3.2", "B", "Semester 1", "NABP", "NABP.3.2", "Murid menunjukkan sikap menerima dan menghormati keberagaman sesama manusia tanpa membeda-bedakan.", "TRUE"],
  ["B-NABP.3.3", "B", "Semester 1", "NABP", "NABP.3.3", "Murid mengenali dan meniru penggunaan kata-kata santun (maaf, tolong, terima kasih, permisi).", "TRUE"],
  ["B-NABP.3.4", "B", "Semester 2", "NABP", "NABP.3.4", "Murid terbiasa bertutur kata halus, bersikap jujur, dan mendengarkan pendapat teman yang berbeda.", "TRUE"],
  ["B-NABP.3.5", "B", "Semester 2", "NABP", "NABP.3.5", "Murid menunjukkan sikap empati (bela rasa) dengan membantu teman yang membutuhkan bantuan.", "TRUE"],
  ["B-NABP.3.6", "B", "Semester 2", "NABP", "NABP.3.6", "Murid merefleksikan pentingnya berperilaku baik dan berakhlak mulia untuk menciptakan keharmonisan.", "TRUE"],
  ["B-NABP.4.1", "B", "Semester 1", "NABP", "NABP.4.1", "Murid mengenal konsep alam sekitar, tanaman, dan hewan sebagai makhluk hidup ciptaan Tuhan YME.", "TRUE"],
  ["B-NABP.4.2", "B", "Semester 2", "NABP", "NABP.4.2", "Murid menjelaskan cara merawat tanaman dan menyayangi hewan di lingkungan sekitarnya.", "TRUE"],
  ["B-NABP.4.3", "B", "Semester 2", "NABP", "NABP.4.3", "Murid mempraktikkan kegiatan menyiram tanaman dan memberi makan hewan secara teratur.", "TRUE"],
  ["B-NABP.4.4", "B", "Semester 1", "NABP", "NABP.4.4", "Murid mempraktikkan kebiasaan membuang sampah pada tempatnya dan memelihara kebersihan lingkungan.", "TRUE"],
  ["B-NABP.4.5", "B", "Semester 2", "NABP", "NABP.4.5", "Murid mengamati dampak dari kerusakan lingkungan alam dan cara sederhana untuk mencegahnya.", "TRUE"],
  ["B-NABP.4.6", "B", "Semester 2", "NABP", "NABP.4.6", "Murid merefleksikan pentingnya merawat seluruh makhluk hidup dan menjaga kelestarian alam ciptaan Tuhan YME.", "TRUE"],
  ["B-JD.1.1", "B", "Semester 1", "JD", "JD.1.1", "Murid menyebutkan identitas diri dasar (nama lengkap, nama panggilan, usia, gender, ciri fisik).", "TRUE"],
  ["B-JD.1.2", "B", "Semester 1", "JD", "JD.1.2", "Murid menceritakan asal-usul keluarga, latar belakang agama, dan sosial budaya daerahnya secara sederhana.", "TRUE"],
  ["B-JD.1.3", "B", "Semester 1", "JD", "JD.1.3", "Murid mengidentifikasi minat, kesukaan, dan hobi yang dimilikinya saat berkegiatan.", "TRUE"],
  ["B-JD.1.4", "B", "Semester 1", "JD", "JD.1.4", "Murid mengomunikasikan kebutuhan pribadi baik fisik maupun emosionalnya secara jelas.", "TRUE"],
  ["B-JD.1.5", "B", "Semester 1", "JD", "JD.1.5", "Murid menghubungkan keunikan identitas dan minat dirinya dengan keberagaman teman di kelas.", "TRUE"],
  ["B-JD.1.6", "B", "Semester 1", "JD", "JD.1.6", "Murid merefleksikan minat dan kebutuhannya untuk memilih serta mengambil keputusan sederhana.", "TRUE"],
  ["B-JD.2.1", "B", "Semester 1", "JD", "JD.2.1", "Murid menjelaskan rutinitas harian dan pembiasaan positif di lingkungan rumah/keluarganya.", "TRUE"],
  ["B-JD.2.2", "B", "Semester 1", "JD", "JD.2.2", "Murid mengenali dan mengikuti tata tertib serta pembiasaan harian di satuan PAUD.", "TRUE"],
  ["B-JD.2.3", "B", "Semester 1", "JD", "JD.2.3", "Murid membedakan kebiasaan yang berlaku di lingkungan keluarga, sekolah, dan masyarakat.", "TRUE"],
  ["B-JD.2.4", "B", "Semester 2", "JD", "JD.2.4", "Murid menerapkan kebiasaan sopan santun dan budaya antre/bergiliran dalam berkegiatan.", "TRUE"],
  ["B-JD.2.5", "B", "Semester 2", "JD", "JD.2.5", "Murid menghubungkan kebiasaan baik di keluarga/sekolah dengan nilai-nilai kebaikan di masyarakat.", "TRUE"],
  ["B-JD.2.6", "B", "Semester 2", "JD", "JD.2.6", "Murid merefleksikan pentingnya menjaga kebiasaan positif di berbagai lingkungan untuk kebaikan bersama.", "TRUE"],
  ["B-JD.3.1", "B", "Semester 1", "JD", "JD.3.1", "Murid mengenali dan membedakan ragam emosi dasar (senang, sedih, marah, takut, gelisah).", "TRUE"],
  ["B-JD.3.2", "B", "Semester 1", "JD", "JD.3.2", "Murid mengekspresikan emosi secara wajar dan menceritakan penyebab emosi yang dirasakannya.", "TRUE"],
  ["B-JD.3.3", "B", "Semester 1", "JD", "JD.3.3", "Murid memilih dan menerapkan strategi regulasi emosi sederhana (tarik napas, menenangkan diri).", "TRUE"],
  ["B-JD.3.4", "B", "Semester 2", "JD", "JD.3.4", "Murid melakukan interaksi sosial positif dengan teman dan pendidik saat bermain bersama.", "TRUE"],
  ["B-JD.3.5", "B", "Semester 2", "JD", "JD.3.5", "Murid terbiasa berbagi, bergiliran, dan menyelesaikan konflik ringan dengan kata-kata yang baik.", "TRUE"],
  ["B-JD.3.6", "B", "Semester 2", "JD", "JD.3.6", "Murid berkolaborasi dalam tugas kelompok serta merefleksikan pentingnya hubungan sosial yang sehat.", "TRUE"],
  ["B-JD.4.1", "B", "Semester 1", "JD", "JD.4.1", "Murid memahami perannya sebagai anak di rumah serta sebagai murid dan teman di sekolah.", "TRUE"],
  ["B-JD.4.2", "B", "Semester 1", "JD", "JD.4.2", "Murid mengenali, menyepakati, dan mematuhi aturan/kesepakatan kelas yang dibuat bersama.", "TRUE"],
  ["B-JD.4.3", "B", "Semester 1", "JD", "JD.4.3", "Murid membedakan norma dan tata krama yang berlaku di berbagai tempat berbeda.", "TRUE"],
  ["B-JD.4.4", "B", "Semester 1", "JD", "JD.4.4", "Murid mengenal simbol-simbol kebangsaan Indonesia (Bendera Merah Putih, Garuda Pancasila, Lagu Indonesia Raya).", "TRUE"],
  ["B-JD.4.5", "B", "Semester 2", "JD", "JD.4.5", "Murid mengenal keberadaan negara lain, budaya, dan bahasa yang berbeda di dunia.", "TRUE"],
  ["B-JD.4.6", "B", "Semester 2", "JD", "JD.4.6", "Murid merefleksikan kesadaran bahwa dirinya merupakan bagian dari warga negara Indonesia dan warga dunia.", "TRUE"],
  ["B-JD.5.1", "B", "Semester 1", "JD", "JD.5.1", "Murid melakukan gerakan motorik kasar dasar (berlari, melompat, melempar, memanjat) dengan lancar.", "TRUE"],
  ["B-JD.5.2", "B", "Semester 1", "JD", "JD.5.2", "Murid mengontrol gerakan tubuh yang melibatkan kekuatan, keseimbangan, dan koordinasi fisik.", "TRUE"],
  ["B-JD.5.3", "B", "Semester 1", "JD", "JD.5.3", "Murid mengeksplorasi ragam tekstur (halus, kasar, basah, kering, lengket) melalui indera perabaan (taktil).", "TRUE"],
  ["B-JD.5.4", "B", "Semester 2", "JD", "JD.5.4", "Murid melakukan gerakan motorik halus presisi (menggunting, meronce, melipat, memegang alat tulis).", "TRUE"],
  ["B-JD.5.5", "B", "Semester 2", "JD", "JD.5.5", "Murid mempraktikkan keterampilan bina diri mandiri (memakai sepatu, mengancingkan baju, merapikan alat main).", "TRUE"],
  ["B-JD.5.6", "B", "Semester 2", "JD", "JD.5.6", "Murid mengoordinasikan fungsi gerak tubuh secara optimal untuk mendukung kemandirian berkegiatan.", "TRUE"],
  ["B-LMSTRS.1.1", "B", "Semester 1", "LMSTRS", "LMSTRS.1.1", "Murid mengenali dan menyimak informasi lisan serta melaksanakan instruksi majemuk (2–3 langkah).", "TRUE"],
  ["B-LMSTRS.1.2", "B", "Semester 1", "LMSTRS", "LMSTRS.1.2", "Murid mengomunikasikan perasaan, pikiran, dan pengalamannya secara lisan menggunakan kalimat terstruktur.", "TRUE"],
  ["B-LMSTRS.1.3", "B", "Semester 1", "LMSTRS", "LMSTRS.1.3", "Murid merespon dan membangun percakapan dua arah secara aktif, santun, dan bergantian.", "TRUE"],
  ["B-LMSTRS.1.4", "B", "Semester 2", "LMSTRS", "LMSTRS.1.4", "Murid menunjukkan minat dan partisipasi aktif dalam kegiatan membaca nyaring (read aloud) dan mengeksplorasi buku.", "TRUE"],
  ["B-LMSTRS.1.5", "B", "Semester 2", "LMSTRS", "LMSTRS.1.5", "Murid memahami makna simbol/cetakan dan mengidentifikasi bunyi huruf awal kata (kesadaran fonemik).", "TRUE"],
  ["B-LMSTRS.1.6", "B", "Semester 2", "LMSTRS", "LMSTRS.1.6", "Murid menunjukkan kemampuan pramenulis melalui coretan bermakna, meniru bentuk huruf, dan menulis nama diri.", "TRUE"],
  ["B-LMSTRS.2.1", "B", "Semester 1", "LMSTRS", "LMSTRS.2.1", "Murid membilang berurutan (1–20) dan menunjukkan kepekaan bilangan (korespondensi satu-satu & subitasi).", "TRUE"],
  ["B-LMSTRS.2.2", "B", "Semester 1 & 2", "LMSTRS", "LMSTRS.2.2", "Murid memahami konsep penggabungan (penjumlahan) dan pemisahan (pengurangan) benda konkret.", "TRUE"],
  ["B-LMSTRS.2.3", "B", "Semester 1", "LMSTRS", "LMSTRS.2.3", "Murid mengidentifikasi, melanjutkan, dan menciptakan pola berulang sederhana (A-B-A-B atau A-B-C).", "TRUE"],
  ["B-LMSTRS.2.4", "B", "Semester 2", "LMSTRS", "LMSTRS.2.4", "Murid mengenali dan membedakan bentuk geometri 2D (lingkaran, segitiga, persegi) dan 3D (kubus, bola, tabung).", "TRUE"],
  ["B-LMSTRS.2.5", "B", "Semester 2", "LMSTRS", "LMSTRS.2.5", "Murid mengidentifikasi konsep posisi/spasial (atas, bawah, dalam, luar, depan, belakang) dan arah.", "TRUE"],
  ["B-LMSTRS.2.6", "B", "Semester 2", "LMSTRS", "LMSTRS.2.6", "Murid mengukur benda dengan satuan tidak baku (jengkal, balok) serta mengenali konsep waktu (pagi/siang/malam, hari).", "TRUE"],
  ["B-LMSTRS.3.1", "B", "Semester 1", "LMSTRS", "LMSTRS.3.1", "Murid mengamati fenomena alam dan sosial di sekitarnya serta menyebutkan ciri-cirinya.", "TRUE"],
  ["B-LMSTRS.3.2", "B", "Semester 1", "LMSTRS", "LMSTRS.3.2", "Murid memahami dan menjelaskan hubungan sebab-akibat sederhana dari suatu kondisi/peristiwa.", "TRUE"],
  ["B-LMSTRS.3.3", "B", "Semester 1", "LMSTRS", "LMSTRS.3.3", "Murid menyampaikan alasan logis di balik pilihan, keputusan, atau tindakan yang diambilnya.", "TRUE"],
  ["B-LMSTRS.3.4", "B", "Semester 2", "LMSTRS", "LMSTRS.3.4", "Murid menemukan alternatif solusi untuk memecahkan masalah sederhana saat bermain.", "TRUE"],
  ["B-LMSTRS.3.5", "B", "Semester 2", "LMSTRS", "LMSTRS.3.5", "Murid menunjukkan rasa ingin tahu tinggi dengan aktif mengajukan pertanyaan tentang hal baru.", "TRUE"],
  ["B-LMSTRS.3.6", "B", "Semester 2", "LMSTRS", "LMSTRS.3.6", "Murid terlibat aktif dalam eksplorasi dan eksperimen sains sederhana (campur warna, terapung-tenggelam).", "TRUE"],
  ["B-LMSTRS.4.1", "B", "Semester 1", "LMSTRS", "LMSTRS.4.1", "Murid memahami fungsi alat/teknologi sederhana harian (gunting, sendok, sapu, kuas, krayon).", "TRUE"],
  ["B-LMSTRS.4.2", "B", "Semester 1", "LMSTRS", "LMSTRS.4.2", "Murid menggunakan teknologi sederhana dalam kehidupan harian secara aman dan bertanggung jawab.", "TRUE"],
  ["B-LMSTRS.4.3", "B", "Semester 1", "LMSTRS", "LMSTRS.4.3", "Murid menggunakan dan memodifikasi alat/bahan di sekitar untuk menyelesaikan masalah praktis.", "TRUE"],
  ["B-LMSTRS.4.4", "B", "Semester 2", "LMSTRS", "LMSTRS.4.4", "Murid merancang dan merekayasa karya dari bahan bekas/loose parts secara kreatif.", "TRUE"],
  ["B-LMSTRS.4.5", "B", "Semester 2", "LMSTRS", "LMSTRS.4.5", "Murid memanfaatkan media teknologi/digital (dengan pendampingan) untuk mencari informasi positif.", "TRUE"],
  ["B-LMSTRS.4.6", "B", "Semester 2", "LMSTRS", "LMSTRS.4.6", "Murid merefleksikan pentingnya penggunaan teknologi secara bijak dan merawat alat setelah digunakan.", "TRUE"],
  ["B-LMSTRS.5.1", "B", "Semester 1", "LMSTRS", "LMSTRS.5.1", "Murid mengeksplorasi berbagai media dan alat seni (cat air, krayon, bahan alam, alat musik buatan).", "TRUE"],
  ["B-LMSTRS.5.2", "B", "Semester 1", "LMSTRS", "LMSTRS.5.2", "Murid mengeksplorasi ragam proses seni (seni rupa, musik, olah vokal, gerak tari, dan drama/peran).", "TRUE"],
  ["B-LMSTRS.5.3", "B", "Semester 1", "LMSTRS", "LMSTRS.5.3", "Murid mengekspresikan imajinasi, ide, dan perasaannya secara bebas melalui karya seni visual.", "TRUE"],
  ["B-LMSTRS.5.4", "B", "Semester 2", "LMSTRS", "LMSTRS.5.4", "Murid mengekspresikan diri melalui olah tubuh/gerakan tari dan memainkan irama musik sederhana.", "TRUE"],
  ["B-LMSTRS.5.5", "B", "Semester 2", "LMSTRS", "LMSTRS.5.5", "Murid membuat karya seni orisinal hasil kreasi sendiri dari gabungan berbagai media.", "TRUE"],
  ["B-LMSTRS.5.6", "B", "Semester 2", "LMSTRS", "LMSTRS.5.6", "Murid memberikan respon positif dan mengapresiasi hasil karya seni milik sendiri maupun teman sebayanya.", "TRUE"]
];
