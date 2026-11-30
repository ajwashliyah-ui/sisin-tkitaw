/** Admin: daftar ekstrakurikuler dan anggotanya, lewat seret atau centang. */
(function () {
  var TITIK = '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="7" cy="5" r="1.8"/><circle cx="13" cy="5" r="1.8"/><circle cx="7" cy="10" r="1.8"/><circle cx="13" cy="10" r="1.8"/><circle cx="7" cy="15" r="1.8"/><circle cx="13" cy="15" r="1.8"/></svg>';
  function e(v) { return UI.esc(v); }

  Halaman.ekskul = function (w, ctx) {
    var semester = Number(ctx.periode.slice(5)) >= 7 ? 'Semester 1' : 'Semester 2';
    var data, dipilih = {}, cari = '';

    function muat() {
      return API.panggil('getEkskul', { semester: semester }, 'Memuat ekskul').then(function (d) {
        data = d;
        d.siswa.sort(function (a, b) { return a.kelas.localeCompare(b.kelas, 'id', { numeric: true }) || a.nama_anak.localeCompare(b.nama_anak); });
        gambar();
      }).catch(function (err) {
        w.innerHTML = '<section class="kartu"><h2>Halaman ini gagal dimuat</h2><p>' + e(err && err.message) + '</p><button type="button" class="tbl">Coba lagi</button></section>';
        w.querySelector('button').onclick = muat;
      });
    }

    function anggota(ekskulId) {
      var ada = {};
      data.anggota.forEach(function (a) { if (a.ekskul_id === ekskulId) ada[a.siswa_id] = true; });
      return data.siswa.filter(function (s) { return ada[s.siswa_id]; });
    }

    function ekskul(id) { return data.ekskul.filter(function (x) { return x.ekskul_id === id; })[0]; }

    function bidangMinat(k) { return (data.minat.filter(function (m) { return m[0] === k; })[0] || [])[1] || '-'; }

    function pegangan(id, nama) {
      return '<button type="button" class="pegangan" data-seret="' + e(id) + '" data-nama="' + e(nama) + '" aria-label="Seret ' + e(nama) + ' ke ekskul" tabindex="-1">' + TITIK + '</button>';
    }

    function gambar() {
      var lajur = data.ekskul.map(function (x) {
        var isi = anggota(x.ekskul_id);
        return '<section class="lajur" data-ekskul="' + e(x.ekskul_id) + '"><header><h3>' + e(x.nama_ekskul) + '</h3><span class="nilai">' + isi.length + ' anak</span></header>' +
          '<p>' + e(x.bidang || 'Tanpa keterangan') + ' · minat: ' + e(bidangMinat(x.minat).toLowerCase()) + '</p><ul>' + (isi.length ? isi.map(function (s) {
            return '<li class="murid-kartu"><span class="eks-nama">' + e(s.nama_anak) + ' <small>' + e(s.kelas) + '</small></span><button type="button" class="teks-tbl" data-keluar="' + e(s.siswa_id) + '" aria-label="Keluarkan ' + e(s.nama_anak) + '">Keluarkan</button></li>';
          }).join('') : '<li class="catatan">Belum ada anggota. Seret murid ke sini.</li>') + '</ul><div class="baris-aksi"><button type="button" class="tbl kecil" data-ceklis>Ceklis anggota</button>' +
          '<button type="button" class="tbl polos kecil" data-ubah>Ubah</button><button type="button" class="tbl bahaya-polos kecil" data-buang>Hapus</button></div></section>';
      }).join('');
      var sumber = data.siswa.map(function (s) {
        var ikut = data.anggota.filter(function (a) { return a.siswa_id === s.siswa_id; }).map(function (a) { return (ekskul(a.ekskul_id) || {}).nama_ekskul; }).filter(Boolean);
        return '<li class="murid-kartu" data-cari="' + e((s.nama_anak + ' ' + s.kelas).toLowerCase()) + '"><label><input type="checkbox" data-pilih="' + e(s.siswa_id) + '"' + (dipilih[s.siswa_id] ? ' checked' : '') + '><span>' + e(s.nama_anak) +
          '<small>' + e(s.kelas + ' · ' + (ikut.join(', ') || 'belum ikut ekskul')) + '</small></span></label>' + pegangan(s.siswa_id, s.nama_anak) + '</li>';
      }).join('');

      w.innerHTML = '<div class="judul-baris"><h1>Ekstrakurikuler</h1><button type="button" class="tbl" data-tambah>Tambah ekskul</button></div>' +
        '<p>Seret murid lewat ikon enam titik ke kotak ekskul, atau pakai <strong>Ceklis anggota</strong>. Satu anak boleh ikut lebih dari satu. Perubahan langsung tersimpan dan dipakai di laporan Capaian.</p>' +
        '<div class="pilih">' + UI.isian({ n: 'semester', l: 'Semester (tahun ajaran berjalan)', t: ['Semester 1', 'Semester 2'] }, semester) + '<button type="button" class="tbl polos" data-salin>Salin anggota semester sebelumnya</button></div>' +
        '<div class="eks-papan"><section class="kartu eks-sumber"><h2>Murid</h2>' + UI.isian({ n: 'cari', l: 'Cari nama atau kelas', t: 'search' }, cari) +
        (data.siswa.length ? '<ul>' + sumber + '</ul>' : UI.kosong('Belum ada murid aktif.')) + '<div class="eks-massal" hidden>' +
        UI.isian({ n: 'tujuan', l: 'Masukkan yang tercentang ke', t: data.ekskul.map(function (x) { return [x.ekskul_id, x.nama_ekskul]; }) }) + '<button type="button" class="tbl" data-massal></button></div></section>' +
        '<div class="papan">' + (lajur || UI.kosong('Belum ada ekskul. Tekan Tambah ekskul.')) + '</div></div>';
      pasang();
    }

    function ubahAnggota(id, tambah, keluar) {
      return API.panggil('saveAnggotaEkskul', { semester: semester, ekskul_id: id, tambah: tambah, keluar: keluar }, 'Menyimpan anggota').then(function () {
        UI.toast('Anggota ' + ekskul(id).nama_ekskul + ' tersimpan');
        return muat();
      });
    }

    function masukkan(id, ids) {
      var sudah = anggota(id).map(function (s) { return s.siswa_id; });
      var baru = ids.filter(function (x) { return sudah.indexOf(x) < 0; });
      if (!baru.length) { UI.toast('Sudah menjadi anggota ' + ekskul(id).nama_ekskul + '.'); return; }
      dipilih = {};
      ubahAnggota(id, baru, []).catch(function () {});
    }

    function ceklis(id) {
      var ada = {};
      anggota(id).forEach(function (s) { ada[s.siswa_id] = true; });
      var kelas = '';
      var isi = data.siswa.map(function (s) {
        var kepala = s.kelas !== kelas ? '<h3>' + e(kelas = s.kelas) + '</h3>' : '';
        return kepala + '<label class="ceklis"><input type="checkbox" name="s" value="' + e(s.siswa_id) + '"' + (ada[s.siswa_id] ? ' checked' : '') + '>' + e(s.nama_anak) + '</label>';
      }).join('');
      UI.dialog('Anggota ' + ekskul(id).nama_ekskul, '<p class="catatan">Centang anak yang ikut, hilangkan centang untuk mengeluarkan.</p><div class="eks-ceklis">' + isi + '</div>', function (d, form) {
        var pilih = Array.from(form.querySelectorAll('[name="s"]:checked')).map(function (n) { return n.value; });
        return ubahAnggota(id, pilih.filter(function (x) { return !ada[x]; }), Object.keys(ada).filter(function (x) { return pilih.indexOf(x) < 0; }));
      });
    }

    function formEkskul(x) {
      UI.dialog(x.ekskul_id ? 'Ubah ekskul' : 'Tambah ekskul',
        UI.isian({ n: 'nama_ekskul', l: 'Nama ekskul', wajib: true, attr: 'maxlength="40"' }, x.nama_ekskul) +
        UI.isian({ n: 'bidang', l: 'Yang dikembangkan (tampil di rapor)', attr: 'maxlength="120"' }, x.bidang) +
        UI.isian({ n: 'minat', l: 'Bidang minat dan bakat (untuk saran otomatis)', t: data.minat }, x.minat || data.minat[0][0]),
        function (d) {
          return API.panggil('saveEkskul', Object.assign(d, { ekskul_id: x.ekskul_id || '' }), 'Menyimpan').then(function () { UI.toast('Ekskul tersimpan'); return muat(); });
        });
    }

    // Peristiwa penunjuk dipakai agar seret berfungsi di layar sentuh maupun mouse.
    function seret(tombol) {
      tombol.onpointerdown = function (ev) {
        ev.preventDefault();
        var id = tombol.dataset.seret;
        var ids = dipilih[id] ? Object.keys(dipilih) : [id];
        var hantu = document.createElement('div');
        hantu.className = 'hantu';
        hantu.textContent = ids.length > 1 ? ids.length + ' murid' : tombol.dataset.nama;
        document.body.appendChild(hantu);
        tombol.setPointerCapture(ev.pointerId);
        var tuju = null;
        function gerak(m) {
          hantu.style.left = m.clientX + 'px';
          hantu.style.top = m.clientY + 'px';
          var di = document.elementFromPoint(m.clientX, m.clientY);
          var l = di && di.closest('.lajur');
          if (tuju && tuju !== l) tuju.classList.remove('tuju');
          tuju = l;
          if (l) l.classList.add('tuju');
          if (m.clientY < 90) window.scrollBy(0, -14);
          if (m.clientY > window.innerHeight - 90) window.scrollBy(0, 14);
        }
        function lepas(m) {
          tombol.onpointermove = tombol.onpointerup = tombol.onpointercancel = null;
          hantu.remove();
          if (!tuju) return;
          tuju.classList.remove('tuju');
          if (m.type === 'pointerup') masukkan(tuju.dataset.ekskul, ids);
        }
        gerak(ev);
        tombol.onpointermove = gerak;
        tombol.onpointerup = tombol.onpointercancel = lepas;
      };
    }

    function massal() {
      var n = Object.keys(dipilih).length, kotak = w.querySelector('.eks-massal');
      if (!kotak) return;
      kotak.hidden = !n || !data.ekskul.length;
      kotak.querySelector('[data-massal]').textContent = 'Masukkan ' + n + ' murid';
    }

    function saring() {
      var q = cari.trim().toLowerCase();
      w.querySelectorAll('.eks-sumber li').forEach(function (li) { li.hidden = li.dataset.cari.indexOf(q) < 0; });
    }

    function pasang() {
      var kolom = w.querySelector('[name="cari"]');
      kolom.oninput = function () { cari = kolom.value; saring(); };
      saring();
      massal();
      w.querySelector('[name="semester"]').onchange = function (ev) { semester = ev.target.value; dipilih = {}; muat(); };
      w.querySelector('[data-tambah]').onclick = function () { formEkskul({}); };
      w.querySelector('[data-salin]').onclick = function () {
        UI.dialog('Salin anggota', '<p>Anggota dari semester sebelumnya ditambahkan ke ' + e(semester) + '. Yang sudah ada tidak berubah.</p>', function () {
          return API.panggil('saveSalinEkskul', { semester: semester }, 'Menyalin').then(function (n) { UI.toast(n ? n + ' keanggotaan disalin' : 'Tidak ada yang perlu disalin'); return muat(); });
        }, 'Salin');
      };
      w.querySelectorAll('[data-pilih]').forEach(function (c) {
        c.onchange = function () { if (c.checked) dipilih[c.dataset.pilih] = true; else delete dipilih[c.dataset.pilih]; massal(); };
      });
      var tombolMassal = w.querySelector('[data-massal]');
      if (tombolMassal) tombolMassal.onclick = function () { masukkan(w.querySelector('[name="tujuan"]').value, Object.keys(dipilih)); };
      w.querySelectorAll('[data-seret]').forEach(seret);
      w.querySelectorAll('.lajur').forEach(function (l) {
        var id = l.dataset.ekskul;
        l.querySelector('[data-ceklis]').onclick = function () { ceklis(id); };
        l.querySelector('[data-ubah]').onclick = function () { formEkskul(ekskul(id)); };
        l.querySelector('[data-buang]').onclick = function () {
          UI.dialog('Hapus ' + ekskul(id).nama_ekskul, '<p>Ekskul hilang dari daftar. Laporan anak yang pernah menjadi anggota tetap menampilkannya.</p>', function () {
            return API.panggil('hapusEkskul', { ekskul_id: id }, 'Menghapus').then(function () { UI.toast('Ekskul dihapus'); return muat(); });
          }, 'Hapus');
        };
        l.querySelectorAll('[data-keluar]').forEach(function (b) {
          b.onclick = function () { ubahAnggota(id, [], [b.dataset.keluar]).catch(function () {}); };
        });
      });
    }

    muat();
  };
})();
