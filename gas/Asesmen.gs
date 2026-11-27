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
