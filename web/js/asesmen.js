/** Catatan anekdot, hasil karya, dan ceklis ATP. Orang tua hanya melihat galeri karya. */
(function () {
  var KUOTA = 3;
  var ANALISIS = [['analisis_nabp', 'Nilai Agama & Budi Pekerti (NABP)'], ['analisis_jd', 'Jati Diri (JD)'], ['analisis_lmstrs', 'Dasar-Dasar Literasi & STEAM (LMSTRS)']];

  function isianAnalisis(r) {
    return ANALISIS.map(function (a) { return UI.isian({ n: a[0], l: a[1], t: 'textarea' }, r[a[0]]); }).join('');
  }

  function analisis(r) {
    return ANALISIS.concat([['umpan_balik', 'Umpan balik']]).map(function (a) {
      return r[a[0]] ? '<dt>' + a[1] + '</dt><dd>' + UI.esc(r[a[0]]) + '</dd>' : '';
    }).join('');
  }

  function aksi(jenis, id) {
    return '<div class="baris-aksi"><button type="button" class="tbl polos kecil" data-ubah="' + UI.esc(id) + '">Ubah</button><button type="button" class="tbl polos kecil" data-buang="' + jenis + '" data-id="' + UI.esc(id) + '">Hapus</button></div>';
  }

  function galeri(list, guru) {
    if (!list.length) return UI.kosong(guru ? 'Belum ada hasil karya pada filter ini.' : 'Belum ada hasil karya. Karya muncul setelah guru mengunggahnya.');
    return '<div class="galeri karya">' + list.map(function (k) {
      return '<figure><img src="' + UI.esc(API.foto(k.foto_url)) + '" alt="Karya ' + UI.esc(k.nama_anak) + '" width="400" height="300" loading="lazy"><figcaption><small>' + UI.esc(UI.tanggal(k.tanggal)) + '</small>' +
        UI.esc(k.deskripsi_karya) + '</figcaption><dl>' + analisis(k) + '</dl>' + (guru ? aksi('karya', k.karya_id) : '') + '</figure>';
    }).join('') + '</div>';
  }

  function halaman(w, ctx, awal) {
    var guru = ctx.peran === 'GURU', tab = awal, bulan = '', semesterFilter = '', edit = null, data;
    var semesterKini = Number(ctx.periode.slice(5)) >= 7 ? 'Semester 1' : 'Semester 2';
    var cek = { semester: semesterKini, elemen: '', cari: '', mode: 'isi' };

    function muat() {
      API.panggil('getAsesmen', { siswa_id: ctx.id }, 'Membuka asesmen').then(function (d) { data = d; edit = null; gambar(); }).catch(function () {});
    }

    function saring(list) {
      return list.filter(function (r) { return (!bulan || r.periode_bulan === bulan) && (!semesterFilter || r.semester === semesterFilter); });
    }

    function filterRiwayat() {
      return '<div class="pilih riwayat">' + UI.isian({ n: 'f-bulan', l: 'Bulan', t: 'month' }, bulan) +
        UI.isian({ n: 'f-semester', l: 'Semester', t: [['', 'Semua'], 'Semester 1', 'Semester 2'] }, semesterFilter) + '</div>';
    }

    function tanggalIsian(r) {
      return UI.isian({ n: 'tanggal', l: tab === 'ceklis' ? 'Tanggal pengamatan' : 'Tanggal', t: 'date', wajib: true, attr: 'max="' + ctx.hariIni + '"' }, r.tanggal || ctx.hariIni);
    }

    var TAB = {
      anekdot: function () {
        var r = edit || {};
        var list = saring(data.anekdot);
        return '<form class="kartu utama"><h2>' + (edit ? 'Ubah' : 'Tambah') + ' catatan anekdot</h2>' + tanggalIsian(r) +
          UI.isian({ n: 'deskripsi_kejadian', l: 'Deskripsi kejadian (fakta yang teramati)', t: 'textarea', wajib: true }, r.deskripsi_kejadian) +
          '<h3>Analisis capaian</h3><div class="tiga">' + isianAnalisis(r) + '</div>' + UI.isian({ n: 'umpan_balik', l: 'Umpan balik', t: 'textarea' }, r.umpan_balik) +
          '<button class="tbl">Simpan anekdot</button></form><section class="kartu"><h2>Riwayat</h2>' + filterRiwayat() +
          (list.length ? list.map(function (a) {
            return '<article class="entri"><h3>' + UI.esc(UI.tanggal(a.tanggal)) + '</h3><p>' + UI.esc(a.deskripsi_kejadian) + '</p><dl>' + analisis(a) + '</dl>' + aksi('anekdot', a.anekdot_id) + '</article>';
          }).join('') : UI.kosong('Belum ada catatan anekdot pada filter ini.')) + '</section>';
      },
      karya: function () {
        if (!guru) return '<h1>Hasil karya Ananda</h1>' + galeri(data.karya, false);
        var r = edit || {};
        return '<form class="kartu utama"><h2>' + (edit ? 'Ubah' : 'Tambah') + ' hasil karya</h2><p class="kuota" aria-live="polite"></p>' + tanggalIsian(r) +
          '<label class="isian"><span>Foto karya</span><input type="file" class="foto-karya" accept="image/*"></label><p class="ukuran catatan"></p>' +
          '<img class="foto pratinjau" alt="Pratinjau karya" width="800" height="600"' + (r.foto_url ? ' src="' + UI.esc(API.foto(r.foto_url)) + '"' : ' hidden') + '>' +
          UI.isian({ n: 'url_drive', l: 'Atau tempel tautan file Google Drive (opsional)', attr: 'inputmode="url"' }) +
          UI.isian({ n: 'deskripsi_karya', l: 'Cerita anak tentang karyanya dan prosesnya', t: 'textarea', wajib: true }, r.deskripsi_karya) +
          '<h3>Analisis capaian</h3><div class="tiga">' + isianAnalisis(r) + '</div><button class="tbl">Simpan karya</button></form>' +
          '<section class="kartu"><h2>Portofolio</h2>' + filterRiwayat() + galeri(saring(data.karya), true) + '</section>';
      },
      ceklis: function () {
        var r = edit || {};
        var sem = cek.semester;
        var cocok = data.atp.filter(function (a) { return a.semester_target === sem || a.semester_target === 'Semester 1 & 2'; });
        var kepala = '<div class="pilih ceklis-pilih">' + UI.isian({ n: 'c-mode', l: 'Tampilan', t: [['isi', 'Isi pengamatan'], ['rekap', 'Rekap Ceklis Per Anak']] }, cek.mode) +
          UI.isian({ n: 'c-semester', l: 'Semester', t: ['Semester 1', 'Semester 2'] }, sem) + '</div>';
        var diisi = data.ceklis.filter(function (c) { return c.semester === sem; });
        if (cek.mode === 'rekap') {
          return kepala + Object.keys(Kamus.ELEMEN).map(function (el) {
            var list = cocok.filter(function (a) { return a.elemen === el; });
            var muncul = function (a) { return diisi.some(function (c) { return c.kode_atp === a.kode_atp && c.status_muncul === 'Sudah Muncul'; }); };
            var n = list.filter(muncul).length;
            return '<section class="kartu"><h2>' + Kamus.ELEMEN[el] + '</h2><p>' + n + ' dari ' + list.length + ' indikator sudah muncul</p><progress max="' + (list.length || 1) + '" value="' + n + '"></progress><ul class="daftar">' +
              list.map(function (a) { return '<li><div><small>' + UI.esc(a.kode_atp) + '</small>' + UI.esc(a.tujuan_pembelajaran) + '</div><span class="nilai" data-s="' + (muncul(a) ? 3 : 0) + '">' + (muncul(a) ? 'Sudah Muncul' : 'Belum Muncul') + '</span></li>'; }).join('') + '</ul></section>';
          }).join('');
        }
        var anak = Portal.anak(ctx);
        return kepala + '<form class="kartu utama"><h2>' + (edit ? 'Ubah' : 'Tambah') + ' ceklis, Kelompok ' + anak.tingkat + '</h2>' + tanggalIsian(r) +
          '<div class="kisi">' + UI.isian({ n: 'elemen', l: 'Elemen', t: [['', 'Semua elemen']].concat(Object.keys(Kamus.ELEMEN).map(function (k) { return [k, Kamus.ELEMEN[k]]; })) }, cek.elemen) +
          UI.isian({ n: 'cari', l: 'Cari indikator', attr: 'placeholder="contoh: antre"' }, cek.cari) + '</div>' +
          '<label class="isian"><span>Tujuan pembelajaran</span><select name="atp_uid" required></select></label><p class="tujuan"></p>' +
          UI.isian({ n: 'konteks', l: 'Konteks', wajib: true, attr: 'placeholder="contoh: Sentra Balok, Jurnal Pagi"' }, r.konteks) +
          '<fieldset><legend>Status</legend>' + UI.segmen('status_muncul', ['Belum Muncul', 'Sudah Muncul'], r.status_muncul || '', 'kuasai') + '</fieldset>' +
          UI.isian({ n: 'kejadian_teramati', l: 'Kejadian yang teramati', t: 'textarea', wajib: true }, r.kejadian_teramati) + '<button class="tbl">Simpan ceklis</button></form>' +
          '<section class="kartu"><h2>Riwayat ' + sem + '</h2>' + (diisi.length ? diisi.map(function (c) {
            return '<article class="entri"><h3>' + UI.esc(c.kode_atp + ', ' + c.status_muncul) + '</h3><p>' + UI.esc(c.tujuan_pembelajaran) + '</p><p><small>' + UI.esc(UI.tanggal(c.tanggal) + ', ' + c.konteks) + '</small><br>' + UI.esc(c.kejadian_teramati) + '</p>' + aksi('ceklis', c.ceklis_id) + '</article>';
          }).join('') : UI.kosong('Belum ada pengamatan pada semester ini.')) + '</section>';
      }
    };

    function gambar() {
      w.innerHTML = (guru ? '<h1>Asesmen autentik</h1><div class="tab utama">' + [['anekdot', 'Catatan Anekdot'], ['karya', 'Hasil Karya'], ['ceklis', 'Asesmen Ceklis']].map(function (t) {
        return '<button type="button" class="tab-btn" data-tab="' + t[0] + '" aria-pressed="' + (t[0] === tab) + '">' + t[1] + '</button>';
      }).join('') + '</div>' : '') + (guru || ctx.siswa.length > 1 ? '<div class="pilih anak">' + Portal.pilihAnak(ctx) + '</div>' : '') + TAB[tab]();
      Portal.saatUbah(w, ctx, { anak: muat });
      w.querySelectorAll('[data-tab]').forEach(function (b) { b.onclick = function () { tab = b.dataset.tab; edit = null; gambar(); }; });
      if (!guru) return;
      var ubah = function (nama, fn) { var n = w.querySelector('[name="' + nama + '"]'); if (n) n.onchange = function () { fn(n.value); edit = null; gambar(); }; };
      ubah('f-bulan', function (v) { bulan = v; });
      ubah('f-semester', function (v) { semesterFilter = v; });
      ubah('c-mode', function (v) { cek.mode = v; });
      ubah('c-semester', function (v) { cek.semester = v; });
      w.querySelectorAll('[data-ubah]').forEach(function (b) {
        b.onclick = function () {
          edit = data[tab].filter(function (r) { return r[tab + '_id'] === b.dataset.ubah; })[0];
          if (tab === 'ceklis') { cek.elemen = ''; cek.cari = ''; }
          gambar();
          w.querySelector('form.utama').scrollIntoView();
        };
      });
      w.querySelectorAll('[data-buang]').forEach(function (b) {
        b.onclick = function () {
          UI.dialog('Hapus data ini?', '<p>Data yang dihapus tidak bisa dikembalikan.</p>', function () {
            return API.panggil('hapusAsesmen', { jenis: b.dataset.buang, id: b.dataset.id }, 'Menghapus').then(muat);
          }, 'Hapus');
        };
      });

      var form = w.querySelector('form.utama');
      if (!form) return;
      var foto = '';
      var dasar = function (d) { return Object.assign(d, { siswa_id: ctx.id, id: edit ? edit[tab + '_id'] : '' }); };

      if (tab === 'karya') {
        var kuota = function () {
          var p = form.tanggal.value.slice(0, 7);
          var n = data.karya.filter(function (k) { return k.periode_bulan === p; }).length;
          var penuh = n >= KUOTA && !(edit && edit.periode_bulan === p);
          form.querySelector('.kuota').textContent = 'Kuota foto ' + UI.bulan(p) + ' untuk ' + Portal.anak(ctx).nama_anak + ': ' + n + '/' + KUOTA +
            (penuh ? '. Batas penuh; ubah atau hapus salah satu karya bulan ini.' : '');
          form.querySelector('button.tbl').disabled = penuh;
          form.querySelector('.foto-karya').disabled = penuh;
        };
        form.tanggal.onchange = kuota;
        kuota();
        form.querySelector('.foto-karya').onchange = function (e) {
          if (!e.target.files[0]) return;
          UI.kompres(e.target.files[0]).then(function (b64) {
            foto = b64;
            var img = form.querySelector('.pratinjau');
            img.src = b64;
            img.hidden = false;
            form.querySelector('.ukuran').textContent = 'Ukuran setelah kompresi: ' + Math.round((b64.length - 23) * 0.75 / 1024) + ' KB';
          }).catch(function () { e.target.value = ''; UI.toast('Foto tidak bisa dibaca. Coba format JPG atau PNG.', 'gagal'); });
        };
        Portal.kirim(form, 'saveKarya', function (d) { return Object.assign(dasar(d), { foto_base64: foto }); }, muat);
      } else if (tab === 'anekdot') {
        Portal.kirim(form, 'saveAnekdot', dasar, muat);
      } else {
        var isiAtp = function () {
          cek.elemen = form.elemen.value;
          cek.cari = form.cari.value;
          var q = cek.cari.toLowerCase();
          var list = data.atp.filter(function (a) {
            return (a.semester_target === cek.semester || a.semester_target === 'Semester 1 & 2') && (!cek.elemen || a.elemen === cek.elemen) &&
              (a.kode_atp + ' ' + a.tujuan_pembelajaran).toLowerCase().indexOf(q) >= 0;
          });
          var lama = edit ? (data.atp.filter(function (a) { return a.kode_atp === edit.kode_atp; })[0] || {}).atp_uid : form.atp_uid.value;
          form.atp_uid.innerHTML = list.length ? UI.opsi(list.map(function (a) { return [a.atp_uid, a.kode_atp + ' ' + a.tujuan_pembelajaran]; }), lama) : '<option value="">Tidak ada indikator yang cocok</option>';
          detail();
        };
        // Teks lengkap ditampilkan karena pilihan panjang terpotong di layar HP.
        var detail = function () {
          var a = data.atp.filter(function (x) { return x.atp_uid === form.atp_uid.value; })[0];
          form.querySelector('.tujuan').textContent = a ? a.tujuan_pembelajaran : '';
        };
        form.elemen.onchange = isiAtp;
        form.cari.oninput = isiAtp;
        form.atp_uid.onchange = detail;
        isiAtp();
        Portal.kirim(form, 'saveCeklis', function (d) {
          if (!d.status_muncul) throw Object.assign(new Error('Pilih status muncul.'), { lokal: true });
          return Object.assign(dasar(d), { semester: cek.semester });
        }, muat);
      }
    }

    muat();
  }

  Halaman.asesmen = function (w, ctx) { halaman(w, ctx, 'anekdot'); };
  Halaman.karya = function (w, ctx) { halaman(w, ctx, 'karya'); };
})();
