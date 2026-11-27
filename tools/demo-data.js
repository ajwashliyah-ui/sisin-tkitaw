/* Data contoh untuk preview.html dan pengujian. Tidak ikut ke Apps Script. */
function isiDataContoh_() {
  var kini = new Date().toISOString();
  var bln = periodeKini_();
  isiJikaKosong_('Users', [
    ['U001','admin',buatHash_('Admin#123'),'ADMIN','Admin Sekolah (contoh)','','YA'],
    ['U002','guru.a',buatHash_('Guru#123'),'GURU','Ustazah Aisyah (contoh)','','YA'],
    ['U003','guru.b',buatHash_('Guru#123'),'GURU','Ustazah Fatimah (contoh)','','YA'],
    ['U004','ortu.hasan',buatHash_('Ortu#123'),'ORTU','Orang Tua Hasan (contoh)','','YA'],
    ['U005','ortu.zahra',buatHash_('Ortu#123'),'ORTU','Orang Tua Zahra (contoh)','','YA']
  ]);
  var taId = pengaturan_().tahun_ajaran_aktif;
  cari_('Kelas', {}).forEach(function (k) {
    k.wali_kelas_id = k.nama_kelas === 'Kelas A' ? 'U002' : 'U003';
    simpan_('Kelas', k);
  });
  setPengaturan_('kode_aktivasi', '');
  isiJikaKosong_('Siswa', [
    ['S001','CONTOH-001','Hasan (contoh)','L','2021-09-10','U004','Kelas A','Aktif','',''],
    ['S002','CONTOH-002','Zahra (contoh)','P','2020-08-22','U005','Kelas B','Aktif','TRACK_2','']
  ]);
  isiJikaKosong_('RiwayatKelas', [
    ['R001','S001',taId,'Kelas A','U002','Berjalan','A','','',''],
    ['R002','S002',taId,'Kelas B','U003','Berjalan','B','','','']
  ]);
  var antro = [], lalu = [geserBulan_(bln, -2), geserBulan_(bln, -1), bln];
  [['S001','L','2021-09-10',[16.1,16.4,16.7],[103,103.6,104.3],50,15.6],
   ['S002','P','2020-08-22',[18.2,18.4,18.4],[110,110.5,111],50,16]].forEach(function (s) {
    lalu.forEach(function (p, i) {
      var usia = usiaBulan_(s[2], p);
      var h = analisisAntro_(s[1], usia, s[3][i], s[4][i], s[5], s[6], i ? s[3][i - 1] : null);
      antro.push(['AN' + s[0] + i, s[0], taId, p, String(usia), String(s[3][i]), String(s[4][i]), String(s[5]), String(s[6]), h.status, h.kode, 'Data contoh.', kini]);
    });
  });
  isiJikaKosong_('Antropometri', antro);
  seedHarian_(bln, kini);
}

/** Contoh catatan pada hari sekolah bulan berjalan, sampai hari ini. */
function seedHarian_(bln, kini) {
  var taId = pengaturan_().tahun_ajaran_aktif;
  var hari = [], hariIni = hariIni_();
  for (var d = 1; d <= 31; d++) {
    var t = bln + '-' + ('0' + d).slice(-2);
    if (t <= hariIni && hariSekolah_(t)) hari.push(t);
  }
  var log = [], hadir = [], kaih = [], n = 0;
  var materi = {
    S001: ['Hasan (contoh)', 'Kelas A', [['Literasi','Huruf','HRF-01','a, i, u',''], ['Literasi','Suku Kata','SKM-01','ba, bi, bu',''], ['Hijaiyah_Iqra','Iqra','IQR-1A','اَ (A), بَ (Ba)','Hal. '], ['Ibadah','Doa Harian','DOA-01','Sebelum Makan','']]],
    S002: ['Zahra (contoh)', 'Kelas B', [['Literasi','Kata','KTL-02','i-kan, ba-lon',''], ['Literasi','Kata','KTL-07','bu-nga, si-nga',''], ['Hijaiyah_Iqra','Iqra','IQR-2A','Sambung 2 Huruf (بَتَ)','Hal. '], ['Ibadah','Surat Pendek','SRT-01','QS. Al-Ikhlas','']]]
  };
  var status = ['Mulai Mengenal', 'Perlu Latihan', 'Perlu Latihan', 'Lancar', 'Lancar'];
  Object.keys(materi).forEach(function (id, x) {
    var m = materi[id];
    hari.forEach(function (t, i) {
      var b = m[2][i % m[2].length];
      var tahap = Math.min(4, Math.floor(i * 5 / hari.length) + x);
      log.push(['LG' + (++n), t, id, m[0], m[1], b[0], b[1], b[2], b[3], b[4] ? b[4] + (i + 1) : '', status[tahap], '', 'Guru (contoh)', kini, taId]);
      hadir.push(['H' + n, t, bln, semester_(t), taId, id, m[0], m[1], i === 3 && x === 0 ? 'SAKIT' : 'HADIR', 'Guru (contoh)', kini]);
    });
    for (var d = 1; d <= Number(hariIni.slice(8)); d++) {
      var tgl = bln + '-' + ('0' + d).slice(-2);
      kaih.push(['K' + id + d, id, taId, tgl, bln, 'YA', 'YA', d % 3 ? 'YA' : '', 'YA', 'YA', d % 2 ? 'YA' : '', d % 4 ? '' : 'YA', kini]);
    }
  });
  isiJikaKosong_('Log_Materi_Harian', log);
  isiJikaKosong_('DaftarHadir', hadir);
  isiJikaKosong_('KAIH_Harian', kaih);
  if (hari.length) {
    isiJikaKosong_('Catatan_Harian', [['C1', hari[hari.length - 1], 'S002', taId, 'Zahra bersemangat membaca hari ini.', 'Guru (contoh)', kini]]);
  }
}
