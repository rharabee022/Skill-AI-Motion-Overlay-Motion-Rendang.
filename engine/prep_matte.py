# prep_matte.py base.mp4 alpha.mp4 outdir [--roi x0,x1,y0,y1]
# -> outdir/f/NNNN.jpg (footage), outdir/a/NNNN.png (black + alpha = person), outdir/plate_raw.png + plate_hole.png
# Cleans the matte: keeps the largest blob, tightens the soft haze (smoothstep 0.42-0.80),
# and inside --roi drops pixels that match the clean plate (things hanging right behind the person).
import cv2, numpy as np, sys, os
base, alpha, od = sys.argv[1:4]
roi = [int(v) for v in sys.argv[sys.argv.index('--roi')+1].split(',')] if '--roi' in sys.argv else None
os.makedirs(f'{od}/f', exist_ok=True); os.makedirs(f'{od}/a', exist_ok=True)
x = np.arange(256)/255.0; t = np.clip((x-0.42)/0.38, 0, 1); LUT = (t*t*(3-2*t)*255).astype(np.uint8)
def biggest(a, thr, k):
    n, lab, st, _ = cv2.connectedComponentsWithStats((a > thr).astype(np.uint8), 8)
    if n <= 2: return a
    big = 1 + np.argmax(st[1:, cv2.CC_STAT_AREA])
    return cv2.min(a, cv2.dilate((lab == big).astype(np.uint8)*255, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k))))
cf, ca = cv2.VideoCapture(base), cv2.VideoCapture(alpha); frames = []; plate = best = None; i = 0
while True:
    ok1, f = cf.read(); ok2, a = ca.read()
    if not (ok1 and ok2): break
    a = cv2.LUT(biggest(cv2.cvtColor(a, cv2.COLOR_BGR2GRAY), 110, 41), LUT)
    cv2.imwrite(f'{od}/f/{i:04d}.jpg', f, [cv2.IMWRITE_JPEG_QUALITY, 90]); frames.append(a)
    if i % 3 == 0:  # clean plate = per pixel, the frame where the person covered it least
        cov = cv2.dilate(a, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (31, 31))).astype(np.int16)
        if plate is None: plate, best = f.copy(), cov.copy()
        else: m = cov < best; plate[m] = f[m]; best[m] = cov[m]
    i += 1
cv2.imwrite(f'{od}/plate_raw.png', plate); hole = (best > 60).astype(np.uint8)*255; cv2.imwrite(f'{od}/plate_hole.png', hole)
print('frames', i, 'plate hole %', round(100*hole.mean()/255, 1))
for i, a in enumerate(frames):
    if roi:
        x0, x1, y0, y1 = roi; f = cv2.imread(f'{od}/f/{i:04d}.jpg')
        d = np.abs(cv2.GaussianBlur(f[y0:y1, x0:x1], (0, 0), 2).astype(np.int16) - cv2.GaussianBlur(plate[y0:y1, x0:x1], (0, 0), 2).astype(np.int16)).max(2).astype(np.float32)
        keep = cv2.GaussianBlur(cv2.morphologyEx(np.clip((d-22)/18, 0, 1), cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9))), (0, 0), 2)
        a[y0:y1, x0:x1] = (a[y0:y1, x0:x1]*keep).astype(np.uint8)
    a = biggest(a, 40, 15)
    o = np.zeros((*a.shape, 4), np.uint8); o[..., 3] = a
    cv2.imwrite(f'{od}/a/{i:04d}.png', o, [cv2.IMWRITE_PNG_COMPRESSION, 3])
