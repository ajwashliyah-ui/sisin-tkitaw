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
