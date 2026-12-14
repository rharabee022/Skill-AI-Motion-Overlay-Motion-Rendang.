# outline.py adir first last offset out.json : smooth SVG outline path of the person per frame (offset outward, for doodle boil)
import cv2, numpy as np, sys, json
ad, a0, a1, off, out = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4]), sys.argv[5]
k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2*off+1, 2*off+1)); R = {}
for i in range(a0, a1+1):
    a = cv2.imread(f'{ad}/{i:04d}.png', cv2.IMREAD_UNCHANGED)[..., 3]
    m = cv2.dilate((cv2.GaussianBlur(a, (0, 0), 6) > 120).astype(np.uint8)*255, k)
    m = cv2.GaussianBlur(m, (0, 0), 5); m = (m > 127).astype(np.uint8)
    cs, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    c = max(cs, key=cv2.contourArea)[:, 0, :].astype(np.float32)
    # smooth along the contour, then simplify
    n = len(c); w = 9; ker = np.ones(w)/w
    c = np.stack([np.convolve(np.r_[c[-w:, j], c[:, j], c[:w, j]], ker, 'same')[w:-w] for j in (0, 1)], 1)
    c = cv2.approxPolyDP(np.ascontiguousarray(c, np.float32).reshape(-1, 1, 2), 1.5, True)[:, 0, :]
    R[i] = 'M' + ' L'.join(f'{x:.0f} {y:.0f}' for x, y in c) + ' Z'
json.dump(R, open(out, 'w'))
print(len(R), 'paths')
