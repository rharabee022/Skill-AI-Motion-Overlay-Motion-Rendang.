# matte.py in.mp4 alpha.mp4 [--dr 0.4] [--warm 150] [--ss 0] [--t 0] [--model rvm_mobilenetv3_fp32.onnx]  (RobustVideoMatting, CPU)
# usage: python3 -I matte.py in.mp4 out_alpha.mp4 [--ss 0] [--t 0] [--dr 0.375] [--model rvm.onnx]
# out = grayscale video (white = person). Recurrent states keep it stable across frames.
import sys, subprocess, json, numpy as np, onnxruntime as ort, time
a = sys.argv; src, out = a[1], a[2]
opt = lambda k, d: a[a.index(k)+1] if k in a else d
ss, tt, dr = opt('--ss','0'), opt('--t','0'), float(opt('--dr','0.375')); WARM = int(opt('--warm','0'))
model = opt('--model', 'rvm_mobilenetv3_fp32.onnx')
info = json.loads(subprocess.run(['ffprobe','-v','error','-select_streams','v:0','-show_entries','stream=width,height,r_frame_rate','-of','json',src],capture_output=True,text=True).stdout)['streams'][0]
W, H = info['width'], info['height']; fps = info['r_frame_rate']
cmd = ['ffmpeg','-v','error','-ss',ss] + (['-t',tt] if tt!='0' else []) + ['-i',src,'-f','rawvideo','-pix_fmt','rgb24','-']
wr = subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','gray','-s',f'{W}x{H}','-r',fps,'-i','-','-c:v','libx264','-crf','12','-pix_fmt','yuv420p',out], stdin=subprocess.PIPE)
so = ort.SessionOptions(); so.intra_op_num_threads = 2
s = ort.InferenceSession(model, so, providers=['CPUExecutionProvider'])
rec = [np.zeros([1,1,1,1], np.float32)]*4; drr = np.array([dr], np.float32); n = 0; t0 = time.time()
if WARM:  # run the first WARM frames once so the recurrent state knows the scene, then start over
    rd = subprocess.Popen(cmd, stdout=subprocess.PIPE)
    for _ in range(WARM):
        b = rd.stdout.read(W*H*3)
        if len(b) < W*H*3: break
        x = np.frombuffer(b, np.uint8).reshape(H,W,3).transpose(2,0,1)[None].astype(np.float32)/255
        _, _, *rec = s.run(None, {'src':x,'r1i':rec[0],'r2i':rec[1],'r3i':rec[2],'r4i':rec[3],'downsample_ratio':drr})
    rd.kill()
rd = subprocess.Popen(cmd, stdout=subprocess.PIPE)
while True:
    b = rd.stdout.read(W*H*3)
    if len(b) < W*H*3: break
    x = np.frombuffer(b, np.uint8).reshape(H,W,3).transpose(2,0,1)[None].astype(np.float32)/255
    fgr, pha, *rec = s.run(None, {'src':x,'r1i':rec[0],'r2i':rec[1],'r3i':rec[2],'r4i':rec[3],'downsample_ratio':drr})
    wr.stdin.write((pha[0,0]*255+.5).clip(0,255).astype(np.uint8).tobytes()); n += 1
wr.stdin.close(); wr.wait()
print(f'{n} frames {W}x{H} in {time.time()-t0:.1f}s ({n/(time.time()-t0):.1f} fps)')
