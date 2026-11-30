var Admin = (function () {
  var data, ctx, hal = 'rekap', tanggal, kredensial = null;
  var YA_TIDAK = [['YA', 'Aktif'], ['TIDAK', 'Nonaktif']];

  function mulai() {
    hal = 'rekap';
    kredensial = null;
    tanggal = Aplikasi.sekolah().hari_ini;
    API.panggil('listSiswa').then(function (h) {
      ctx = Portal.konteks('ADMIN', h);
      Aplikasi.kerangka([['rekap', 'Rekap'], ['akun', 'Akun'], ['siswa', 'Siswa'], ['kelas', 'Kelas'], ['naik', 'Naik Kelas'], ['hadir', 'Hadir'], ['rapor', 'Rapor'], ['capaian', 'Capaian'], ['ekskul', 'Ekskul'], ['master', 'Master'], ['atur', 'Sekolah']], hal, function (n) { hal = n; gambar(); });
      muat();
    }).catch(function () {});
  }

  function muat() {
    return API.panggil('adminData').then(function (d) { data = d; gambar(); }).catch(function () {});
  }

  function simpan(aksi, isi) {
    // Server mengirim daftar login bila akun orang tua dibuat otomatis.
    var catat = function (h) { if (aksi === 'saveSiswa' && Array.isArray(h)) kredensial = h; return h; };
    return API.panggil(aksi, isi, 'Menyimpan').then(catat).then(function () {
      UI.toast('Tersimpan');
      return Aplikasi.muatSekolah().then(function () {
        return API.panggil('listSiswa').then(function (h) { ctx = Portal.konteks('ADMIN', h); muat(); });
      });
    });
  }

  function pengguna(role) {
    return data.users.filter(function (u) { return u.role === role; }).map(function (u) { return [u.user_id, u.nama_lengkap]; });
  }

  function formEntri(judul, aksi, bidang, nilai, kunci) {
    UI.dialog(judul, bidang.map(function (f) { return UI.isian(f, nilai[f.n]); }).join(''), function (d) {
      if (kunci) d[kunci] = nilai[kunci] || '';
      return simpan(aksi, d);
    });
  }

  var ENTRI = {
    user: ['Akun', 'saveUser', 'user_id', function (baru) {
      return [{ n: 'nama_lengkap', l: 'Nama lengkap', wajib: true }, { n: 'username', l: 'Username', wajib: true, attr: 'autocapitalize="none"' },
        { n: 'password', l: baru ? 'Password (minimal 8 karakter)' : 'Password baru (kosongkan bila tetap)', t: 'password', wajib: baru, attr: 'autocomplete="new-password"' },
        { n: 'role', l: 'Peran', t: [['ORTU', 'Orang Tua'], ['GURU', 'Guru'], ['ADMIN', 'Admin']] }, { n: 'no_hp', l: 'Nomor HP' }, { n: 'status_aktif', l: 'Status', t: YA_TIDAK }];
    }],
    siswa: ['Siswa', 'saveSiswa', 'siswa_id', function (baru) {
      var kelas = data.kelas.map(function (k) { return k.nama_kelas; });
      var f = [{ n: 'nama_anak', l: 'Nama anak', wajib: true }, { n: 'nis', l: 'NIS', wajib: true }, { n: 'jenis_kelamin', l: 'Jenis kelamin', t: [['L', 'Laki-laki'], ['P', 'Perempuan']] },
        { n: 'tanggal_lahir', l: 'Tanggal lahir', t: 'date', wajib: true }, { n: 'kelas_aktif', l: 'Kelas', t: kelas },
        { n: 'ortu_user_id', l: 'Akun orang tua yang sudah ada', t: [['', baru ? 'Belum ada, isi akun baru di bawah' : 'Belum dihubungkan']].concat(pengguna('ORTU')) }];
      return baru ? f.concat([{ n: 'ortu_otomatis', l: 'Akun orang tua baru', t: [['', 'Isi sendiri di bawah, atau tidak dibuat'], ['YA', 'Buat otomatis (username dan password dibuatkan)']] }, { n: 'ortu_nama', l: 'Akun orang tua baru: nama' }, { n: 'ortu_username', l: 'Username orang tua (kosongkan bila tidak dibuat)', attr: 'autocapitalize="none" autocomplete="off"' },
        { n: 'ortu_password', l: 'Password orang tua (minimal 8 karakter)', attr: 'autocomplete="off"' }, { n: 'ortu_hp', l: 'Nomor HP orang tua' }]) : f;
    }],
    tahun: ['Tahun ajaran', 'saveTA', 'ta_id', function () {
      return [{ n: 'nama_ta', l: 'Nama, contoh 2027/2028', wajib: true }, { n: 'tanggal_mulai', l: 'Tanggal mulai', t: 'date', wajib: true }, { n: 'tanggal_selesai', l: 'Tanggal selesai', t: 'date', wajib: true }];
    }],
    bank: ['Bank materi', 'saveBank', 'kode_item', function () {
      return [{ n: 'label_kelompok', l: 'Nama kelompok', wajib: true }, { n: 'bidang', l: 'Bidang', t: Object.keys(Kamus.BIDANG) },
        { n: 'kategori', l: 'Kategori', t: Object.keys(Kamus.BIDANG).reduce(function (a, k) { return a.concat(Kamus.BIDANG[k]); }, []) },
        { n: 'level_track', l: 'Level', wajib: true }, { n: 'isi_item', l: 'Isi, pisahkan dengan |', t: 'textarea', wajib: true },
        { n: 'pertanyaan_cek', l: 'Pertanyaan cek' }, { n: 'aktif', l: 'Status', t: [['TRUE', 'Aktif'], ['FALSE', 'Nonaktif']] }];
    }],
    tips: ['Tips', 'saveTips', 'tips_id', function () {
      return [{ n: 'judul_tips', l: 'Judul', wajib: true }, { n: 'isi_tips_ayah_bunda', l: 'Isi tips', t: 'textarea', wajib: true }, { n: 'aktif', l: 'Status', t: YA_TIDAK }];
    }]
  };

  function tabel(jenis, kepala, baris, tambah) {
    var id = ENTRI[jenis][2];
    return '<section class="kartu"><div class="judul-baris"><h2>' + ENTRI[jenis][0] + '</h2>' + (tambah ? '<button class="tbl kecil" data-tambah="' + jenis + '">Tambah</button>' : '') + '</div>' +
      (baris.length ? '<div class="geser"><table class="tumpuk"><thead><tr>' + kepala.map(function (k) { return '<th>' + k + '</th>'; }).join('') + '<th></th></tr></thead><tbody>' +
        baris.map(function (b) {
          return '<tr>' + b.sel.map(function (s, i) { return '<td data-label="' + kepala[i] + '">' + UI.esc(s) + '</td>'; }).join('') + '<td class="sel-aksi"><button class="tbl polos kecil" data-ubah="' + jenis + '" data-id="' + UI.esc(b.data[id]) + '">Ubah</button>' +
            (jenis === 'siswa' || (jenis === 'user' && b.data.role !== 'ADMIN') ? ' <button class="tbl bahaya-polos kecil" data-hapus="' + jenis + '" data-id="' + UI.esc(b.data[id]) + '">Hapus</button>' : '') + '</td></tr>';
        }).join('') + '</tbody></table></div>' : UI.kosong('Belum ada data. Gunakan tombol Tambah.')) + '</section>';
  }

  function nama(id) {
    return (data.users.filter(function (u) { return u.user_id === id; })[0] || {}).nama_lengkap || '-';
  }

  var HAL = {
    rekap: function () {
      return '<h1>Kelengkapan laporan</h1><div class="pilih">' + UI.isian({ n: 'tanggal', l: 'Tanggal', t: 'date' }, tanggal) + '</div><div class="isi-rekap"></div>';
    },
    akun: function () {
      return '<h1>Akun pengguna</h1>' + tabel('user', ['Nama', 'Username', 'Peran', 'Status'], data.users.map(function (u) {
        return { data: u, sel: [u.nama_lengkap, u.username, u.role, u.status_aktif === 'YA' ? 'Aktif' : 'Nonaktif'] };
      }), true);
    },
    siswa: function () {
      return '<h1>Data siswa</h1>' + tabel('siswa', ['Nama', 'Kelas', 'Orang tua', 'Status'], data.siswa.map(function (s) {
        return { data: s, sel: [s.nama_anak, s.kelas_aktif, nama(s.ortu_user_id), s.status_siswa] };
      }), true);
    },
    master: function () {
      return '<h1>Master materi dan tips</h1>' + tabel('bank', ['Kelompok', 'Kategori', 'Level', 'Aktif'], data.bank.map(function (b) {
        return { data: b, sel: [b.label_kelompok, b.kategori, b.level_track, b.aktif] };
      }), true) + tabel('tips', ['Kode pemicu', 'Judul', 'Aktif'], data.tips.map(function (t) {
        return { data: t, sel: [t.kondisi_pemicu, t.judul_tips, t.aktif] };
      }), false);
    },
    atur: function () {
      var p = data.pengaturan;
      return '<h1>Pengaturan sekolah</h1><form id="f-atur" class="kartu formulir"><div class="kisi">' +
        [{ n: 'nama_sekolah', l: 'Nama lembaga', wajib: true }, { n: 'npsn', l: 'NPSN' }, { n: 'alamat_sekolah', l: 'Alamat' }, { n: 'kota', l: 'Kota' }, { n: 'kepala_sekolah', l: 'Kepala sekolah' }, { n: 'kontak_sekolah', l: 'Kontak' },
          { n: 'folder_drive_id', l: 'ID folder foto 7 KAIH' }, { n: 'folder_karya_id', l: 'ID folder hasil karya' }].map(function (f) { return UI.isian(f, p[f.n]); }).join('') +
        '</div><button class="tbl">Simpan</button></form>' +
        tabel('tahun', ['Tahun ajaran', 'Mulai', 'Selesai', 'Status'], data.tahun.map(function (t) {
          return { data: t, sel: [t.nama_ta, t.tanggal_mulai, t.tanggal_selesai, t.ta_id === p.tahun_ajaran_aktif ? 'Berjalan' : '-'] };
        }), true) + '<p class="catatan">Wali kelas diatur di menu Kelas, dan kenaikan kelas di menu Naik Kelas.</p>';
    }
  };

  function rekap(wadah) {
    API.panggil('rekap', { tanggal: tanggal }, 'Menghitung rekap').then(function (h) {
      var n = h.baris.length;
      if (!n) { wadah.innerHTML = UI.kosong('Belum ada siswa aktif. Tambahkan lewat menu Siswa.'); return; }
      var kolom = [['hadir', 'Daftar hadir'], ['materi', 'Materi harian'], ['kaih', '7 KAIH (orang tua)'], ['antro', 'Antropometri bulan ini']];
      wadah.innerHTML = '<dl class="status">' + kolom.map(function (k) {
        var isi = h.baris.filter(function (b) { return b[k[0]]; }).length;
        return '<div><dt>' + k[1] + '</dt><dd>' + isi + ' dari ' + n + '</dd><progress max="' + n + '" value="' + isi + '"></progress></div>';
      }).join('') + '</dl><section class="kartu"><div class="geser"><table><thead><tr><th>Anak</th><th>Kelas</th>' + kolom.map(function (k) { return '<th>' + k[1] + '</th>'; }).join('') + '</tr></thead><tbody>' +
        h.baris.map(function (b) {
          return '<tr><td>' + UI.esc(b.nama_anak) + '</td><td>' + UI.esc(b.kelas) + '</td>' + kolom.map(function (k) { return '<td class="' + (b[k[0]] ? 'sudah' : 'belum') + '">' + (b[k[0]] ? 'Sudah' : 'Belum') + '</td>'; }).join('') + '</tr>';
        }).join('') + '</tbody></table></div></section>';
    }).catch(function () {});
  }

  function gambar() {
    if (['hadir', 'rapor', 'capaian', 'ekskul', 'kelas', 'naik'].indexOf(hal) >= 0) {
      // Daftar siswa diperbarui dulu karena bisa berubah di halaman Kelas.
      return API.panggil('listSiswa').then(function (h) { ctx = Portal.konteks('ADMIN', h); Portal.tampil(hal, ctx); }).catch(function () {});
    }
    if (!data) return;
    var isi = UI.el('isi');
    isi.innerHTML = '<div class="halaman">' + HAL[hal]() + '</div>';
    if (hal === 'akun') Sandi.kartu(isi.firstChild);
    if (hal === 'siswa') {
      pasangAkunMassal(isi.firstChild);
      Dapodik.kartu(isi.firstChild, data, function (akun) {
        if (akun) kredensial = akun;
        return muat();
      });
    }
    isi.querySelectorAll('[data-tambah], [data-ubah]').forEach(function (b) {
      b.onclick = function () {
        var jenis = b.dataset.tambah || b.dataset.ubah, e = ENTRI[jenis];
        var daftar = { user: data.users, siswa: data.siswa, tahun: data.tahun, bank: data.bank, tips: data.tips }[jenis];
        var nilai = daftar.filter(function (x) { return x[e[2]] === b.dataset.id; })[0] || {};
        formEntri((b.dataset.ubah ? 'Ubah ' : 'Tambah ') + e[0].toLowerCase(), e[1], e[3](!b.dataset.ubah), nilai, e[2]);
      };
    });
    if (hal === 'rekap') {
      var wadah = isi.querySelector('.isi-rekap');
      isi.querySelector('[name="tanggal"]').onchange = function (e) { if (e.target.value) { tanggal = e.target.value; rekap(wadah); } };
      rekap(wadah);
    }
    if (hal === 'atur') {
      Ttd.kartuAdmin(isi.firstChild, UI.el('f-atur').nextSibling);
      UI.el('f-atur').onsubmit = function (e) { e.preventDefault(); simpan('saveSettings', UI.dataForm(e.target)).catch(function () {}); };
    }
    isi.querySelectorAll('[data-hapus]').forEach(function (b) { b.onclick = function () { hapus(b.dataset.hapus, b.dataset.id); }; });
  }

  function akunOrtu(s) {
    return data.users.filter(function (u) { return u.user_id === s.ortu_user_id; })[0];
  }

  function pasangAkunMassal(halaman) {
    var murid = data.siswa.filter(function (s) { return s.status_siswa === 'Aktif'; })
      .sort(function (a, b) { return a.kelas_aktif.localeCompare(b.kelas_aktif) || a.nama_anak.localeCompare(b.nama_anak); });
    var belum = murid.filter(function (s) { return !akunOrtu(s); }).length;
    var kartu = document.createElement('section');
    kartu.className = 'kartu';
    kartu.innerHTML = '<h2>Akun orang tua sekaligus</h2><p>' +
      (!murid.length ? 'Tambahkan murid dulu, lalu akunnya bisa dibuat bersamaan.' : belum ? belum + ' dari ' + murid.length + ' murid belum punya akun orang tua.' : 'Semua murid sudah punya akun orang tua. Passwordnya bisa diganti bersamaan.') +
      '</p><button type="button" class="tbl buka-massal"' + (murid.length ? '' : ' disabled') + '>Buat atau ganti password</button>';
    halaman.insertBefore(kartu, halaman.children[1] || null);
    kartu.querySelector('.buka-massal').onclick = function () { formAkunMassal(murid); };
    if (kredensial) tampilKredensial(halaman, kartu);
  }

  function formAkunMassal(murid) {
    UI.dialog('Akun orang tua sekaligus',
      '<div class="pintas"><button type="button" class="tbl polos kecil" data-centang="belum">Yang belum punya</button>' +
      '<button type="button" class="tbl polos kecil" data-centang="semua">Semua</button><button type="button" class="tbl polos kecil" data-centang="kosong">Kosongkan</button></div>' +
      '<ul class="pilih-murid">' + murid.map(function (s) {
        var u = akunOrtu(s);
        return '<li><label><input type="checkbox" value="' + UI.esc(s.siswa_id) + '"' + (u ? '' : ' checked data-belum') + '><span><strong>' + UI.esc(s.nama_anak) + '</strong><small>' +
          UI.esc(s.kelas_aktif + (u ? ' · akun ' + u.username + ', password akan diganti' : ' · belum punya akun')) + '</small></span></label></li>';
      }).join('') + '</ul>' +
      UI.isian({ n: 'password', l: 'Password yang sama untuk semua (kosongkan agar tiap keluarga berbeda)', attr: 'minlength="8" autocomplete="off"' }) +
      '<p class="catatan">Password berbeda lebih aman: orang tua tidak bisa membuka akun keluarga lain.</p>',
      function (d, form) {
        var ids = Array.from(form.querySelectorAll('.pilih-murid input:checked')).map(function (c) { return c.value; });
        if (!ids.length) { UI.toast('Centang minimal satu murid.', 'gagal'); return Promise.reject(); }
        return API.panggil('saveAkunOrtuMassal', { siswa_ids: ids, password: d.password || '' }, 'Membuat akun orang tua').then(function (h) {
          kredensial = h;
          UI.toast(h.length + ' akun siap dibagikan');
          return muat();
        });
      }, 'Proses yang dicentang');
    var dialog = UI.el('dialog');
    dialog.querySelectorAll('[data-centang]').forEach(function (b) {
      b.onclick = function () {
        dialog.querySelectorAll('.pilih-murid input').forEach(function (c) {
          c.checked = b.dataset.centang === 'semua' || (b.dataset.centang === 'belum' && c.hasAttribute('data-belum'));
        });
      };
    });
  }

  function tampilKredensial(halaman, sesudah) {
    var kolom = ['Nama anak', 'Kelas', 'Username', 'Password', 'Keterangan'];
    var baris = kredensial.map(function (k) { return [k.anak, k.kelas, k.username, k.password, k.keterangan]; });
    var kartu = document.createElement('section');
    kartu.className = 'kartu hasil-akun';
    kartu.innerHTML = '<h2>Daftar login untuk dibagikan</h2><p>Unduh atau cetak untuk dibagikan. Password juga bisa dilihat lagi di menu Akun.</p>' +
      '<div class="baris-aksi"><button type="button" class="tbl unduh-akun">Unduh CSV</button><button type="button" class="tbl polos cetak-akun">Cetak potongan per keluarga</button>' +
      '<button type="button" class="teks-tbl tutup-akun">Tutup daftar</button></div><div class="geser"><table class="tumpuk"><thead><tr>' +
      kolom.map(function (k) { return '<th>' + k + '</th>'; }).join('') + '</tr></thead><tbody>' + baris.map(function (b) {
        return '<tr>' + b.map(function (s, i) { return '<td data-label="' + kolom[i] + '">' + UI.esc(s) + '</td>'; }).join('') + '</tr>';
      }).join('') + '</tbody></table></div>';
    halaman.insertBefore(kartu, sesudah.nextSibling);
    kartu.querySelector('.unduh-akun').onclick = function () { UI.unduhCsv('Akun_Orang_Tua', [kolom].concat(baris)); };
    kartu.querySelector('.cetak-akun').onclick = function () {
      var sekolah = Aplikasi.sekolah().nama_sekolah;
      UI.cetak('<div class="slip-lembar">' + kredensial.map(function (k) {
        return '<div class="slip"><b>' + UI.esc(sekolah) + '</b><p>Akun orang tua dari ' + UI.esc(k.anak) + ' (' + UI.esc(k.kelas) + ')</p>' +
          '<p>Alamat: ' + UI.esc(location.origin + location.pathname) + '</p><p>Username: <b>' + UI.esc(k.username) + '</b><br>Password: <b>' + UI.esc(k.password) + '</b></p>' +
          '<small>Segera ganti password setelah masuk pertama kali.</small></div>';
      }).join('') + '</div>');
    };
    kartu.querySelector('.tutup-akun').onclick = function () { kredensial = null; gambar(); };
  }

  function hapus(jenis, id) {
    if (jenis === 'user') {
      var u = data.users.filter(function (x) { return x.user_id === id; })[0];
      UI.dialog('Hapus akun ' + u.nama_lengkap, '<p>Akun ini tidak bisa masuk lagi. Hubungannya sebagai orang tua atau wali kelas dilepas; catatan yang pernah ditulis tetap ada.</p>' +
        UI.isian({ n: 'konfirmasi', l: 'Ketik username "' + u.username + '" untuk mengonfirmasi', wajib: true, attr: 'autocomplete="off" autocapitalize="none"' }), function (d) {
        return simpan('hapusUser', { user_id: id, konfirmasi: d.konfirmasi });
      }, 'Hapus akun');
      return;
    }
    var s = data.siswa.filter(function (x) { return x.siswa_id === id; })[0];
    UI.dialog('Hapus murid ' + s.nama_anak, '<p>Seluruh laporan, kehadiran, asesmen, dan ceklis anak ini dihapus permanen dari Google Sheets. Fotonya dipindah ke Sampah Google Drive. Cetak rapornya dulu bila masih diperlukan.</p>' +
      UI.isian({ n: 'konfirmasi', l: 'Ketik nama anak "' + s.nama_anak + '" untuk mengonfirmasi', wajib: true, attr: 'autocomplete="off"' }) +
      (s.ortu_user_id ? '<label class="saklar"><input type="checkbox" name="hapus_ortu" value="YA"> Hapus juga akun orang tuanya bila tidak punya anak lain</label>' : ''), function (d) {
      return simpan('hapusSiswa', { siswa_id: id, konfirmasi: d.konfirmasi, hapus_ortu: d.hapus_ortu || '' });
    }, 'Hapus permanen');
  }

  return { mulai: mulai };
})();
