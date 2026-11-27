// Uji backend di Node dengan layanan Apps Script tiruan: python3 tools/build.py && node tools/test.js
const fs = require('fs'), assert = require('assert');
if (!globalThis.crypto) globalThis.crypto = require('crypto').webcrypto;
const buat = new Function(fs.readFileSync(__dirname + '/demo-backend.js', 'utf8') + ';return {buatBackendDemo, buatShim};')();

function klien(api) {
  const call = (action, payload, token) => JSON.parse(api.doPost({ postData: { contents: JSON.stringify({ action, payload, token }) } }).getContent());
  return {
    ok: (...a) => { const r = call(...a); assert(r.ok, a[0] + ': ' + r.error); return r.data; },
    no: (...a) => { const r = call(...a); assert(!r.ok, 'harus ditolak: ' + a[0] + ' ' + JSON.stringify(a[1])); return r.error; }
  };
}

// Pemasangan asli: tanpa akun contoh, admin dibuat dengan kode aktivasi.
{
  const api = buat.buatBackendDemo(null, true), { ok, no } = klien(api), S = api.db.sheets;
  assert.strictEqual(S.Users.length, 1);
  assert.strictEqual(S.Siswa.length, 1);
  assert.strictEqual(Object.keys(S).length, 19);
  assert.strictEqual(S.Bank_Materi_Harian.length - 1, 72);
  assert.strictEqual(S.Master_ATP.length - 1, 168);
  assert.strictEqual(S.Master_Tips.length - 1, 34);
  assert.strictEqual(S.Kelas.length - 1, 2);
  assert.strictEqual(ok('publicInfo').perlu_admin, true);
  const kode = S.PengaturanSekolah.find(r => r[0] === 'kode_aktivasi')[1];
  assert(/^[0-9A-F]{8}$/.test(kode));
  const akun = { username: 'kepsek', password: 'rahasia123', nama_lengkap: 'Admin Asli' };
  no('aktivasiAdmin', { ...akun, kode: 'SALAH' });
  const t = ok('aktivasiAdmin', { ...akun, kode }).token;
  no('aktivasiAdmin', { ...akun, username: 'lain', kode });
  assert.strictEqual(ok('publicInfo').perlu_admin, false);
  assert(!('kode_aktivasi' in ok('adminData', {}, t).pengaturan) || ok('adminData', {}, t).pengaturan.kode_aktivasi === undefined);
  const sebelum = JSON.stringify(S);
  api.setup();
  assert.strictEqual(JSON.stringify(S), sebelum, 'setup ulang tidak boleh mengubah data');
}

const api = buat.buatBackendDemo(), { ok, no } = klien(api), S = api.db.sheets;
const login = (u, p) => ok('login', { username: u, password: p }).token;
const admin = login('admin', 'Admin#123'), ga = login('guru.a', 'Guru#123'), gb = login('guru.b', 'Guru#123');
const oh = login('ortu.hasan', 'Ortu#123'), oz = login('ortu.zahra', 'Ortu#123');
const info = ok('publicInfo'), periode = info.periode;
const [tahun, bulan] = periode.split('-').map(Number);
let hari = info.hari_ini;
const dow = t => new Date(t + 'T00:00:00Z').getUTCDay();
while (dow(hari) % 6 === 0) hari = new Date(Date.parse(hari) - 86400000).toISOString().slice(0, 10);
let akhirPekan = info.hari_ini;
while (dow(akhirPekan) % 6 !== 0) akhirPekan = new Date(Date.parse(akhirPekan) - 86400000).toISOString().slice(0, 10);

// Hak akses
no('adminData', {}, oz);
no('getReport', { siswa_id: 'S002' }, oh);
no('getHarian', { siswa_id: 'S002' }, ga);
no('hapusSiswa', { siswa_id: 'S001', konfirmasi: 'Hasan (contoh)' }, ga);
no('saveKelas', { nama_kelas: 'X', tingkat: 'A' }, ga);
no('naikKelas', {}, ga);
no('listSiswa', {}, 'palsu');
no('constructor', {});

