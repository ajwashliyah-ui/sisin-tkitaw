# Laporan Perkembangan Anak, TK IT AL-WASHLIYAH

Frontend statis (Vercel) dengan backend Google Apps Script, Google Sheets, dan Google Drive.

| Folder | Isi |
|---|---|
| `web/` | website; jadikan Root Directory di Vercel |
| `web/config.js` | URL Web App milik Anda, tidak ikut paket update |
| `apps-script/` | file siap tempel ke Apps Script |
| `gas/` | sumber backend yang dirakit menjadi `apps-script/Kode.gs` |
| `tools/` | perakit dan pengujian |

Gaya gerak ada di `web/css/gerak.css`: `.kartu` (masuk berpegas), `.tab-btn` (penanda meluncur), `.gerak-tekan`, `.gerak-pegas`.

Pengembang: `python3 tools/build.py`, `node tools/test.js`, `python3 tools/shots.py <folder>`.

Pemasangan dan update: `PANDUAN_DEPLOY.md`.
# sisin-tkitaw
# sisin-tkitaw
