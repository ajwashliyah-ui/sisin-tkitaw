/* Gerak bergaya pegas (meniru spring dan layout transition framer-motion) tanpa pustaka.
   Kelas pakai ulang: .kartu, .tab-btn, .gerak-pegas, .gerak-tekan. Aman dipadukan dengan utilitas Tailwind. */
:root{--pegas-lentur:cubic-bezier(.34,1.56,.64,1);--pegas-mantap:cubic-bezier(.22,1.2,.36,1)}
@supports (animation-timing-function:linear(0,1)){
  :root{
    --pegas-lentur:linear(0,0.085,0.289,0.54,0.781,0.978,1.114,1.186,1.205,1.185,1.142,1.09,1.041,1.002,0.975,0.961,0.958,0.963,0.972,0.982,0.992,1,1.005,1.008,1.009,1.008,1.006,1.003,1.001,1,0.999,0.998,0.998,0.998,0.999,0.999,1,1,1,1,1);
    --pegas-mantap:linear(0,0.031,0.108,0.212,0.328,0.444,0.555,0.655,0.742,0.815,0.875,0.923,0.959,0.986,1.005,1.017,1.024,1.028,1.028,1.027,1.025,1.022,1.018,1.015,1.012,1.009,1.007,1.005,1.003,1.002,1.001,1,0.999,0.999,0.999,0.999,0.999,0.999,0.999,0.999,1)
  }
}
.gerak-pegas{transition:transform .55s var(--pegas-lentur)}
.gerak-tekan:active,.chip:active,.tbl:active,.tab-btn:active,.segmen label:active span,.skala label:active span{transform:scale(.93)}

.halaman .kartu{animation:kartu-masuk .6s var(--pegas-mantap) backwards}
.halaman .kartu:nth-of-type(2){animation-delay:.07s}.halaman .kartu:nth-of-type(3){animation-delay:.14s}.halaman .kartu:nth-of-type(n+4){animation-delay:.2s}
@keyframes kartu-masuk{from{opacity:0;transform:translateY(22px) scale(.97)}}

.tab,.menu{isolation:isolate}
.tab{position:relative}
.tab-btn,.tab button{position:relative;z-index:1;transition:transform .45s var(--pegas-lentur),color .2s,border-color .2s}
/* Penanda aktif meluncur antar tombol, sehingga latar tombolnya sendiri dikosongkan. */
.tab.berpenanda [aria-pressed=true]{background:transparent}
.menu.berpenanda [aria-current=page]{background:transparent}
.tab-penanda{position:absolute;left:0;top:0;z-index:0;pointer-events:none;border-radius:var(--r);background:var(--daun);transition:transform .55s var(--pegas-mantap),width .55s var(--pegas-mantap),height .3s}
.menu button{position:relative;z-index:1}
.menu button svg{transition:transform .5s var(--pegas-lentur)}
.menu [aria-current=page] svg{transform:scale(1.12);animation:goyang .7s ease-in-out}
.menu button:hover svg{transform:rotate(-8deg) scale(1.1)}
@keyframes goyang{25%{transform:rotate(-12deg) scale(1.18)}55%{transform:rotate(9deg) scale(1.16)}80%{transform:rotate(-4deg) scale(1.13)}}
@media (prefers-reduced-motion:reduce){.menu svg{animation:none!important}}

.chip{transition:transform .45s var(--pegas-lentur),background-color .15s}
.chip[aria-pressed=true]{animation:letup .45s var(--pegas-lentur)}
.segmen span,.skala span{transition:transform .45s var(--pegas-lentur),background-color .15s}
.segmen input:checked+span{animation:letup .45s var(--pegas-lentur)}
.ceklis input:checked{animation:letup .5s var(--pegas-lentur)}
@keyframes letup{from{transform:scale(.8)}}
.tbl{transition:transform .45s var(--pegas-lentur),background-color .15s}
@media (hover:hover){
  .tbl:hover,.chip:hover,.tab-btn:hover{transform:translateY(-2px)}
  .galeri figure img,.tips article{transition:transform .55s var(--pegas-lentur)}
  .galeri figure:hover img{transform:rotate(-1.5deg) scale(1.03)}
  .tips article:hover{transform:translateY(-6px)}
}

