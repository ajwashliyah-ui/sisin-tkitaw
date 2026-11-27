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
