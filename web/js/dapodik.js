/** Ekspor data murid dan impor berkas Excel/CSV bergaya Dapodik, dengan pemeriksaan data ganda. */
var Dapodik = (function () {
  var KOLOM = ['No', 'Nama Peserta Didik', 'NIPD', 'JK', 'Tanggal Lahir', 'Rombel Saat Ini', 'Nama Orang Tua', 'No HP'];
  var ALIAS = {
    nama_anak: ['nama', 'nama peserta didik', 'nama siswa', 'nama anak', 'nama lengkap'],
    nis: ['nipd', 'nis', 'nomor induk'],
    nisn: ['nisn'],
    jenis_kelamin: ['jk', 'jenis kelamin', 'l/p'],
    tanggal_lahir: ['tanggal lahir', 'tgl lahir', 'tgl. lahir'],
    kelas_aktif: ['rombel saat ini', 'rombel', 'kelas']
  };

  function rapikan(v) { return String(v === undefined || v === null ? '' : v).trim(); }

  function tanggal(v) {
    // Excel menyimpan tanggal sebagai jumlah hari sejak 1899-12-30.
    if (typeof v === 'number') return new Date(Math.round((v - 25569) * 86400000)).toISOString().slice(0, 10);
    var s = rapikan(v), m = s.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})$/);
    if (m) return m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2);
    return s.slice(0, 10);
  }

  /** Cari baris judul kolom di bawah kop berkas, lalu ubah baris sesudahnya menjadi data murid. */
  function urai(tabel) {
    var peta, awal = -1;
    for (var i = 0; i < Math.min(tabel.length, 30) && awal < 0; i++) {
      var judul = (tabel[i] || []).map(function (v) { return rapikan(v).toLowerCase(); });
      peta = {};
      Object.keys(ALIAS).forEach(function (k) {
        judul.forEach(function (j, n) { if (peta[k] === undefined && ALIAS[k].indexOf(j) >= 0) peta[k] = n; });
      });
      if (peta.nama_anak !== undefined && (peta.nis !== undefined || peta.nisn !== undefined)) awal = i;
    }
    if (awal < 0) throw new Error('Baris judul tidak ditemukan. Berkas perlu kolom Nama dan NIPD, NIS, atau NISN.');
    return tabel.slice(awal + 1).map(function (r) {
      var ambil = function (k) { return peta[k] === undefined ? '' : r[peta[k]]; };
      return {
        nama_anak: rapikan(ambil('nama_anak')), nis: rapikan(ambil('nis')) || rapikan(ambil('nisn')),
        jenis_kelamin: rapikan(ambil('jenis_kelamin')).toUpperCase().charAt(0), tanggal_lahir: tanggal(ambil('tanggal_lahir')),
        kelas_aktif: rapikan(ambil('kelas_aktif'))
      };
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

  function ganda(b, siswa) {
    return siswa.some(function (s) {
      return (b.nis && s.nis === b.nis) || (s.nama_anak.trim().toLowerCase() === b.nama_anak.toLowerCase() && s.tanggal_lahir === b.tanggal_lahir);
    });
  }

  function konfirmasi(baris, data, setelah) {
    var kelas = data.kelas.map(function (k) { return k.nama_kelas; });
    var dobel = baris.filter(function (b) { return ganda(b, data.siswa); });
    var asing = baris.filter(function (b) { return kelas.indexOf(b.kelas_aktif) < 0; }).length;
    UI.dialog('Impor ' + baris.length + ' murid',
      (dobel.length ? '<div class="peringatan"><p><strong>' + dobel.length + ' data ganda</strong> (NIS sama, atau nama dan tanggal lahir sama): ' + UI.esc(dobel.slice(0, 8).map(function (b) { return b.nama_anak; }).join(', ')) + (dobel.length > 8 ? ', dan lainnya' : '') + '.</p>' +
        UI.isian({ n: 'duplikat', l: 'Untuk data ganda', t: [['LEWATI', 'Lewati, jangan dimasukkan'], ['PERBARUI', 'Perbarui data yang sudah ada']] }) + '</div>' : '<p>Tidak ada data ganda.</p>') +
      (asing ? '<p>' + asing + ' baris memakai nama rombel yang belum ada di website.</p>' + UI.isian({ n: 'cadangan', l: 'Masukkan baris itu ke kelas', t: kelas }) : ''),
      function (f) {
        var siap = baris.map(function (b) { return Object.assign({}, b, { kelas_aktif: kelas.indexOf(b.kelas_aktif) < 0 ? f.cadangan : b.kelas_aktif }); });
        return API.panggil('saveImporSiswa', { baris: siap, duplikat: f.duplikat || 'LEWATI' }, 'Mengimpor data murid').then(function (h) {
          setelah();
          // Dibuka setelah dialog impor tertutup.
          setTimeout(function () {
            UI.dialog('Hasil impor', '<p>' + h.baru + ' murid baru, ' + h.diperbarui + ' diperbarui, ' + h.dilewati + ' dilewati.</p>' +
              (h.gagal.length ? '<p><strong>' + h.gagal.length + ' gagal:</strong></p><ul>' + h.gagal.map(function (g) { return '<li>' + UI.esc(g) + '</li>'; }).join('') + '</ul>' : ''), function () {}, 'Selesai');
            document.querySelector('dialog[open] [data-tutup]').remove();
          }, 50);
        });
      }, 'Impor');
  }

  function kartu(halaman, data, setelah) {
    var k = document.createElement('section');
    k.className = 'kartu';
    k.innerHTML = '<h2>Excel Dapodik</h2><p>Impor menerima .xlsx, .xls, atau .csv. Judul atau kop di atas tabel dilewati otomatis. Kolom yang dibaca: Nama, NIPD/NIS/NISN, JK, Tanggal Lahir, Rombel.</p>' +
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
