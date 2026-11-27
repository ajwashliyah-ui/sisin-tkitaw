#!/usr/bin/env python3
"""Rakit apps-script/Kode.gs (satu file untuk ditempel) dan preview.html (satu file, mode demo)."""
import base64, pathlib, re

root = pathlib.Path(__file__).resolve().parent.parent
baca = lambda p: (root / p).read_text(encoding='utf-8')
nama = 'SpreadsheetApp Utilities PropertiesService CacheService LockService DriveApp ContentService ScriptApp'.split()

# Urutan penting: Code.gs mendefinisikan RUTE sebelum modul lain menambahinya.
urutan = ['Setup', 'Code', 'Harian', 'Rapor', 'Asesmen', 'Kelas', 'Akun', 'DataBank', 'DataATP']
kode = ('// Dibuat otomatis dari folder gas/. Untuk update: hapus semua isi editor, lalu tempel file ini.\n'
        + '\n'.join(baca('gas/' + n + '.gs') for n in urutan))
(root / 'apps-script').mkdir(exist_ok=True)
(root / 'apps-script/Kode.gs').write_text(kode, encoding='utf-8')
(root / 'apps-script/appsscript.json').write_text(baca('gas/appsscript.json'), encoding='utf-8')

demo = (baca('tools/gas-shim.js')
        + '\nfunction buatBackendDemo(simpanan, kosong) {\n  var shim = buatShim(simpanan);\n'
        + '  return (function (' + ', '.join(nama) + ') {\n' + kode
        + baca('tools/demo-data.js')
        + '\n  if (!shim.db.sheets.Users) { setupDatabase(); if (!kosong) isiDataContoh_(); }\n'
        + '  return { db: shim.db, doPost: doPost, setup: setupDatabase };\n  })('
        + ', '.join('shim.' + n for n in nama) + ');\n}\n')
(root / 'tools/demo-backend.js').write_text(demo, encoding='utf-8')

html = baca('web/index.html')
html = html.replace('<script src="js/ui.js"></script>', '<script src="demo"></script>\n  <script src="js/ui.js"></script>')
uri = lambda p: 'data:image/png;base64,' + base64.b64encode((root / p).read_bytes()).decode()
gaya = lambda m: '<style>\n' + baca('web/' + m.group(1)) + '\n</style>'
skrip = lambda m: '<script>\n' + baca('tools/demo-backend.js' if m.group(1) == 'demo' else 'web/' + m.group(1)).replace('</script', '<\\/script') + '\n</script>'
html = re.sub(r'<link rel="stylesheet" href="(css/[^"]+)">', gaya, html)
html = re.sub(r'<script src="(demo|config\.js|js/[^"]+)"></script>', skrip, html)
for p in ('assets/logo.png', 'assets/lambang.png'):
    html = html.replace(p, uri('web/' + p))
(root / 'preview.html').write_text(html, encoding='utf-8')
