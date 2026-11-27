/** Rapor bulanan berbintang dengan ilustrasi adaptif, dan rapor semester. */
(function () {
  var nomor = 0;
  var TITIK = '12,1.5 15.1,8 22.2,8.9 17,13.8 18.4,20.9 12,17.4 5.6,20.9 7,13.8 1.8,8.9 8.9,8';

  function bintang(rata, ukuran) {
    var isi = Math.max(0, Math.min(4, Math.round(rata)));
    var id = 'emas' + (++nomor);
    var s = '';
    for (var i = 0; i < 4; i++) {
      var aktif = i < isi;
      s += '<g transform="translate(' + i * 26 + ' 0)"><g class="' + (aktif ? 'bintang gerak' : '') + '" style="--i:' + i + '">' +
        '<polygon points="' + TITIK + '" fill="' + (aktif ? 'url(#' + id + ')' : '#E2E8F0') + '" stroke="' + (aktif ? '#D97706' : '#CBD5E1') + '" stroke-width="1.2" stroke-linejoin="round"/>' +
        (aktif ? '<circle class="kilau gerak" cx="9" cy="10" r="1.7" fill="#fff"/>' : '') + '</g></g>';
    }
    return '<svg class="bintang-baris ' + (ukuran || '') + '" viewBox="0 0 102 23" role="img" aria-label="' + isi + ' dari 4 bintang">' +
      '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FACC15"/><stop offset="1" stop-color="#F59E0B"/></linearGradient></defs>' + s + '</svg>';
  }

  function bentukBintang(x, y, s, warna, i) {
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')"><g class="kedip gerak" style="--i:' + i + '"><polygon points="' + TITIK + '" fill="' + warna + '"/></g></g>';
  }

  function wajah(x, y) {
    return '<circle cx="' + (x - 9) + '" cy="' + y + '" r="2.6" fill="#33241c"/><circle cx="' + (x + 9) + '" cy="' + y + '" r="2.6" fill="#33241c"/>' +
      '<path d="M' + (x - 8) + ' ' + (y + 8) + 'q8 8 16 0" fill="none" stroke="#33241c" stroke-width="2.4" stroke-linecap="round"/>';
  }

  var LEVEL = {
    4: {
      tema: 'MasyaAllah, Bintang Juara!', predikat: 'Bintang Juara',
      teks: 'MasyaAllah, perkembangan ananda bulan ini sangat luar biasa! Terus pertahankan semangat belajarnya dan siap menuju tantangan berikutnya.',
      gambar: function () {
        var konfeti = [[20, 24, '#0f9d68'], [46, 60, '#f59e0b'], [170, 30, '#e2735d'], [188, 78, '#0f9d68'], [30, 108, '#e2735d'], [166, 112, '#f59e0b']].map(function (k, i) {
          return '<g transform="translate(' + k[0] + ' ' + k[1] + ') rotate(' + (i * 37) + ')"><rect class="kedip gerak" style="--i:' + i + '" width="9" height="5" rx="1.5" fill="' + k[2] + '"/></g>';
        }).join('');
        return konfeti + '<g class="layang gerak"><path d="M68 38h64v26c0 24-14 38-32 38S68 88 68 64Z" fill="#facc15" stroke="#d97706" stroke-width="3"/>' +
          '<path d="M68 46H52c0 20 8 28 20 30M132 46h16c0 20-8 28-20 30" fill="none" stroke="#d97706" stroke-width="5" stroke-linecap="round"/>' +
          '<rect x="92" y="101" width="16" height="18" fill="#d97706"/><rect x="74" y="118" width="52" height="14" rx="4" fill="#0f7a52"/>' + wajah(100, 62) + '</g>' +
          bentukBintang(88, 4, 1, '#f59e0b', 1) + bentukBintang(146, 8, 0.7, '#0f9d68', 3) + bentukBintang(38, 6, 0.6, '#f59e0b', 5);
      }
    },
    3: {
      tema: 'Alhamdulillah, Semakin Hebat!', predikat: 'Semakin Hebat',
      teks: 'Alhamdulillah, ananda berkembang dengan sangat baik bulan ini! Sedikit latihan rutin di rumah akan membuat ananda makin lancar.',
      gambar: function () {
        var sinar = '';
        for (var a = 0; a < 360; a += 45) sinar += '<rect x="-3" y="-48" width="6" height="14" rx="3" fill="#f59e0b" transform="rotate(' + a + ')"/>';
        var bunga = function (x, warna, i) {
          var k = '';
          for (var a = 0; a < 360; a += 72) k += '<ellipse cy="-9" rx="6" ry="9" fill="' + warna + '" transform="rotate(' + a + ')"/>';
          return '<path d="M' + x + ' 138v-24" stroke="#3f8f4f" stroke-width="3"/><g transform="translate(' + x + ' 110)"><g class="goyang gerak" style="--i:' + i + '">' + k + '<circle r="5" fill="#facc15"/></g></g>';
        };
        return '<g transform="translate(100 58)"><g class="putar-sinar gerak">' + sinar + '</g><circle r="28" fill="#facc15"/>' + wajah(0, -4) + '</g>' +
          bunga(36, '#f2a7b5', 1) + bunga(70, '#60a5fa', 2) + bunga(136, '#e2735d', 3) + bunga(170, '#f2a7b5', 4) +
          '<g transform="translate(164 34)"><g class="layang gerak"><ellipse cx="-8" rx="8" ry="11" fill="#60a5fa"/><ellipse cx="8" rx="8" ry="11" fill="#60a5fa"/><rect x="-2" y="-10" width="4" height="20" rx="2" fill="#1e3a5f"/></g></g>';
      }
    },
    2: {
      tema: 'Ayo Semangat Berlatih!', predikat: 'Semangat Berlatih',
      teks: 'Ananda mulai mengenal materi dengan baik. Yuk Ayah & Bunda dampingi latihan ringan 5–10 menit setiap hari agar semakin percaya diri!',
      gambar: function () {
        return '<path d="M62 112h58l-8 28H70Z" fill="#c2703d"/><path d="M91 112V74" stroke="#2f7d3f" stroke-width="5" stroke-linecap="round"/>' +
          '<path d="M91 88q-28 2-32-24q28-2 32 24M91 80q4-28 34-26q-4 28-34 26" fill="#5cae5f"/>' +
          '<g transform="translate(140 42) rotate(-20)"><rect x="0" y="-16" width="40" height="32" rx="7" fill="#f08a3c"/><path d="M0 4L-30-10l-4 8L0 16ZM40-8c18 0 18 24 0 24" fill="#f08a3c" stroke="#f08a3c" stroke-width="4"/></g>' +
          [[104, 44], [112, 60], [96, 56]].map(function (t, i) {
            return '<g transform="translate(' + t[0] + ' ' + t[1] + ')"><path class="tetes gerak" style="--i:' + i + '" d="M0-6q6 8 0 11q-6-3 0-11Z" fill="#4aa8e0"/></g>';
          }).join('');
      }
    },
    1: {
      tema: 'Langkah Pertama yang Indah!', predikat: 'Langkah Pertama',
      teks: 'Setiap anak hebat selalu mulai dari langkah pertama. Bulan ini ananda baru berkenalan dengan materi baru — mari terus semangati dengan cara bermain yang menyenangkan!',
      gambar: function () {
        var hati = function (x, y, i) {
          return '<g transform="translate(' + x + ' ' + y + ')"><path class="layang gerak" style="--i:' + i + '" d="M0 12C-18 0-8-12 0-3C8-12 18 0 0 12Z" fill="#f2879b"/></g>';
        };
        return '<path d="M24 46q4-22 24-16q12-18 32-2q20 0 14 18Z" fill="#fff"/>' + hati(152, 36, 1) + hati(172, 74, 3) + hati(44, 76, 2) +
          '<g class="pantul gerak"><path d="M72 90h56l-8 46H80Z" fill="#c2703d"/><rect x="66" y="82" width="68" height="14" rx="5" fill="#d9854f"/>' +
          '<path d="M100 82V64q-2-14 14-16q2 16-14 16" fill="#5cae5f" stroke="#5cae5f" stroke-width="3"/>' + wajah(100, 106) + '</g>';
      }
    }
  };

  function levelDari(rata) {
    return !rata ? 0 : rata >= 3.5 ? 4 : rata >= 2.5 ? 3 : rata >= 1.5 ? 2 : 1;
  }

  function ilustrasi(l) {
    return '<svg class="ilustrasi" viewBox="0 0 200 144" role="img" aria-label="' + LEVEL[l].predikat + '">' + LEVEL[l].gambar() + '</svg>';
  }

  function kategori(judul, kelompok, tambahan) {
    if (!kelompok.kategori.length) return '';
    return '<section class="r-bidang"><div class="r-judul"><h3>' + judul + '</h3>' + bintang(kelompok.rata) + '</div>' + (tambahan || '') + '<table>' +
      kelompok.kategori.map(function (k) {
        var item = k.item.slice(0, 14).map(UI.materi).join(', ') + (k.item.length > 14 ? ' dan ' + (k.item.length - 14) + ' lainnya' : '');
        return '<tr><th>' + UI.esc(k.kategori) + '</th><td>' + item + '</td><td class="r-bintang">' + bintang(k.rata) + '</td></tr>';
      }).join('') + '</table></section>';
  }

  function kop(judul, sub) {
    var s = Aplikasi.sekolah();
    return '<header class="r-kop"><img src="assets/lambang.png" alt="Lambang Al-Washliyah" width="253" height="235"><div><strong>' + UI.esc(s.nama_sekolah) + '</strong><p>NPSN ' + UI.esc(s.npsn) + ' · ' + UI.esc(s.alamat_sekolah) +
      '</p></div></header><h2 class="r-utama">' + judul + '<span>' + UI.esc(sub) + '</span></h2>';
  }

  function tandaTangan(wali, ttd, denganOrtu) {
    var s = Aplikasi.sekolah();
    var tgl = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
    var kotak = function (jabatan, nama, gambar) {
      var isi = Ttd.sah(gambar) ? '<img class="r-coretan" src="' + gambar + '" alt="Tanda tangan ' + UI.esc(nama || jabatan) + '">' : '';
      return '<div><p>' + jabatan + '</p><div class="r-ruang">' + isi + '</div><p class="r-nama">' + UI.esc(nama || '(........................)') + '</p></div>';
    };
    ttd = ttd || {};
    return '<footer class="r-ttd"><p class="r-tanggal">' + UI.esc((s.kota || '') + ', ' + tgl) + '</p>' + kotak('Guru Kelas', wali, ttd.wali) + kotak('Kepala TK IT Al-Washliyah', s.kepala_sekolah, ttd.kepala) +
      (denganOrtu ? kotak('Orang Tua / Wali Murid', '') : '') + '</footer>';
  }

  function lembar(r, denganOrtu) {
    var l = levelDari(r.rata), s = r.siswa;
    var info = [['Nama', s.nama_anak], ['Kelas', r.kelas + (r.nama_ta ? ' · ' + r.nama_ta : '')],
      ['Track / Level', r.tingkat === 'B' ? (s.target_literasi_kelas_b === 'KUSTOM' ? s.target_kustom : Kamus.TRACK[s.target_literasi_kelas_b] || '-') : 'Tingkat A / Track 1'],
      ['Iqra terakhir', r.jilid || '-'], ['Sesi belajar', r.total_sesi + ' hari'], ['Kehadiran', r.hadir.total ? r.hadir.H + ' dari ' + r.hadir.total + ' hari (S ' + r.hadir.S + ', I ' + r.hadir.I + ', A ' + r.hadir.A + ')' : '-']];
    var halaman = r.halaman ? '<p>Progres Iqra: halaman ' + r.halaman.awal + (r.halaman.akhir !== r.halaman.awal ? ' sampai ' + r.halaman.akhir : '') + '</p>' : '';
    return '<article class="rapor level' + l + '">' + kop('LAPORAN PERKEMBANGAN BULANAN ANANDA', UI.bulan(r.periode)) +
      '<div class="r-hero"><table>' + info.map(function (x) { return '<tr><th>' + x[0] + '</th><td>' + UI.esc(x[1]) + '</td></tr>'; }).join('') + '</table><div class="r-visual">' +
      (l ? ilustrasi(l) + bintang(r.rata, 'besar') + '<h3>' + LEVEL[l].tema + '</h3><span class="r-lencana">' + LEVEL[l].predikat + ' · rata-rata ' + r.rata.toLocaleString('id-ID') + '</span>'
        : '<p>Belum ada catatan literasi atau Iqra pada bulan ini.</p>') + '</div></div>' + (l ? '<p class="r-apresiasi">' + LEVEL[l].teks + '</p>' : '') +
      kategori('Perkembangan Literasi', r.literasi) + kategori('Perkembangan Hijaiyah & Iqra', r.iqra, halaman) + kategori('Surat, Doa, dan Hadits', r.ibadah) +
      (r.minggu.length ? '<div class="r-minggu">' + r.minggu.map(function (m) { return '<div><span>Minggu ' + m.minggu + '</span>' + bintang(m.rata, 'mini') + '</div>'; }).join('') + '</div>' : '') +
      '<div class="r-catatan"><section><h3>Catatan guru</h3><p>' + UI.esc(r.catatan || 'Belum ada catatan bulan ini.') + '</p></section><section><h3>Aktivitas 5 menit di rumah</h3>' +
      (r.latihan.length ? '<ul>' + r.latihan.map(function (x) { return '<li>' + UI.esc(x.kategori) + ': ' + UI.materi(x.item) + '</li>'; }).join('') + '</ul>'
        : '<p>Bacakan satu cerita pendek dan beri ananda kesempatan bercerita kembali.</p>') + '</section></div>' + tandaTangan(r.wali, r.ttd, denganOrtu) + '</article>';
  }

  function lembarSemester(r, denganOrtu) {
    var p = r.presensi;
    return '<article class="rapor">' + kop('LAPORAN SEMESTER ANANDA', r.semester + ' · ' + r.nama_ta) +
      '<table class="r-info"><tr><th>Nama</th><td>' + UI.esc(r.siswa.nama_anak) + '</td></tr><tr><th>NIS</th><td>' + UI.esc(r.siswa.nis) + '</td></tr><tr><th>Kelas</th><td>' + UI.esc(r.kelas) + '</td></tr></table>' +
      '<section class="r-bidang"><h3>Presensi Kehadiran</h3><table><tr><th>Sakit</th><td>' + p.S + ' hari</td></tr><tr><th>Izin</th><td>' + p.I + ' hari</td></tr><tr><th>Tanpa keterangan</th><td>' + p.A + ' hari</td></tr><tr><th>Kehadiran</th><td>' + (p.total ? p.persen + '%' : '-') + '</td></tr></table></section>' +
      '<section class="r-bidang"><h3>Capaian pembelajaran teramati</h3>' + (r.ceklis.length ? '<table>' + r.ceklis.map(function (c) {
        return '<tr><th>' + UI.esc(c.kode_atp) + '</th><td>' + UI.esc(c.tujuan_pembelajaran) + '</td><td>' + UI.esc(c.status_muncul) + '</td></tr>';
      }).join('') + '</table>' : '<p>Belum ada ceklis pada semester ini.</p>') + '</section>' + tandaTangan(r.wali, r.ttd, denganOrtu) + '</article>';
  }

  Halaman.rapor = function (w, ctx) {
    var staf = ctx.peran !== 'ORTU';
    var jenis = 'bulanan', periode = ctx.periode, kelas = staf ? ctx.kelas[0] || '' : '', ortu = true;
    var semester = Number(periode.slice(5)) >= 7 ? 'Semester 1' : 'Semester 2';
    var ta = Aplikasi.sekolah().ta_id, id = ctx.id;

    function daftarSiswa() {
      var list = ctx.siswa.filter(function (s) { return !staf || s.kelas_aktif === kelas; }).map(function (s) { return [s.siswa_id, s.nama_anak]; });
      if (staf && jenis === 'bulanan') list.push(['*', 'Cetak Semua Siswa di Kelas Ini']);
      if (!list.some(function (x) { return x[0] === id; })) id = (list[0] || [''])[0];
      return list;
    }

    function gambar() {
      var siswa = daftarSiswa();
      w.innerHTML = '<div class="no-print"><h1>Rapor</h1><div class="pilih">' +
        UI.isian({ n: 'jenis', l: 'Jenis', t: [['bulanan', 'Bulanan'], ['semester', 'Semester']] }, jenis) +
        (staf ? UI.isian({ n: 'kelas', l: 'Kelas', t: ctx.kelas }, kelas) : '') + UI.isian({ n: 'siswa', l: 'Siswa', t: siswa }, id) +
        (jenis === 'bulanan' ? UI.isian({ n: 'periode', l: 'Bulan dan tahun', t: 'month' }, periode)
          : UI.isian({ n: 'semester', l: 'Semester', t: ['Semester 1', 'Semester 2'] }, semester) + UI.isian({ n: 'ta', l: 'Tahun ajaran', t: ctx.tahun.map(function (t) { return [t.ta_id, t.nama_ta]; }) }, ta)) +
        '</div><div class="aksi-rapor"><label class="saklar"><input type="checkbox" name="ortu"' + (ortu ? ' checked' : '') + '> Kolom tanda tangan orang tua</label>' +
        '<button type="button" class="tbl pratinjau-rapor">Preview Rapor</button><button type="button" class="tbl polos cetak-rapor" disabled>Cetak / Simpan PDF</button></div></div><div class="pratinjau-kotak"></div>';
      w.querySelectorAll('.pilih [name]').forEach(function (n) {
        n.onchange = function () {
          if (!n.value) return;
          if (n.name === 'jenis') jenis = n.value;
          if (n.name === 'kelas') kelas = n.value;
          if (n.name === 'siswa') id = n.value;
          if (n.name === 'periode') periode = n.value;
          if (n.name === 'semester') semester = n.value;
          if (n.name === 'ta') ta = n.value;
          gambar();
        };
      });
      w.querySelector('[name="ortu"]').onchange = function (e) { ortu = e.target.checked; gambar(); };
      w.querySelector('.pratinjau-rapor').onclick = pratinjau;
    }

    function pratinjau() {
      if (!id) { UI.toast('Tidak ada siswa pada kelas ini.', 'gagal'); return; }
      var bulan = { bulan: Number(periode.slice(5)), tahun: Number(periode.slice(0, 4)) };
      var minta = jenis === 'semester' ? API.panggil('getRaporSemester', { id_siswa: id, semester: semester, ta_id: ta }, 'Menyusun rapor').then(function (r) { return [lembarSemester(r, ortu)]; })
        : id === '*' ? API.panggil('getRaporSatuKelas', Object.assign({ kelas: kelas }, bulan), 'Menyusun rapor satu kelas').then(function (l) { return l.map(function (r) { return lembar(r, ortu); }); })
          : API.panggil('getRaporBulanan', Object.assign({ id_siswa: id }, bulan), 'Menyusun rapor').then(function (r) { return [lembar(r, ortu)]; });
      minta.then(function (halaman) {
        var kotak = w.querySelector('.pratinjau-kotak');
        kotak.innerHTML = halaman.join('') || UI.kosong('Tidak ada siswa pada kelas ini.');
        var tombol = w.querySelector('.cetak-rapor');
        tombol.disabled = !halaman.length;
        tombol.onclick = function () { UI.cetak(halaman.join('')); };
      }).catch(function () {});
    }

    gambar();
  };
})();
