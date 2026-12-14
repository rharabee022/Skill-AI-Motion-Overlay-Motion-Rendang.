# lama_plate.py plate_raw.png hole.png out.jpg [lama_fp32.onnx] : fill the always-covered area (model: huggingface.co/Carve/LaMa-ONNX lama_fp32.onnx)
import cv2, numpy as np, onnxruntime as ort, sys
img = cv2.imread(sys.argv[1]); hole = cv2.imread(sys.argv[2], 0); H, W = hole.shape
hole = cv2.dilate(hole, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (21, 21)))
s = ort.InferenceSession((sys.argv[4] if len(sys.argv) > 4 else 'lama_fp32.onnx'), providers=['CPUExecutionProvider'])
def run(im, m):
    x = cv2.resize(im, (512, 512), interpolation=cv2.INTER_AREA)[..., ::-1].transpose(2, 0, 1)[None].astype(np.float32) / 255
    mm = (cv2.resize(m, (512, 512), interpolation=cv2.INTER_NEAREST) > 127).astype(np.float32)[None, None]
    o = s.run(None, {'image': x, 'mask': mm})[0][0].transpose(1, 2, 0)
    if o.max() <= 1.5: o = o * 255
    return cv2.resize(o.clip(0, 255).astype(np.uint8)[..., ::-1], (im.shape[1], im.shape[0]), interpolation=cv2.INTER_CUBIC)
# two passes on halves (top/bottom, overlapping) keep more detail than one squashed pass
out = img.copy()
for y0, y1 in ((0, 1100), (820, H)):
    r = run(img[y0:y1], hole[y0:y1]); m = hole[y0:y1] > 127
    seg = out[y0:y1]; seg[m] = r[m]
soft = cv2.GaussianBlur((hole > 127).astype(np.float32), (31, 31), 0)[..., None]
out = (out * soft + img * (1 - soft)).astype(np.uint8)
cv2.imwrite(sys.argv[3], out, [cv2.IMWRITE_JPEG_QUALITY, 92])
