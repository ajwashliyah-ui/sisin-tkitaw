/** Kelola kelas dan pindah murid (Admin), serta konfirmasi kenaikan kelas (Guru dan Admin). */
(function () {
  var TINGKAT = [['A', 'Tingkat A (usia 4-5 tahun)'], ['B', 'Tingkat B (usia 5-6 tahun, calon SD)']];
  var TITIK = '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="7" cy="5" r="1.8"/><circle cx="13" cy="5" r="1.8"/><circle cx="7" cy="10" r="1.8"/><circle cx="13" cy="10" r="1.8"/><circle cx="7" cy="15" r="1.8"/><circle cx="13" cy="15" r="1.8"/></svg>';

  // Galat ditulis di halaman, agar tidak berakhir sebagai layar kosong tanpa penjelasan.
  function gagal(w, e, ulang) {
    w.innerHTML = '<section class="kartu"><h2>Halaman ini gagal dimuat</h2><p>' + UI.esc((e && e.message) || e) + '</p><button type="button" class="tbl">Coba lagi</button></section>';
    w.querySelector('button').onclick = ulang;
  }

  Halaman.kelas = function (w) {
    var data, dipilih = {}, cari = '';

    function muat() {
      return API.panggil('adminData', {}, 'Memuat kelas').then(function (d) { data = d; dipilih = {}; gambar(); }).catch(function (e) { gagal(w, e, muat); });
    }

    function aktif() {
      return data.siswa.filter(function (s) { return s.status_siswa === 'Aktif'; })
        .sort(function (a, b) { return a.nama_anak.localeCompare(b.nama_anak); });
    }

    function nama(id) {
      return (data.users.filter(function (u) { return u.user_id === id; })[0] || {}).nama_lengkap || 'Belum ada wali kelas';
    }

    function gambar() {
      var murid = aktif();
      var lajur = data.kelas.map(function (k) {
        var isi = murid.filter(function (s) { return s.kelas_aktif === k.nama_kelas; });
        return '<section class="lajur" data-kelas="' + UI.esc(k.nama_kelas) + '"><header><h3>' + UI.esc(k.nama_kelas) + '</h3><span class="nilai">' + isi.length + ' anak</span></header>' +
          '<p>Tingkat ' + UI.esc(k.tingkat) + ' · ' + UI.esc(nama(k.wali_kelas_id)) + '</p><ul>' + isi.map(function (s) {
            return '<li class="murid-kartu" data-cari="' + UI.esc((s.nama_anak + ' ' + s.nis).toLowerCase()) + '" data-flip="' + UI.esc(s.siswa_id) + '"><label><input type="checkbox" data-pilih="' + UI.esc(s.siswa_id) + '"' + (dipilih[s.siswa_id] ? ' checked' : '') + '><span>' + UI.esc(s.nama_anak) + '</span></label>' +
              '<button type="button" class="pegangan" data-seret="' + UI.esc(s.siswa_id) + '" aria-label="Seret ' + UI.esc(s.nama_anak) + ' ke kelas lain" tabindex="-1">' + TITIK + '</button></li>';
          }).join('') + '</ul><div class="baris-aksi"><button type="button" class="tbl polos kecil" data-ubah="' + UI.esc(k.kelas_id) + '">Ubah</button>' +
          '<button type="button" class="tbl bahaya-polos kecil" data-buang="' + UI.esc(k.kelas_id) + '">Hapus</button></div></section>';
      }).join('');
      Gerak.flip(w, function () {
        w.innerHTML = '<div class="judul-baris"><h1>Kelas dan perpindahan</h1><button type="button" class="tbl tambah-kelas">Tambah kelas</button></div>' +
          '<p>Seret murid lewat ikon enam titik ke kelas lain, atau centang beberapa murid lalu pilih kelas tujuan. Perubahan langsung tersimpan di Google Sheets.</p>' +
          UI.isian({ n: 'cari', l: 'Cari nama atau NIS', t: 'search' }, cari) + '<div class="papan">' + lajur + '</div><div class="bilah-pindah" hidden>' + UI.isian({ n: 'tujuan', l: 'Pindahkan murid tercentang ke', t: data.kelas.map(function (k) { return k.nama_kelas; }) }) +
          '<button type="button" class="tbl pindahkan">Pindahkan</button></div>';
      });
      pasang();
    }

    function bilah() {
      var n = Object.keys(dipilih).length;
      var b = w.querySelector('.bilah-pindah');
      b.hidden = !n;
      b.querySelector('.pindahkan').textContent = 'Pindahkan ' + n + ' murid';
    }

    function pindah(ids, kelas) {
      var murid = aktif().filter(function (s) { return ids.indexOf(s.siswa_id) >= 0 && s.kelas_aktif !== kelas; });
      if (!murid.length) { UI.toast('Murid sudah berada di ' + kelas + '.'); return; }
      UI.dialog('Pindahkan ke ' + kelas, '<p>' + murid.map(function (s) { return UI.esc(s.nama_anak); }).join(', ') + ' akan pindah ke <strong>' + UI.esc(kelas) + '</strong>.</p>', function () {
        return API.panggil('pindahKelas', { siswa_ids: murid.map(function (s) { return s.siswa_id; }), kelas: kelas }, 'Memindahkan').then(function (n) {
          UI.toast(n + ' murid dipindahkan');
          return muat();
        });
      }, 'Pindahkan');
    }

    // Peristiwa penunjuk dipakai agar seret berfungsi di layar sentuh maupun mouse.
    function seret(tombol) {
      tombol.onpointerdown = function (e) {
        e.preventDefault();
        var id = tombol.dataset.seret;
        var ids = dipilih[id] ? Object.keys(dipilih) : [id];
        var hantu = document.createElement('div');
        hantu.className = 'hantu';
        hantu.textContent = ids.length > 1 ? ids.length + ' murid' : tombol.parentNode.textContent.trim();
        document.body.appendChild(hantu);
        tombol.parentNode.classList.add('terangkat');
        tombol.setPointerCapture(e.pointerId);
        var tuju = null;
        function gerak(ev) {
          hantu.style.left = ev.clientX + 'px';
          hantu.style.top = ev.clientY + 'px';
          var di = document.elementFromPoint(ev.clientX, ev.clientY);
          var l = di && di.closest('.lajur');
          if (tuju && tuju !== l) tuju.classList.remove('tuju');
          tuju = l;
          if (l) l.classList.add('tuju');
          if (ev.clientY < 90) window.scrollBy(0, -14);
          if (ev.clientY > window.innerHeight - 90) window.scrollBy(0, 14);
        }
        function lepas(ev) {
          tombol.onpointermove = tombol.onpointerup = tombol.onpointercancel = null;
          hantu.remove();
          tombol.parentNode.classList.remove('terangkat');
          if (!tuju) return;
          tuju.classList.remove('tuju');
          if (ev.type === 'pointerup') pindah(ids, tuju.dataset.kelas);
        }
        gerak(e);
        tombol.onpointermove = gerak;
        tombol.onpointerup = tombol.onpointercancel = lepas;
      };
    }

    function formKelas(k) {
      var guru = [['', 'Belum ditentukan']].concat(data.users.filter(function (u) { return u.role === 'GURU'; }).map(function (u) { return [u.user_id, u.nama_lengkap]; }));
      UI.dialog(k.kelas_id ? 'Ubah kelas' : 'Tambah kelas',
        UI.isian({ n: 'nama_kelas', l: 'Nama kelas, bebas (misalnya Mawar atau B2)', wajib: true, attr: 'maxlength="30"' }, k.nama_kelas) +
        UI.isian({ n: 'tingkat', l: 'Tingkat', t: TINGKAT }, k.tingkat || 'A') +
        UI.isian({ n: 'wali_kelas_id', l: 'Wali kelas', t: guru }, k.wali_kelas_id),
        function (d) {
          return API.panggil('saveKelas', Object.assign(d, { kelas_id: k.kelas_id || '' }), 'Menyimpan').then(function () { UI.toast('Kelas tersimpan'); return muat(); });
        });
      if (k.kelas_id) return;
      var form = UI.el('dialog').querySelector('form'), dipilihSendiri = false;
      form.tingkat.onchange = function () { dipilihSendiri = true; };
      form.nama_kelas.oninput = function () {
        if (!dipilihSendiri) form.tingkat.value = /(^|\s)B\s?\d*$/i.test(form.nama_kelas.value.trim()) ? 'B' : 'A';
      };
    }

    function saring() {
      var q = cari.trim().toLowerCase();
      w.querySelectorAll('.murid-kartu').forEach(function (li) { li.hidden = li.dataset.cari.indexOf(q) < 0; });
    }

    function pasang() {
      var kolomCari = w.querySelector('[name="cari"]');
      kolomCari.oninput = function () { cari = kolomCari.value; saring(); };
      saring();
      var temukan = function (id) { return data.kelas.filter(function (k) { return k.kelas_id === id; })[0]; };
      w.querySelector('.tambah-kelas').onclick = function () { formKelas({}); };
      w.querySelectorAll('[data-ubah]').forEach(function (b) { b.onclick = function () { formKelas(temukan(b.dataset.ubah)); }; });
      w.querySelectorAll('[data-buang]').forEach(function (b) {
        b.onclick = function () {
          var k = temukan(b.dataset.buang);
          UI.dialog('Hapus kelas ' + k.nama_kelas, '<p>Hanya kelas tanpa murid aktif yang bisa dihapus. Riwayat tahun-tahun sebelumnya tetap tersimpan.</p>', function () {
            return API.panggil('hapusKelas', { kelas_id: k.kelas_id }, 'Menghapus').then(function () { UI.toast('Kelas dihapus'); return muat(); });
          }, 'Hapus kelas');
        };
      });
      w.querySelectorAll('[data-pilih]').forEach(function (c) {
        c.onchange = function () { if (c.checked) dipilih[c.dataset.pilih] = true; else delete dipilih[c.dataset.pilih]; bilah(); };
      });
      w.querySelectorAll('[data-seret]').forEach(seret);
      w.querySelector('.pindahkan').onclick = function () { pindah(Object.keys(dipilih), w.querySelector('[name="tujuan"]').value); };
      bilah();
    }

    muat();
  };

  var LABEL = { NAIK: 'Lanjut ke tingkat B', TINGGAL: 'Tinggal kelas', LULUS: 'Lulus, lanjut ke SD' };

  Halaman.naik = function (w, ctx) {
    var admin = ctx.peran === 'ADMIN';

    function muat() {
      API.panggil('getKenaikan', {}, 'Membuka daftar kenaikan').then(gambar).catch(function (e) { gagal(w, e, muat); });
    }

    function tujuan(d, tingkat, keputusan) {
      var t = keputusan === 'NAIK' ? 'B' : tingkat;
      return d.kelas.filter(function (k) { return k.tingkat === t; }).map(function (k) { return k.nama_kelas; });
    }

    function gambar(d) {
      var adaB = d.kelas.some(function (k) { return k.tingkat === 'B'; });
      w.innerHTML = '<h1>Kenaikan kelas ' + UI.esc(d.nama_ta) + '</h1>' +
        '<p>Konfirmasi tiap anak: lanjut atau tinggal kelas. Belum ada yang berubah sampai Admin menjalankan proses kenaikan. Saat itu data murid yang lulus dihapus permanen.</p>' +
        '<section class="kartu"><h2>' + d.siap + ' dari ' + d.total + ' murid sudah dikonfirmasi</h2><progress max="' + (d.total || 1) + '" value="' + d.siap + '"></progress>' +
        (admin ? '<p><button type="button" class="tbl merah proses"' + (d.total && d.siap === d.total ? '' : ' disabled') + '>Proses kenaikan kelas</button></p>' +
          (d.siap === d.total ? '' : '<p class="catatan">Tombol aktif setelah semua murid dikonfirmasi.</p>') : '') + '</section>' +
        (adaB ? '' : UI.kosong('Belum ada kelas tingkat B. Admin perlu menambahkannya di menu Kelas.')) +
        (d.baris.length ? '<form class="kartu f-putus"><div class="judul-baris"><h2>Keputusan per anak</h2><button type="button" class="tbl polos kecil lanjut-semua">Centang semua: lanjut</button></div><ul class="daftar">' +
          d.baris.map(function (b) {
            var pilihan = b.tingkat === 'A' ? ['NAIK', 'TINGGAL'] : ['LULUS', 'TINGGAL'];
            return '<li class="putusan" data-id="' + UI.esc(b.siswa_id) + '" data-tingkat="' + b.tingkat + '" data-kelas="' + UI.esc(b.kelas) + '" data-tujuan="' + UI.esc(b.kelas_tujuan) + '"><div><strong>' + UI.esc(b.nama_anak) + '</strong><small>' +
              UI.esc(b.kelas + (b.keputusan ? ' · dikonfirmasi ' + b.oleh : ' · belum dikonfirmasi')) + '</small></div><span class="segmen putus">' + pilihan.map(function (p) {
                return '<label><input type="radio" name="' + UI.esc(b.siswa_id) + '" value="' + p + '"' + (b.keputusan === p ? ' checked' : '') + '><span>' + LABEL[p] + '</span></label>';
              }).join('') + '</span><select aria-label="Kelas tujuan ' + UI.esc(b.nama_anak) + '"></select></li>';
          }).join('') + '</ul><button class="tbl besar">Simpan keputusan</button></form>' : UI.kosong('Belum ada murid aktif di kelas Anda.'));

      w.querySelectorAll('.putusan').forEach(function (li) {
        var pilih = li.querySelector('select');
        function isi() {
          var k = (li.querySelector('input:checked') || {}).value;
          var daftar = k && k !== 'LULUS' ? tujuan(d, li.dataset.tingkat, k) : [];
          var awal = daftar.indexOf(li.dataset.tujuan) >= 0 ? li.dataset.tujuan : daftar.indexOf(li.dataset.kelas) >= 0 ? li.dataset.kelas : daftar[0];
          pilih.hidden = daftar.length < 2;
          pilih.innerHTML = UI.opsi(daftar, awal);
        }
        li.querySelectorAll('input').forEach(function (r) { r.onchange = isi; });
        isi();
      });
      var semua = w.querySelector('.lanjut-semua');
      if (semua) {
        semua.onclick = function () {
          w.querySelectorAll('.putusan').forEach(function (li) {
            var r = li.querySelector('input[value="NAIK"], input[value="LULUS"]');
            if (!li.querySelector('input:checked')) { r.checked = true; r.onchange(); }
          });
        };
      }
      Portal.kirim(w.querySelector('.f-putus'), 'saveKeputusan', function () {
        var baris = Array.from(w.querySelectorAll('.putusan')).map(function (li) {
          var r = li.querySelector('input:checked');
          return r && { siswa_id: li.dataset.id, keputusan: r.value, kelas_tujuan: li.querySelector('select').value };
        }).filter(Boolean);
        if (!baris.length) throw Object.assign(new Error('Belum ada keputusan yang dipilih.'), { lokal: true });
        return { ta_id: d.ta_id, baris: baris };
      }, muat);

      var proses = w.querySelector('.proses');
      if (proses) {
        proses.onclick = function () {
          var lulus = d.baris.filter(function (b) { return b.keputusan === 'LULUS'; }).map(function (b) { return b.nama_anak; });
          UI.dialog('Proses kenaikan kelas', '<p>Tahun ajaran ' + UI.esc(d.nama_ta) + ' ditutup dan tahun berikutnya diaktifkan. Tindakan ini tidak punya tombol batal.</p>' +
            (lulus.length ? '<p class="peringatan"><strong>' + lulus.length + ' murid lulus akan dihapus permanen</strong> beserta rapor, kehadiran, asesmen, dan fotonya: ' + UI.esc(lulus.join(', ')) + '.</p>' : '') +
            '<p>Sebelum lanjut, cetak rapor yang masih diperlukan dan buat salinan spreadsheet.</p>' +
            '<p>Ketik <strong>NAIK KELAS</strong> untuk melanjutkan.</p>' + UI.isian({ n: 'konfirmasi', l: 'Konfirmasi', wajib: true }), function (f) {
            return API.panggil('naikKelas', { konfirmasi: f.konfirmasi, ta_asal: d.ta_id }, 'Memproses kenaikan kelas').then(function (h) {
              UI.toast(h.naik + ' naik, ' + h.tinggal + ' tinggal kelas, ' + h.lulus + ' lulus dan datanya dihapus. Tahun ajaran ' + h.tahun_baru + ' aktif.');
              return Aplikasi.muatSekolah().then(function () { Admin.mulai(); });
            });
          }, 'Proses');
        };
      }
    }

    muat();
  };
})();
