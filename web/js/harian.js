/** Input materi harian (Guru) dan "Yang Sedang Dipelajari Ananda" (Orang Tua). */
(function () {
  function badge(l, bolehHapus) {
    return '<li><div><small>' + UI.esc(UI.tanggal(l.tanggal) + ', ' + l.kategori + (l.halaman_iqra ? ' ' + l.halaman_iqra : '')) + '</small><div class="pil">' +
      l.item_dipilih.split(', ').map(function (i) { return '<span>' + UI.materi(i) + '</span>'; }).join('') + '</div>' +
      (l.catatan_guru ? '<p>' + UI.esc(l.catatan_guru) + '</p>' : '') + '</div><span class="nilai" data-s="' + Kamus.STATUS.indexOf(l.status_penguasaan) + '">' +
      UI.esc(l.status_penguasaan) + '</span>' + (bolehHapus ? '<button type="button" class="tbl polos kecil" data-hapus="' + UI.esc(l.id_log) + '">Hapus</button>' : '') + '</li>';
  }

  function guru(w, ctx) {
    var tanggal = ctx.hariIni, bidang = 'Literasi', kategori = 'Huruf', semua = false, data;
    // Pilihan chip disimpan terpisah agar tidak hilang saat berpindah kategori.
    var pilih = {}, halaman = {};
    while (UI.hariKe(tanggal) % 6 === 0) tanggal = new Date(Date.parse(tanggal) - 86400000).toISOString().slice(0, 10);

    function muat() {
      API.panggil('getHarian', { siswa_id: ctx.id, tanggal: tanggal }, 'Membuka catatan').then(function (d) { data = d; gambar(); }).catch(function () {});
    }

    function levelAnak() {
      var s = data.siswa;
      var level = s.tingkat === 'A' ? ['Kelas A / Track 1'] : [Kamus.LEVEL[s.target_literasi_kelas_b] || 'Kelas B / Track 2'];
      var iqra = data.log.filter(function (l) { return l.kategori === 'Iqra'; }).pop();
      if (iqra) {
        var b = data.bank.filter(function (x) { return x.kode_item === iqra.kode_item; })[0];
        if (b) level.push(b.level_track);
      } else level.push('Pra-Iqra', 'Iqra 1');
      return level.concat('Semua Level');
    }

    function kelompok() {
      var level = levelAnak();
      var list = data.bank.filter(function (b) { return b.bidang === bidang && b.kategori === kategori; });
      var cocok = list.filter(function (b) { return level.indexOf(b.level_track) >= 0; });
      var tampil = semua || data.siswa.target_literasi_kelas_b === 'KUSTOM' ? list : cocok;
      if (!tampil.length) return UI.kosong('Tidak ada materi ' + kategori + ' pada level anak ini. Aktifkan "Tampilkan semua level".');
      return tampil.map(function (b) {
        var paragraf = b.kategori === 'Paragraf';
        return '<fieldset class="grup"><legend>' + UI.esc(b.label_kelompok) + ' <small>' + UI.esc(b.level_track) + '</small></legend>' +
          (paragraf ? '<blockquote>' + UI.esc(b.isi_item) + '</blockquote><p class="tanya"><strong>Pertanyaan cek:</strong> ' + UI.esc(b.pertanyaan_cek) + '</p>' : '') +
          '<div class="chips">' + b.isi_item.split('|').map(function (i) {
            var aktif = (pilih[b.kode_item] || []).indexOf(i) >= 0;
            return '<button type="button" class="chip" aria-pressed="' + aktif + '" data-k="' + UI.esc(b.kode_item) + '" data-i="' + UI.esc(i) + '">' + (paragraf ? 'Sudah dibaca' : UI.materi(i)) + '</button>';
          }).join('') + (paragraf ? '' : '<button type="button" class="chip semua" data-semua="' + UI.esc(b.kode_item) + '">Pilih semua</button>') + '</div>' +
          (b.kategori === 'Iqra' ? '<label class="isian pendek"><span>Nomor halaman (opsional)</span><input data-hal="' + UI.esc(b.kode_item) + '" placeholder="Hal. 14" maxlength="20" value="' + UI.esc(halaman[b.kode_item] || '') + '"></label>' : '') +
          '</fieldset>';
      }).join('');
    }

    function jumlahPilihan() {
      return Object.keys(pilih).reduce(function (n, k) { return n + pilih[k].length; }, 0);
    }

    // Kategori awal dipindah ke yang punya materi untuk level anak.
    function pilihKategori() {
      var level = levelAnak();
      var ada = function (k) { return data.bank.some(function (b) { return b.bidang === bidang && b.kategori === k && level.indexOf(b.level_track) >= 0; }); };
      if (!semua && !ada(kategori)) kategori = Kamus.BIDANG[bidang].filter(ada)[0] || kategori;
    }

    function gambarMateri() {
      var kotak = w.querySelector('.materi');
      kotak.innerHTML = '<div class="tab utama">' + Object.keys(Kamus.BIDANG).map(function (b) {
        return '<button type="button" class="tab-btn" data-bidang="' + b + '" aria-pressed="' + (b === bidang) + '">' + UI.esc(Kamus.NAMA_BIDANG[b]) + '</button>';
      }).join('') + '</div><div class="tab">' + Kamus.BIDANG[bidang].map(function (k) {
        return '<button type="button" class="tab-btn" data-kat="' + k + '" aria-pressed="' + (k === kategori) + '">' + k + '</button>';
      }).join('') + '</div><label class="saklar"><input type="checkbox" class="semua-level"' + (semua ? ' checked' : '') + '> Tampilkan semua level</label>' + kelompok();
      kotak.querySelectorAll('[data-bidang]').forEach(function (b) { b.onclick = function () { bidang = b.dataset.bidang; kategori = Kamus.BIDANG[bidang][0]; pilihKategori(); gambarMateri(); }; });
      kotak.querySelectorAll('[data-kat]').forEach(function (b) { b.onclick = function () { kategori = b.dataset.kat; gambarMateri(); }; });
      kotak.querySelector('.semua-level').onchange = function (e) { semua = e.target.checked; gambarMateri(); };
      kotak.querySelectorAll('[data-i]').forEach(function (c) {
        c.onclick = function () {
          var list = pilih[c.dataset.k] || (pilih[c.dataset.k] = []);
          var n = list.indexOf(c.dataset.i);
          if (n < 0) list.push(c.dataset.i); else list.splice(n, 1);
          c.setAttribute('aria-pressed', n < 0);
          hitung();
        };
      });
      kotak.querySelectorAll('[data-semua]').forEach(function (c) {
        c.onclick = function () {
          var chip = kotak.querySelectorAll('[data-k="' + c.dataset.semua + '"]');
          pilih[c.dataset.semua] = Array.from(chip).map(function (x) { x.setAttribute('aria-pressed', 'true'); return x.dataset.i; });
          hitung();
        };
      });
      kotak.querySelectorAll('[data-hal]').forEach(function (i) { i.oninput = function () { halaman[i.dataset.hal] = i.value; }; });
    }

    function hitung() {
      w.querySelector('.jumlah').textContent = jumlahPilihan() + ' item dipilih';
    }

    function gambar() {
      var s = data.siswa;
      var libur = UI.hariKe(tanggal) % 6 === 0;
      var hari = data.log.filter(function (l) { return l.tanggal === tanggal; });
      var catatan = (data.catatan.filter(function (c) { return c.tanggal === tanggal; })[0] || {}).isi || '';
      w.innerHTML = '<h1>Input materi harian</h1><div class="taman-wadah"></div><div class="pilih">' + Portal.pilihAnak(ctx) +
        UI.isian({ n: 'tanggal', l: 'Tanggal (Senin sampai Jumat)', t: 'date', attr: 'max="' + ctx.hariIni + '"' }, tanggal) +
        '<button type="button" class="tbl polos tambah-bank">+ Tambah materi baru</button></div>' +
        (libur ? UI.kosong('Hari Sabtu dan Minggu tidak ada laporan harian. Pilih hari sekolah.') :
          '<form class="kartu baris-hadir"><h2>Kehadiran, ' + UI.esc(UI.tanggal(tanggal)) + '</h2>' + UI.segmen('status', ['HADIR', 'SAKIT', 'IZIN', 'ALPA'], data.hadir || 'HADIR', 'hadir') +
          '<button class="tbl kecil">' + (data.hadir ? 'Perbarui' : 'Simpan kehadiran') + '</button></form>' +
          (s.tingkat === 'B' ? '<form class="kartu f-target"><h2>Target literasi individual</h2><div class="kisi">' +
            UI.isian({ n: 'track', l: 'Track', t: Object.keys(Kamus.TRACK).map(function (k) { return [k, Kamus.TRACK[k]]; }) }, s.target_literasi_kelas_b || 'TRACK_1') +
            UI.isian({ n: 'target_kustom', l: 'Tulis target kustom', t: 'textarea' }, s.target_kustom) + '</div><button class="tbl kecil">Simpan target</button></form>' : '') +
          '<section class="kartu"><h2>Materi yang dipelajari</h2><div class="materi"></div></section>' +
          '<form class="kartu f-materi"><p class="jumlah" aria-live="polite"></p><fieldset class="status-pilih"><legend>Status penguasaan</legend>' + UI.segmen('status_penguasaan', Kamus.STATUS, '', 'kuasai') + '</fieldset>' +
          UI.isian({ n: 'catatan_guru', l: 'Catatan singkat untuk materi ini (opsional)' }) + '<button class="tbl besar">Simpan materi hari ini</button></form>' +
          '<section class="kartu"><h2>Sudah tercatat hari ini</h2>' + (hari.length ? '<ul class="daftar">' + hari.map(function (l) { return badge(l, true); }).join('') + '</ul>' : UI.kosong('Belum ada materi. Pilih chip di atas lalu simpan.')) + '</section>' +
          '<form class="kartu f-catatan">' + UI.isian({ n: 'isi', l: 'Catatan harian untuk Ayah dan Bunda', t: 'textarea' }, catatan) + '<button class="tbl">Simpan catatan</button></form>');
      Portal.saatUbah(w, ctx, {
        anak: function () { pilih = {}; halaman = {}; muat(); },
        tanggal: function (v) { tanggal = v; pilih = {}; halaman = {}; muat(); }
      });
      w.querySelector('.tambah-bank').onclick = tambahBank;
      muatTaman();
      if (libur) return;
      pilihKategori();
      gambarMateri();
      hitung();
      var dasar = { siswa_id: ctx.id, tanggal: tanggal };
      Portal.kirim(w.querySelector('.baris-hadir'), 'saveHadir', function (d) { return { tanggal: tanggal, baris: [{ siswa_id: ctx.id, status: d.status }] }; }, muat);
      Portal.kirim(w.querySelector('.f-target'), 'saveTarget', function (d) { return Object.assign(d, { siswa_id: ctx.id }); }, function () {
        anakSet(w.querySelector('.f-target'));
        muat();
      });
      var track = w.querySelector('[name="track"]');
      if (track) {
        track.onchange = function () { w.querySelector('[name="target_kustom"]').closest('label').hidden = track.value !== 'KUSTOM'; };
        track.onchange();
      }
      Portal.kirim(w.querySelector('.f-materi'), 'saveMateriHarian', function (d) {
        var entri = Object.keys(pilih).filter(function (k) { return pilih[k].length; }).map(function (k) { return { kode_item: k, item: pilih[k], halaman: halaman[k] || '' }; });
        var salah = !entri.length ? 'Pilih minimal satu chip materi.' : !d.status_penguasaan ? 'Pilih status penguasaan.' : '';
        if (salah) throw Object.assign(new Error(salah), { lokal: true });
        return Object.assign(d, dasar, { entri: entri });
      }, function () { pilih = {}; halaman = {}; muat(); });
      Portal.kirim(w.querySelector('.f-catatan'), 'saveCatatan', function (d) { return Object.assign(d, dasar); }, muat);
      w.querySelectorAll('[data-hapus]').forEach(function (b) {
        b.onclick = function () { b.disabled = true; API.panggil('hapusLog', { id_log: b.dataset.hapus }, 'Menghapus').then(muat).catch(function () { b.disabled = false; }); };
      });
    }

    // Taman dimuat terpisah agar formulir tidak menunggu.
    function muatTaman() {
      var wadah = w.querySelector('.taman-wadah');
      API.panggil('getTaman', {}, 'Menyiapkan taman kelas').then(function (t) {
        Adegan.taman(wadah, t, ctx.id, function (id) { ctx.id = id; pilih = {}; halaman = {}; muat(); });
      }).catch(function () {});
    }

    function anakSet(form) {
      var s = Portal.anak(ctx);
      s.target_literasi_kelas_b = form.track.value;
    }

    function tambahBank() {
      var level = ['Kelas A / Track 1', 'Kelas B / Track 2', 'Kelas B / Track 3', 'Kelas B / Track 4 (Next Level)', 'Pra-Iqra', 'Iqra 1', 'Iqra 2', 'Iqra 3', 'Iqra 4', 'Iqra 5', 'Iqra 6', 'Semua Level'];
      UI.dialog('Tambah materi baru',
        UI.isian({ n: 'bidang', l: 'Bidang', t: Object.keys(Kamus.BIDANG).map(function (b) { return [b, Kamus.NAMA_BIDANG[b]]; }) }, bidang) +
        UI.isian({ n: 'kategori', l: 'Kategori', t: Kamus.BIDANG[bidang] }, kategori) +
        UI.isian({ n: 'level_track', l: 'Level', t: level }, levelAnak()[0]) +
        UI.isian({ n: 'label_kelompok', l: 'Nama kelompok', wajib: true }) +
        UI.isian({ n: 'isi_item', l: 'Isi materi. Pisahkan tiap item dengan tanda |', t: 'textarea', wajib: true }) +
        UI.isian({ n: 'pertanyaan_cek', l: 'Pertanyaan cek (khusus Paragraf)' }),
        function (d) { return API.panggil('saveBank', d, 'Menyimpan').then(function () { UI.toast('Materi ditambahkan'); muat(); }); });
      var f = UI.el('dialog').querySelector('form');
      f.bidang.onchange = function () { f.kategori.innerHTML = UI.opsi(Kamus.BIDANG[f.bidang.value]); };
    }

    muat();
  }

  function ortu(w, ctx) {
    var bidang = 'Literasi';
    function muat() {
      API.panggil('getHarian', { siswa_id: ctx.id }, 'Membuka catatan').then(function (d) {
        var s = d.siswa;
        w.innerHTML = (ctx.siswa.length > 1 ? '<div class="pilih">' + Portal.pilihAnak(ctx) + '</div>' : '') +
          '<div class="identitas"><span class="inisial" aria-hidden="true">' + UI.esc(s.nama_anak.charAt(0)) + '</span><div><h1>' + UI.esc(s.nama_anak) + '</h1><p>' +
          UI.esc(UI.tanggal(d.tanggal) + (d.hadir ? ' · ' + d.hadir : ' · kehadiran belum dicatat')) + '</p></div></div><div class="adegan-wadah"></div>' +
          (d.catatan.length ? '<section class="kartu"><h2>Catatan guru</h2><ul class="daftar">' + d.catatan.slice().sort(function (a, b) { return b.tanggal.localeCompare(a.tanggal); }).map(function (c) {
            return c.isi ? '<li><div><small>' + UI.esc(UI.tanggal(c.tanggal) + ', ' + c.guru_nama) + '</small><p>' + UI.esc(c.isi) + '</p></div></li>' : '';
          }).join('') + '</ul></section>' : '') +
          '<section class="kartu"><h2>Yang sedang dipelajari Ananda</h2>' + (s.target_literasi_kelas_b === 'KUSTOM' ? '<p>Target pribadi: ' + UI.esc(s.target_kustom) + '</p>' : '') +
          '<div class="tab utama"></div><div class="muatan"></div></section><div class="tips-wadah"></div>';
        Portal.saatUbah(w, ctx, { anak: muat });
        function tab() {
          w.querySelector('.tab').innerHTML = Object.keys(Kamus.BIDANG).map(function (b) {
            return '<button type="button" class="tab-btn" data-bidang="' + b + '" aria-pressed="' + (b === bidang) + '">' + UI.esc(Kamus.NAMA_BIDANG[b]) + '</button>';
          }).join('');
          var list = d.log.filter(function (l) { return l.bidang === bidang; }).sort(function (a, b) { return b.tanggal.localeCompare(a.tanggal); });
          var ulang = list.filter(function (l) { return l.status_penguasaan === 'Perlu Latihan' || l.status_penguasaan === 'Mulai Mengenal'; }).slice(0, 3);
          w.querySelector('.muatan').innerHTML = (ulang.length ? '<div class="latihan"><h3>Latihan singkat 5 menit di rumah</h3><p>Ulangi bersama:</p><div class="pil">' +
            ulang.map(function (l) { return l.item_dipilih.split(', ').map(function (i) { return '<span>' + UI.materi(i) + '</span>'; }).join(''); }).join('') + '</div></div>' : '') +
            (list.length ? '<ul class="daftar">' + list.map(function (l) { return badge(l); }).join('') + '</ul>' : UI.kosong('Belum ada catatan ' + Kamus.NAMA_BIDANG[bidang] + ' dalam 7 hari terakhir.'));
          w.querySelectorAll('[data-bidang]').forEach(function (b) { b.onclick = function () { bidang = b.dataset.bidang; tab(); }; });
        }
        tab();
        Halaman.tips(w.querySelector('.tips-wadah'), ctx);
        var panggung = w.querySelector('.adegan-wadah');
        API.panggil('getBeranda', { siswa_id: ctx.id }, 'Menggambar adegan').then(function (b) { Adegan.pasang(panggung, b, s); }).catch(function () {});
      }).catch(function () {});
    }
    muat();
  }

  Halaman.harian = function (w, ctx) { (ctx.peran === 'GURU' ? guru : ortu)(w, ctx); };
})();