// Harian, hadir, KAIH
const materi = { siswa_id: 'S001', tanggal: hari, entri: [{ kode_item: 'HRF-01', item: ['a'] }], status_penguasaan: 'Lancar' };
ok('saveMateriHarian', materi, ga);
no('saveMateriHarian', { ...materi, tanggal: akhirPekan }, ga);
no('saveMateriHarian', materi, oh);
for (let i = 0; i < 2; i++) ok('saveHadir', { tanggal: hari, baris: [{ siswa_id: 'S001', status: 'IZIN' }] }, ga);
assert.strictEqual(S.DaftarHadir.filter(r => r[5] === 'S001' && r[1] === hari).length, 1);
ok('saveKaihHari', { siswa_id: 'S001', tanggal: info.hari_ini, aspek: ['bangun_pagi'] }, oh);
const foto = { siswa_id: 'S001', aspek: 'beribadah', foto_base64: 'data:image/jpeg;base64,AAAA' };
ok('saveKaihFoto', foto, oh); ok('saveKaihFoto', foto, oh);
assert.deepStrictEqual(Object.values(api.db.files).map(f => f.trashed), [true, false]);

// Asesmen
const karya = { siswa_id: 'S001', tanggal: hari, deskripsi_karya: 'Gambar', foto_base64: foto.foto_base64 };
for (let i = 0; i < 3; i++) ok('saveKarya', karya, ga);
no('saveKarya', karya, ga);
ok('saveAnekdot', { siswa_id: 'S001', tanggal: hari, deskripsi_kejadian: 'Berbagi' }, ga);
const atp = ok('getAsesmen', { siswa_id: 'S001' }, ga).atp[0];
const smt = atp.semester_target === 'Semester 2' ? 'Semester 2' : 'Semester 1';
ok('saveCeklis', { siswa_id: 'S001', tanggal: hari, atp_uid: atp.atp_uid, semester: smt, konteks: 'Kelas', status_muncul: 'Sudah Muncul', kejadian_teramati: 'x' }, ga);
assert.strictEqual(ok('getAsesmen', { siswa_id: 'S001' }, oh).anekdot.length, 0);

// Rapor dan beranda
assert(ok('getRaporBulanan', { id_siswa: 'S001', bulan, tahun }, oh).total_sesi > 0);
assert.strictEqual(ok('getRaporSatuKelas', { kelas: 'Kelas A', bulan, tahun }, ga).length, 1);
const b = ok('getBeranda', { siswa_id: 'S001' }, oh);
assert(b.materi.rata > 0 && b.kaih.maks >= b.kaih.centang && b.hadir.total > 0);
no('getBeranda', { siswa_id: 'S002' }, oh);
assert.strictEqual(ok('getTaman', {}, ga).murid.length, 1);

// Kelas custom: tambah, ganti nama, pindah, hapus
ok('saveKelas', { nama_kelas: 'Mawar', tingkat: 'A', wali_kelas_id: 'U002' }, admin);
no('saveKelas', { nama_kelas: 'mawar', tingkat: 'B' }, admin);
no('saveKelas', { nama_kelas: 'Lulus', tingkat: 'B' }, admin);
const kelas = () => ok('adminData', {}, admin).kelas;
const idKelas = n => kelas().find(k => k.nama_kelas === n).kelas_id;
assert.strictEqual(ok('pindahKelas', { siswa_ids: ['S001'], kelas: 'Mawar' }, admin), 1);
no('hapusKelas', { kelas_id: idKelas('Mawar') }, admin);
ok('saveKelas', { kelas_id: idKelas('Mawar'), nama_kelas: 'Melati', tingkat: 'A', wali_kelas_id: 'U002' }, admin);
assert.strictEqual(ok('listSiswa', {}, ga).siswa[0].kelas_aktif, 'Melati');
assert(ok('rekapHadir', { periode }, ga).baris.some(x => x.kelas === 'Melati'));
no('saveKelas', { kelas_id: idKelas('Melati'), nama_kelas: 'Melati', tingkat: 'B' }, admin);
ok('saveKelas', { nama_kelas: 'Kosong', tingkat: 'B' }, admin);
ok('hapusKelas', { kelas_id: idKelas('Kosong') }, admin);

