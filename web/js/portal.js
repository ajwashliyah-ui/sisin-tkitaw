/** Kerangka Guru dan Orang Tua, plus halaman Tumbuh, Diskusi, dan ringkasan tips. */
var Portal = (function () {
  var MENU = {
    GURU: [['harian', 'Harian'], ['hadir', 'Hadir'], ['asesmen', 'Asesmen'], ['tumbuh', 'Tumbuh'], ['kaih', '7 KAIH'], ['rapor', 'Rapor'], ['capaian', 'Capaian'], ['naik', 'Naik Kelas'], ['ulasan', 'Diskusi']],
    ORTU: [['harian', 'Hari Ini'], ['tumbuh', 'Tumbuh'], ['kaih', '7 KAIH'], ['karya', 'Karya'], ['rapor', 'Rapor'], ['ulasan', 'Diskusi']]
  };

  function konteks(peran, h) {
    var s = Aplikasi.sekolah();
    return { peran: peran, siswa: h.siswa, kelas: h.kelas, wali: h.wali, tahun: h.tahun, id: (h.siswa[0] || {}).siswa_id, hariIni: s.hari_ini, periode: s.periode };
  }

  function tampil(nama, ctx) {
    var isi = UI.el('isi');
    // Wadah baru tiap kali, sehingga jawaban lambat dari halaman lama tidak menimpa yang baru.
    var w = document.createElement('div');
    w.className = 'halaman';
    isi.replaceChildren(w);
    Halaman[nama](w, ctx);
  }

  function mulai(peran) {
    API.panggil('listSiswa').then(function (h) {
      var ctx = konteks(peran, h), menu = MENU[peran];
      Aplikasi.kerangka(menu, menu[0][0], function (n) { tampil(n, ctx); });
      if (!ctx.id) {
        UI.el('isi').innerHTML = UI.kosong(peran === 'GURU'
          ? 'Belum ada siswa di kelas Anda. Minta Admin menetapkan Anda sebagai wali kelas dan mendaftarkan siswa.'
          : 'Akun ini belum terhubung dengan data anak. Hubungi Admin sekolah.');
        return;
      }
      tampil(menu[0][0], ctx);
    }).catch(function () {});
  }

  function anak(ctx) {
    return ctx.siswa.filter(function (s) { return s.siswa_id === ctx.id; })[0];
  }

  function pilihAnak(ctx) {
    return UI.isian({ n: 'anak', l: ctx.peran === 'ORTU' ? 'Anak' : 'Nama anak', t: ctx.siswa.map(function (s) { return [s.siswa_id, s.nama_anak + ' (' + s.kelas_aktif + ')']; }) }, ctx.id);
  }

  /** Pasang pengubah pada semua isian bernama di dalam .pilih. */
  function saatUbah(w, ctx, peta) {
    Object.keys(peta).concat('anak').forEach(function (nama) {
      var n = w.querySelector('.pilih [name="' + nama + '"]');
      if (!n) return;
      n.onchange = function () {
        if (!n.value) return;
        if (nama === 'anak') ctx.id = n.value;
        (peta[nama] || peta.anak)(n.value);
      };
    });
  }

  /** Kirim formulir: tombol dikunci selama proses supaya tidak terkirim dua kali. */
  function kirim(form, aksi, olah, selesai) {
    if (!form) return;
    form.onsubmit = function (e) {
      e.preventDefault();
      var tombol = form.querySelector('button.tbl[type="submit"], button.tbl:not([type])');
      tombol.disabled = true;
      Promise.resolve()
        .then(function () { return olah(UI.dataForm(form)); })
        .then(function (d) { return API.panggil(aksi, d, 'Menyimpan'); })
        .then(function () { UI.toast('Tersimpan'); return selesai(); })
        .catch(function (err) { if (err && err.lokal) UI.toast(err.message, 'gagal'); })
        .then(function () { tombol.disabled = false; });
    };
  }

  return { mulai: mulai, konteks: konteks, tampil: tampil, anak: anak, pilihAnak: pilihAnak, saatUbah: saatUbah, kirim: kirim };
})();

