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
