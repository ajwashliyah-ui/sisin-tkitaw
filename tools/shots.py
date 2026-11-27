"""Uji tampilan: python3 tools/shots.py <folder-hasil>. Jaringan luar diblokir."""
import sys, json, pathlib, base64
from playwright.sync_api import sync_playwright
from PIL import Image

root = pathlib.Path(__file__).resolve().parent.parent
out = pathlib.Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
foto = out / 'foto.png'
Image.new('RGB', (1600, 1200), (120, 180, 120)).save(foto)
html = (root / 'preview.html').read_text()
kosong = out / 'kosong.html'
kosong.write_text(html.replace("toko.ambil(KUNCI_DEMO) || 'null'))", "toko.ambil(KUNCI_DEMO) || 'null'), true)"))
errors = []

def buka(b, w, h, touch, url):
    c = b.new_context(viewport={'width': w, 'height': h}, has_touch=touch)
    c.route('**/*', lambda r: r.continue_() if r.request.url.startswith(('file:', 'data:', 'blob:')) else r.abort())
    g = c.new_page()
    g.on('pageerror', lambda e: errors.append(str(e)))
    g.on('console', lambda m: errors.append(m.text) if m.type == 'error' and 'Failed to load' not in m.text and 'net::' not in m.text else None)
    g.goto(url)
    return c, g

