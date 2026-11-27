/** Daftar password untuk Admin. Isinya hanya hidup selama halaman Akun terbuka. */
var Sandi = (function () {
  var PERAN = { ADMIN: 'Admin', GURU: 'Guru', ORTU: 'Orang tua' };

  function kartu(halaman) {
    var k = document.createElement('section');
    k.className = 'kartu daftar-sandi';
    halaman.insertBefore(k, halaman.children[1] || null);
    tutup(k);
  }

  function tutup(k) {
    k.innerHTML = '<h2>Password akun</h2><p>Lihat password semua akun, termasuk milik Anda. Password Anda diminta dulu.</p><button type="button" class="tbl buka-sandi">Lihat password</button>';
    k.querySelector('.buka-sandi').onclick = function () {
      UI.dialog('Lihat password', UI.isian({ n: 'password', l: 'Password akun Anda', t: 'password', wajib: true, attr: 'autocomplete="current-password"' }), function (d) {
        return API.panggil('lihatSandi', d, 'Memeriksa').then(function (h) { buka(k, h); });
      }, 'Tampilkan');
    };
  }

  function buka(k, akun) {
    var saya = Aplikasi.user().user_id;
    var kosong = akun.some(function (a) { return !a.password; });
    var urutan = { ADMIN: 0, GURU: 1, ORTU: 2 };
    akun.sort(function (a, b) { return urutan[a.role] - urutan[b.role] || a.nama_lengkap.localeCompare(b.nama_lengkap); });
    k.innerHTML = '<h2>Password akun</h2>' +
      (kosong ? '<p>Yang tertulis "Belum tersimpan" dibuat sebelum fitur ini ada. Password muncul setelah pemiliknya masuk sekali, atau setelah Anda menggantinya.</p>' : '') +
      '<button type="button" class="tbl polos tutup-sandi">Sembunyikan</button><div class="geser"><table class="tumpuk"><thead><tr><th>Nama</th><th>Peran</th><th>Username</th><th>Password</th></tr></thead><tbody>' +
      akun.map(function (a) {
        return '<tr><td data-label="Nama">' + UI.esc(a.nama_lengkap + (a.user_id === saya ? ' (Anda)' : '')) + '</td><td data-label="Peran">' + PERAN[a.role] + '</td><td data-label="Username">' + UI.esc(a.username) +
          '</td><td data-label="Password">' + (a.password ? '<code>' + UI.esc(a.password) + '</code>' : 'Belum tersimpan') + '</td></tr>';
      }).join('') + '</tbody></table></div>';
    k.querySelector('.tutup-sandi').onclick = function () { tutup(k); };
  }

  return { kartu: kartu };
})();
