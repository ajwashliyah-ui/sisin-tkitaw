#!/usr/bin/env python3
"""Ubah daftar di dokumen spesifikasi menjadi gas/DataBank.gs dan gas/DataATP.gs."""
import json, re, sys, pathlib
gas = pathlib.Path(__file__).resolve().parent.parent / 'gas'
bank_txt, atp_txt = (pathlib.Path(p).read_text(encoding='utf-8') for p in sys.argv[1:3])

bank, level, kategori = [], '', ''
for line in bank_txt.splitlines():
    h = re.match(r'### [A-H]\. .*', line)
    if h:
        lv = re.search(r'\(`([^`]+)`', line); kt = re.search(r'Kategori: `([^`]+)`', line)
        level, kategori = (lv.group(1) if lv else ''), (kt.group(1) if kt else '')
        continue
    m = re.match(r'- `((?:HRF|SKM|KTM|KTL|KLM|PRG|HIJ|IQR)-\w+)` \| (.*)', line)
    if not m: continue
    kode, parts = m.group(1), [p.strip() for p in m.group(2).split(' | `')]
    tanya = ''
    if kode.startswith('IQR'):
        lv, label, isi = re.match(r'`([^`]+)` \| (.*?) \| `(.*)`$', m.group(2)).groups()
    elif kode.startswith('PRG'):
        label, isi, tanya = re.match(r'(.*?) \| `(.*?)` \| Pertanyaan: `(.*)`$', m.group(2)).groups(); lv = level
    else:
        label, isi = re.match(r'(.*?) \| `(.*)`$', m.group(2)).groups(); lv = level
    bidang = 'Hijaiyah_Iqra' if kode[:3] in ('HIJ', 'IQR') else 'Literasi'
    bank.append([kode, bidang, lv, kategori, label, isi, tanya, 'TRUE'])

# Surat, doa, dan hadits dari spesifikasi pertama, supaya tetap bisa dicatat harian.
lama = {
 ('SRT', 'Surat Pendek'): "QS. Al-Fatihah|QS. An-Nas|QS. Al-Falaq|QS. Al-Ikhlas|QS. Al-Lahab|QS. An-Nasr|QS. Al-Kafirun|QS. Al-Kautsar|QS. Al-Ma'un|QS. Quraisy|QS. Al-Fil|QS. Al-Asr|QS. At-Takatsur|QS. Al-Qari'ah",
 ('DOA', 'Doa Harian'): "Sebelum Belajar|Sebelum Makan|Sesudah Makan|Untuk Kedua Orang Tua|Sebelum Tidur|Bangun Tidur|Masuk Kamar Mandi|Keluar Kamar Mandi|Keluar Rumah|Naik Kendaraan|Kebaikan Dunia & Akhirat|Bercermin|Masuk Masjid|Keluar Masjid",
 ('HDT', 'Hadits Pendek'): "Kebersihan|Senyum adalah Sedekah|Kasih Sayang|Larangan Marah|Adab Makan & Minum|Menuntut Ilmu|Surga di Bawah Telapak Kaki Ibu|Sesama Muslim Bersaudara|Berkata Baik atau Diam|Keutamaan Belajar & Mengajarkan Al-Qur'an",
}
for (pre, kat), isi in lama.items():
    bank.append([pre + '-01', 'Ibadah', 'Semua Level', kat, kat, isi, '', 'TRUE'])

atp = []
for line in atp_txt.splitlines():
    m = re.match(r'- `([AB]-(NABP|JD|LMSTRS)\.[\d.]+)` \| `(Semester[^`]+)` \| `([^`]+)` \| (.*)', line)
    if m:
        uid, el, sem, kode, tujuan = m.groups()
        atp.append([uid, uid[0], sem, el, kode, tujuan.strip(), 'TRUE'])

def tulis(file, nama, rows):
    (gas / file).write_text('var ' + nama + ' = [\n' + ',\n'.join('  ' + json.dumps(r, ensure_ascii=False) for r in rows) + '\n];\n', encoding='utf-8')
tulis('DataBank.gs', 'DATA_BANK', bank)
tulis('DataATP.gs', 'DATA_ATP', atp)
print(len(bank), 'kelompok bank,', len(atp), 'ATP', {k: sum(r[1] == k for r in atp) for k in 'AB'})
