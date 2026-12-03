#!/usr/bin/env python3
"""Search Openverse for CC0 sound effects and download short takes as 48 kHz wav.

No API key needed (anonymous access is rate-limited, ~1 request/s).
Writes <out>/<query>_<n>.wav and <out>/CREDITS.txt.

  python engine/openverse_sfx.py whoosh pop click "camera shutter" --out sfx --max-ms 800 --take 2
"""
import argparse, json, os, re, subprocess, time, urllib.parse, urllib.request

API = 'https://api.openverse.org/v1/audio/?'

def search(q, n=20):
    url = API + urllib.parse.urlencode({'q': q, 'license': 'cc0', 'page_size': n})
    req = urllib.request.Request(url, headers={'User-Agent': 'motionrendang-sfx'})
    return json.load(urllib.request.urlopen(req, timeout=30))['results']

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('queries', nargs='+')
    ap.add_argument('--out', default='sfx')
    ap.add_argument('--max-ms', type=int, default=1500, help='skip takes longer than this')
    ap.add_argument('--take', type=int, default=2, help='files per query')
    a = ap.parse_args()
    os.makedirs(a.out, exist_ok=True)
    credits = []
    for q in a.queries:
        try:
            res = search(q)
        except Exception as e:
            print(f'{q}: search failed ({e})'); time.sleep(2); continue
        res = [r for r in res if r.get('duration') and r['duration'] <= a.max_ms and r.get('url')]
        res.sort(key=lambda r: r['duration'])
        slug = re.sub(r'[^a-z0-9]+', '-', q.lower()).strip('-')
        for i, r in enumerate(res[:a.take], 1):
            raw = os.path.join(a.out, f'.{slug}_{i}.tmp')
            dst = os.path.join(a.out, f'{slug}_{i}.wav')
            urllib.request.urlretrieve(r['url'], raw)
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', raw, '-ac', '2', '-ar', '48000', dst], check=True)
            os.remove(raw)
            credits.append(f"{os.path.basename(dst)}: \"{r['title']}\" by {r.get('creator')} ({r['license'].upper()}) {r.get('foreign_landing_url')}")
            print(dst, f"{r['duration']} ms", r['title'])
        time.sleep(1.1)
    with open(os.path.join(a.out, 'CREDITS.txt'), 'a') as f:
        f.write('\n'.join(credits) + '\n')

if __name__ == '__main__':
    main()
