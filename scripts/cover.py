"""Takes the cover and the README film from the real page. 
The pictures in brand/ come from the rehearsal world (SEED 330, EPOCH 4 September 2026), not from the real one.
Needs: pip install playwright, and ffmpeg."""
import base64, pathlib, shutil, subprocess, tempfile
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).parent.parent
PAGE = (ROOT / 'dist/index.html').as_uri()
HIDE = '#where,.zoom,#away{display:none!important}#world{height:640px!important}'
FONT = ''.join(
    f"@font-face{{font-family:Fredoka;font-weight:{w};src:url(data:font/woff2;base64,"
    + base64.b64encode((ROOT / f'node_modules/@fontsource/fredoka/files/fredoka-latin-{w}-normal.woff2').read_bytes()).decode() + ')}' for w in (500, 600))
TITLE = """<div style="position:absolute;left:64px;top:244px;font-family:var(--t);font-weight:600;color:#1f4443;line-height:1.02">
<div style="font-size:88px">Meanwhile<br><span style="color:#fff8ea">Islands</span></div>
<div style="font-size:25px;margin-top:20px;font-weight:500">A tiny world that goes on without you.</div></div>"""

with sync_playwright() as p:
    b = p.chromium.launch()
    g = b.new_page(viewport={'width': 1280, 'height': 640})
    # wait for no one: shift the clock by a few minutes, so that nothing large swims under the title
    g.add_init_script('{ const now = Date.now.bind(Date), a = (((now() / 1000) % 864000) * 0.017) % 6.283, d = ((0.9 - a + 6.283) % 6.283) / 0.017 * 1000; Date.now = () => now() + d; }')
    g.goto(PAGE)
    g.add_style_tag(content=HIDE + FONT)
    g.wait_for_timeout(1200)
    g.evaluate('__a.stop(); __a.goTo(1e9); const [x, y] = [680, 500]; __a.flyTo({x: x - 440, y: y + 20, z: 0.57}, true)')
    g.evaluate('h => document.querySelector("header").insertAdjacentHTML("beforeend", h)', TITLE)
    g.wait_for_timeout(1500)
    g.screenshot(path=str(ROOT / 'brand/cover.png'))

    film = b.new_page(viewport={'width': 800, 'height': 560})
    film.goto(PAGE)
    film.add_style_tag(content=HIDE.replace('640px', '500px'))
    film.wait_for_timeout(1200)
    film.evaluate('__a.stop(); __a.flyToIsland(__a.w.I[0], true)')
    tmp = pathlib.Path(tempfile.mkdtemp())
    n = film.evaluate('__a.w.n')
    for i in range(110):
        at = n * min(1, i / 95)
        url = film.evaluate('at => { __a.paint(at, 0); return document.getElementById("world").toDataURL("image/jpeg", .9) }', at)
        (tmp / f'{i:03}.jpg').write_bytes(base64.b64decode(url.split(',')[1]))
    b.close()

subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', '10', '-i', str(tmp / '%03d.jpg'), '-vf',
    'scale=720:-1,split[a][b];[a]palettegen=max_colors=200[p];[b][p]paletteuse=dither=none', str(ROOT / 'brand/growing.gif')], check=True)
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', str(ROOT / 'brand/growing.gif'), '-vf',
    "select='eq(n,12)+eq(n,40)+eq(n,66)+eq(n,105)',scale=600:-1,tile=2x2", '-frames:v', '1', '/tmp/film.png'], check=True)
shutil.rmtree(tmp)
