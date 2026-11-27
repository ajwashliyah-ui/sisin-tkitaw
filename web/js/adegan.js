/** Adegan tumbuh (orang tua), taman kelas (guru), dan bunga 7 KAIH. Semua SVG digambar dari data. */
var Adegan = (function () {
  function bulat(n) { return Math.round(n * 10) / 10; }

  /** Tahap adegan dari angka bulan berjalan: benih (belum ada data), siram, tumbuh, atau mekar. */
  function baca(d) {
    var nilai = [];
    var materi = d.materi.sesi ? d.materi.rata / 4 : null;
    var kaih = d.kaih.hari ? d.kaih.centang / d.kaih.maks : null;
    var hadir = d.hadir.total ? d.hadir.H / d.hadir.total : null;
    [materi, kaih, hadir].forEach(function (v) { if (v !== null) nilai.push(v); });
    var skor = nilai.length ? nilai.reduce(function (a, b) { return a + b; }, 0) / nilai.length : 0;
    return {
      materi: materi || 0, kaih: kaih || 0, hadir: hadir || 0, skor: skor,
      tahap: !nilai.length ? 'benih' : skor >= 0.7 ? 'mekar' : skor >= 0.4 ? 'tumbuh' : 'siram'
    };
  }

  var CERITA = {
    benih: ['Benihnya baru ditanam', 'Adegan akan berubah setelah ada catatan belajar, kehadiran, atau ceklis kebiasaan bulan ini.'],
    siram: ['Tunasnya sedang disiram', 'Pelan-pelan saja. Satu kebiasaan baik hari ini sudah membantu ia tumbuh.'],
    tumbuh: ['Pohonnya sedang tumbuh', 'Daunnya makin rimbun. Teruskan latihan singkat di rumah.'],
    mekar: ['Kebunnya sedang mekar', 'Bulan yang cerah. Ucapkan pada Ananda apa yang Ayah Bunda banggakan darinya.']
  };

  function bunga(x, y, warna, mekar, i) {
    var isi = mekar
      ? [0, 72, 144, 216, 288].map(function (a) { return '<ellipse cy="-9" rx="6" ry="9" fill="' + warna + '" transform="rotate(' + a + ')"/>'; }).join('') + '<circle r="5" fill="#f2b632"/>'
      : '<ellipse cy="-5" rx="5" ry="8" fill="#8fb878"/>';
    return '<g transform="translate(' + x + ' ' + y + ')"><path d="M0 0v26" stroke="#3f7a4c" stroke-width="3"/><g class="g a-tumbuh" style="--i:' + i + '">' + isi + '</g></g>';
  }

  function anak(jk, ceria) {
    var baju = jk === 'P' ? '#8d5a97' : '#3f7fb5';
    return '<path d="M-26 70Q-22 8 0 8Q22 8 26 70Z" fill="' + baju + '"/>' +
      (jk === 'P' ? '<path d="M-30 22Q-31 -34 0 -34Q31 -34 30 22Q0 38 -30 22Z" fill="#f2a7b5"/>' : '') +
      '<circle cy="-8" r="20" fill="#f6cba4"/>' +
      (jk === 'P' ? '' : '<path d="M-21 -10Q-18 -34 2 -30Q22 -30 21 -8Q8 -20 -21 -10Z" fill="#3b2a20"/><path d="M-17 -25Q0 -42 18 -24Z" fill="#176238"/>') +
      (ceria ? '<circle cx="-7" cy="-7" r="2.6" fill="#33241c"/><circle cx="7" cy="-7" r="2.6" fill="#33241c"/><path d="M-7 1Q0 10 7 1Z" fill="#33241c"/>'
        : '<path d="M-11 -7q4 -4 8 0M3 -7q4 -4 8 0M-5 3q5 4 10 0" fill="none" stroke="#33241c" stroke-width="2" stroke-linecap="round"/>') +
      '<circle cx="-12" cy="0" r="4" fill="#ee9b8f"/><circle cx="12" cy="0" r="4" fill="#ee9b8f"/>' +
      '<path d="M18 24Q36 ' + (ceria ? '10 38 -8' : '34 46 38') + '" fill="none" stroke="' + baju + '" stroke-width="9" stroke-linecap="round"/>';
  }

  function pohon(t, n) {
    var daun = t === 'mekar' ? ['#3f8f52', '#5fae5f'] : t === 'tumbuh' ? ['#5f9e63', '#7cb56c'] : ['#8aa98a', '#a3bd9c'];
    if (t === 'benih') {
      return '<ellipse cy="4" rx="46" ry="12" fill="#8a6242"/><g class="g bawah a-goyang"><path d="M0 0v-20" stroke="#3f7a4c" stroke-width="4"/><path d="M0 -18q-18 -14 -24 0q12 10 24 0M0 -18q18 -14 24 0q-12 10 -24 0" fill="#7cb56c"/></g>';
    }
    var s = 0.55 + n * 0.55;
    var tajuk = [[0, -150, 58], [-44, -118, 42], [44, -118, 42], [-18, -104, 40], [22, -100, 38]];
    return '<g transform="scale(' + bulat(s) + ')"><path d="M-13 6Q-6 -60 -9 -112H9Q6 -60 13 6Z" fill="#8a6242"/><g class="g bawah a-goyang">' +
      tajuk.map(function (c, i) { return '<circle class="g a-tumbuh" style="--i:' + i + '" cx="' + c[0] + '" cy="' + c[1] + '" r="' + c[2] + '" fill="' + daun[i % 2] + '"/>'; }).join('') +
      (t === 'mekar' ? [[-34, -130], [20, -166], [40, -108], [-6, -108], [2, -146]].map(function (b, i) {
        return '<circle class="g a-tumbuh" style="--i:' + (i + 6) + '" cx="' + b[0] + '" cy="' + b[1] + '" r="9" fill="#e2735d"/>';
      }).join('') : '') + '</g></g>';
  }

  function kupu(x, y, warna, i) {
    return '<g transform="translate(' + x + ' ' + y + ')"><g class="a-terbang" style="--i:' + i + '"><g class="g a-goyang" style="--i:' + i + '"><path d="M0 0C-18 -20 -26 4 -2 4C-20 8 -12 24 0 7C12 24 20 8 2 4C26 4 18 -20 0 0Z" fill="' + warna + '"/><path d="M0 -3v14" stroke="#33241c" stroke-width="2"/></g></g></g>';
  }

  function svg(h, siswa) {
    var t = h.tahap;
    var langit = { benih: ['#dfeaf0', '#fbf6e7'], siram: ['#c9d6ea', '#f3e6dc'], tumbuh: ['#bfe3f2', '#fbf6e7'], mekar: ['#8fd0f2', '#fff3c4'] }[t];
    var tanah = t === 'mekar' ? ['#a8d584', '#6fae5c'] : t === 'siram' ? ['#c4d3ba', '#93ad8e'] : ['#bcd9a4', '#85b574'];
    var warna = ['#f2a7b5', '#fffdf5', '#f4c04f', '#e2735d', '#c9a0dc'];
    var mekar = Math.round(h.kaih * 10), kuntum = '';
    for (var i = 0; i < 10; i++) kuntum += bunga(300 + i * 40, 316 - (i % 2) * 14, warna[i % 5], i < mekar, i);
    var batu = '', jumlahBatu = 12, isiBatu = Math.round(h.hadir * jumlahBatu);
    for (var b = 0; b < jumlahBatu; b++) {
      batu += '<ellipse class="g a-tumbuh" style="--i:' + b + '" cx="' + (64 + b * 60) + '" cy="' + (372 + Math.sin(b * 1.1) * 9) + '" rx="22" ry="9" fill="' + (b < isiBatu ? '#f2b632' : '#fffdf5') + '" stroke="#8a6242" stroke-width="2"/>';
    }
    var surya = t === 'mekar' || t === 'tumbuh'
      ? '<g transform="translate(700 80)"><g class="g a-sinar">' + [0, 45, 90, 135, 180, 225, 270, 315].map(function (a) { return '<rect x="-4" y="-66" width="8" height="' + (t === 'mekar' ? 20 : 12) + '" rx="4" fill="#f2b632" transform="rotate(' + a + ')"/>'; }).join('') + '</g><circle r="36" fill="#f2b632"/></g>'
      : '<path d="M706 44a38 38 0 1 0 32 58a31 31 0 1 1 -32 -58Z" fill="#f4d37a"/>';
    var awan = function (x, y, i) { return '<g transform="translate(' + x + ' ' + y + ')"><path class="a-layang" style="--i:' + i + '" d="M0 30q8-30 40-24q18-30 50-8q36-4 34 26q16 4 10 14H4q-16-2-4-8Z" fill="#fffdf5"/></g>'; };
    var gembor = t === 'siram' || t === 'benih'
      ? '<g transform="translate(262 206)"><g class="g a-layang"><path d="M0 10h44v36H0z" fill="#3f7fb5"/><path d="M44 18q22 2 16 22" fill="none" stroke="#3f7fb5" stroke-width="7"/><path d="M0 22L-34 6" stroke="#3f7fb5" stroke-width="9" stroke-linecap="round"/></g>' +
        [0, 1, 2, 3].map(function (k) { return '<ellipse class="a-tetes" style="--i:' + k + '" cx="' + (-40 - k * 6) + '" cy="' + (16 + k * 8) + '" rx="3.5" ry="6" fill="#7fc3ee"/>'; }).join('') + '</g>' : '';
    return '<svg viewBox="0 0 800 400" preserveAspectRatio="xMidYMid slice" role="img" aria-label="' + UI.esc(CERITA[t][0] + '. ' + mekar + ' dari 10 bunga mekar, ' + isiBatu + ' dari 12 batu pijakan terisi.') + '">' +
      '<defs><linearGradient id="langit-adegan" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + langit[0] + '"/><stop offset="1" stop-color="' + langit[1] + '"/></linearGradient></defs>' +
      '<rect width="800" height="400" fill="url(#langit-adegan)"/>' + surya + awan(60, 40, 0) + awan(430, 70, 2) +
      '<path d="M0 260Q180 180 400 250T800 230V400H0Z" fill="' + tanah[0] + '"/><path d="M0 316Q240 262 480 310T800 292V400H0Z" fill="' + tanah[1] + '"/>' +
      '<g transform="translate(170 306)">' + pohon(t, h.materi) + '</g>' + gembor + kuntum + batu +
      '<g transform="translate(' + (t === 'siram' || t === 'benih' ? 324 : 520) + ' 238)"><g class="g bawah ' + (t === 'mekar' ? 'a-pantul' : 'a-layang') + '">' + anak(siswa.jenis_kelamin, t === 'mekar' || t === 'tumbuh') + '</g></g>' +
      (t === 'mekar' ? kupu(380, 160, '#e2735d', 0) + kupu(600, 190, '#8d5a97', 1) + kupu(250, 80, '#f2b632', 2) : t === 'tumbuh' ? kupu(600, 180, '#f2a7b5', 0) : '') + '</svg>';
  }

  /** Pasang adegan; ketuk gambar untuk memutar geraknya lagi. */
  function pasang(wadah, d, siswa) {
    var h = baca(d), c = CERITA[h.tahap];
    var angka = [
      ['harian', d.materi.sesi ? d.materi.sesi + ' hari' : 'Belum ada', 'catatan belajar bulan ini (pohon)'],
      ['kaih', d.kaih.centang + ' ceklis', 'dari ' + d.kaih.maks + ' kebiasaan sampai hari ini (bunga)'],
      ['rapor', d.hadir.total ? d.hadir.H + ' dari ' + d.hadir.total : 'Belum ada', 'hari hadir di sekolah (batu pijakan)']
    ];
    wadah.innerHTML = '<section class="adegan" data-tahap="' + h.tahap + '"><div class="adegan-gambar">' + svg(h, siswa) + '</div><div class="adegan-teks"><h2>' + c[0] + '</h2><p>' + c[1] + '</p>' +
      '<div class="adegan-angka">' + angka.map(function (a) { return '<button type="button" data-ke="' + a[0] + '"><b>' + a[1] + '</b><small>' + a[2] + '</small></button>'; }).join('') + '</div>' +
      '<button type="button" class="teks-tbl putar-lagi">Putar adegan lagi</button></div></section>';
    var gambar = wadah.querySelector('.adegan-gambar');
    var ulang = function () { gambar.innerHTML = svg(h, siswa); };
    gambar.onclick = ulang;
    wadah.querySelector('.putar-lagi').onclick = ulang;
    wadah.querySelectorAll('[data-ke]').forEach(function (b) {
      b.onclick = function () { document.querySelector('.menu [data-hal="' + b.dataset.ke + '"]').click(); };
    });
  }

  function pot(m, i) {
    var atas = m.materi
      ? '<g class="mahkota" style="--i:' + i + '">' + [0, 60, 120, 180, 240, 300].map(function (a) { return '<ellipse cx="31" cy="13" rx="7" ry="11" fill="' + ['#f2a7b5', '#e2735d', '#c9a0dc', '#f4c04f'][i % 4] + '" transform="rotate(' + a + ' 31 24)"/>'; }).join('') +
        '<circle cx="31" cy="24" r="8" fill="#fbe7a1"/><path d="M27 23h1M34 23h1M28 27q3 3 6 0" stroke="#33241c" stroke-width="2" fill="none" stroke-linecap="round"/></g>'
      : '<g class="mahkota" style="--i:' + i + '"><ellipse cx="31" cy="26" rx="6" ry="9" fill="' + (m.hadir ? '#7cb56c' : '#c9c5b2') + '"/></g>';
    return '<svg viewBox="0 0 62 66" aria-hidden="true"><path d="M31 46V26" stroke="#3f7a4c" stroke-width="3"/>' +
      (m.hadir ? '<path d="M31 42q-14 -10 -18 0q9 8 18 0M31 38q14 -10 18 0q-9 8 -18 0" fill="#5f9e63"/>' : '') + atas +
      '<path d="M18 46h26l-4 18H22Z" fill="#c9603f"/><rect x="15" y="44" width="32" height="6" rx="3" fill="#a84c30"/></svg>';
  }

  function taman(wadah, d, idAktif, saatPilih) {
    var n = d.murid.length, terisi = d.murid.filter(function (m) { return m.materi; }).length;
    if (!n) return;
    var pesan = !d.hari_sekolah ? 'Hari ini libur. Taman beristirahat.'
      : terisi === n ? 'Semua bunga mekar. Catatan materi hari ini lengkap!'
      : terisi + ' dari ' + n + ' anak sudah punya catatan materi hari ini.';
    wadah.innerHTML = '<section class="kartu"><h2>Taman kelas hari ini</h2><p>' + pesan + '</p><div class="taman">' + d.murid.map(function (m, i) {
      var status = m.materi ? 'materi tercatat' : m.hadir ? 'hadir tercatat, materi belum' : 'belum ada catatan';
      return '<button type="button" class="pot" data-id="' + UI.esc(m.siswa_id) + '" aria-pressed="' + (m.siswa_id === idAktif) + '" title="' + status + '">' + pot(m, i) +
        '<span>' + UI.esc(m.nama_anak.split(' ')[0]) + '</span><span class="lompat">' + status + '</span></button>';
    }).join('') + '</div><p class="catatan">Kuncup abu-abu: belum ada catatan. Berdaun: kehadiran tercatat. Mekar: materi tercatat.</p></section>';
    wadah.querySelectorAll('.pot').forEach(function (b) { b.onclick = function () { saatPilih(b.dataset.id); }; });
  }

  var WARNA_KAIH = ['#f2b632', '#176238', '#e2735d', '#7cb56c', '#3f7fb5', '#f2a7b5', '#8d5a97'];

  function kelopak() {
    return '<svg class="kelopak" viewBox="-75 -75 150 150" aria-hidden="true">' + WARNA_KAIH.map(function (w, i) {
      return '<g transform="rotate(' + bulat(i * 360 / 7) + ')"><path class="daun-kaih" style="--warna:' + w + '" d="M0 -14C-28 -30 -24 -70 0 -70C24 -70 28 -30 0 -14Z"/></g>';
    }).join('') + '<g class="wajah"><circle r="24" fill="#fbe7a1"/><circle cx="-8" cy="-4" r="3" fill="#33241c"/><circle cx="8" cy="-4" r="3" fill="#33241c"/><path d="M-9 6Q0 15 9 6" fill="none" stroke="#33241c" stroke-width="3" stroke-linecap="round"/></g></svg>';
  }

  function isiKelopak(form) {
    var gambar = form.querySelector('.kelopak'), kotak = form.querySelectorAll('input[type=checkbox]'), n = 0;
    kotak.forEach(function (k, i) {
      gambar.querySelectorAll('.daun-kaih')[i].classList.toggle('isi', k.checked);
      if (k.checked) n++;
    });
    gambar.classList.toggle('penuh', n === 7);
  }

  return { baca: baca, pasang: pasang, taman: taman, kelopak: kelopak, isiKelopak: isiKelopak };
})();
