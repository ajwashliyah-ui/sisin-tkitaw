/** Ekspor data murid dan impor berkas Excel/CSV bergaya Dapodik, dengan pemeriksaan data ganda. */
var Dapodik = (function () {
  var KOLOM = ['No', 'Nama Peserta Didik', 'NIPD', 'JK', 'Tanggal Lahir', 'Rombel Saat Ini', 'Nama Orang Tua', 'No HP'];
  var ALIAS = {
    nama_anak: ['nama', 'nama peserta didik', 'nama siswa', 'nama anak', 'nama lengkap'],
    nis: ['nipd', 'nis', 'nomor induk'],
    nisn: ['nisn'],
    jenis_kelamin: ['jk', 'jenis kelamin', 'l/p'],
    tanggal_lahir: ['tanggal lahir', 'tgl lahir', 'tgl. lahir'],
    kelas_aktif: ['rombel saat ini', 'rombel', 'kelas'],
    nama_panggilan: ['nama panggilan', 'panggilan'],
    tempat_lahir: ['tempat lahir'],
    agama: ['agama'],
    anak_ke: ['anak ke-berapa', 'anak ke', 'anak ke-', 'anak keberapa'],
    nama_ayah: ['nama ayah', 'data ayah > nama'],
    nama_ibu: ['nama ibu', 'nama ibu kandung', 'data ibu > nama'],
    pekerjaan_ayah: ['pekerjaan ayah', 'data ayah > pekerjaan'],
    pekerjaan_ibu: ['pekerjaan ibu', 'data ibu > pekerjaan'],
    alamat: ['alamat', 'alamat jalan'],
    rt: ['rt'], rw: ['rw'], dusun: ['dusun'], kelurahan: ['kelurahan', 'desa/kelurahan'], kecamatan: ['kecamatan']
  };
  var DATA_DIRI = ['nisn', 'nama_panggilan', 'tempat_lahir', 'agama', 'anak_ke', 'nama_ayah', 'nama_ibu', 'pekerjaan_ayah', 'pekerjaan_ibu', 'alamat'];

  function rapikan(v) { return String(v === undefined || v === null ? '' : v).trim(); }

  function tanggal(v) {
    // Excel menyimpan tanggal sebagai jumlah hari sejak 1899-12-30.
    if (typeof v === 'number') return new Date(Math.round((v - 25569) * 86400000)).toISOString().slice(0, 10);
    var s = rapikan(v), m = s.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})$/);
    var h = s.match(/^(\d{1,2})[\s-]+([a-z]{3,})[\s-]+(\d{4})$/i);
    if (h) {
      var bln = ['jan', 'feb', 'mar', 'apr', 'me', 'jun', 'jul', 'ag', 'sep', 'o', 'nov', 'de'];
      for (var i = 0; i < 12; i++) if (h[2].toLowerCase().indexOf(bln[i]) === 0) return h[3] + '-' + ('0' + (i + 1)).slice(-2) + '-' + ('0' + h[1]).slice(-2);
    }
    if (m) return m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2);
    return s.slice(0, 10);
  }

  function susunAlamat(a) {
    var bagian = [a('alamat')];
    if (a('rt') && a('rw')) bagian.push('RT ' + a('rt') + '/RW ' + a('rw'));
    [a('dusun'), a('kelurahan'), a('kecamatan')].forEach(function (x) {
      if (x && bagian.join(' ').toLowerCase().indexOf(x.toLowerCase()) < 0) bagian.push(x);
    });
    return bagian.filter(Boolean).join(', ');
  }

  // Dapodik memakai judul dua baris: "Data Ayah" melebar di atas "Nama", "Pekerjaan", dan seterusnya.
  function subjudul(utama, bawah) {
    var grup = '';
    var lebar = Math.max(utama.length, bawah.length), hasil = [];
    for (var n = 0; n < lebar; n++) {
      if (utama[n]) grup = utama[n];
      hasil.push(/^data (ayah|ibu)/.test(grup) && bawah[n] ? grup.slice(0, grup.indexOf(' ', 5) < 0 ? grup.length : grup.indexOf(' ', 5)) + ' > ' + bawah[n] : '');
    }
    return hasil;
  }

  /** Cari baris judul kolom di bawah kop berkas, lalu ubah baris sesudahnya menjadi data murid. */
  function urai(tabel) {
    var peta, awal = -1;
    var kecil = function (r) { return Array.from(r || [], function (v) { return rapikan(v).toLowerCase(); }); };
    for (var i = 0; i < Math.min(tabel.length, 30) && awal < 0; i++) {
      var judul = kecil(tabel[i]);
      peta = {};
      Object.keys(ALIAS).forEach(function (k) {
        judul.forEach(function (j, n) { if (peta[k] === undefined && ALIAS[k].indexOf(j) >= 0) peta[k] = n; });
      });
      if (peta.nama_anak !== undefined && (peta.nis !== undefined || peta.nisn !== undefined)) {
        awal = i;
        subjudul(judul, kecil(tabel[i + 1])).forEach(function (j, n) {
          Object.keys(ALIAS).forEach(function (k) { if (peta[k] === undefined && ALIAS[k].indexOf(j) >= 0) peta[k] = n; });
        });
      }
    }
    if (awal < 0) throw new Error('Baris judul tidak ditemukan. Berkas perlu kolom Nama dan NIPD, NIS, atau NISN.');
    return tabel.slice(awal + 1).map(function (r) {
      var ambil = function (k) { return peta[k] === undefined ? '' : r[peta[k]]; };
      var teks = function (k) { return rapikan(ambil(k)); };
      var murid = {
        nama_anak: rapikan(ambil('nama_anak')), nis: rapikan(ambil('nis')) || rapikan(ambil('nisn')),
        jenis_kelamin: rapikan(ambil('jenis_kelamin')).toUpperCase().charAt(0), tanggal_lahir: tanggal(ambil('tanggal_lahir')),
        kelas_aktif: rapikan(ambil('kelas_aktif'))
      };
      DATA_DIRI.forEach(function (k) {
        var v = k === 'alamat' ? susunAlamat(teks) : teks(k);
        if (v && v !== '-') murid[k] = v;
      });
      return murid;
    // Baris nomor kolom atau subjudul tidak punya tanggal lahir maupun nama yang wajar.
    }).filter(function (b) { return b.nama_anak && !/^\d+$/.test(b.nama_anak); });
  }

  function csv(teks) {
    var awal = teks.split('\n').slice(0, 15).join('\n');
    var pemisah = (awal.split(';').length > awal.split(',').length) ? ';' : ',';
    var baris = [[]], sel = '', petik = false;
    teks = teks.replace(/^﻿/, '').replace(/\r/g, '');
    for (var i = 0; i < teks.length; i++) {
      var c = teks[i];
      if (petik) {
        if (c === '"' && teks[i + 1] === '"') { sel += '"'; i++; }
        else if (c === '"') petik = false;
        else sel += c;
      } else if (c === '"') petik = true;
      else if (c === pemisah) { baris[baris.length - 1].push(sel); sel = ''; }
      else if (c === '\n') { baris[baris.length - 1].push(sel); sel = ''; baris.push([]); }
      else sel += c;
    }
    baris[baris.length - 1].push(sel);
    return baris;
  }

  function baca(berkas) {
    if (/\.csv$/i.test(berkas.name)) return berkas.text().then(csv);
    return UI.muatSheetJs().catch(function () {
      throw new Error('Pembaca Excel tidak bisa dimuat. Simpan berkas sebagai CSV lalu coba lagi.');
    }).then(function () { return berkas.arrayBuffer(); }).then(function (isi) {
      var wb = XLSX.read(isi, { type: 'array' });
      return XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, raw: true, defval: '' });
    });
  }

  function ekspor(data) {
    var ortu = function (id) { return data.users.filter(function (u) { return u.user_id === id; })[0] || {}; };
    var isi = [KOLOM].concat(data.siswa.filter(function (s) { return s.status_siswa === 'Aktif'; }).map(function (s, i) {
      var o = ortu(s.ortu_user_id);
      return [i + 1, s.nama_anak, s.nis, s.jenis_kelamin, s.tanggal_lahir, s.kelas_aktif, o.nama_lengkap || '', o.no_hp || ''];
    }));
    return UI.muatSheetJs().then(function () {
      var ws = XLSX.utils.aoa_to_sheet(isi);
      ws['!cols'] = [5, 30, 14, 5, 14, 16, 28, 16].map(function (w) { return { wch: w }; });
      var wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Peserta Didik');
      XLSX.writeFile(wb, 'Data_Murid.xlsx');
    }).catch(function () {
      UI.unduhCsv('Data_Murid', isi);
      UI.toast('Excel tidak bisa dimuat, diunduh sebagai CSV.', 'gagal');
    });
  }

  // "Kelompok B3", "Kelas B 3", dan "b3" dianggap rombel yang sama.
  function kunci(nama) { return String(nama || '').toLowerCase().replace(/\b(kelas|kelompok|rombel|tk)\b/g, '').replace(/[^a-z0-9]/g, ''); }

  function namaBaru(rombel) {
    var k = kunci(rombel);
    return /^[ab]\d{0,2}$/.test(k) ? 'Kelas ' + k.toUpperCase() : rombel.replace(/[,|*]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 30);
  }

  /** Tentukan kelas tujuan dan status setiap baris sebelum ditampilkan. */
  function siapkan(baris, data) {
    var baru = {}, nisDipakai = {}, orangDipakai = {};
    baris.forEach(function (b, i) {
      b.no = i;
      var k = kunci(b.kelas_aktif);
      var cocok = data.kelas.filter(function (x) { return kunci(x.nama_kelas) === k; })[0];
      b.asal = b.kelas_aktif;
      b.tujuan = '';
      if (k && cocok) b.tujuan = cocok.nama_kelas;
      else if (k) {
        baru[k] = baru[k] || { nama_kelas: namaBaru(b.asal), tingkat: /^b\d*$/.test(k) ? 'B' : 'A' };
        b.tujuan = baru[k].nama_kelas;
      }
      var orang = b.nama_anak.toLowerCase() + '|' + b.tanggal_lahir;
      var lama = data.siswa.filter(function (x) {
        return (b.nis && x.nis === b.nis) || x.nama_anak.trim().toLowerCase() + '|' + x.tanggal_lahir === orang;
      })[0];
      var salah = !b.nis ? 'NIS kosong di berkas' : !/^[LP]$/.test(b.jenis_kelamin) ? 'Jenis kelamin tidak terbaca' :
        !/^\d{4}-\d{2}-\d{2}$/.test(b.tanggal_lahir) ? 'Tanggal lahir tidak terbaca' :
        (nisDipakai[b.nis] || orangDipakai[orang]) ? 'Sama dengan baris sebelumnya di berkas' : '';
      if (b.nis) nisDipakai[b.nis] = true;
      orangDipakai[orang] = true;
      if (salah) { b.status = 'salah'; b.ket = salah; }
      else if (lama) {
        b.status = 'ganda';
        b.ket = (lama.nis === b.nis ? 'NIS ' + b.nis + ' sudah ada' : 'Nama dan tanggal lahir sudah ada') + ' (' + lama.nama_anak + ' · ' + lama.kelas_aktif + ')';
        b.bisaPerbarui = lama.status_siswa === 'Aktif';
      } else { b.status = 'baru'; b.ket = ''; }
      b.pilih = b.status === 'baru';
    });
    return Object.keys(baru).sort().map(function (k) { return baru[k]; });
  }

  function lencana(b) {
    if (b.status === 'salah') return ['salah', 'Tidak bisa dimasukkan'];
    if (b.status === 'ganda') return ['ganda', b.pilih ? 'Data ganda (diperbarui)' : 'Data ganda (dilewati)'];
    return ['baru', b.pilih ? 'Murid baru' : 'Tidak dimasukkan'];
  }

  function konfirmasi(baris, data, selesai) {
    var kelasBaru = siapkan(baris, data);
    var pilihanKelas = data.kelas.map(function (k) { return k.nama_kelas; }).concat(kelasBaru.map(function (k) { return k.nama_kelas; }));
    var sibuk = false;
    var adaDataDiri = baris.some(function (b) { return DATA_DIRI.some(function (k) { return b[k]; }); });
    var d = UI.el('dialog');
    UI.dialog('Impor data murid', '<p class="catatan">' + baris.length + ' baris terbaca dan dikelompokkan menurut rombel. Centang data ganda hanya bila datanya ingin diperbarui.</p>' +
      '<label class="saklar"><input type="checkbox" class="imp-ortu" checked> Buatkan akun orang tua otomatis</label>' +
      (adaDataDiri ? '<label class="saklar"><input type="checkbox" class="imp-lengkapi" checked> Lengkapi data diri murid yang sudah ada</label>' : '') + '<div class="imp-daftar"></div><p class="imp-ringkas" role="status"></p>',
      function () { return kirim(); }, 'Masukkan');
    d.classList.add('lebar');
    d.addEventListener('close', function () { d.classList.remove('lebar'); }, { once: true });
    d.oncancel = function (e) { if (sibuk) e.preventDefault(); };
    var daftar = d.querySelector('.imp-daftar'), tombol = d.querySelector('.aksi button.tbl:not(.polos)');
    var ortu = d.querySelector('.imp-ortu'), saklarLengkapi = d.querySelector('.imp-lengkapi');

    // Murid ganda yang tidak dicentang tetap bisa menerima data diri dari berkas.
    function dilengkapi() {
      if (!saklarLengkapi || !saklarLengkapi.checked) return [];
      return baris.filter(function (b) { return b.status === 'ganda' && !b.pilih && DATA_DIRI.some(function (k) { return b[k]; }); });
    }

    function barisHtml(b) {
      var l = lencana(b), mati = b.status === 'salah' || (b.status === 'ganda' && !b.bisaPerbarui);
      return '<li class="imp-baris ' + l[0] + '"><input type="checkbox" data-pilih="' + b.no + '" aria-label="Masukkan ' + UI.esc(b.nama_anak) + '"' + (b.pilih ? ' checked' : '') + (mati ? ' disabled' : '') + '>' +
        '<strong>' + UI.esc(b.nama_anak) + '</strong><span class="imp-data">' + UI.esc([b.nis, b.jenis_kelamin, b.tanggal_lahir].filter(Boolean).join(' · ')) + '</span>' +
        '<label class="imp-kelas"><select data-kelas="' + b.no + '" aria-label="Kelas untuk ' + UI.esc(b.nama_anak) + '">' + UI.opsi([['', 'Pilih kelas']].concat(pilihanKelas.map(function (n) { return [n, n]; })), b.tujuan) + '</select>' +
        '<small>' + (b.asal ? 'Di berkas: ' + UI.esc(b.asal) : 'Rombel kosong di berkas') + '</small></label>' +
        '<span class="imp-status"><em>' + l[1] + '</em>' + (b.ket ? '<small>' + UI.esc(b.ket) + '</small>' : '') + '</span></li>';
    }

    function gambar() {
      var gulir = daftar.scrollTop;
      var grup = [''].concat(pilihanKelas.slice().sort(function (x, y) { return x.localeCompare(y, 'id', { numeric: true }); }));
      daftar.innerHTML = grup.map(function (nama) {
        var isi = baris.filter(function (b) { return b.tujuan === nama; });
        if (!isi.length) return '';
        var baru = kelasBaru.filter(function (k) { return k.nama_kelas === nama; })[0];
        return '<section><header><h3>' + UI.esc(nama || 'Belum ada kelas') + ' · ' + isi.length + ' anak</h3>' +
          (baru ? '<label>Kelas baru, tingkat <select data-tingkat="' + UI.esc(nama) + '">' + UI.opsi([['A', 'A'], ['B', 'B']], baru.tingkat) + '</select></label>' : '') +
          '</header><ul>' + isi.map(barisHtml).join('') + '</ul></section>';
      }).join('');
      daftar.scrollTop = gulir;
      ringkas();
    }

    function terpilih() { return baris.filter(function (b) { return b.pilih; }); }

    function ringkas() {
      var n = terpilih().length;
      var tanpaKelas = terpilih().filter(function (b) { return !b.tujuan; }).length;
      var lengkapi = dilengkapi().length;
      var lewat = baris.filter(function (b) { return b.status === 'ganda' && !b.pilih; }).length - lengkapi;
      var rusak = baris.filter(function (b) { return b.status === 'salah'; }).length;
      d.querySelector('.imp-ringkas').textContent = n + ' murid akan dimasukkan · ' + (lengkapi ? lengkapi + ' dilengkapi data dirinya · ' : '') + lewat + ' data ganda dilewati' +
        (rusak ? ' · ' + rusak + ' baris bermasalah' : '') + (tanpaKelas ? ' · pilih kelas untuk ' + tanpaKelas + ' murid' : '');
      tombol.textContent = !n && lengkapi ? 'Lengkapi ' + lengkapi + ' data diri' : 'Masukkan ' + n + ' murid' + (ortu.checked ? ' + akun ortu' : '');
      tombol.disabled = (!n && !lengkapi) || !!tanpaKelas;
    }

    daftar.onchange = function (e) {
      var t = e.target;
      if (t.dataset.tingkat !== undefined) {
        kelasBaru.forEach(function (k) { if (k.nama_kelas === t.dataset.tingkat) k.tingkat = t.value; });
        return;
      }
      if (t.dataset.pilih !== undefined) baris[t.dataset.pilih].pilih = t.checked;
      if (t.dataset.kelas !== undefined) baris[t.dataset.kelas].tujuan = t.value;
      gambar();
    };
    ortu.onchange = ringkas;
    if (saklarLengkapi) saklarLengkapi.onchange = ringkas;

    // Dikirim bertahap agar satu permintaan tidak melewati batas waktu Apps Script.
    function kirim() {
      var siap = terpilih().concat(dilengkapi()), total = { baru: 0, diperbarui: 0, dilengkapi: 0, dilewati: 0, kelas_dibuat: [], gagal: [], akun: [] };
      var buatOrtu = ortu.checked ? 'YA' : '';
      sibuk = true;
      d.querySelector('[data-tutup]').disabled = true;
      var rantai = Promise.resolve();
      for (var i = 0; i < siap.length; i += 15) (function (potong, mulai) {
        rantai = rantai.then(function () {
          return API.panggil('saveImporSiswa', {
            buat_ortu: buatOrtu,
            kelas_baru: kelasBaru.filter(function (k) { return potong.some(function (b) { return b.pilih && b.tujuan === k.nama_kelas; }); }),
            baris: potong.map(function (b) {
              var kirimBaris = { nis: b.nis, nama_anak: b.nama_anak, jenis_kelamin: b.jenis_kelamin, tanggal_lahir: b.tanggal_lahir, kelas_aktif: b.tujuan,
                perbarui: b.status === 'ganda' && b.pilih, lengkapi: b.status === 'ganda' && !b.pilih };
              DATA_DIRI.forEach(function (k) { if (b[k]) kirimBaris[k] = b[k]; });
              return kirimBaris;
            })
          }, 'Mengimpor ' + Math.min(mulai + 15, siap.length) + ' dari ' + siap.length + ' murid').then(function (h) {
            Object.keys(total).forEach(function (k) { total[k] = Array.isArray(total[k]) ? total[k].concat(h[k]) : total[k] + h[k]; });
          });
        });
      })(siap.slice(i, i + 15), i);
      var akhiri = function (putus) {
        sibuk = false;
        selesai(total.akun.length ? total.akun : null);
        // Dibuka setelah dialog impor tertutup.
        setTimeout(function () { laporan(total, putus); }, 50);
      };
      return rantai.then(function () { akhiri(false); }, function () { akhiri(true); });
    }

    gambar();
  }

  function laporan(h, putus) {
    UI.dialog('Hasil impor', (putus ? '<p class="peringatan">Impor terhenti di tengah jalan. Unggah berkas yang sama lagi; yang sudah masuk akan ditandai data ganda.</p>' : '') +
      '<p>' + h.baru + ' murid baru, ' + h.diperbarui + ' diperbarui, ' + h.dilengkapi + ' dilengkapi data dirinya, ' + h.dilewati + ' dilewati.</p>' +
      (h.kelas_dibuat.length ? '<p>Kelas baru: ' + UI.esc(h.kelas_dibuat.join(', ')) + '. Tetapkan wali kelasnya di menu Kelas.</p>' : '') +
      (h.akun.length ? '<p>' + h.akun.length + ' akun orang tua dibuat. Daftar loginnya ada di menu Siswa.</p>' : '') +
      (h.gagal.length ? '<p><strong>' + h.gagal.length + ' gagal:</strong></p><ul>' + h.gagal.map(function (g) { return '<li>' + UI.esc(g) + '</li>'; }).join('') + '</ul>' : ''),
      function () {}, 'Selesai');
    document.querySelector('dialog[open] [data-tutup]').remove();
  }

  function kartu(halaman, data, setelah) {
    var k = document.createElement('section');
    k.className = 'kartu';
    k.innerHTML = '<h2>Excel Dapodik</h2><p>Impor menerima .xlsx, .xls, atau .csv. Judul atau kop di atas tabel dilewati otomatis. Kolom yang dibaca: Nama, NIPD/NIS/NISN, JK, Tempat dan Tanggal Lahir, Agama, Anak ke-, nama dan pekerjaan Ayah/Ibu, Alamat, Rombel.</p>' +
      '<div class="baris-aksi"><label class="tbl">Impor berkas<input type="file" class="berkas" accept=".xlsx,.xls,.csv"></label><button type="button" class="tbl polos ekspor">Ekspor data murid</button></div>';
    halaman.appendChild(k);
    k.querySelector('.ekspor').onclick = function () { ekspor(data); };
    k.querySelector('input').onchange = function (e) {
      var berkas = e.target.files[0];
      e.target.value = '';
      if (!berkas) return;
      baca(berkas).then(function (tabel) {
        var baris = urai(tabel);
        if (!baris.length) throw new Error('Tidak ada baris murid di bawah judul kolom.');
        konfirmasi(baris, data, setelah);
      }).catch(function (err) { UI.toast(err.message, 'gagal'); });
    };
  }

  return { kartu: kartu, urai: urai, csv: csv };
})();