// Akun dan murid baru sekaligus akun orang tua
const anak = { nama_anak: 'Umar', nis: '900', jenis_kelamin: 'L', tanggal_lahir: '2021-01-05', kelas_aktif: 'Kelas B' };
const nUser = S.Users.length;
no('saveSiswa', { ...anak, ortu_username: 'ortu.umar', ortu_password: '123', ortu_nama: 'Bunda' }, admin);
assert.strictEqual(S.Users.length, nUser, 'tidak boleh tersimpan separuh');
ok('saveSiswa', { ...anak, ortu_username: 'ortu.umar', ortu_password: 'password1', ortu_nama: 'Bunda Umar' }, admin);
no('saveSiswa', { ...anak, nama_anak: 'Lain' }, admin);
const umar = ok('adminData', {}, admin).siswa.find(s => s.nama_anak === 'Umar');
const ou = login('ortu.umar', 'password1');

// Akun orang tua massal: yang belum ada dibuat, yang sudah ada diganti
const kakak = { nama_anak: 'Umar Kecil', nis: '901', jenis_kelamin: 'L', tanggal_lahir: '2021-02-05', kelas_aktif: 'Kelas B' };
ok('saveSiswa', kakak, admin);
const idKecil = ok('adminData', {}, admin).siswa.find(s => s.nis === '901').siswa_id;
no('saveAkunOrtuMassal', { siswa_ids: [idKecil] }, ga);
no('saveAkunOrtuMassal', { siswa_ids: [] }, admin);
no('saveAkunOrtuMassal', { siswa_ids: [idKecil], password: '123' }, admin);
const hasil = ok('saveAkunOrtuMassal', { siswa_ids: [idKecil, umar.siswa_id] }, admin);
assert.deepStrictEqual(hasil.map(x => x.keterangan), ['Akun baru', 'Password diganti']);
assert.strictEqual(hasil[0].username, 'ortu.umar2');
assert(hasil.every(x => /^[a-km-np-z2-9]{8}$/.test(x.password)) && hasil[0].password !== hasil[1].password);
no('me', {}, ou);
no('login', { username: 'ortu.umar', password: 'password1' });
login('ortu.umar', hasil[1].password);
login('ortu.umar2', hasil[0].password);
assert(!JSON.stringify(S.Users).includes(hasil[0].password), 'password tidak boleh tersimpan polos');
assert.strictEqual(ok('saveAkunOrtuMassal', { siswa_ids: [idKecil], password: 'samasemua1' }, admin)[0].password, 'samasemua1');
ok('hapusSiswa', { siswa_id: idKecil, konfirmasi: 'Umar Kecil', hapus_ortu: 'YA' }, admin);
const ou2 = login('ortu.umar', hasil[1].password);

