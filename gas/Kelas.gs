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
