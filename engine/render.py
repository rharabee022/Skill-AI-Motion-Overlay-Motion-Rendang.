#!/usr/bin/env python3
"""motionrendang render engine.

Opens an HTML page that exposes `setup()` (returns duration in seconds, optional)
and `render(t)`, screenshots it frame by frame with Chrome and pipes the frames
into ffmpeg.

Modes
  video    -> <out>.mp4 (opaque page, e.g. feed/page animations)
  overlay  -> <out>_GREENSCREEN.mp4, <out>_PREVIEW.mp4 and (with --alpha) <out>_ALPHA.mov
  stills   -> <out>_<t>.png for every time given in --times

Examples
  python engine/render.py examples/contoh-feed-06okt/index.html out/feed --mode video --size 1080x1350 --dur 13.6
  python engine/render.py examples/contoh-overlay-des-w1/overlay.html out/des01 --mode overlay --query c=1 --preview-bg my_photo.jpg
  python engine/render.py examples/contoh-overlay-des-w1/overlay.html chk/des01 --mode stills --query c=1 --times 1.5,7,15
"""
import argparse, os, shutil, subprocess, sys
from pathlib import Path
from playwright.sync_api import sync_playwright


def find_chrome(explicit):
    if explicit:
        return explicit
    for c in ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
              '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
              r'C:\Program Files\Google\Chrome\Application\chrome.exe']:
        if os.path.exists(c):
            return c
    return None  # fall back to Playwright's bundled Chromium (`playwright install chromium`)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('html')
    ap.add_argument('out', help='output path prefix (no extension)')
    ap.add_argument('--mode', choices=['video', 'overlay', 'stills'], default='video')
    ap.add_argument('--size', default='1080x1920')
    ap.add_argument('--fps', type=int, default=30)
    ap.add_argument('--dur', type=float, help='seconds; default = value returned by setup()')
    ap.add_argument('--query', default='', help='query string passed to the page, e.g. c=2')
    ap.add_argument('--times', default='', help='stills: comma separated seconds')
    ap.add_argument('--preview-bg', help='overlay: image used behind the PREVIEW render')
    ap.add_argument('--alpha', action='store_true', help='overlay: also write a ProRes 4444 .mov with transparency')
    ap.add_argument('--chrome', help='path to Chrome/Chromium executable')
    a = ap.parse_args()

    if not shutil.which('ffmpeg') and a.mode != 'stills':
        sys.exit('ffmpeg not found on PATH')
    W, H = map(int, a.size.lower().split('x'))
    Path(a.out).parent.mkdir(parents=True, exist_ok=True)
    url = Path(a.html).resolve().as_uri() + (('?' + a.query) if a.query else '')
    transparent = a.mode in ('overlay', 'stills')

    with sync_playwright() as p:
        kw = {'args': ['--allow-file-access-from-files', '--disable-web-security']}
        chrome = find_chrome(a.chrome)
        if chrome:
            kw['executable_path'] = chrome
        b = p.chromium.launch(**kw)
        pg = b.new_page(viewport={'width': W, 'height': H})
        pg.goto(url)
        pg.evaluate('Promise.all([...document.fonts].map(f => f.load().catch(() => null)))')
        pg.evaluate('document.fonts.ready')
        pg.wait_for_timeout(500)
        ret = pg.evaluate('typeof setup==="function" ? setup() : null')
        dur = a.dur or ret
        if a.mode != 'stills' and not dur:
            sys.exit('no duration: pass --dur or return it from setup()')

        if a.mode == 'stills':
            for t in [float(x) for x in a.times.split(',') if x]:
                pg.evaluate(f'render({t})')
                pg.screenshot(path=f'{a.out}_{t:05.2f}.png', omit_background=True)
            b.close(); return

        if a.mode == 'video':
            cmd = ['ffmpeg', '-v', 'error', '-y', '-f', 'image2pipe', '-framerate', str(a.fps), '-i', '-',
                   '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p',
                   '-movflags', '+faststart', a.out + '.mp4']
        else:
            inputs = ['-f', 'image2pipe', '-framerate', str(a.fps), '-i', '-']
            if a.preview_bg:
                inputs += ['-loop', '1', '-i', a.preview_bg]
                bg = (f'[1:v]scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},'
                      f'boxblur=6,fps={a.fps}[bg]')
            else:
                bg = f'color=c=0x8a8f9c:s={W}x{H}:r={a.fps}[bg]'
            fc = (f'[0:v]format=rgba,split=3[a][b][c];'
                  f'color=c=0x00FF00:s={W}x{H}:r={a.fps}[g];[g][a]overlay=shortest=1,format=yuv420p[gs];'
                  f'{bg};[bg][b]overlay=shortest=1,format=yuv420p[pv];[c]format=yuva444p10le[al]')
            cmd = ['ffmpeg', '-v', 'error', '-y', *inputs, '-filter_complex', fc,
                   '-map', '[gs]', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '16', '-movflags', '+faststart', a.out + '_GREENSCREEN.mp4',
                   '-map', '[pv]', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-movflags', '+faststart', a.out + '_PREVIEW.mp4']
            if a.alpha:
                cmd += ['-map', '[al]', '-c:v', 'prores_ks', '-profile:v', '4444', '-qscale:v', '12', a.out + '_ALPHA.mov']
            else:
                cmd += ['-map', '[al]', '-f', 'null', '-']

        ff = subprocess.Popen(cmd, stdin=subprocess.PIPE)
        n = int(round(dur * a.fps))
        for i in range(n):
            pg.evaluate(f'render({i / a.fps})')
            ff.stdin.write(pg.screenshot(type='png', omit_background=transparent))
            if i % a.fps == 0:
                print(f'\r{i / a.fps:5.1f}s / {dur:.1f}s', end='', flush=True)
        ff.stdin.close(); ff.wait(); b.close()
        print('\ndone')


if __name__ == '__main__':
    main()