// Kenaikan wajib dikonfirmasi seluruhnya
const ta = ok('getKenaikan', {}, admin).ta_id;
assert(/belum dikonfirmasi/.test(no('naikKelas', { konfirmasi: 'NAIK KELAS', ta_asal: ta }, admin)));
no('saveKeputusan', { ta_id: ta, baris: [{ siswa_id: 'S001', keputusan: 'LULUS' }] }, ga);
no('saveKeputusan', { ta_id: ta, baris: [{ siswa_id: 'S002', keputusan: 'LULUS' }] }, ga);
ok('saveKeputusan', { ta_id: ta, baris: [{ siswa_id: 'S001', keputusan: 'NAIK', kelas_tujuan: 'Kelas B' }] }, ga);
ok('saveKeputusan', { ta_id: ta, baris: [{ siswa_id: 'S002', keputusan: 'TINGGAL' }] }, gb);
ok('saveKeputusan', { ta_id: ta, baris: [{ siswa_id: umar.siswa_id, keputusan: 'LULUS' }] }, admin);
let k = ok('getKenaikan', {}, admin);
assert.deepStrictEqual([k.siap, k.total], [3, 3]);
assert.strictEqual(ok('getKenaikan', {}, ga).baris.length, 1);
const h = ok('naikKelas', { konfirmasi: 'NAIK KELAS', ta_asal: ta }, admin);
assert.deepStrictEqual([h.naik, h.tinggal, h.lulus], [1, 1, 1]);
no('naikKelas', { konfirmasi: 'NAIK KELAS', ta_asal: ta }, admin);
const siswa = ok('adminData', {}, admin).siswa;
assert.deepStrictEqual(['S001', 'S002'].map(id => siswa.find(s => s.siswa_id === id).kelas_aktif), ['Kelas B', 'Kelas B']);
// Lulusan langsung terhapus beserta seluruh catatannya.
assert(!siswa.some(s => s.siswa_id === umar.siswa_id));
assert(Object.keys(S).every(n => S[n].every(r => !r.includes(umar.siswa_id))));
assert.strictEqual(ok('getReport', { siswa_id: 'S002', ta_id: ta }, oz).riwayat[0].status_akhir, 'Tinggal Kelas');
assert.strictEqual(ok('getKenaikan', {}, admin).siap, 0);

// Hapus murid: semua baris terkait hilang, murid lain utuh
const milik = (id) => Object.keys(S).reduce((n, nama) => n + S[nama].filter(r => r.includes(id)).length, 0);
const zahra = milik('S002');
no('hapusSiswa', { siswa_id: 'S001', konfirmasi: 'salah' }, admin);
ok('hapusSiswa', { siswa_id: 'S001', konfirmasi: 'hasan (contoh)', hapus_ortu: 'YA' }, admin);
assert.strictEqual(milik('S001'), 0);
assert.strictEqual(milik('S002'), zahra);
assert(Object.values(api.db.files).every(f => f.trashed));
assert(!S.Users.some(r => r[1] === 'ortu.hasan'));
no('me', {}, oh);

// Hapus akun
no('hapusUser', { user_id: 'U001', konfirmasi: 'admin' }, admin);
no('hapusUser', { user_id: 'U003', konfirmasi: 'x' }, admin);
ok('hapusUser', { user_id: 'U003', konfirmasi: 'guru.b' }, admin);
no('me', {}, gb);
assert.strictEqual(kelas().find(x => x.nama_kelas === 'Kelas B').wali_kelas_id, '');
ok('hapusUser', { user_id: umar.ortu_user_id, konfirmasi: 'ortu.umar' }, admin);
no('me', {}, ou2);

// Admin lain tidak bisa dihapus
ok('saveUser', { username: 'admin2', password: 'rahasia123', nama_lengkap: 'Admin Dua', role: 'ADMIN' }, admin);
no('hapusUser', { user_id: ok('adminData', {}, admin).users.find(u => u.username === 'admin2').user_id, konfirmasi: 'admin2' }, admin);

// Impor: data ganda dilewati atau diperbarui, baris salah dilaporkan
const imp = { nis: '777', nama_anak: 'Impor Satu', jenis_kelamin: 'P', tanggal_lahir: '2021-03-03', kelas_aktif: 'Kelas B' };
let r = ok('saveImporSiswa', { baris: [imp, imp, { ...imp, nis: '778', nama_anak: 'Rusak', tanggal_lahir: 'xx' }], duplikat: 'LEWATI' }, admin);
assert.deepStrictEqual([r.baru, r.dilewati, r.gagal.length], [1, 1, 1]);
r = ok('saveImporSiswa', { baris: [{ ...imp, nama_anak: 'Impor Baru' }], duplikat: 'PERBARUI' }, admin);
assert.strictEqual(r.diperbarui, 1);
assert.strictEqual(ok('adminData', {}, admin).siswa.filter(s => s.nis === '777')[0].nama_anak, 'Impor Baru');
const auto = ok('saveSiswa', { ...imp, nis: '779', nama_anak: 'Otomatis Anak', ortu_otomatis: 'YA' }, admin);
login(auto[0].username, auto[0].password);

