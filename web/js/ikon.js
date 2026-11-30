/** Ikon menu bergambar, digambar sendiri dengan warna sekolah. */
var Ikon = (function () {
  var G = '#33241c', HIJAU = '#7cb56c', TUA = '#4f8f58', EMAS = '#f6c24a', BATA = '#e2735d', PIPI = '#ee9b8f', LANGIT = '#a9d3ee', KRIM = '#fff4d6', KAYU = '#e9b96e';

  function bentuk(d, warna) { return '<path d="' + d + '" fill="' + warna + '"/>'; }
  function bulat(x, y, r, warna) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + warna + '"/>'; }
  function garis(d) { return '<path d="' + d + '" fill="none"/>'; }
  // Mata, pipi, dan senyum; semua ikon memakai wajah yang sama agar terasa satu keluarga.
  function wajah(x, y) {
    return '<g stroke="none">' + bulat(x - 3.4, y, 1.25, G) + bulat(x + 3.4, y, 1.25, G) + bulat(x - 5.4, y + 2.4, 1.4, PIPI) + bulat(x + 5.4, y + 2.4, 1.4, PIPI) + '</g>' +
      '<path d="M' + (x - 1.8) + ' ' + (y + 2.2) + 'q1.8 2 3.6 0" fill="none" stroke-width="1.2"/>';
  }

  var GAMBAR = {
    // Buku terbuka
    harian: bentuk('M3 7Q10 4 16 8Q22 4 29 7V26Q22 23 16 27Q10 23 3 26Z', KRIM) + garis('M16 8V27') + bentuk('M20 5.8h4V14l-2-1.8-2 1.8Z', BATA) + wajah(9.5, 15),
    // Kalender
    hadir: bentuk('M4 7h24v21H4Z', KRIM) + bentuk('M4 7h24v6H4Z', BATA) + garis('M10 4v6M22 4v6') + wajah(16, 18.5),
    // Pensil
    asesmen: bentuk('M10 4h12v19l-6 7-6-7Z', EMAS) + bentuk('M10 4h12v5H10Z', PIPI) + bentuk('M13 26.5l3 3.5 3-3.5Z', G) + wajah(16, 15),
    // Piagam dengan pita
    capaian: bentuk('M12 20l-3 10 5-2.5 3 3.5 1-9Z', BATA) + bentuk('M20 20l3 10-5-2.5-3 3.5-1-9Z', BATA) + bentuk('M5 13a11 11 0 1 0 22 0a11 11 0 1 0-22 0Z', EMAS) + wajah(16, 12.5),
    // Palet lukis
    ekskul: bentuk('M16 4C8 4 3 9 3 16s6 12 12 12c3 0 3-2 2.500-4s1-3 3.500-3h4c3 0 4-2 4-5 0-7-6-12-13-12Z', KRIM) + bentuk('M7 12a2.500 2.500 0 1 0 5 0a2.500 2.500 0 1 0-5 0Z', BATA) + bentuk('M15 8.500a2.500 2.500 0 1 0 5 0a2.500 2.500 0 1 0-5 0Z', EMAS) + bentuk('M22 13a2.500 2.500 0 1 0 5 0a2.500 2.500 0 1 0-5 0Z', HIJAU) + wajah(12, 19),
    // Tunas dalam pot
    tumbuh: garis('M16 17V9') + bentuk('M16 11Q9 2 4 6Q7 14 16 11Z', TUA) + bentuk('M16 10Q21 1 28 4Q26 13 16 10Z', HIJAU) + bentuk('M7 17h18l-2.5 12h-13Z', BATA) + wajah(16, 21.5),
    // Matahari untuk kebiasaan harian
    kaih: garis('M16 2v4M16 26v4M2 16h4M26 16h4M6 6l3 3M23 23l3 3M26 6l-3 3M9 23l-3 3') + bulat(16, 16, 9, EMAS) + wajah(16, 14.5),
    // Gambar karya dalam bingkai
    karya: bentuk('M3 5h26v22H3Z', KAYU) + bentuk('M6.5 8.5h19v15h-19Z', LANGIT) + bulat(20.5, 12.5, 2.5, EMAS) + bentuk('M6.5 23.5Q12 12 18 23.5Z', HIJAU) + bentuk('M13 23.5Q20 14 25.500 23.5Z', TUA),
    // Bintang
    rapor: bentuk('M16 3l3.8 7.8 8.5 1.2-6.2 6 1.5 8.5-7.6-4-7.6 4 1.5-8.5-6.2-6 8.5-1.2Z', EMAS) + wajah(16, 15),
    // Topi wisuda
    naik: bentuk('M8 13v10q8 6 16 0V13Z', TUA) + bentuk('M16 3L31 11 16 18 1 11Z', HIJAU) + garis('M27 12.5v9') + bulat(27, 23, 2, EMAS) + '<g transform="translate(0 6)">' + bentuk('M10 12h12v8q-6 3-12 0Z', KRIM) + wajah(16, 14.5) + '</g>',
    // Balon percakapan
    ulasan: bentuk('M12 3h17v14h-3l1 5-6-5h-9Z', LANGIT) + bentuk('M3 11h19v14h-9l-7 5 1.500-5H3Z', KRIM) + wajah(12.5, 16.500),
    // Papan jepit
    rekap: bentuk('M5 6h22v24H5Z', KAYU) + bentuk('M8 9h16v18H8Z', KRIM) + bentuk('M11 3h10v6H11Z', TUA) + wajah(16, 16) + garis('M11 24h10'),
    // Kunci
    akun: bentuk('M17 14h12v5h-3v4h-4v-4h-5Z', KAYU) + bulat(11, 16, 9, EMAS) + wajah(11, 14.500),
    // Dua anak
    siswa: bulat(22, 14, 7.500, KAYU) + bentuk('M14.500 13q1-8 8-8t7 8q-7-1-9-4q-2 4-6 4Z', G) + bentuk('M3 18q0-13 9.500-13T22 18l1 10H2Z', HIJAU) + bulat(12.500, 18, 8, KRIM) + wajah(12.500, 17),
    // Gedung sekolah berbendera
    kelas: garis('M16 8V2') + bentuk('M16 2h7l-2 2 2 2h-7Z', BATA) + bentuk('M5 15h22v14H5Z', KRIM) + bentuk('M2 16L16 7l14 9Z', BATA) + wajah(16, 20) + bentuk('M13 29v-3q3-2.500 6 0v3Z', TUA),
    // Tumpukan buku
    master: bentuk('M5 22h23v7H5Z', TUA) + bentuk('M3 15h22v7H3Z', EMAS) + bentuk('M7 4h20v11H7Z', BATA) + wajah(17, 8),
    // Roda gigi
    atur: bentuk('M13 2h6l1 4 3 1.500 4-2 3 5.500-3 2.500v5l3 2.500-3 5.500-4-2-3 1.500-1 4h-6l-1-4-3-1.500-4 2-3-5.500 3-2.500v-5L2 11l3-5.500 4 2L12 6Z', LANGIT) + bulat(16, 16, 7.500, KRIM) + wajah(16, 15)
  };

  function buat(nama) {
    return '<svg class="ikon" viewBox="0 0 32 32" aria-hidden="true" stroke="' + G + '" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">' + GAMBAR[nama] + '</svg>';
  }

  return { buat: buat };
})();
