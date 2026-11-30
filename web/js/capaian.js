/** Laporan capaian pembelajaran per semester untuk Admin dan Guru, beserta cetakan A4. */
(function () {
  var TAB = [['diri', 'Data diri'], ['elemen', 'Capaian elemen'], ['projek', 'Projek & kebiasaan'], ['foto', 'Foto'], ['akhir', 'Saran & pengesahan']];
  var DIRI = [['nama_panggilan', 'Nama panggilan'], ['nisn', 'NISN'], ['tempat_lahir', 'Tempat lahir'], ['agama', 'Agama'], ['anak_ke', 'Anak ke-'],
    ['nama_ayah', 'Nama ayah'], ['nama_ibu', 'Nama ibu'], ['pekerjaan_ayah', 'Pekerjaan ayah'], ['pekerjaan_ibu', 'Pekerjaan ibu'], ['alamat', 'Alamat orang tua/wali']];
  var ELEMEN = ['NABP', 'JD', 'LMSTRS'];
  var SEBUT = { SB: 'Sangat Baik', B: 'Baik', C: 'Cukup' };

  // Lebar, tinggi, margin (mm), dan ukuran huruf dasar tiap kertas.
  var KERTAS = { F5: [165, 215, 9, 8.5], F4: [215, 330, 14, 10.5], A4: [210, 297, 12, 10] };

  function kertasTersimpan() {
    try { var k = localStorage.getItem('kertas_capaian_2'); return KERTAS[k] ? k : 'F4'; } catch (x) { return 'F4'; }
  }

  function e(v) { return UI.esc(v); }
  function romawi(semester) { return semester === 'Semester 1' ? 'I' : 'II'; }
  function usia(tingkat) { return tingkat === 'A' ? '4–5 Tahun' : '5–6 Tahun'; }
  function tglPanjang(t) { return t ? new Date(t + 'T00:00:00Z').toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : ''; }

  // Aturan yang sama dengan hasilElemen_ di server.
  function hasil(d, elemen) {
    var list = d.indikator.filter(function (a) { return a.elemen === elemen; }), n = { C: 0, B: 0, SB: 0 };
    list.forEach(function (a) { var v = d.isi.atp[a.kode]; if (v) n[v]++; });
    var dinilai = n.C + n.B + n.SB, rata = dinilai ? (n.C + 2 * n.B + 3 * n.SB) / dinilai : 0;
    return { n: n, dinilai: dinilai, total: list.length, predikat: !list.length || dinilai < Math.ceil(list.length / 2) ? '' : rata >= 2.5 ? 'SB' : rata >= 1.75 ? 'B' : 'C' };
  }

  function lengkapiIsi(d) {
    var i = d.isi, baru = !d.tersimpan, b = d.bukti;
    i.atp = i.atp || {};
    i.refleksi = i.refleksi || {};
    i.ekskul = i.ekskul || {};
    i.minat = i.minat || [];
    i.minat_catatan = i.minat_catatan || '';
    i.saran_ekskul = i.saran_ekskul || '';
    [['dimensi', 8], ['mendalam', 3], ['kaih', 7]].forEach(function (x) {
      i[x[0]] = i[x[0]] || [];
      while (i[x[0]].length < x[1]) i[x[0]].push('');
    });
    ['tb', 'bb', 'sakit', 'izin', 'alpa', 'saran', 'kesimpulan', 'tanggal', 'nip_guru'].forEach(function (k) { i[k] = i[k] || ''; });
    // Angka dari catatan harian hanya mengisi laporan yang belum pernah disimpan.
    if (baru) {
      if (b.antro) { i.tb = b.antro.tb; i.bb = b.antro.bb; }
      if (b.hadir.total) { i.sakit = String(b.hadir.sakit); i.izin = String(b.hadir.izin); i.alpa = String(b.hadir.alpa); }
      i.tanggal = Aplikasi.sekolah().hari_ini;
    }
  }

  function grafik(d) {
    return ELEMEN.map(function (el) {
      var h = hasil(d, el), lalu = d.sebelumnya && d.sebelumnya[el];
      var pot = function (k) { return h.n[k] ? '<i class="cp-' + k + '" style="flex:' + h.n[k] + '">' + k + ' ' + h.n[k] + '</i>' : ''; };
      var kosong = h.total - h.dinilai;
      return '<div class="cp-lacak"><h3>' + e(d.acuan.elemen[el].nama) + '</h3><p>' + (h.predikat ? '<strong>' + SEBUT[h.predikat] + '</strong> · ' : '') + h.dinilai + ' dari ' + h.total + ' indikator dinilai' +
        (lalu && lalu.predikat ? ' · Semester I: ' + SEBUT[lalu.predikat] : '') + '</p><div class="cp-batang">' + pot('SB') + pot('B') + pot('C') + (kosong ? '<i class="cp-kosong" style="flex:' + kosong + '">belum ' + kosong + '</i>' : '') + '</div></div>';
    }).join('');
  }

  function baris(kunci, judul, ket, pilihan, nilai) {
    return '<div class="cp-baris"><div><p>' + judul + '</p>' + (ket ? '<small>' + ket + '</small>' : '') + '</div>' + UI.segmen(kunci, pilihan, nilai, 'cp-nilai') + '</div>';
  }

  function teksPanjang(nama, label, nilai, baris_, maks) {
    return '<label class="isian"><span>' + e(label) + '</span><textarea name="' + nama + '" rows="' + baris_ + '" maxlength="' + maks + '">' + e(nilai) + '</textarea></label>';
  }

  function catatanElemen(d, el) {
    var list = d.bukti.anekdot.map(function (a) { return ['Anekdot', a]; }).concat(d.bukti.karya.map(function (a) { return ['Hasil karya', a]; }));
    if (!list.length) return '<p class="catatan">Belum ada catatan anekdot atau hasil karya pada semester ini.</p>';
    return '<details class="cp-bukti"><summary>Catatan anekdot dan hasil karya semester ini (' + list.length + ')</summary><ul>' + list.map(function (x) {
      return '<li><strong>' + e(x[0] + ', ' + UI.tanggal(x[1].tanggal)) + '</strong> ' + e(x[1].teks) + (x[1][el] ? '<br><em>Analisis: ' + e(x[1][el]) + '</em>' : '') + '</li>';
    }).join('') + '</ul></details>';
  }

  function panelDiri(d) {
    var s = d.siswa;
    return '<section class="kartu"><h2>Keterangan diri anak</h2><p class="catatan">Terisi dari impor Dapodik di menu Siswa. Lengkapi atau betulkan di sini bila ada yang kosong.</p>' +
      '<dl class="cp-pasti"><div><dt>Nama lengkap</dt><dd>' + e(s.nama_anak) + '</dd></div><div><dt>NIS</dt><dd>' + e(s.nis) + '</dd></div><div><dt>Tanggal lahir</dt><dd>' + e(tglPanjang(s.tanggal_lahir)) + '</dd></div><div><dt>Jenis kelamin</dt><dd>' + (s.jenis_kelamin === 'L' ? 'Laki-laki' : 'Perempuan') + '</dd></div></dl>' +
      '<div class="kisi cp-diri">' + DIRI.map(function (f) { return UI.isian({ n: f[0], l: f[1], t: f[0] === 'alamat' ? 'textarea' : 'text' }, s[f[0]]); }).join('') + '</div></section>';
  }

  function panelElemen(d) {
    var usul = Object.keys(d.bukti.ceklis).filter(function (k) { return !d.isi.atp[k] && d.indikator.some(function (a) { return a.kode === k; }); }).length;
    var kepala = '<section class="kartu"><p>C: masih dibimbing. B: mandiri, belum konsisten. SB: konsisten dan bisa memberi contoh. Ketuk pilihan yang sama sekali lagi untuk mengosongkan.</p>' +
      (usul ? '<button type="button" class="tbl polos" data-usul="atp">Isi ' + usul + ' indikator kosong dari ceklis</button><p class="catatan">Sudah muncul diusulkan B, belum muncul diusulkan C. SB tetap Anda tentukan.</p>' : '') + '</section>';
    return kepala + ELEMEN.map(function (el, n) {
      var a = d.acuan.elemen[el];
      var isi = a.sub.map(function (sub, i) {
        var list = d.indikator.filter(function (x) { return x.elemen === el && x.sub === i + 1; });
        if (!list.length) return '';
        return '<h3 class="cp-sub">Subelemen ' + (i + 1) + '</h3><p class="catatan">' + e(sub[1]) + '</p>' + list.map(function (x) {
          var c = d.bukti.ceklis[x.kode];
          return baris('atp|' + x.kode, '<b>' + e(x.kode) + '</b> ' + e(x.teks), c ? 'Ceklis: ' + e(c.terakhir.toLowerCase()) + ', ' + e(UI.tanggal(c.tanggal)) + ' (' + (c.muncul + c.belum) + ' pengamatan)' : '', ['C', 'B', 'SB'], d.isi.atp[x.kode]);
        }).join('');
      }).join('');
      return '<section class="kartu"><h2>' + (n + 1) + '. ' + e(a.nama) + '</h2>' + (isi || UI.kosong('Tidak ada indikator aktif. Periksa tab Master_ATP.')) +
        catatanElemen(d, el) + teksPanjang('refleksi|' + el, 'Refleksi guru', d.isi.refleksi[el] || '', 5, 1500) + '</section>';
    }).join('');
  }

  function panelProjek(d) {
    var a = d.acuan, k = d.bukti.kebiasaan;
    var usul = k.filter(function (x, i) { return x.usul && !d.isi.kaih[i]; }).length;
    var grup = function (judul, kunci, list, pilihan) {
      return '<section class="kartu"><h2>' + judul + '</h2>' + list.map(function (x, i) { return baris(kunci + '|' + i, e(x[0]), e(x[1]), pilihan, d.isi[kunci][i]); }).join('') + '</section>';
    };
    return grup('Projek / kokurikuler: 8 dimensi profil lulusan', 'dimensi', a.dimensi, ['C', 'B', 'SB']) +
      '<section class="kartu"><h2>7 Kebiasaan Anak Indonesia Hebat</h2><p>A: amat baik. B: baik. C: cukup. D: kurang.</p>' +
      (usul ? '<button type="button" class="tbl polos" data-usul="kaih">Isi ' + usul + ' kebiasaan kosong dari catatan 7 KAIH</button><p class="catatan">A bila tercatat 85% hari atau lebih, B 70%, C 50%, di bawahnya D.</p>' : '') +
      a.kebiasaan.map(function (n, i) {
        return baris('kaih|' + i, e(n), k[i].hari ? 'Tercatat ' + k[i].ya + ' dari ' + k[i].hari + ' hari (' + k[i].persen + '%)' + (i === 4 ? ', dari kolom gemar belajar' : '') : 'Belum ada catatan harian', ['A', 'B', 'C', 'D'], d.isi.kaih[i]);
      }).join('') + '</section>' +
      grup('Pengalaman pembelajaran mendalam', 'mendalam', a.mendalam, ['C', 'B', 'SB']) +
      panelEkskul(d);
  }

  function panelEkskul(d) {
    var i = d.isi;
    var ikut = d.ekskul.filter(function (x) { return x.ikut; });
    var tidak = d.ekskul.filter(function (x) { return !x.ikut; }).map(function (x) { return x.nama; });
    return '<section class="kartu"><h2>Minat dan bakat yang teramati</h2><p class="catatan">Centang yang terlihat pada anak. Dipakai bersama nilai asesmen untuk menyusun saran ekskul.</p><div class="eks-minat">' +
      d.acuan.minat.map(function (m) { return '<label class="saklar"><input type="checkbox" data-minat="' + m[0] + '"' + (i.minat.indexOf(m[0]) >= 0 ? ' checked' : '') + '> ' + e(m[1]) + '</label>'; }).join('') + '</div>' +
      UI.isian({ n: 'minat_catatan', l: 'Catatan bakat (opsional)', attr: 'maxlength="300"' }, i.minat_catatan) + '</section>' +
      '<section class="kartu"><h2>Ekstrakurikuler</h2><p class="catatan">Keanggotaan diatur Admin di menu Ekskul. A: amat baik. B: baik. C: cukup. D: kurang.</p>' +
      (ikut.length ? ikut.map(function (x) { return baris('ekskul|' + x.id, e(x.nama), e(x.bidang), ['A', 'B', 'C', 'D'], i.ekskul[x.id]); }).join('') : UI.kosong('Anak ini belum terdaftar di ekskul mana pun pada semester ini.')) +
      (tidak.length ? '<p class="catatan">Tidak diikuti: ' + e(tidak.join(', ')) + '</p>' : '') + '</section>';
  }

  function kotakFoto(d, slot, judul) {
    var url = d.foto[slot];
    return '<figure data-slot="' + slot + '">' + (url ? '<img src="' + e(API.foto(url)) + '" alt="' + e(judul) + '" width="400" height="300" loading="lazy">' : '<div class="tanpa-foto">Belum ada foto</div>') +
      '<figcaption>' + e(judul) + '</figcaption><div class="baris-aksi"><label class="tbl polos kecil unggah">' + (url ? 'Ganti' : 'Unggah') + '<input type="file" accept="image/*" aria-label="Unggah ' + e(judul) + '"></label>' +
      (url ? '<button type="button" class="teks-tbl" data-hapus-foto>Hapus</button>' : '') + '</div></figure>';
  }

  function panelFoto(d) {
    return '<section class="kartu"><h2>Pas foto 3 x 4</h2><div class="galeri">' + kotakFoto(d, 'pas', 'Pas foto') + '</div></section>' + ELEMEN.map(function (el) {
      var a = d.acuan.elemen[el];
      return '<section class="kartu"><h2>Dokumentasi: ' + e(a.nama) + '</h2><div class="galeri">' + a.foto.map(function (j, i) { return kotakFoto(d, el + '-' + (i + 1), j); }).join('') + '</div></section>';
    }).join('');
  }

  function panelAkhir(d) {
    var i = d.isi, h = d.bukti.hadir, an = d.bukti.antro;
    var angka = function (n, l) { return UI.isian({ n: n, l: l, attr: 'inputmode="decimal"' }, i[n]); };
    return '<section class="kartu"><h2>Pertumbuhan dan kehadiran</h2><div class="kisi">' + angka('tb', 'Tinggi badan (cm)') + angka('bb', 'Berat badan (kg)') + angka('sakit', 'Sakit (hari)') + angka('izin', 'Izin (hari)') + angka('alpa', 'Alpa (hari)') + '</div>' +
      '<p class="catatan">' + (an ? 'Pengukuran terakhir ' + e(UI.bulan(an.periode)) + ': ' + e(an.tb) + ' cm, ' + e(an.bb) + ' kg. ' : 'Belum ada pengukuran semester ini. ') +
      (h.total ? 'Daftar hadir: ' + h.total + ' hari tercatat, sakit ' + h.sakit + ', izin ' + h.izin + ', alpa ' + h.alpa + '.' : 'Belum ada daftar hadir semester ini.') + '</p></section>' +
      '<section class="kartu"><h2>Saran dan kesimpulan untuk orang tua</h2><p>Draf disusun dari nilai yang sudah Anda isi. Baca ulang dan sesuaikan dengan pengamatan Anda sebelum dicetak.</p>' +
      '<button type="button" class="tbl" data-susun>Susun draf dari nilai</button><p class="catatan">Mengisi refleksi tiap elemen, saran di rumah, dan kesimpulan.</p>' +
      teksPanjang('saran', 'Saran dan rekomendasi kegiatan di rumah', i.saran, 8, 2500) + teksPanjang('kesimpulan', 'Kesimpulan akhir', i.kesimpulan, 6, 1800) +
      '<h3>Saran ekskul</h3><p class="cp-otomatis">' + e(d.rekomendasi_ekskul || 'Tidak ada saran otomatis untuk saat ini. Diperbarui setiap kali laporan disimpan.') + '</p>' +
      teksPanjang('saran_ekskul', 'Tulis sendiri bila ingin mengganti saran ekskul (opsional)', i.saran_ekskul, 3, 1200) + '</section>' +
      '<section class="kartu"><h2>Pengesahan</h2><div class="kisi">' + UI.isian({ n: 'tanggal', l: 'Tanggal rapor', t: 'date' }, i.tanggal) + UI.isian({ n: 'nip_guru', l: 'NIP / NUPTK guru' }, i.nip_guru) + '</div>' +
      '<p class="catatan">Guru kelompok: ' + e(d.wali || 'wali kelas belum ditetapkan') + '. Tanda tangan guru ' + (Ttd.sah(d.ttd.wali) ? 'sudah ada' : 'belum diunggah') + ', kepala sekolah ' + (Ttd.sah(d.ttd.kepala) ? 'sudah ada' : 'belum diunggah') + '.</p></section>';
  }

  /** Susunan cetak mengikuti urutan buku laporan sekolah. Tiap bagian .cp-hal mengisi satu lembar. */
  function lembar(d, kertas) {
    var s = d.siswa, i = d.isi, a = d.acuan, sek = Aplikasi.sekolah(), smt = romawi(d.semester);
    var kelompok = 'Kelompok ' + d.tingkat, k = KERTAS[kertas];
    var hal = function (isi, kelas) { return '<section class="cp-hal ' + (kelas || '') + '">' + isi + '</section>'; };
    var judul = function (no, teks) { return '<h2 class="cp-judul">' + (no ? '<b>' + no + '</b>' : '') + '<span>' + teks + '</span></h2>'; };
    var tabel = function (kepala, badan, kelas) { return '<table class="' + (kelas || '') + '">' + (kepala ? '<thead><tr>' + kepala.map(function (x) { return '<th>' + x + '</th>'; }).join('') + '</tr></thead>' : '') + '<tbody>' + badan + '</tbody></table>'; };
    var pasangan = function (list) { return list.map(function (x) { return '<tr><th>' + x[0] + '</th><td>' + x[1] + '</td></tr>'; }).join(''); };
    var centang = function (pilihan, nilai) { return pilihan.map(function (p) { return '<td class="cek">' + (nilai === p ? '<i>✓</i>' : '') + '</td>'; }).join(''); };
    var img = function (url, alt) { return url ? '<img src="' + e(API.foto(url)) + '" alt="' + e(alt) + '">' : ''; };
    var ttd = function (atas, jabatan, nama, gambar, bawah) {
      return '<div><p>' + atas + '</p><p>' + jabatan + '</p><div class="r-ruang">' + (Ttd.sah(gambar) ? '<img class="r-coretan" src="' + gambar + '" alt="Tanda tangan">' : '') + '</div><p class="r-nama">' + (nama ? e(nama) : '(..........................................)') + '</p><p>' + (bawah || '') + '</p></div>';
    };
    var tempatTanggal = e((sek.kota || '') + ', ' + (tglPanjang(i.tanggal) || '....................'));
    var kepsek = function (atas) { return ttd(atas, 'Kepala Sekolah ' + e(sek.nama_sekolah), sek.kepala_sekolah, d.ttd.kepala, 'NIP / NUPTK: -'); };
    var kotakTeks = function (label, teks, kelas) { return '<div class="cp-kotakteks ' + (kelas || '') + '"><h3>' + label + '</h3><p>' + e(teks || '-') + '</p></div>'; };

    var sampul = hal('<div class="cp-bingkai"><div><img class="cp-logo" src="assets/logo.png" alt="Lambang sekolah"><h2>' + e(sek.nama_sekolah) + '</h2></div>' +
      '<div><h1>LAPORAN CAPAIAN<br>PEMBELAJARAN</h1><p class="cp-pita">Semester ' + smt + ' · Tahun Pelajaran ' + e(d.nama_ta) + '</p><p>PAUD ' + kelompok + ' (' + usia(d.tingkat) + ') · Fase Fondasi</p></div>' +
      '<div class="cp-nama"><p>Nama Peserta Didik</p><strong>' + e(s.nama_anak) + '</strong><p>NISN / NIS</p><strong>' + e((s.nisn || '-') + ' / ' + s.nis) + '</strong></div>' +
      '<p class="cp-alamat">' + e(sek.alamat_sekolah) + '<br>NPSN ' + e(sek.npsn) + '</p></div>', 'cp-sampul');

    var petunjuk = hal(judul('', 'Petunjuk Penggunaan dan Penilaian') + '<h3>A. Petunjuk Penggunaan Buku Laporan</h3><ol>' +
      ['Buku Laporan Capaian Pembelajaran Anak Didik Taman Kanak-Kanak ' + kelompok + ' (usia ' + usia(d.tingkat) + ') ini digunakan untuk melaporkan perkembangan peserta didik pada akhir Semester ' + smt + '.',
        'Apabila peserta didik pindah sekolah, buku ini dibawa oleh peserta didik untuk dipergunakan di sekolah baru dengan meninggalkan arsip di sekolah asal.',
        'Pengisian dilakukan oleh guru kelompok dengan memberi tanda ceklis (✓) pada kolom tingkat ketercapaian indikator Alur Tujuan Pembelajaran (ATP) serta menuliskan narasi refleksi perkembangan anak secara autentik.',
        'Penilaian dilakukan secara kualitatif dan autentik berdasarkan catatan hasil karya, catatan anekdot, skala capaian harian, observasi, unjuk kerja, percakapan, dan penugasan.',
        'Buku Laporan dilengkapi dengan pas foto peserta didik ukuran 3 x 4 cm.',
        'Lembar pada halaman akhir diisi dengan catatan penting perkembangan peserta didik serta tanggapan orang tua/wali.'].map(function (x) { return '<li>' + x + '</li>'; }).join('') +
      '</ol><h3>B. Petunjuk Penilaian</h3><p><b>I. Intrakurikuler (ATP), kokurikuler/projek, dan pembelajaran mendalam</b></p>' + tabel(['Predikat', 'Kriteria'], pasangan([
        ['C (Cukup)', 'Anak masih harus diingatkan dan dibimbing pendidik untuk memunculkan perilaku atau kompetensi yang diharapkan.'], ['B (Baik)', 'Anak dapat melakukan sendiri tanpa dicontohkan, namun kemunculannya belum konsisten.'], ['SB (Sangat Baik)', 'Anak konsisten dan mandiri, serta mampu membantu atau memberi contoh kepada teman.']])) +
      '<p><b>II. Ekstrakurikuler dan 7 Kebiasaan Anak Indonesia Hebat</b></p>' + tabel(['Predikat', 'Kriteria'], pasangan([
        ['A', 'Amat Baik: terbiasa secara konsisten dan antusias.'], ['B', 'Baik: sudah terbiasa melakukan dengan baik secara mandiri.'], ['C', 'Cukup: mulai terbiasa, masih memerlukan pengingat.'], ['D', 'Kurang: memerlukan pembiasaan dan pendampingan bersama orang tua.']])));

    var dataDiri = [['1.', 'Nama Lengkap', s.nama_anak], ['', 'Nama Panggilan', s.nama_panggilan], ['2.', 'NISN / NIS', (s.nisn || '-') + ' / ' + s.nis],
      ['3.', 'Tempat, Tanggal Lahir', (s.tempat_lahir ? s.tempat_lahir + ', ' : '') + tglPanjang(s.tanggal_lahir)], ['4.', 'Jenis Kelamin', s.jenis_kelamin === 'L' ? 'Laki-laki' : 'Perempuan'],
      ['5.', 'Agama', s.agama], ['6.', 'Anak ke-', s.anak_ke], ['7.', 'Nama Orang Tua / Wali', s.nama_ayah || s.nama_ibu ? '' : d.nama_ortu], ['', 'a. Ayah', s.nama_ayah], ['', 'b. Ibu', s.nama_ibu],
      ['8.', 'Pekerjaan Orang Tua / Wali', ''], ['', 'a. Ayah', s.pekerjaan_ayah], ['', 'b. Ibu', s.pekerjaan_ibu], ['9.', 'Alamat Orang Tua / Wali', s.alamat]];
    var identitas = hal(judul('', 'Identitas Satuan Pendidikan') + tabel(null, pasangan([['Nama Sekolah', e(sek.nama_sekolah)], ['NPSN', e(sek.npsn)], ['Alamat Lengkap', e(sek.alamat_sekolah)]])) +
      judul('', 'Keterangan Diri Anak') + tabel(['No.', 'Data Peserta Didik', 'Keterangan'], dataDiri.map(function (x) { return '<tr><td>' + x[0] + '</td><td>' + x[1] + '</td><td>' + e(x[2] || '') + '</td></tr>'; }).join(''), 'cp-biodata') +
      '<div class="cp-pas"><div class="cp-kotak">' + (img(d.foto.pas, 'Pas foto') || 'Pas Foto<br>3 x 4 cm') + '</div><div class="cp-ttd">' + kepsek(tempatTanggal) + '</div></div>');

    var elemen = ELEMEN.map(function (el, n) {
      var x = a.elemen[el], badan = '', h = hasil(d, el);
      x.sub.forEach(function (sub, j) {
        var list = d.indikator.filter(function (y) { return y.elemen === el && y.sub === j + 1; });
        if (!list.length) return;
        badan += '<tr class="cp-grup"><th>Subelemen ' + (j + 1) + '</th><th colspan="4">' + e(sub[1]) + '</th></tr>' + list.map(function (y) {
          return '<tr><td class="cp-kode">' + e(y.kode) + '</td><td>' + e(y.teks) + '</td>' + centang(['C', 'B', 'SB'], i.atp[y.kode]) + '</tr>';
        }).join('');
      });
      var kepala = n ? '' : '<h2 class="cp-utama">LAPORAN CAPAIAN PEMBELAJARAN · SEMESTER ' + smt + ' ' + kelompok.toUpperCase() + '</h2>' + tabel(null,
        '<tr><th>Nama Peserta Didik</th><td>' + e(s.nama_anak) + '</td><th>Kelompok / Usia</th><td>' + kelompok + ' (' + usia(d.tingkat) + ')</td></tr>' +
        '<tr><th>Tahun Pembelajaran</th><td>' + e(d.nama_ta) + ' · Semester ' + smt + '</td><th>Tinggi Badan</th><td>' + e(i.tb || '........') + ' cm</td></tr>' +
        '<tr><th>Fase</th><td>Fase Fondasi</td><th>Berat Badan</th><td>' + e(i.bb || '........') + ' kg</td></tr>', 'cp-info');
      return hal(kepala + judul(n + 1, 'Elemen ' + e(x.nama) + ' (' + el + ')') + tabel(['Kode ATP', 'Subelemen &amp; Indikator Ketercapaian', 'C', 'B', 'SB'], badan, 'cp-atp') +
        kotakTeks('Refleksi Guru Semester ' + smt + (h.predikat ? ' · Capaian ' + SEBUT[h.predikat] : ''), i.refleksi[el], 'cp-simpul'), 'cp-' + el);
    }).join('');

    var daftar = function (kepala, list, nilai, pilihan, isiBaris) {
      return tabel(['No.'].concat(kepala, pilihan), list.map(function (x, n) { return '<tr><td class="cp-no">' + (n + 1) + '</td>' + isiBaris(x) + centang(pilihan, nilai(x, n)) + '</tr>'; }).join(''), 'cp-atp');
    };
    var projek = hal(judul(4, 'Projek / Kokurikuler: 8 Dimensi Profil Lulusan') + daftar(['Dimensi', 'Muatan Nilai / Subdimensi'], a.dimensi, function (x, n) { return i.dimensi[n]; }, ['C', 'B', 'SB'], function (x) { return '<td><b>' + e(x[0]) + '</b></td><td>' + e(x[1]) + '</td>'; }) +
      judul(5, '7 Kebiasaan Anak Indonesia Hebat') + daftar(['Bidang Pengembangan Kebiasaan'], a.kebiasaan, function (x, n) { return i.kaih[n]; }, ['A', 'B', 'C', 'D'], function (x) { return '<td>' + e(x) + '</td>'; }) +
      judul(6, 'Pengalaman Pembelajaran Mendalam') + daftar(['Aspek Pengalaman Belajar'], a.mendalam, function (x, n) { return i.mendalam[n]; }, ['C', 'B', 'SB'], function (x) { return '<td><b>' + e(x[0]) + ':</b> ' + e(x[1]) + '</td>'; }));

    var minat = a.minat.filter(function (m) { return i.minat.indexOf(m[0]) >= 0; }).map(function (m) { return m[1]; });
    var saranEkskul = i.saran_ekskul || d.rekomendasi_ekskul;
    var ekskul = judul(7, 'Muatan Lokal / Ekstrakurikuler') + (d.ekskul.length ? daftar(['Kegiatan', 'Bidang Pengembangan', 'Status'], d.ekskul, function (x) { return x.ikut ? i.ekskul[x.id] : ''; }, ['A', 'B', 'C', 'D'], function (x) {
      return '<td><b>' + e(x.nama) + '</b></td><td>' + e(x.bidang) + '</td><td class="' + (x.ikut ? 'cp-ikut' : 'cp-tidak') + '">' + (x.ikut ? 'Ikut' : 'Tidak ikut') + '</td>';
    }) : '<p>Belum ada kegiatan ekstrakurikuler pada semester ini.</p>') +
      (minat.length || i.minat_catatan ? '<p><b>Minat dan bakat teramati:</b> ' + e(minat.concat(i.minat_catatan ? [i.minat_catatan] : []).join('; ')) + '</p>' : '') +
      (saranEkskul ? kotakTeks('Saran ekstrakurikuler', saranEkskul) : '');

    var kartuHasil = '<div class="cp-hasil">' + ELEMEN.map(function (el) {
      var h = hasil(d, el);
      return '<div class="cp-' + el + '"><p>' + e(a.elemen[el].nama) + '</p><strong>' + (h.predikat ? SEBUT[h.predikat] : 'Belum cukup data') + '</strong><p>SB ' + h.n.SB + ' · B ' + h.n.B + ' · C ' + h.n.C + '</p></div>';
    }).join('') + '</div>';
    var butir = String(i.saran || '').split('\n').map(function (x) { return x.replace(/^\s*[•\-]\s*/, '').trim(); }).filter(Boolean);
    // Bila tulisannya panjang, ekskul dan ringkasan mendapat lembar sendiri-sendiri.
    var panjang = String(saranEkskul || '').length + String(i.saran || '').length + String(i.kesimpulan || '').length > 1800;
    var minatSaran = (panjang ? hal(ekskul) : '') + hal((panjang ? '' : ekskul) + judul(8, 'Ringkasan Capaian, Saran, dan Kesimpulan') + kartuHasil +
      '<h3>Saran kegiatan bersama di rumah</h3>' + (butir.length ? '<ul class="cp-saran">' + butir.map(function (x) { return '<li>' + e(x) + '</li>'; }).join('') + '</ul>' : '<p>-</p>') +
      kotakTeks('Kesimpulan', i.kesimpulan, 'cp-simpul'));

    // Foto ketiga elemen dikumpulkan di lembar pengesahan, satu baris per elemen.
    var dokumentasi = '<h3>Dokumentasi Kegiatan Belajar</h3><div class="cp-foto">' + ELEMEN.map(function (el) {
      return a.elemen[el].foto.map(function (j, m) {
        var isi = img(d.foto[el + '-' + (m + 1)], j);
        return '<figure class="cp-' + el + '"><div class="cp-kotak">' + (isi || '<span>Tempat foto kegiatan</span>') + '</div><figcaption>' + e(j) + '</figcaption></figure>';
      }).join('');
    }).join('') + '</div>';

    var sah = hal(judul(9, 'Presensi, Tanggapan Orang Tua, dan Pengesahan') + '<div class="cp-hadir">' + [['Sakit', i.sakit], ['Izin', i.izin], ['Alpa / Tanpa Keterangan', i.alpa]].map(function (x) {
      return '<div><p>' + x[0] + '</p><strong>' + e(x[1] || '....') + '</strong><p>hari</p></div>';
    }).join('') + '</div>' + dokumentasi + '<div class="cp-tanggapan"><h3>Catatan / Tanggapan Orang Tua / Wali Murid</h3><div></div></div><div class="cp-ttd dua-kolom">' + ttd('Mengetahui,', 'Orang Tua / Wali Murid', '') +
      ttd(tempatTanggal, 'Guru ' + kelompok, d.wali, d.ttd.wali, 'NIP / NUPTK: ' + e(i.nip_guru || '........................')) + '</div><div class="cp-ttd">' + kepsek('Mengesahkan,') + '</div>', 'cp-sah');

    // Aturan @page ikut isi cetakan, jadi rapor lain tetap memakai A4.
    return '<style>@page{size:' + k[0] + 'mm ' + k[1] + 'mm;margin:' + k[2] + 'mm}</style><article class="cp cp-' + kertas + '">' + sampul + petunjuk + identitas + elemen + projek + minatSaran + sah + '</article>';
  }

  /** Sesuaikan ukuran huruf tiap bagian supaya lembarnya terisi penuh tanpa meluber. */
  function paskan(kertas) {
    return function (wadah) {
      var k = KERTAS[kertas], tinggiMm = k[1] - 2 * k[2] - 3;
      wadah.style.cssText = 'display:block;position:absolute;left:-10000px;top:0;width:' + (k[0] - 2 * k[2]) + 'mm';
      var target = tinggiMm * 96 / 25.4;
      wadah.querySelectorAll('.cp-hal').forEach(function (h) {
        // Di lembar pengesahan sisa ruang diberikan ke foto, bukan ke huruf.
        var bawah = k[3] * 0.7, atas = k[3] * (h.classList.contains('cp-sah') ? 1 : 1.3);
        h.style.minHeight = '0';
        h.style.fontSize = k[3] + 'pt';
        // Foto dikecilkan lebih dulu sebelum hurufnya.
        h.classList.toggle('cp-padat', h.offsetHeight > target);
        h.style.fontSize = bawah + 'pt';
        // Tetap tidak muat: biarkan lanjut ke lembar berikutnya dengan huruf yang nyaman dibaca.
        if (h.offsetHeight > target) { h.style.fontSize = k[3] * 0.9 + 'pt'; return; }
        for (var n = 0; n < 9; n++) {
          var tengah = (bawah + atas) / 2;
          h.style.fontSize = tengah + 'pt';
          if (h.offsetHeight > target) atas = tengah; else bawah = tengah;
        }
        h.style.fontSize = bawah + 'pt';
        h.style.minHeight = tinggiMm + 'mm';
      });
      wadah.style.cssText = '';
    };
  }

  Halaman.capaian = function (w, ctx) {
    var kelas = ctx.kelas[0] || '', id = '', ta = Aplikasi.sekolah().ta_id, tab = 'elemen';
    var semester = Number(ctx.periode.slice(5)) >= 7 ? 'Semester 1' : 'Semester 2';
    var data = null, kotor = false, diriKotor = false, urutan = 0;

    function anakKelas() {
      return ctx.siswa.filter(function (s) { return s.kelas_aktif === kelas; }).sort(function (a, b) { return a.nama_anak.localeCompare(b.nama_anak); });
    }

    function minta(tambahan) {
      return Object.assign({ siswa_id: id, ta_id: ta, semester: semester }, tambahan);
    }

    function kerangka() {
      var list = anakKelas();
      if (!list.some(function (s) { return s.siswa_id === id; })) id = (list[0] || {}).siswa_id || '';
      w.innerHTML = '<h1>Capaian semester</h1><p class="catatan">Halaman ini hanya untuk Admin dan Guru. Orang tua menerima hasil cetak atau PDF-nya.</p><div class="pilih">' +
        UI.isian({ n: 'kelas', l: 'Kelas', t: ctx.kelas.length ? ctx.kelas : [['', 'Belum ada kelas']] }, kelas) +
        UI.isian({ n: 'anak', l: 'Nama anak', t: list.length ? list.map(function (s) { return [s.siswa_id, s.nama_anak]; }) : [['', 'Belum ada anak']] }, id) +
        UI.isian({ n: 'ta', l: 'Tahun ajaran', t: ctx.tahun.map(function (t) { return [t.ta_id, t.nama_ta]; }) }, ta) +
        UI.isian({ n: 'semester', l: 'Semester', t: ['Semester 1', 'Semester 2'] }, semester) + '</div>' +
        '<details class="kartu cp-progres"><summary>Progres pengisian ' + e(kelas) + '</summary><div></div></details><div class="cp-isi"></div>';
      w.querySelectorAll('.pilih select').forEach(function (n) {
        n.onchange = function () {
          if (kotor && !window.confirm('Perubahan belum disimpan akan hilang. Lanjutkan?')) {
            n.value = { kelas: kelas, anak: id, ta: ta, semester: semester }[n.name];
            return;
          }
          if (n.name === 'kelas') { kelas = n.value; id = ''; }
          if (n.name === 'anak') id = n.value;
          if (n.name === 'ta') ta = n.value;
          if (n.name === 'semester') semester = n.value;
          kerangka();
        };
      });
      var progres = w.querySelector('.cp-progres');
      progres.ontoggle = function () { if (progres.open) muatProgres(progres.querySelector('div')); };
      muat();
    }

    function muatProgres(wadah) {
      if (!kelas) return;
      wadah.innerHTML = '<p class="catatan">Memuat</p>';
      API.panggil('getRingkasanCapaian', { kelas: kelas, semester: semester }).then(function (h) {
        if (!h.length) { wadah.innerHTML = UI.kosong('Belum ada anak di kelas ini.'); return; }
        wadah.innerHTML = '<p class="catatan">Tahun ajaran berjalan, ' + e(semester) + '.</p><div class="geser"><table><thead><tr><th>Anak</th><th>Indikator dinilai</th><th>NABP</th><th>Jati Diri</th><th>LMSTRS</th><th>Kesimpulan</th><th>Data diri kosong</th></tr></thead><tbody>' +
          h.map(function (r) {
            return '<tr><td><button type="button" class="teks-tbl" data-anak="' + e(r.siswa_id) + '">' + e(r.nama_anak) + '</button></td><td>' + r.dinilai + ' / ' + r.total + '</td>' +
              ELEMEN.map(function (el) { return '<td>' + (r.hasil && r.hasil[el] && r.hasil[el].predikat || '-') + '</td>'; }).join('') + '<td>' + (r.kesimpulan ? 'Ada' : 'Belum') + '</td><td>' + (r.kurang || '-') + '</td></tr>';
          }).join('') + '</tbody></table></div>';
        wadah.querySelectorAll('[data-anak]').forEach(function (b) {
          b.onclick = function () {
            var pilih = w.querySelector('[name="anak"]');
            pilih.value = b.dataset.anak;
            pilih.onchange();
          };
        });
      }).catch(function () { wadah.innerHTML = '<p>Progres kelas gagal dimuat. Tutup lalu buka lagi.</p>'; });
    }

    function muat() {
      var wadah = w.querySelector('.cp-isi'), ini = ++urutan;
      data = null;
      kotor = diriKotor = false;
      if (!id) { wadah.innerHTML = UI.kosong('Belum ada anak di kelas ini. Admin bisa menambahkan atau mengimpor dari menu Siswa.'); return; }
      wadah.innerHTML = '';
      API.panggil('getCapaian', minta(), 'Membuka laporan').then(function (d) {
        if (ini !== urutan) return;
        data = d;
        lengkapiIsi(d);
        gambar();
      }).catch(function (err) {
        if (ini !== urutan) return;
        wadah.innerHTML = '<section class="kartu"><h2>Laporan gagal dimuat</h2><p>' + e(err && err.message) + '</p><button type="button" class="tbl">Coba lagi</button></section>';
        wadah.querySelector('button').onclick = muat;
      });
    }

    function gambar() {
      var wadah = w.querySelector('.cp-isi'), d = data;
      var panel = { diri: panelDiri, elemen: panelElemen, projek: panelProjek, foto: panelFoto, akhir: panelAkhir };
      wadah.innerHTML = '<section class="kartu cp-grafik">' + grafik(d) + '</section><div class="tab" role="group" aria-label="Bagian laporan">' +
        TAB.map(function (t) { return '<button type="button" data-tab="' + t[0] + '" aria-pressed="' + (t[0] === tab) + '">' + t[1] + '</button>'; }).join('') + '</div>' +
        TAB.map(function (t) { return '<div class="cp-panel" data-panel="' + t[0] + '"' + (t[0] === tab ? '' : ' hidden') + '>' + panel[t[0]](d) + '</div>'; }).join('') +
        '<div class="cp-aksi"><p role="status"></p><button type="button" class="tbl" data-simpan>Simpan</button><label class="cp-kertas">Kertas <select name="kertas" aria-label="Ukuran kertas">' + UI.opsi([['F4', 'F4'], ['A4', 'A4'], ['F5', 'F5']], kertasTersimpan()) + '</select></label><button type="button" class="tbl polos" data-cetak>Cetak / PDF</button></div>';
      status();
      pasang(wadah);
    }

    function status() {
      var p = w.querySelector('.cp-aksi p');
      if (!p) return;
      p.textContent = kotor ? 'Ada perubahan yang belum disimpan' : data.tersimpan ? 'Tersimpan oleh ' + data.tersimpan.oleh : 'Belum pernah disimpan';
    }

    function ubah() { kotor = true; status(); }

    // Isian bernama "grup|kunci" masuk ke isi[grup][kunci].
    function catat(nama, nilai) {
      var p = nama.split('|');
      if (p.length === 2) data.isi[p[0]][p[1]] = nilai;
      else if (DIRI.some(function (f) { return f[0] === nama; })) { data.siswa[nama] = nilai; diriKotor = true; }
      else data.isi[nama] = nilai;
      ubah();
      if (p[0] === 'atp') w.querySelector('.cp-grafik').innerHTML = grafik(data);
    }

    function segarkan(namaPanel) {
      var n = w.querySelector('[data-panel="' + namaPanel + '"]');
      n.innerHTML = { elemen: panelElemen, projek: panelProjek, foto: panelFoto, akhir: panelAkhir }[namaPanel](data);
    }

    function simpan() {
      var d = data, rantai = Promise.resolve();
      if (diriKotor) rantai = API.panggil('saveDataDiri', DIRI.reduce(function (o, f) { o[f[0]] = d.siswa[f[0]]; return o; }, { siswa_id: id }), 'Menyimpan data diri').then(function () {
        diriKotor = false;
        // Daftar siswa di halaman lain ikut memakai data terbaru.
        ctx.siswa.forEach(function (s) { if (s.siswa_id === d.siswa.siswa_id) DIRI.forEach(function (f) { s[f[0]] = d.siswa[f[0]]; }); });
      });
      return rantai.then(function () { return API.panggil('saveCapaian', minta({ isi: d.isi }), 'Menyimpan laporan'); }).then(function (h) {
        d.tersimpan = h;
        d.rekomendasi_ekskul = h.rekomendasi_ekskul;
        segarkan('akhir');
        kotor = false;
        status();
        UI.toast('Laporan tersimpan');
      });
    }

    function pakaiDraf(h, timpa) {
      var i = data.isi;
      ELEMEN.forEach(function (el) { if (h.refleksi[el] && (timpa || !i.refleksi[el])) i.refleksi[el] = h.refleksi[el]; });
      ['saran', 'kesimpulan'].forEach(function (k) { if (timpa || !i[k]) i[k] = h[k]; });
      data.rekomendasi_ekskul = h.rekomendasi_ekskul;
      segarkan('elemen');
      segarkan('akhir');
      ubah();
      UI.toast('Draf disusun. Baca ulang sebelum disimpan.');
    }

    function susun() {
      API.panggil('susunCapaian', minta({ isi: data.isi }), 'Menyusun draf').then(function (h) {
        var i = data.isi;
        var terisi = i.saran || i.kesimpulan || ELEMEN.some(function (el) { return i.refleksi[el]; });
        if (!terisi) return pakaiDraf(h, true);
        UI.dialog('Sudah ada tulisan', '<label class="saklar"><input type="checkbox" name="timpa"> Ganti juga tulisan yang sudah ada</label><p class="catatan">Tanpa centang, hanya kolom kosong yang diisi.</p>',
          function (f) { pakaiDraf(h, !!f.timpa); }, 'Susun');
      }).catch(function () {});
    }

    function unggah(slot, isiFoto) {
      var ini = data;
      return API.panggil('saveCapaianFoto', minta({ slot: slot, foto_base64: isiFoto }), isiFoto ? 'Mengunggah foto' : 'Menghapus foto').then(function (h) {
        if (ini !== data) return;
        if (h.url) data.foto[slot] = h.url; else delete data.foto[slot];
        segarkan('foto');
      });
    }

    function pasang(wadah) {
      wadah.oninput = function (ev) {
        var t = ev.target;
        if (t.name && t.name !== 'kertas' && ['radio', 'file', 'checkbox'].indexOf(t.type) < 0) catat(t.name, t.value);
      };
      wadah.onchange = function (ev) {
        var t = ev.target;
        if (t.name === 'kertas') {
          try { localStorage.setItem('kertas_capaian_2', t.value); } catch (x) { /* pilihan tetap berlaku di halaman ini */ }
          return;
        }
        if (t.type === 'radio') return catat(t.name, t.value);
        if (t.dataset.minat) {
          data.isi.minat = Array.from(wadah.querySelectorAll('[data-minat]:checked')).map(function (n) { return n.dataset.minat; });
          return ubah();
        }
        if (t.type !== 'file' || !t.files[0]) return;
        var slot = t.closest('[data-slot]').dataset.slot;
        UI.kompres(t.files[0]).then(function (f) { return unggah(slot, f); }, function () { UI.toast('Berkas itu bukan foto yang bisa dibaca.', 'gagal'); }).catch(function () {});
      };
      wadah.onclick = function (ev) {
        var t = ev.target;
        // Radio yang sudah terpilih bisa diketuk lagi untuk dikosongkan.
        if (t.type === 'radio') {
          var p = t.name.split('|');
          if (data.isi[p[0]][p[1]] === t.value) { t.checked = false; catat(t.name, ''); }
          return;
        }
        var b = t.closest('button');
        if (!b) return;
        if (b.dataset.tab) {
          tab = b.dataset.tab;
          wadah.querySelectorAll('[data-tab]').forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
          wadah.querySelectorAll('[data-panel]').forEach(function (x) { x.hidden = x.dataset.panel !== tab; });
        } else if (b.dataset.usul === 'atp') {
          data.indikator.forEach(function (x) { var c = data.bukti.ceklis[x.kode]; if (c && !data.isi.atp[x.kode]) data.isi.atp[x.kode] = c.usul; });
          segarkan('elemen');
          wadah.querySelector('.cp-grafik').innerHTML = grafik(data);
          ubah();
        } else if (b.dataset.usul === 'kaih') {
          data.bukti.kebiasaan.forEach(function (x, n) { if (x.usul && !data.isi.kaih[n]) data.isi.kaih[n] = x.usul; });
          segarkan('projek');
          ubah();
        } else if (b.hasAttribute('data-susun')) susun();
        else if (b.hasAttribute('data-hapus-foto')) unggah(b.closest('[data-slot]').dataset.slot, '').catch(function () {});
        else if (b.hasAttribute('data-simpan')) simpan().catch(function () {});
        else if (b.hasAttribute('data-cetak')) {
          // Dicetak dari data yang sudah tersimpan supaya arsip dan kertas sama.
          (kotor || !data.tersimpan ? simpan() : Promise.resolve()).then(function () {
            var kertas = wadah.querySelector('[name="kertas"]').value;
            UI.cetak(lembar(data, kertas), paskan(kertas));
          }).catch(function () {});
        }
      };
    }

    kerangka();
  };
})();
