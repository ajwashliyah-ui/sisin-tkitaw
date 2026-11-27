var Aplikasi = (function () {
  var sekolah = { nama_sekolah: 'TK IT AL-WASHLIYAH', alamat_sekolah: '', kontak_sekolah: '', npsn: '', nama_ta: '' };
  var user = null;

  function formMasuk() {
    var akunDemo = API.demo ? '<fieldset class="demo"><legend>Mode demo, pilih akun contoh</legend>' +
      [['admin', 'Admin#123', 'Admin'], ['guru.a', 'Guru#123', 'Guru Kelas A'], ['guru.b', 'Guru#123', 'Guru Kelas B'], ['ortu.hasan', 'Ortu#123', 'Orang Tua Hasan'], ['ortu.zahra', 'Ortu#123', 'Orang Tua Zahra']]
        .map(function (a) { return '<button type="button" class="tbl polos kecil" data-u="' + a[0] + '" data-p="' + a[1] + '">' + a[2] + '</button>'; }).join('') + '</fieldset>' : '';
    UI.dialog('Masuk', akunDemo +
      UI.isian({ n: 'username', l: 'Username', wajib: true, attr: 'autocomplete="username" autocapitalize="none"' }) +
      UI.isian({ n: 'password', l: 'Password', t: 'password', wajib: true, attr: 'autocomplete="current-password"' }) +
      (API.demo ? '' : '<button type="button" class="teks-tbl punya-kode">Punya kode aktivasi admin?</button>'),
      function (d) {
        return API.panggil('login', d, 'Memeriksa akun').then(function (h) {
          API.toko.simpan('tk_token', h.token);
          buka(h.user);
        });
      }, 'Masuk');
    Gerak.pengintip(UI.el('dialog'));
    var kode = UI.el('dialog').querySelector('.punya-kode');
    if (kode) kode.onclick = function () { UI.el('dialog').close(); formAktivasi(); };
    UI.el('dialog').querySelectorAll('[data-u]').forEach(function (b) {
      b.onclick = function () {
        var f = b.closest('form');
        f.username.value = b.dataset.u;
        f.password.value = b.dataset.p;
        f.requestSubmit();
      };
    });
  }

  function formAktivasi() {
    UI.dialog('Buat akun admin', '<p class="langkah-masuk">Buka Google Sheets sekolah, tab <strong>PengaturanSekolah</strong>, lalu salin nilai <strong>kode_aktivasi</strong>. Kode hanya berlaku sekali.</p>' +
      UI.isian({ n: 'kode', l: 'Kode aktivasi', wajib: true, attr: 'autocomplete="off" autocapitalize="characters"' }) +
      UI.isian({ n: 'nama_lengkap', l: 'Nama lengkap Anda', wajib: true }) +
      UI.isian({ n: 'username', l: 'Username baru', wajib: true, attr: 'autocomplete="username" autocapitalize="none"' }) +
      UI.isian({ n: 'password', l: 'Password (minimal 8 karakter)', t: 'password', wajib: true, attr: 'minlength="8" autocomplete="new-password"' }),
      function (d) {
        return API.panggil('aktivasiAdmin', d, 'Membuat akun').then(function (h) {
          API.toko.simpan('tk_token', h.token);
          sekolah.perlu_admin = false;
          buka(h.user);
        });
      }, 'Buat akun');
  }

  function buka(u) {
    user = u;
    Landing.lepas();
    window.scrollTo(0, 0);
    if (u.role === 'ADMIN') Admin.mulai(); else Portal.mulai(u.role);
  }

  function beranda() {
    user = null;
    document.body.classList.remove('di-dalam');
    Landing.lepas();
    Landing.render(sekolah);
    document.querySelectorAll('[data-masuk]').forEach(function (b) { b.onclick = sekolah.perlu_admin ? formAktivasi : formMasuk; });
    if (sekolah.perlu_admin) formAktivasi();
  }

  /** Kerangka halaman setelah masuk: menu samping di layar lebar, bilah bawah di HP. */
  function kerangka(menu, aktif, saatPilih) {
    document.body.classList.add('di-dalam');
    document.getElementById('app').innerHTML =
      '<header class="atas"><span class="merek"><img src="assets/lambang.png" alt="" width="44" height="41"><span>' + UI.esc(sekolah.nama_sekolah) +
      '<small>' + (sekolah.nama_ta ? 'Tahun ajaran ' + UI.esc(sekolah.nama_ta) : '') + '</small></span></span>' +
      '<div class="akun"><span>' + UI.esc(user.nama_lengkap) + '</span>' + (user.role === 'GURU' ? '<button class="tbl polos kecil" id="b-ttd">Tanda tangan</button>' : '') + '<button class="tbl polos kecil" id="b-sandi">Password</button><button class="tbl polos kecil" id="b-keluar">Keluar</button></div></header>' +
      '<div class="badan"><nav class="menu" aria-label="Menu utama">' + menu.map(function (m) {
        return '<button data-hal="' + m[0] + '"' + (m[0] === aktif ? ' aria-current="page"' : '') + '>' +
          Ikon.buat(m[0]) + '<span>' + m[1] + '</span></button>';
      }).join('') + '</nav><main id="isi" tabindex="-1"></main></div>';
    // Tinggi bilah atas berubah mengikuti zoom dan panjang nama, jadi menu samping mengukurnya.
    var atas = document.querySelector('.atas');
    new ResizeObserver(function () { document.documentElement.style.setProperty('--tinggi-atas', atas.offsetHeight + 'px'); }).observe(atas);
    document.querySelectorAll('[data-hal]').forEach(function (b) {
      b.onclick = function () {
        document.querySelectorAll('[data-hal]').forEach(function (x) { x.removeAttribute('aria-current'); });
        b.setAttribute('aria-current', 'page');
        saatPilih(b.dataset.hal);
        window.scrollTo(0, 0);
        b.scrollIntoView({ block: 'nearest', inline: 'center' });
      };
    });
    UI.el('b-keluar').onclick = function () {
      API.panggil('logout', {}, 'Keluar').catch(function () {}).then(function () { API.toko.hapus('tk_token'); beranda(); });
    };
    if (user.role === 'GURU') UI.el('b-ttd').onclick = Ttd.dialogSaya;
    UI.el('b-sandi').onclick = function () {
      UI.dialog('Ganti password', UI.isian({ n: 'lama', l: 'Password lama', t: 'password', wajib: true }) +
        UI.isian({ n: 'baru', l: 'Password baru (minimal 8 karakter)', t: 'password', wajib: true, attr: 'minlength="8"' }) +
        (user.role === 'ADMIN' ? '' : '<p class="catatan">Admin sekolah bisa melihat password ini. Jangan pakai password email atau bank Anda.</p>'), function (d) {
        return API.panggil('changePassword', d, 'Menyimpan').then(function (h) { API.toko.simpan('tk_token', h.token); UI.toast('Password diganti'); });
      });
    };
  }

  function muatSekolah() {
    return API.panggil('publicInfo').then(function (s) {
      sekolah = s;
      if (s.versi !== VERSI_WEB) UI.toast('Versi website ' + VERSI_WEB + ' dan server ' + s.versi + ' berbeda. Perbarui kode Apps Script.', 'gagal');
    }).catch(function () {});
  }

  window.addEventListener('sesi-habis', beranda);
  document.addEventListener('DOMContentLoaded', function () {
    muatSekolah().then(function () {
      if (!API.toko.ambil('tk_token')) return beranda();
      return API.panggil('me').then(buka).catch(beranda);
    });
  });

  return { kerangka: kerangka, muatSekolah: muatSekolah, sekolah: function () { return sekolah; }, user: function () { return user; } };
})();