/* Perayaan sesaat setelah data tersimpan. */
.rayakan{position:fixed;inset:0;z-index:55;pointer-events:none;overflow:hidden}
.rayakan .tunas{position:absolute;right:max(12px,4vw);bottom:128px;width:112px;animation:tunas-muncul 2.6s var(--pegas-mantap) both}
.rayakan .ucap{position:absolute;right:max(104px,calc(4vw + 92px));bottom:196px;max-width:min(220px,55vw);padding:8px 14px;border-radius:16px 16px 2px 16px;background:var(--putih);border:2px solid var(--hijau);font:600 .95rem/1.3 var(--judul);animation:tunas-muncul 2.6s .08s var(--pegas-mantap) both}
.rayakan i{position:absolute;top:-24px;width:14px;height:18px;border-radius:80% 0 80% 0;animation:gugur 2.2s ease-in var(--tunda) both}
@keyframes tunas-muncul{0%{opacity:0;transform:translateY(60px) scale(.6)}18%,82%{opacity:1;transform:none}100%{opacity:0;transform:translateY(30px)}}
@keyframes gugur{0%{opacity:0;transform:translate(0,0) rotate(0)}15%{opacity:1}100%{opacity:0;transform:translate(var(--geser),78vh) rotate(320deg)}}

/* Adegan tumbuh di beranda orang tua. */
.adegan{margin:0 0 20px;border-radius:var(--r-besar);overflow:hidden;border:1px solid var(--garis);background:var(--putih)}
.adegan svg{display:block;width:100%;height:auto;aspect-ratio:2/1}
.adegan .g{transform-box:fill-box;transform-origin:center}
.adegan .bawah{transform-origin:50% 100%}
.adegan .a-tumbuh{animation:tumbuh .9s var(--pegas-lentur) calc(var(--i,0)*.07s) backwards}
.adegan .a-layang{animation:layang 2.4s ease-in-out calc(var(--i,0)*.25s) 5}
.adegan .a-goyang{animation:goyang 2.4s ease-in-out calc(var(--i,0)*.15s) 4}
.adegan .a-pantul{animation:pantul .9s ease-in-out .6s 5}
.adegan .a-tetes{animation:tetes 1.1s ease-in calc(var(--i)*.28s) 6 both}
.adegan .a-sinar{animation:putar 9s linear 2}
.adegan .a-terbang{animation:terbang 7s ease-in-out calc(var(--i)*.6s) 2 both}
@keyframes tumbuh{from{opacity:0;transform:scale(0)}}
@keyframes terbang{0%{transform:translate(0,0)}25%{transform:translate(38px,-22px)}50%{transform:translate(70px,4px)}75%{transform:translate(30px,18px)}100%{transform:translate(0,0)}}
.adegan-teks{padding:14px 18px 16px}.adegan-teks h2{margin-bottom:.2em}
.adegan-angka{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;margin-top:10px}
.adegan-angka button{min-height:58px;padding:8px 12px;text-align:left;border:2px solid var(--garis);border-radius:var(--r);background:#fff;color:inherit;font:inherit;cursor:pointer;transition:transform .45s var(--pegas-lentur)}
.adegan-angka button:hover{transform:translateY(-3px)}
.adegan-angka b{display:block;font:600 1.15rem/1.2 var(--judul);color:var(--hijau)}.adegan-angka small{color:var(--redup)}

/* Taman kelas: satu pot untuk tiap anak. */
.taman{display:grid;grid-template-columns:repeat(auto-fill,minmax(84px,1fr));gap:6px}
.pot{display:flex;flex-direction:column;align-items:center;min-height:100px;padding:4px 2px;border:2px solid transparent;border-radius:var(--r);background:none;color:inherit;font:800 .75rem/1.2 'Nunito Sans',sans-serif;cursor:pointer;transition:transform .45s var(--pegas-lentur)}
.pot:hover{transform:translateY(-4px)}.pot[aria-pressed=true]{border-color:var(--hijau);background:var(--daun)}
.pot svg{width:62px;height:66px;overflow:visible}
.pot .mahkota{transform-origin:31px 24px;animation:tumbuh .8s var(--pegas-lentur) calc(var(--i)*.06s) backwards}
.pot:hover .mahkota{animation:goyang .8s ease-in-out}

/* Kelopak 7 KAIH terisi mengikuti ceklis. */
.kelopak{display:block;width:150px;height:150px;margin:0 auto 6px;overflow:visible}
.kelopak .daun-kaih{fill:#ece8d6;transform-origin:0 0;transform:scale(.72);transition:transform .6s var(--pegas-lentur),fill .25s}
.kelopak .daun-kaih.isi{fill:var(--warna);transform:scale(1)}
.kelopak .wajah{transform-origin:0 0;transition:transform .5s var(--pegas-lentur)}.kelopak.penuh .wajah{transform:scale(1.18)}

/* Papan pindah kelas. */
.papan{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:14px;margin-bottom:20px}
.lajur{display:flex;flex-direction:column;padding:14px;border:2px solid var(--garis);border-radius:var(--r-besar);background:var(--putih);transition:transform .45s var(--pegas-lentur),border-color .2s,background-color .2s}
.lajur.tuju{border-color:var(--hijau);background:var(--daun);transform:scale(1.02)}
.lajur header{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:4px}
.lajur h3{margin:0}.lajur p{margin:0 0 8px;font-size:.82rem;color:var(--redup)}
.lajur ul{list-style:none;flex:1;margin:0 0 14px;padding:0;min-height:56px;display:flex;flex-direction:column;gap:8px}
.lajur ul:empty::before{content:'Belum ada murid';display:grid;place-items:center;min-height:56px;border:2px dashed var(--garis);border-radius:var(--r);color:var(--redup);font-size:.85rem}
.lajur .baris-aksi{padding-top:12px;border-top:1px solid var(--garis)}
.lajur .baris-aksi .tbl{flex:1;min-height:42px}
.murid-kartu{display:flex;align-items:center;gap:4px;padding:4px 4px 4px 10px;border:2px solid var(--garis);border-radius:var(--r);background:#fff}
.murid-kartu label{display:flex;flex:1;min-width:0;align-items:center;gap:10px;min-height:44px;font-size:.95rem;font-weight:700;line-height:1.3;overflow-wrap:anywhere;cursor:pointer}
.murid-kartu input{width:22px;height:22px;min-height:0;flex:none;accent-color:var(--hijau)}
.pegangan{display:grid;place-items:center;width:38px;height:44px;flex:none;border:0;background:none;color:var(--redup);cursor:grab;touch-action:none}
.pegangan svg{width:20px;height:20px;fill:currentColor}
.murid-kartu.terangkat{opacity:.35}
.hantu{position:fixed;z-index:70;pointer-events:none;padding:10px 16px;border-radius:var(--r);background:var(--hijau);color:#fff;font-weight:800;box-shadow:0 12px 24px #0004;transform:translate(-50%,-120%) rotate(-3deg)}
.bilah-pindah{position:sticky;bottom:74px;z-index:15;display:flex;flex-wrap:wrap;align-items:flex-end;gap:10px;padding:12px;border:2px solid var(--hijau);border-radius:var(--r);background:var(--putih)}
.bilah-pindah .isian{flex:1 1 160px;margin:0}
@media (min-width:768px){.bilah-pindah{bottom:12px}}

.putusan{align-items:center}.putusan .segmen{flex:1 1 250px;max-width:330px}.putusan select{flex:0 1 180px}
.segmen.putus label span{min-height:48px}
.tbl.bahaya-polos{background:transparent;border-color:var(--bata);color:var(--bata)}.tbl.bahaya-polos:hover{background:#f8dcd6}
.sel-aksi{white-space:nowrap}
.langkah-masuk{margin:0 0 14px;padding:10px 12px;border-radius:var(--r);background:var(--daun);font-size:.9rem}
.teks-tbl{border:0;background:none;padding:10px 0;min-height:44px;color:var(--hijau-tua);font:800 .88rem 'Nunito Sans',sans-serif;text-decoration:underline;cursor:pointer}

.burung{animation:melintas 9s linear calc(var(--i)*.8s) 2 both}
@keyframes melintas{from{transform:translateX(-160px)}to{transform:translateX(1360px)}}
/* Di HP baris tabel admin ditumpuk agar tombol Ubah dan Hapus selalu terlihat. */
@media (max-width:640px){
  table.tumpuk thead{display:none}
  table.tumpuk,table.tumpuk tbody,table.tumpuk tr,table.tumpuk td{display:block;width:100%}
  table.tumpuk tr{padding:10px 0;border-bottom:1px solid var(--garis)}
  table.tumpuk td{border:0;padding:1px 0;overflow-wrap:anywhere}
  table.tumpuk td[data-label]::before{content:attr(data-label) ': ';color:var(--redup);font-size:.82rem}
  table.tumpuk td.sel-aksi{padding-top:6px}
}
.pintas{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px}
.pilih-murid{list-style:none;margin:0 0 14px;padding:0 8px;max-height:min(40vh,320px);overflow:auto;border:2px solid var(--garis);border-radius:var(--r)}
.pilih-murid li+li{border-top:1px solid var(--garis)}
.pilih-murid label{display:flex;align-items:center;gap:12px;min-height:52px;cursor:pointer}
.pilih-murid input{width:22px;height:22px;min-height:0;flex:none;accent-color:var(--hijau)}
.pilih-murid small{display:block;color:var(--redup)}
.hasil-akun td{user-select:all}
.slip-lembar{display:grid;grid-template-columns:1fr 1fr;gap:4mm;font:10pt/1.45 'Nunito Sans',sans-serif;color:#000}
.slip{padding:4mm;border:1px dashed #555;break-inside:avoid;overflow-wrap:anywhere}.slip p{margin:2mm 0}
.murid-kartu[hidden]{display:none}
label.tbl{position:relative}input.berkas{position:absolute;left:0;bottom:0;width:1px;height:1px;min-height:0;padding:0;border:0;opacity:0;pointer-events:none}
label.tbl:focus-within{outline:3px solid var(--emas);outline-offset:2px}
.peringatan{padding:10px 12px;border:2px solid var(--bata);border-radius:var(--r)}
.pengintip{display:block;width:104px;margin:-6px auto 4px;overflow:visible}
.pengintip .mata{transform:translateX(calc(var(--lirik,0px)*.6));transition:transform .15s}
.pengintip .tangan{transform:translateY(34px);transition:transform .45s cubic-bezier(.34,1.56,.64,1)}
.pengintip.tutup .tangan{transform:translateY(0)}
.pengintip.intip .tangan.kiri{transform:translateY(0)}.pengintip.intip .tangan.kanan{transform:translateY(34px)}
.ttd-daftar{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:18px}
.ttd-kolom h3{margin:0 0 6px;font-size:1rem}
.ttd-kertas{display:flex;align-items:center;justify-content:center;height:110px;margin-bottom:8px;padding:8px;border:2px dashed var(--garis);border-radius:var(--r);background:#fff}
.ttd-kertas img{max-width:100%;max-height:100%}.ttd-kertas p{color:var(--redup);font-size:.9rem}
.ttd-kertas img.tergores{animation:gores .9s ease-out both}
@keyframes gores{from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(0 0 0 0)}}
.daftar-sandi code{font-size:1rem;font-weight:700;user-select:all}
@media (prefers-reduced-motion:reduce){.pengintip *,.ttd-kertas img.tergores{transition:none;animation:none}}
dialog.lebar{width:min(920px,100% - 16px);max-height:94vh;padding:16px}
dialog.lebar[open] form{display:flex;flex-direction:column;max-height:calc(94vh - 36px)}
.imp-daftar{flex:1;min-height:120px;overflow:auto;border:1px solid var(--garis);border-radius:var(--r)}
.imp-daftar header{position:sticky;top:0;z-index:1;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;padding:8px 12px;background:var(--daun)}
.imp-daftar h3{margin:0;font-size:1rem}.imp-daftar header label{font-size:.85rem;font-weight:700}
.imp-daftar header select,.imp-kelas select{width:100%;min-height:40px;padding:4px 8px;font-size:.92rem}.imp-daftar header select{width:auto;min-height:34px}
.imp-daftar ul{list-style:none;margin:0;padding:0}
.imp-baris{display:grid;grid-template-columns:24px minmax(0,1fr);gap:4px 12px;align-items:center;padding:12px;border-bottom:1px solid var(--garis)}
.imp-baris>*:not(input){grid-column:2}
.imp-baris>input{grid-row:1;width:22px;height:22px;min-height:0;accent-color:var(--hijau)}
.imp-baris strong{line-height:1.3;overflow-wrap:anywhere}.imp-data{font-size:.82rem;color:var(--redup);font-variant-numeric:tabular-nums}
.imp-kelas small,.imp-status small{display:block;margin-top:2px;font-size:.78rem;line-height:1.35;color:var(--redup)}
.imp-status em{display:inline-block;padding:2px 8px;border-radius:8px;background:var(--daun);font-size:.78rem;font-style:normal;font-weight:800}
.imp-baris.ganda{background:#fff6e0}.imp-baris.ganda em{background:#fde3a0}
.imp-baris.salah{background:#fdeeea}.imp-baris.salah em{background:#f8d2ca}.imp-baris.salah .imp-status small{color:var(--bata)}
.imp-ringkas{margin:10px 0 0;font-size:.9rem}
@media (min-width:760px){.imp-baris{grid-template-columns:24px minmax(0,1.4fr) 205px 180px minmax(0,1.2fr)}.imp-baris>*:not(input){grid-column:auto}}
@media print{.rayakan,.adegan{display:none!important}}
