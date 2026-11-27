/** Daftar hadir harian, rekap bulanan dan semester, serta unduhan Excel. */
(function () {
  var KOLOM = ['No', 'NIS', 'Nama Anak', 'Kelas', 'H (Hadir)', 'S (Sakit)', 'I (Izin)', 'A (Alpa)', 'Total Hari Efektif', '% Kehadiran'];

  function unduh(nama, judul, baris) {
    var jumlah = function (i) { return baris.reduce(function (t, r) { return t + r[i]; }, 0); };
    var total = ['', '', 'TOTAL', '', jumlah(4), jumlah(5), jumlah(6), jumlah(7), jumlah(8), ''];
    total[9] = total[8] ? Math.round(total[4] * 1000 / total[8]) / 10 : 0;
    var isi = judul.map(function (j) { return [j]; }).concat([[], KOLOM], baris, [total]);
    return UI.muatSheetJs().then(function () {
      var ws = XLSX.utils.aoa_to_sheet(isi);
      ws['!cols'] = [5, 14, 28, 10, 10, 10, 10, 10, 18, 13].map(function (w) { return { wch: w }; });
      ws['!merges'] = judul.map(function (_, i) { return { s: { r: i, c: 0 }, e: { r: i, c: 9 } }; });
      var wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Rekap');
      XLSX.writeFile(wb, nama + '.xlsx');
    }).catch(function () {
      UI.unduhCsv(nama, isi);
      UI.toast('Excel tidak bisa dimuat, diunduh sebagai CSV.', 'gagal');
    });
  }

  Halaman.hadir = function (w, ctx) {
    var tab = 'input', tanggal = ctx.hariIni, kelas = '', periode = ctx.periode;
    var semester = Number(periode.slice(5)) >= 7 ? 'Semester 1' : 'Semester 2';
    var ta = Aplikasi.sekolah().ta_id;
    var daftarKelas = [['', 'Semua Kelas']].concat(ctx.kelas);

    function rangka(filter) {
      w.innerHTML = '<h1>Daftar hadir</h1><div class="tab utama">' + [['input', 'Isi harian'], ['bulanan', 'Rekap bulanan'], ['semester', 'Rekap semester']].map(function (t) {
        return '<button type="button" class="tab-btn" data-tab="' + t[0] + '" aria-pressed="' + (t[0] === tab) + '">' + t[1] + '</button>';
      }).join('') + '</div><div class="pilih">' + filter + UI.isian({ n: 'kelas', l: 'Kelas', t: daftarKelas }, kelas) + '</div><div class="muatan"></div>';
      w.querySelectorAll('[data-tab]').forEach(function (b) { b.onclick = function () { tab = b.dataset.tab; muat(); }; });
      w.querySelectorAll('.pilih [name]').forEach(function (n) {
        n.onchange = function () {
          if (n.name === 'tanggal' && n.value) tanggal = n.value;
          if (n.name === 'periode' && n.value) periode = n.value;
          if (n.name === 'semester') semester = n.value;
          if (n.name === 'ta') ta = n.value;
          if (n.name === 'kelas') kelas = n.value;
          muat();
        };
      });
      return w.querySelector('.muatan');
    }

    function input() {
      var m = rangka(UI.isian({ n: 'tanggal', l: 'Tanggal', t: 'date', attr: 'max="' + ctx.hariIni + '"' }, tanggal));
      API.panggil('getHadir', { tanggal: tanggal, kelas: kelas }, 'Membuka daftar hadir').then(function (d) {
        if (!d.hari_sekolah) { m.innerHTML = UI.kosong('Sabtu dan Minggu libur. Pilih hari Senin sampai Jumat.'); return; }
        if (!d.baris.length) { m.innerHTML = UI.kosong('Tidak ada murid pada filter ini.'); return; }
        var sudah = d.baris.some(function (b) { return b.status; });
        m.innerHTML = '<form class="kartu"><h2>' + UI.esc(UI.tanggal(d.tanggal)) + ' <span class="nilai">' + (sudah ? 'Sudah diisi' : 'Belum diisi') + '</span></h2><ul class="daftar">' +
          d.baris.map(function (b) {
            return '<li class="murid"><div><strong>' + UI.esc(b.nama_anak) + '</strong><small>' + UI.esc(b.nis + ', ' + b.kelas) + '</small></div>' + UI.segmen(b.siswa_id, ['HADIR', 'SAKIT', 'IZIN', 'ALPA'], b.status || 'HADIR', 'hadir') + '</li>';
          }).join('') + '</ul><button class="tbl besar">Simpan daftar hadir</button></form>';
        Portal.kirim(m.querySelector('form'), 'saveHadir', function (f) {
          return { tanggal: d.tanggal, baris: d.baris.map(function (b) { return { siswa_id: b.siswa_id, status: f[b.siswa_id] }; }) };
        }, muat);
      }).catch(function () {});
    }

    function rekap() {
      var semesteran = tab === 'semester';
      var m = rangka(semesteran
        ? UI.isian({ n: 'semester', l: 'Semester', t: [['Semester 1', 'Semester 1 (Juli-Desember)'], ['Semester 2', 'Semester 2 (Januari-Juni)']] }, semester) +
          UI.isian({ n: 'ta', l: 'Tahun ajaran', t: ctx.tahun.map(function (t) { return [t.ta_id, t.nama_ta]; }) }, ta)
        : UI.isian({ n: 'periode', l: 'Bulan dan tahun', t: 'month' }, periode));
      var q = semesteran ? { mode: 'semester', semester: semester, ta_id: ta, kelas: kelas } : { periode: periode, kelas: kelas };
      API.panggil('rekapHadir', q, 'Menghitung rekap').then(function (d) {
        if (!d.baris.length) { m.innerHTML = UI.kosong('Tidak ada murid pada filter ini.'); return; }
        var baris = d.baris.map(function (b, i) { return [i + 1, b.nis, b.nama_anak, b.kelas, b.H, b.S, b.I, b.A, b.total, b.persen]; });
        var namaTa = (ctx.tahun.filter(function (t) { return t.ta_id === ta; })[0] || {}).nama_ta;
        var label = semesteran ? semester + ' ' + namaTa : UI.bulan(periode);
        m.innerHTML = '<section class="kartu"><div class="judul-baris"><h2>' + UI.esc(label) + '</h2><button type="button" class="tbl unduh-x">Download Excel (.xlsx)</button></div><div class="geser"><table><thead><tr>' +
          KOLOM.map(function (k) { return '<th>' + k + '</th>'; }).join('') + '</tr></thead><tbody>' + baris.map(function (r) {
            return '<tr>' + r.map(function (v) { return '<td>' + UI.esc(v) + '</td>'; }).join('') + '</tr>';
          }).join('') + '</tbody></table></div></section>';
        m.querySelector('.unduh-x').onclick = function () {
          unduh('Rekap_Hadir_' + label.replace(/\W+/g, '_'), ['REKAP DAFTAR HADIR TK IT AL-WASHLIYAH', 'Periode: ' + label, 'Kelas: ' + (kelas || 'Semua Kelas')], baris);
        };
      }).catch(function () {});
    }

    function muat() { (tab === 'input' ? input : rekap)(); }
    muat();
  };
})();
