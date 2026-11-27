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