(function () {
  function laporan(w, ctx, gambar) {
    var ta = '', periode = ctx.periode;
    function muat() {
      API.panggil('getReport', { siswa_id: ctx.id, ta_id: ta, periode: periode }, 'Membuka laporan').then(function (r) {
        ta = r.ta_id;
        w.innerHTML = '<div class="pilih">' + Portal.pilihAnak(ctx) +
          UI.isian({ n: 'ta', l: 'Tahun ajaran dan kelas', t: r.riwayat.map(function (x) { return [x.ta_id, x.nama_ta + ', ' + x.kelas]; }) }, r.ta_id) +
          UI.isian({ n: 'periode', l: 'Bulan', t: 'month' }, periode) + '</div><div class="muatan"></div>';
        Portal.saatUbah(w, ctx, {
          anak: function () { ta = ''; muat(); },
          ta: function (v) { ta = v; muat(); },
          periode: function (v) { periode = v; muat(); }
        });
        gambar(w.querySelector('.muatan'), r, muat);
      }).catch(function () {});
    }
    muat();
  }

  Halaman.tumbuh = function (w, ctx) {
    laporan(w, ctx, function (m, r, muat) {
      var a = r.antro.filter(function (x) { return x.periode_bulan === r.periode; })[0] || {};
      var isiForm = ctx.peran === 'GURU' && !r.arsip;
      m.innerHTML = (isiForm ? '<form class="kartu"><h2>Pengukuran ' + UI.bulan(r.periode) + '</h2><div class="kisi">' +
        [['bb_kg', 'Berat badan (kg)'], ['tb_cm', 'Tinggi badan (cm)'], ['lk_cm', 'Lingkar kepala (cm)'], ['lila_cm', 'LiLA (cm)']].map(function (f) {
          return UI.isian({ n: f[0], l: f[1], t: 'number', wajib: true, attr: 'step="0.1" inputmode="decimal"' }, a[f[0]]);
        }).join('') + UI.isian({ n: 'catatan_guru', l: 'Catatan guru', t: 'textarea' }, a.catatan_guru) + '</div><button class="tbl">Simpan</button></form>' : '') +
        '<section class="kartu"><h2>Bagaimana pertumbuhan tiap bulan?</h2><div class="grafik"></div>' +
        '<p class="catatan">Status memakai batas penyaringan sederhana dan bukan diagnosis. Untuk penilaian lengkap, hubungi tenaga kesehatan.</p></section>';
      Grafik.pasang(m.querySelector('.grafik'), r.antro);
      Portal.kirim(m.querySelector('form'), 'saveAntro', function (d) { return Object.assign(d, { siswa_id: ctx.id, periode: r.periode }); }, muat);
    });
  };

  Halaman.ulasan = function (w, ctx) {
    laporan(w, ctx, function (m, r, muat) {
      m.innerHTML = '<section class="kartu"><h2>Diskusi ' + UI.bulan(r.periode) + '</h2>' +
        (r.ulasan.length ? '<ol class="obrolan">' + r.ulasan.map(function (u) {
          return '<li class="' + (u.pengirim_role === ctx.peran ? 'saya' : '') + '"><strong>' + UI.esc(u.pengirim_nama) + '</strong><p>' + UI.esc(u.isi_pesan) + '</p><time>' +
            UI.esc(new Date(u.created_at).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })) + '</time></li>';
        }).join('') + '</ol>' : UI.kosong('Belum ada pesan untuk bulan ini. Tulis pesan pertama di bawah.')) +
        (r.arsip ? '' : '<form>' + UI.isian({ n: 'isi_pesan', l: ctx.peran === 'GURU' ? 'Balasan guru' : 'Tanggapan Anda', t: 'textarea', wajib: true }) + '<button class="tbl">Kirim</button></form>') + '</section>';
      Portal.kirim(m.querySelector('form'), 'addUlasan', function (d) { return Object.assign(d, { siswa_id: ctx.id, ta_id: r.ta_id, periode: r.periode }); }, muat);
    });
  };

  /** Tips otomatis dan riwayat kelas, ditampilkan di bawah halaman Hari Ini orang tua. */
  Halaman.tips = function (w, ctx) {
    API.panggil('getReport', { siswa_id: ctx.id }).then(function (r) {
      var kelompok = { ANTRO: 'Pertumbuhan', LIT: 'Literasi', KAIH: 'Kebiasaan', AGAMA: 'Keagamaan' };
      w.innerHTML = '<h2>Tips Praktis untuk Ayah &amp; Bunda</h2>' +
        (r.tips.length ? '<div class="tips">' + r.tips.map(function (t) {
          return '<article><small>' + UI.esc(kelompok[t.kategori_pemicu] || '') + '</small><h3>' + UI.esc(t.judul_tips) + '</h3><p>' + UI.esc(t.isi_tips_ayah_bunda) + '</p></article>';
        }).join('') + '</div>' : UI.kosong('Tips muncul setelah ada laporan yang terisi.')) +
        '<h2>Riwayat kelas</h2><ul class="daftar">' + r.riwayat.map(function (x) {
          return '<li><strong>' + UI.esc(x.nama_ta + ', ' + x.kelas) + '</strong><span class="nilai">' + UI.esc(x.status_akhir) + '</span></li>';
        }).join('') + '</ul>';
    }).catch(function () {});
  };
})();
