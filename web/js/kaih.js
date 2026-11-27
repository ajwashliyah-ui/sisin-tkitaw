/** Kalender ceklis 7 KAIH harian dengan satu foto per aspek tiap bulan. */
(function () {
  Halaman.kaih = function (w, ctx) {
    var periode = ctx.periode, tanggal = ctx.hariIni;

    function muat() {
      API.panggil('getKaih', { siswa_id: ctx.id, periode: periode }, 'Membuka kalender').then(gambar).catch(function () {});
    }

    function gambar(d) {
      var ortu = ctx.peran === 'ORTU' && d.aktif && periode === ctx.periode;
      var hari = {};
      d.hari.forEach(function (h) { hari[h.tanggal] = h; });
      var tahun = Number(periode.slice(0, 4)), bulan = Number(periode.slice(5));
      var akhir = new Date(Date.UTC(tahun, bulan, 0)).getUTCDate();
      var geser = (UI.hariKe(periode + '-01') + 6) % 7;
      if (tanggal.slice(0, 7) !== periode) tanggal = periode + '-01';
      var jumlah = function (h) { return h ? Kamus.KAIH.filter(function (a) { return h[a[0]] === 'YA'; }).length : 0; };
      var sel = '';
      for (var i = 0; i < geser; i++) sel += '<span></span>';
      for (var n = 1; n <= akhir; n++) {
        var t = periode + '-' + ('0' + n).slice(-2), c = jumlah(hari[t]);
        sel += '<button type="button" data-t="' + t + '" style="--isi:' + (c / 7) + '" aria-pressed="' + (t === tanggal) + '"' + (t > d.hari_ini ? ' disabled' : '') +
          (t === d.hari_ini ? ' class="hari-ini"' : '') + ' aria-label="' + UI.tanggal(t) + ', ' + c + ' dari 7"><b>' + n + '</b><small>' + (c ? c + '/7' : '') + '</small></button>';
      }
      var lewat = periode < ctx.periode ? akhir : periode > ctx.periode ? 0 : Number(d.hari_ini.slice(8));
      var h = hari[tanggal];

      w.innerHTML = '<h1>7 Kebiasaan Anak Indonesia Hebat</h1><div class="pilih">' + Portal.pilihAnak(ctx) + UI.isian({ n: 'periode', l: 'Bulan', t: 'month', attr: 'max="' + ctx.periode + '"' }, periode) + '</div>' +
        '<div class="dua"><section class="kartu"><h2>' + UI.bulan(periode) + '</h2><div class="kalender"><i>Sen</i><i>Sel</i><i>Rab</i><i>Kam</i><i>Jum</i><i>Sab</i><i>Min</i>' + sel + '</div></section>' +
        '<form class="kartu f-hari"><h2>' + UI.esc(UI.tanggal(tanggal)) + '</h2>' + Adegan.kelopak() + Kamus.KAIH.map(function (a) {
          return '<label class="ceklis"><input type="checkbox" name="' + a[0] + '"' + (h && h[a[0]] === 'YA' ? ' checked' : '') + (ortu ? '' : ' disabled') + '><span>' + a[1] + '</span></label>';
        }).join('') + (ortu ? '<button class="tbl">Simpan ceklis</button>' : '<p class="catatan">' + (ctx.peran === 'ORTU' ? 'Bulan yang sudah lewat hanya bisa dibaca.' : 'Diisi oleh orang tua.') + '</p>') + '</form></div>' +
        '<section class="kartu"><h2>Gambar bulan ini, per kebiasaan</h2><div class="galeri">' + Kamus.KAIH.map(function (a) {
          var f = d.foto.filter(function (x) { return x.aspek === a[0]; })[0];
          var n = d.hari.filter(function (x) { return x[a[0]] === 'YA'; }).length;
          return '<figure>' + (f ? '<img src="' + UI.esc(API.foto(f.foto_url)) + '" alt="Foto ' + a[1] + '" width="400" height="300" loading="lazy">' : '<div class="tanpa-foto">Belum ada foto</div>') +
            '<figcaption>' + a[1] + '<small>' + n + ' dari ' + lewat + ' hari</small><progress max="' + (lewat || 1) + '" value="' + n + '"></progress></figcaption>' +
            (ortu ? '<label class="tbl polos kecil unggah">' + (f ? 'Ganti foto' : 'Unggah foto') + '<input type="file" accept="image/*" data-aspek="' + a[0] + '"></label>' : '') + '</figure>';
        }).join('') + '</div>' + (ortu ? '<p class="catatan">Foto bisa dilihat oleh siapa pun yang memegang tautannya. Pilih foto yang pantas dibagikan.</p>' : '') + '</section>' +
        (ortu ? '<form class="kartu f-catatan">' + UI.isian({ n: 'catatan', l: 'Catatan orang tua bulan ini', t: 'textarea' }, d.catatan) + '<button class="tbl">Simpan catatan</button></form>'
          : '<section class="kartu"><h2>Catatan orang tua</h2>' + (d.catatan ? '<p>' + UI.esc(d.catatan) + '</p>' : UI.kosong('Belum ada catatan dari orang tua.')) + '</section>');

      var formHari = w.querySelector('.f-hari');
      formHari.onchange = function () { Adegan.isiKelopak(formHari); };
      // Satu bingkai jeda supaya kelopak terlihat mengembang.
      requestAnimationFrame(function () { requestAnimationFrame(function () { Adegan.isiKelopak(formHari); }); });
      Portal.saatUbah(w, ctx, { anak: muat, periode: function (v) { periode = v; muat(); } });
      w.querySelectorAll('[data-t]').forEach(function (b) { b.onclick = function () { tanggal = b.dataset.t; gambar(d); }; });
      if (!ortu) return;
      Portal.kirim(w.querySelector('.f-hari'), 'saveKaihHari', function (f) { return { siswa_id: ctx.id, tanggal: tanggal, aspek: Object.keys(f) }; }, muat);
      Portal.kirim(w.querySelector('.f-catatan'), 'saveKaihCatatan', function (f) { return Object.assign(f, { siswa_id: ctx.id }); }, muat);
      w.querySelectorAll('[data-aspek]').forEach(function (i) {
        i.onchange = function () {
          if (!i.files[0]) return;
          UI.kompres(i.files[0]).then(function (b64) {
            return API.panggil('saveKaihFoto', { siswa_id: ctx.id, aspek: i.dataset.aspek, foto_base64: b64 }, 'Mengunggah foto').then(function () { UI.toast('Foto tersimpan'); muat(); });
          }, function () { UI.toast('Foto tidak bisa dibaca. Coba format JPG atau PNG.', 'gagal'); }).catch(function () {});
        };
      });
    }

    muat();
  };
})();
