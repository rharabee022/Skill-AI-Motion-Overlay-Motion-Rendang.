# r17.py page.html out [--stills t1,t2,...] [--video] [--from 0 --to 0]
import sys, subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright
a = sys.argv; html, out = a[1], a[2]
opt = lambda k, d=None: a[a.index(k)+1] if k in a else d
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files', '--disable-web-security'])
    pg = b.new_page(viewport={'width': 1080, 'height': 1920})
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    pg.goto(Path(html).resolve().as_uri())
    pg.evaluate('Promise.all([...document.fonts].map(f => f.load().catch(() => null)))'); pg.evaluate('document.fonts.ready'); pg.wait_for_timeout(400)
    dur = pg.evaluate('setup()')
    if opt('--stills'):
        for t in [float(x) for x in opt('--stills').split(',')]:
            pg.evaluate(f'render({t})'); pg.screenshot(path=f'{out}_{t:05.2f}.jpg', type='jpeg', quality=88)
    if '--video' in a:
        fps = 30; t0 = float(opt('--from', 0)); t1 = float(opt('--to', 0)) or dur
        ff = subprocess.Popen(['ffmpeg','-v','error','-y','-f','image2pipe','-framerate',str(fps),'-i','-','-c:v','libx264','-preset','veryfast','-crf','17','-pix_fmt','yuv420p','-movflags','+faststart',out+'.mp4'], stdin=subprocess.PIPE)
        n = int(round((t1 - t0) * fps))
        for i in range(n):
            pg.evaluate(f'render({t0 + i / fps})'); ff.stdin.write(pg.screenshot(type='jpeg', quality=93))
            if i % 60 == 0: print(f'{t0 + i/fps:.1f}/{t1:.1f}', flush=True)
        ff.stdin.close(); ff.wait()
    print('dur', dur, 'errors', errs[:8])
    b.close()
