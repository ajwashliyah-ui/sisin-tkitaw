var VERSI_WEB = '2.6';

// Setiap modul mendaftarkan halamannya di sini: Halaman.nama(wadah, ctx).
var Halaman = {};

var Kamus = {
  KAIH: [['bangun_pagi', 'Bangun Pagi'], ['beribadah', 'Beribadah'], ['berolahraga', 'Berolahraga'], ['makan_sehat', 'Makan Sehat dan Bergizi'],
    ['gemar_belajar', 'Gemar Belajar'], ['bermasyarakat', 'Bermasyarakat'], ['tidur_cepat', 'Tidur Cepat']],
  TRACK: { TRACK_1: 'Penguatan Dasar: huruf dan suku kata KV', TRACK_2: 'Reguler: suku kata lanjutan', TRACK_3: 'Lanjutan: kalimat sederhana',
    TRACK_4: 'Next Level: paragraf pendek dan bercerita', KUSTOM: 'Target kustom' },
  LEVEL: { TRACK_1: 'Kelas A / Track 1', TRACK_2: 'Kelas B / Track 2', TRACK_3: 'Kelas B / Track 3', TRACK_4: 'Kelas B / Track 4 (Next Level)' },
  BIDANG: { Literasi: ['Huruf', 'Suku Kata', 'Kata', 'Kalimat', 'Paragraf'], Hijaiyah_Iqra: ['Hijaiyah', 'Iqra'], Ibadah: ['Surat Pendek', 'Doa Harian', 'Hadits Pendek'] },
  NAMA_BIDANG: { Literasi: 'Literasi', Hijaiyah_Iqra: 'Hijaiyah & Iqra', Ibadah: 'Surat, Doa, Hadits' },
  STATUS: ['Belum Mengenal', 'Mulai Mengenal', 'Perlu Latihan', 'Lancar'],
  ELEMEN: { NABP: 'Nilai Agama & Budi Pekerti', JD: 'Jati Diri', LMSTRS: 'Literasi & STEAM' }
};

