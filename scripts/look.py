"""Pictures of a page, on a phone and on a computer, to see a change before anyone else does.
  python3 scripts/look.py [page] [it]   -> look-*.png in the temporary folder
The page is the rehearsal world by default (node scripts/rehearsal.mjs). Needs: pip install playwright."""
import pathlib, sys, tempfile
from playwright.sync_api import sync_playwright

page = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 and sys.argv[1].endswith('.html') else pathlib.Path(tempfile.gettempdir()) / 'meanwhile-rehearsal/dist/index.html')
locale = 'it-IT' if 'it' in sys.argv[2:] else 'en-US'
out = pathlib.Path(tempfile.gettempdir())
with sync_playwright() as p:
    b = p.chromium.launch()
    for name, size, phone in (('phone', (390, 844), True), ('desk', (1280, 800), False)):
        g = b.new_context(viewport=dict(zip(('width', 'height'), size)), device_scale_factor=2, is_mobile=phone, has_touch=phone, locale=locale).new_page()
        g.on('pageerror', lambda e: print('ERROR', e))
        g.goto(page.resolve().as_uri())
        g.wait_for_function('globalThis.__a', timeout=120000)
        g.evaluate('document.getElementById("look")?.click()')
        g.wait_for_timeout(1200)
        g.screenshot(path=out / f'look-{name}-world.png')
        for panel in ('past', 'life', 'about'):
            g.click(f'[data-open={panel}]')
            g.wait_for_timeout(700)
            g.screenshot(path=out / f'look-{name}-{panel}.png')
            g.click('#close')
        g.click('#where')
        g.wait_for_timeout(700)
        g.screenshot(path=out / f'look-{name}-islands.png')
    print(f'{out}/look-*.png')
