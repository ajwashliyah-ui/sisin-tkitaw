/** Unggah tanda tangan: latar kertas dibuat transparan lalu gambar diperkecil. */
var Ttd = (function () {
  function sah(s) { return /^data:image\/png;base64,[A-Za-z0-9+\/]+=*$/.test(s || ''); }

  function olah(berkas) {
    return new Promise(function (ok, gagal) {
      var url = URL.createObjectURL(berkas), img = new Image();
      img.onerror = function () { URL.revokeObjectURL(url); gagal(new Error('Berkas itu bukan gambar yang bisa dibaca. Pakai JPG atau PNG.')); };
      img.onload = function () {
        URL.revokeObjectURL(url);
        var lebar = 420, hasil;
        do {
          hasil = bersihkan(img, lebar);
          lebar = Math.round(lebar * 0.75);
        } while (hasil && hasil.length > 45000 && lebar > 80);
        if (!hasil) return gagal(new Error('Tidak terlihat coretan. Foto tanda tangan bertinta gelap di kertas putih.'));
        ok(hasil);
      };
      img.src = url;
    });
  }

  function bersihkan(img, maks) {
    var skala = Math.min(1, maks / img.width, 220 / img.height);
    var c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(img.width * skala));
    c.height = Math.max(1, Math.round(img.height * skala));
    var g = c.getContext('2d');
    g.drawImage(img, 0, 0, c.width, c.height);
    var data = g.getImageData(0, 0, c.width, c.height), p = data.data, jumlah = 0, n = 0;
    var terang = function (i) { return 0.3 * p[i] + 0.59 * p[i + 1] + 0.11 * p[i + 2]; };
    for (var i = 0; i < p.length; i += 4) if (p[i + 3] > 0) { jumlah += terang(i); n++; }
    // Ambang mengikuti rata-rata, jadi foto kertas yang agak gelap tetap bersih.
    var batas = n ? Math.min(200, jumlah / n * 0.8) : 200;
    var kiri = c.width, atas = c.height, kanan = -1, bawah = -1;
    var transparan = n < p.length / 4 * 0.9;
    for (var j = 0; j < p.length; j += 4) {
      var tinta = p[j + 3] > 60 && (transparan || terang(j) < batas);
      if (!tinta) { p[j + 3] = 0; continue; }
      var x = (j / 4) % c.width, y = Math.floor(j / 4 / c.width);
      kiri = Math.min(kiri, x); kanan = Math.max(kanan, x);
      atas = Math.min(atas, y); bawah = Math.max(bawah, y);
    }
    if (kanan < 0) return '';
    g.putImageData(data, 0, 0);
    var potong = document.createElement('canvas');
    potong.width = kanan - kiri + 1;
    potong.height = bawah - atas + 1;
    potong.getContext('2d').drawImage(c, kiri, atas, potong.width, potong.height, 0, 0, potong.width, potong.height);
    return potong.toDataURL('image/png');
  }

  /** Satu kolom unggah. saatBerubah dipanggil setelah server menyimpan. */
  function kolom(wadah, judul, target, gambar) {
    var k = document.createElement('div');
    k.className = 'ttd-kolom';
    wadah.appendChild(k);
    function gambarUlang(baru) {
      k.innerHTML = '<h3>' + UI.esc(judul) + '</h3><div class="ttd-kertas">' +
        (sah(gambar) ? '<img class="' + (baru ? 'tergores' : '') + '" src="' + gambar + '" alt="Tanda tangan ' + UI.esc(judul) + '">' : '<p>Belum ada tanda tangan.</p>') +
        '</div><div class="baris-aksi"><label class="tbl kecil">' + (gambar ? 'Ganti gambar' : 'Unggah gambar') + '<input type="file" class="berkas" accept="image/png,image/jpeg,image/webp"></label>' +
        (gambar ? '<button type="button" class="teks-tbl buang-ttd">Hapus</button>' : '') + '</div>';
      k.querySelector('input').onchange = function (e) {
        var berkas = e.target.files[0];
        if (!berkas) return;
        olah(berkas).then(simpan).catch(function (err) { if (err && err.message) UI.toast(err.message, 'gagal'); });
      };
      var buang = k.querySelector('.buang-ttd');
      if (buang) buang.onclick = function () { simpan('').catch(function () {}); };
    }
    function simpan(data) {
      return API.panggil('saveTtd', { target: target, data: data }, 'Menyimpan tanda tangan').then(function () {
        gambar = data;
        UI.toast(data ? 'Tanda tangan tersimpan' : 'Tanda tangan dihapus');
        gambarUlang(!!data);
      }, function () {});
    }
    gambarUlang(false);
  }

  var PETUNJUK = '<p class="catatan">Tulis dengan tinta gelap di kertas putih, foto dari dekat, lalu unggah. Latar kertas dihapus otomatis. Tanda tangan muncul di rapor.</p>';

  /** Dialog untuk Guru: hanya tanda tangannya sendiri. */
  function dialogSaya() {
    API.panggil('getTtd', {}, 'Memuat').then(function (h) {
      UI.dialog('Tanda tangan saya', PETUNJUK + '<div class="ttd-daftar"></div>', function () {}, 'Selesai');
      var d = UI.el('dialog');
      d.querySelector('[data-tutup]').remove();
      kolom(d.querySelector('.ttd-daftar'), Aplikasi.user().nama_lengkap, '', h.saya);
    }).catch(function () {});
  }

  /** Kartu untuk Admin: Kepala Sekolah dan semua guru. */
  function kartuAdmin(halaman, sebelum) {
    var k = document.createElement('section');
    k.className = 'kartu';
    k.innerHTML = '<h2>Tanda tangan rapor</h2>' + PETUNJUK + '<div class="ttd-daftar"></div>';
    halaman.insertBefore(k, sebelum);
    API.panggil('getTtd').then(function (h) {
      var daftar = k.querySelector('.ttd-daftar');
      kolom(daftar, 'Kepala Sekolah', 'KEPALA', h.kepala);
      h.guru.forEach(function (g) { kolom(daftar, g.nama_lengkap, g.user_id, g.ttd); });
    }).catch(function () {});
  }

  return { sah: sah, olah: olah, dialogSaya: dialogSaya, kartuAdmin: kartuAdmin };
})();