var UI = (function () {
  var el = function (id) { return document.getElementById(id); };
  var timerToast, sibuk = 0;

  function esc(v) {
    return String(v === null || v === undefined ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function toast(pesan, jenis) {
    var t = el('toast');
    t.textContent = pesan;
    t.className = 'tampil ' + (jenis || '');
    clearTimeout(timerToast);
    timerToast = setTimeout(function () { t.className = ''; }, jenis === 'gagal' ? 6000 : 3200);
  }

  function memuat(aktif, teks) {
    sibuk = Math.max(0, sibuk + (aktif ? 1 : -1));
    if (teks) el('memuat-teks').textContent = teks;
    el('memuat').hidden = sibuk === 0;
  }

  function opsi(daftar, terpilih) {
    return daftar.map(function (d) {
      var v = Array.isArray(d) ? d[0] : d, l = Array.isArray(d) ? d[1] : d;
      return '<option value="' + esc(v) + '"' + (v === terpilih ? ' selected' : '') + '>' + esc(l) + '</option>';
    }).join('');
  }

  // tipe: text, password, date, number, month, textarea, atau array pilihan
  function isian(f, nilai) {
    var v = nilai === undefined || nilai === null ? '' : nilai;
    var attr = ' name="' + f.n + '"' + (f.wajib ? ' required' : '') + (f.attr ? ' ' + f.attr : '');
    var kontrol = Array.isArray(f.t) ? '<select' + attr + '>' + opsi(f.t, v) + '</select>'
      : f.t === 'textarea' ? '<textarea rows="3" maxlength="1000"' + attr + '>' + esc(v) + '</textarea>'
      : '<input type="' + (f.t || 'text') + '" value="' + esc(v) + '"' + attr + '>';
    return '<label class="isian"><span>' + esc(f.l) + '</span>' + kontrol + '</label>';
  }

  function dataForm(form) {
    var o = {};
    new FormData(form).forEach(function (v, k) { o[k] = v; });
    return o;
  }

  function dialog(judul, isi, saatKirim, labelKirim) {
    var d = el('dialog');
    d.innerHTML = '<form><h2>' + esc(judul) + '</h2>' + isi +
      '<div class="aksi"><button type="button" class="tbl polos" data-tutup>Batal</button>' +
      '<button class="tbl' + (/^Hapus/.test(labelKirim) ? ' merah' : '') + '">' + esc(labelKirim || 'Simpan') + '</button></div></form>';
    d.querySelector('[data-tutup]').onclick = function () { d.close(); };
    d.querySelector('form').onsubmit = function (e) {
      e.preventDefault();
      var tombol = e.target.querySelector('button.tbl:not(.polos)');
      tombol.disabled = true;
      Promise.resolve(saatKirim(dataForm(e.target), e.target))
        .then(function () { d.close(); })
        .catch(function () {})
        .then(function () { tombol.disabled = false; });
    };
    d.showModal();
  }

  var namaBulan = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
  function bulan(p) {
    var x = String(p).split('-');
    return namaBulan[Number(x[1]) - 1] + ' ' + x[0];
  }

  var namaHari = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  function hariKe(t) { return new Date(t + 'T00:00:00Z').getUTCDay(); }
  function tanggal(t) { return namaHari[hariKe(t)] + ', ' + Number(t.slice(8)) + ' ' + bulan(t); }

  var arab = /[\u0600-\u06FF]/;
  /** Teks materi; huruf Arab memakai font dan arah yang sesuai. */
  function materi(x) {
    return arab.test(x) ? '<bdi class="arab" dir="rtl" lang="ar">' + esc(x) + '</bdi>' : esc(x);
  }

  function segmen(nama, daftar, terpilih, kelas) {
    return '<span class="segmen ' + (kelas || '') + '">' + daftar.map(function (v) {
      return '<label data-v="' + esc(v) + '"><input type="radio" name="' + esc(nama) + '" value="' + esc(v) + '"' + (v === terpilih ? ' checked' : '') + '><span>' + esc(v) + '</span></label>';
    }).join('') + '</span>';
  }

  /** Perkecil foto di browser: lebar maksimal 800px, JPEG kualitas 0.7. */
  function kompres(file) {
    return createImageBitmap(file, { imageOrientation: 'from-image' }).then(function (img) {
      var skala = Math.min(1, 800 / img.width);
      var c = document.createElement('canvas');
      c.width = Math.round(img.width * skala);
      c.height = Math.round(img.height * skala);
      var g = c.getContext('2d');
      g.fillStyle = '#fff';
      g.fillRect(0, 0, c.width, c.height);
      g.drawImage(img, 0, 0, c.width, c.height);
      return c.toDataURL('image/jpeg', 0.7);
    });
  }

  /** siapkan(wadah) opsional dijalankan setelah gambar siap, sebelum jendela cetak dibuka. */
  function cetak(html, siapkan) {
    var wadah = el('cetak');
    wadah.innerHTML = html;
    var gambar = Array.from(wadah.querySelectorAll('img'));
    Promise.all(gambar.map(function (g) { return g.decode().catch(function () {}); }).concat(siapkan && document.fonts ? [document.fonts.ready] : [])).then(function () {
      if (siapkan) siapkan(wadah);
      window.print();
    });
  }

  // Pustaka Excel baru diunduh saat dibutuhkan.
  function muatSheetJs() {
    if (window.XLSX) return Promise.resolve();
    return new Promise(function (ok, gagal) {
      var s = document.createElement('script');
      s.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';
      s.onload = ok;
      s.onerror = function () { s.remove(); gagal(); };
      document.head.appendChild(s);
    });
  }

  function unduhCsv(nama, isi) {
    var csv = isi.map(function (r) {
      return r.map(function (v) {
        var s = String(v === undefined ? '' : v).replace(/"/g, '""');
        // Awalan rumus dinetralkan agar aman dibuka di Excel.
        return '"' + (/^[=+\-@]/.test(s) ? "'" + s : s) + '"';
      }).join(',');
    }).join('\r\n');
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv' }));
    a.download = nama + '.csv';
    a.click();
    URL.revokeObjectURL(a.href);
  }

  function kosong(teks) { return '<p class="kosong">' + esc(teks) + '</p>'; }

  return { el: el, esc: esc, toast: toast, memuat: memuat, opsi: opsi, isian: isian, dataForm: dataForm, dialog: dialog, bulan: bulan, kosong: kosong, tanggal: tanggal, hariKe: hariKe, materi: materi, segmen: segmen, kompres: kompres, cetak: cetak, muatSheetJs: muatSheetJs, unduhCsv: unduhCsv };
})();