// Password terlihat hanya oleh Admin yang mengetik ulang passwordnya
const akunAdmin = ok('adminData', {}, admin).users;
assert(akunAdmin.every(u => !('password_enc' in u) && !('password_hash' in u) && !('ttd' in u)));
const sandiSaya = 'Admin#123';
no('lihatSandi', { password: 'salah' }, admin);
let daftar = ok('lihatSandi', { password: sandiSaya }, admin);
assert.strictEqual(daftar.find(u => u.username === 'admin').password, sandiSaya);
assert.strictEqual(daftar.find(u => u.username === 'admin2').password, 'rahasia123');
assert.strictEqual(daftar.find(u => u.username === auto[0].username).password, auto[0].password);
assert(Object.keys(S).every(n => S[n].every(r => !r.includes('rahasia123'))));
const g = login('guru.a', 'Guru#123');
no('lihatSandi', { password: 'Guru#123' }, g);
ok('changePassword', { lama: 'Guru#123', baru: 'S@ndi ünik 9' }, g);
assert.strictEqual(ok('lihatSandi', { password: sandiSaya }, admin).find(u => u.username === 'guru.a').password, 'S@ndi ünik 9');

// Tanda tangan: guru hanya miliknya, kepala sekolah hanya Admin
const g2 = login('guru.a', 'S@ndi ünik 9');
const gbr = 'data:image/png;base64,iVBORw0KGgo=';
const idGuru = akunAdmin.find(u => u.username === 'guru.a').user_id;
ok('saveUser', { username: 'guru.tamu', password: 'rahasia123', nama_lengkap: 'Guru Tamu', role: 'GURU' }, admin);
const guruLain = ok('adminData', {}, admin).users.find(u => u.username === 'guru.tamu').user_id;
ok('saveTtd', { target: guruLain, data: gbr }, g2);
let semua = ok('getTtd', {}, admin);
assert.strictEqual(semua.guru.find(x => x.user_id === idGuru).ttd, gbr);
assert.strictEqual(semua.guru.find(x => x.user_id === guruLain).ttd, '');
no('saveTtd', { target: 'KEPALA', data: gbr }, g2);
no('saveTtd', { target: 'KEPALA', data: 'data:image/png;base64,x" onerror="a' }, admin);
no('saveTtd', { target: 'KEPALA', data: 'data:image/png;base64,' + 'A'.repeat(46000) }, admin);
ok('saveTtd', { target: 'KEPALA', data: gbr }, admin);
assert.strictEqual(ok('getTtd', {}, admin).kepala, gbr);
assert(!('ttd_kepala' in ok('adminData', {}, admin).pengaturan));
assert(!JSON.stringify(ok('publicInfo')).includes(gbr));
assert.strictEqual(ok('getRaporBulanan', { id_siswa: ok('adminData', {}, admin).siswa[0].siswa_id, bulan: 11, tahun: 2026 }, admin).ttd.kepala, gbr);

// Sheet yang penuh harus tetap bisa ditambah
api.db.max = api.db.max || {};
api.db.max.UlasanOrtu = S.UlasanOrtu.length;
const ta2 = ok('publicInfo').ta_id;
ok('addUlasan', { siswa_id: 'S002', ta_id: ta2, periode, isi_pesan: '=1+1' }, oz);

const t = ok('changePassword', { lama: 'Ortu#123', baru: 'rahasia-baru' }, oz).token;
no('me', {}, oz); ok('me', {}, t);
for (let i = 0; i < 5; i++) no('login', { username: 'guru.a', password: 'x' });
no('login', { username: 'guru.a', password: 'Guru#123' });
console.log('Semua uji backend lulus');
