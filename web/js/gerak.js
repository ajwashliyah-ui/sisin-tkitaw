/** Penanda tab yang meluncur, transisi tata letak (FLIP), dan perayaan setelah menyimpan. */
var Gerak = (function () {
  var reduksi = window.matchMedia('(prefers-reduced-motion: reduce)');
  var jejak = {}, antre = false;

  function penanda(wadah) {
    var aktif = wadah.querySelector(':scope > [aria-pressed=true], :scope > [aria-current=page]');
    var p = wadah.querySelector(':scope > .tab-penanda');
    if (!aktif || !aktif.offsetWidth) { if (p) p.remove(); wadah.classList.remove('berpenanda'); return; }
    // Halaman sering digambar ulang, jadi posisi lama diingat berdasarkan isi tombolnya.
    var kunci = Array.from(wadah.querySelectorAll(':scope > button')).map(function (b) { return b.textContent; }).join('|');
    var gaya = 'width:' + aktif.offsetWidth + 'px;height:' + aktif.offsetHeight + 'px;transform:translate(' + aktif.offsetLeft + 'px,' + aktif.offsetTop + 'px)';
    if (!p) {
      p = document.createElement('i');
      p.className = 'tab-penanda';
      p.setAttribute('aria-hidden', 'true');
      p.style.cssText = jejak[kunci] || gaya;
      wadah.appendChild(p);
      wadah.classList.add('berpenanda');
      p.getBoundingClientRect();
    }
    p.style.cssText = jejak[kunci] = gaya;
  }

  function segarkan() {
    antre = false;
    document.querySelectorAll('.tab, .menu').forEach(penanda);
  }

  function jadwalkan() {
    if (!antre) { antre = true; requestAnimationFrame(segarkan); }
  }

  /** Jalankan ubah(), lalu luncurkan tiap elemen [data-flip] dari posisi lama ke posisi barunya. */
  function flip(akar, ubah) {
    var awal = {};
    akar.querySelectorAll('[data-flip]').forEach(function (n) { awal[n.dataset.flip] = n.getBoundingClientRect(); });
    ubah();
    if (reduksi.matches) return;
    akar.querySelectorAll('[data-flip]').forEach(function (n) {
      var a = awal[n.dataset.flip];
      if (!a) return;
      var b = n.getBoundingClientRect(), dx = a.left - b.left, dy = a.top - b.top;
      if (!dx && !dy) return;
      n.animate([{ transform: 'translate(' + dx + 'px,' + dy + 'px)' }, { transform: 'none' }],
        { duration: 550, easing: getComputedStyle(n).getPropertyValue('--pegas-mantap').trim() || 'ease-out' });
    });
  }

  // Si Tunas: biji yang baru berdaun, maskot kecil penyemangat.
  var TUNAS = '<svg class="tunas" viewBox="0 0 100 118"><path d="M50 40C50 24 50 20 52 14" stroke="#176238" stroke-width="5" fill="none" stroke-linecap="round"/>' +
    '<path d="M51 20C40 2 20 6 16 10C24 28 42 28 51 20Z" fill="#5f9e63"/><path d="M52 16C60 -2 82 0 88 4C82 24 62 26 52 16Z" fill="#7cb56c"/>' +
    '<path d="M50 34C80 34 90 62 86 82C82 104 66 112 50 112C34 112 18 104 14 82C10 62 20 34 50 34Z" fill="#e9b96e"/>' +
    '<circle cx="37" cy="70" r="4.5" fill="#33241c"/><circle cx="63" cy="70" r="4.5" fill="#33241c"/><circle cx="28" cy="82" r="6" fill="#ee9b8f"/><circle cx="72" cy="82" r="6" fill="#ee9b8f"/>' +
    '<path d="M40 82Q50 94 60 82" stroke="#33241c" stroke-width="3.5" fill="none" stroke-linecap="round"/></svg>';

  function rayakan(ucapan, meriah) {
    if (reduksi.matches) return;
    var lama = document.querySelector('.rayakan');
    if (lama) lama.remove();
    var warna = ['#7cb56c', '#f2b632', '#e2735d', '#f2a7b5', '#5f9e63'], daun = '';
    for (var i = 0; i < (meriah ? 36 : 12); i++) {
      daun += '<i style="left:' + (Math.random() * 96) + '%;background:' + warna[i % 5] + ';--tunda:' + (Math.random() * 0.6).toFixed(2) + 's;--geser:' + Math.round(Math.random() * 120 - 60) + 'px"></i>';
    }
    var d = document.createElement('div');
    d.className = 'rayakan';
    d.setAttribute('aria-hidden', 'true');
    d.innerHTML = daun + '<p class="ucap">' + UI.esc(ucapan) + '</p>' + TUNAS;
    document.body.appendChild(d);
    setTimeout(function () { d.remove(); }, 3000);
  }

  var UCAPAN = {
    saveHadir: 'Kehadiran tercatat. Terima kasih, Ustazah dan Ustaz.',
    saveMateriHarian: 'Satu langkah belajar tercatat.',
    saveCatatan: 'Catatan sampai ke Ayah Bunda.',
    saveAnekdot: 'Momen berharga tersimpan.',
    saveKarya: 'Karya anak masuk galeri.',
    saveCeklis: 'Capaian tercatat.',
    saveAntro: 'Pertumbuhan tercatat.',
    saveKaihHari: 'Kebiasaan baik hari ini tercatat.',
    saveKaihFoto: 'Fotonya manis, sudah tersimpan.',
    saveKeputusan: 'Keputusan kelas tersimpan.'
  };

  window.addEventListener('tersimpan', function (e) {
    var a = e.detail.aksi, penuh = a === 'saveKaihHari' && e.detail.isi.aspek.length === 7;
    if (UCAPAN[a]) rayakan(penuh ? 'Tujuh dari tujuh! Hebat sekali.' : UCAPAN[a], penuh);
  });
  document.addEventListener('DOMContentLoaded', function () {
    new MutationObserver(jadwalkan).observe(document.getElementById('app'), { subtree: true, childList: true, attributes: true, attributeFilter: ['aria-pressed', 'aria-current'] });
    window.addEventListener('resize', jadwalkan);
    if (document.fonts) document.fonts.ready.then(jadwalkan);
  });

  // Si Tunas di dialog masuk: melirik saat username diketik, menutup mata saat password diisi.
  var PENGINTIP = '<svg class="pengintip" viewBox="0 0 120 104" aria-hidden="true">' +
    '<path d="M60 30C60 18 60 15 62 10" stroke="#176238" stroke-width="4" fill="none" stroke-linecap="round"/>' +
    '<path d="M61 15C52 0 34 3 30 6C37 20 52 21 61 15Z" fill="#5f9e63"/><path d="M62 12C69 -1 87 0 92 3C87 18 71 20 62 12Z" fill="#7cb56c"/>' +
    '<path d="M60 26C88 26 98 52 94 70C90 90 76 100 60 100C44 100 30 90 26 70C22 52 32 26 60 26Z" fill="#e9b96e"/>' +
    '<g class="mata"><circle cx="47" cy="60" r="4.5" fill="#33241c"/><circle cx="73" cy="60" r="4.5" fill="#33241c"/></g>' +
    '<circle cx="38" cy="72" r="5.5" fill="#ee9b8f"/><circle cx="82" cy="72" r="5.5" fill="#ee9b8f"/>' +
    '<path d="M51 76Q60 85 69 76" stroke="#33241c" stroke-width="3" fill="none" stroke-linecap="round"/>' +
    '<path class="tangan kiri" d="M28 60C36 46 56 48 58 62C50 72 34 72 28 60Z" fill="#5f9e63"/>' +
    '<path class="tangan kanan" d="M92 60C84 46 64 48 62 62C70 72 86 72 92 60Z" fill="#7cb56c"/></svg>';

  function pengintip(dialog) {
    var judul = dialog.querySelector('h2'), nama = dialog.querySelector('[name="username"]'), sandi = dialog.querySelector('[name="password"]');
    judul.insertAdjacentHTML('beforebegin', PENGINTIP);
    var tunas = dialog.querySelector('.pengintip');
    sandi.closest('label').insertAdjacentHTML('afterend', '<label class="saklar"><input type="checkbox" class="lihat-sandi"> Tampilkan password</label>');
    var lihat = dialog.querySelector('.lihat-sandi'), diSandi = false;
    function atur() {
      sandi.type = lihat.checked ? 'text' : 'password';
      tunas.classList.toggle('tutup', diSandi && !lihat.checked);
      tunas.classList.toggle('intip', lihat.checked);
    }
    nama.addEventListener('input', function () { tunas.style.setProperty('--lirik', Math.min(nama.value.length, 14) - 7 + 'px'); });
    sandi.addEventListener('focus', function () { diSandi = true; atur(); });
    sandi.addEventListener('blur', function () { diSandi = false; atur(); });
    lihat.addEventListener('change', atur);
  }

  return { flip: flip, rayakan: rayakan, pengintip: pengintip };
})();