with sync_playwright() as p:
    b = p.chromium.launch()
    for nama, w, h, touch in [('hp', 390, 844, True), ('tab', 820, 1180, True), ('pc', 1440, 900, False)]:
        c, g = buka(b, w, h, touch, (root / 'preview.html').as_uri())
        g.wait_for_selector('.sampul'); g.wait_for_timeout(1500)

        def wait(t=900):
            g.wait_for_selector('#memuat', state='hidden'); g.wait_for_timeout(t)

        def shot(n, penuh=False):
            over = g.evaluate('document.documentElement.scrollWidth-innerWidth')
            if over > 0: errors.append(f'{nama}-{n} melebar {over}px')
            g.screenshot(path=out / f'{nama}-{n}.png', full_page=penuh)

        def masuk(u):
            g.click('.atas [data-masuk]'); g.click(f'[data-u="{u}"]'); g.wait_for_selector('.menu'); wait(1400)

        def hal(x): g.click(f'.menu [data-hal="{x}"]'); wait()
        def keluar(): g.click('#b-keluar'); g.wait_for_selector('.sampul'); g.wait_for_timeout(300)

        shot('01sampul')
        masuk('guru.b'); shot('02guru', True)
        g.click('.materi [data-i]'); g.click('[data-v="Lancar"]'); g.click('.f-materi button.tbl'); g.wait_for_timeout(900); shot('03rayakan'); wait(2500)
        g.click('[data-bidang="Hijaiyah_Iqra"]'); g.wait_for_timeout(700)
        if not g.locator('.tab-penanda').count(): errors.append(f'{nama}: penanda tab tidak ada')
        for x in ('hadir', 'asesmen', 'tumbuh', 'kaih', 'rapor', 'naik', 'ulasan'):
            hal(x); shot('04guru-' + x)
        hal('naik'); g.click('.lanjut-semua'); g.click('.f-putus button.tbl.besar'); wait(3200); shot('05naik-guru', True)
        if '1 dari 2' not in g.inner_text('#isi'): errors.append(f'{nama}: keputusan guru tidak terhitung')
        keluar()

        masuk('ortu.zahra'); wait(1500); shot('06ortu'); shot('06ortu-penuh', True)
        if not g.locator('.adegan svg').count(): errors.append(f'{nama}: adegan tidak ada')
        g.click('.putar-lagi'); g.click('[data-ke="kaih"]'); wait(1200); shot('07kaih', True)
        for i in range(7): g.locator('.f-hari input').nth(i).check()
        g.wait_for_timeout(800)
        if g.locator('.daun-kaih.isi').count() != 7: errors.append(f'{nama}: kelopak tidak terisi')
        g.click('.f-hari button.tbl'); g.wait_for_timeout(900); shot('08tujuh'); wait(2500)
        g.set_input_files('[data-aspek="beribadah"]', str(foto)); wait()
        for x in ('tumbuh', 'karya', 'rapor', 'ulasan'): hal(x); shot('09ortu-' + x)
        keluar()

        masuk('admin'); shot('10rekap')
        for x in ('akun', 'siswa', 'kelas', 'naik', 'hadir', 'rapor', 'master', 'atur'):
            hal(x); shot('11admin-' + x, x in ('kelas', 'siswa'))
        hal('kelas'); g.click('.tambah-kelas'); g.fill('#dialog [name=nama_kelas]', 'Mawar'); g.click('#dialog button.tbl:not(.polos)'); wait()
        # Seret satu murid ke kelas baru dengan penunjuk.
        pg = g.locator('.pegangan').first
        pg.scroll_into_view_if_needed()
        g.locator('.lajur[data-kelas="Mawar"]').scroll_into_view_if_needed()
        a = pg.bounding_box(); t = g.locator('.lajur[data-kelas="Mawar"]').bounding_box()
        g.mouse.move(a['x'] + 22, a['y'] + 22); g.mouse.down()
        g.mouse.move(t['x'] + t['width'] / 2, t['y'] + min(t['height'] / 2, 60), steps=8); shot('12seret'); g.mouse.up()
        if g.locator('#dialog[open]').count():
            g.click('#dialog button.tbl:not(.polos)'); wait()
        else:
            errors.append(f'{nama}: dialog pindah tidak muncul')
        if g.locator('.lajur[data-kelas="Mawar"] .murid-kartu').count() != 1: errors.append(f'{nama}: seret gagal')
        g.locator('[data-pilih]').first.check(); g.select_option('.bilah-pindah select', 'Mawar'); shot('13centang')
        hal('siswa'); shot('11b-siswa', True); g.click('[data-tambah="siswa"]'); g.wait_for_timeout(500); shot('14form-siswa'); g.click('[data-tutup]')
        g.locator('[data-hapus="siswa"]').first.click(); g.wait_for_timeout(500); shot('15hapus'); g.click('[data-tutup]')
        if nama == 'pc':
            hal('rapor'); g.evaluate('window.print=()=>{}')
            g.select_option('[name=kelas]', 'Mawar'); wait(); g.select_option('[name=siswa]', '*'); g.click('.pratinjau-rapor'); wait(2500); shot('16rapor-kelas', True)
            g.click('.cetak-rapor'); g.wait_for_timeout(800); g.pdf(path=str(out / 'rapor.pdf'), format='A4', prefer_css_page_size=True)
        c.close()

    c, g = buka(b, 390, 844, True, kosong.as_uri())
    g.wait_for_selector('#dialog[open]'); g.wait_for_timeout(500); g.screenshot(path=out / 'hp-00aktivasi.png')
    kode = g.evaluate("JSON.parse(localStorage.getItem('tk_demo_db_v2')).sheets.PengaturanSekolah.find(r=>r[0]==='kode_aktivasi')[1]")
    g.fill('#dialog [name=kode]', kode); g.fill('#dialog [name=nama_lengkap]', 'Kepala Admin')
    g.fill('#dialog [name=username]', 'kepsek'); g.fill('#dialog [name=password]', 'rahasia123')
    g.click('#dialog button.tbl:not(.polos)'); g.wait_for_selector('.menu'); g.wait_for_timeout(1500)
    g.screenshot(path=out / 'hp-00admin-baru.png')
    g.click('.menu [data-hal="kelas"]'); g.wait_for_timeout(1200); g.screenshot(path=out / 'hp-00kelas-kosong.png', full_page=True)
    c.close()
    b.close()
print(json.dumps(errors, indent=1) if errors else 'tanpa error')
