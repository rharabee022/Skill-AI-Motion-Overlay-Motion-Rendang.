# depth-17 — 17 efek depth di footage talking head (SKILL §21)

Contoh lengkap yang sudah jalan (Dec 2026, 21 detik, 1080×1920). Footage, frame, matte dan foto TIDAK ikut (privasi) — bikin ulang dari footage kamu:

1. `ffmpeg -i in.MOV -vf "fps=30,scale=1080:1920" -c:v libx264 -crf 14 -pix_fmt yuv420p src/base.mp4`
2. `python3 -I ../../engine/matte.py src/base.mp4 src/alpha.mp4 --dr 0.4 --warm 150 --model rvm_mobilenetv3_fp32.onnx`
3. `python3 -I ../../engine/prep_matte.py src/base.mp4 src/alpha.mp4 . [--roi x0,x1,y0,y1]`
4. `python3 -I ../../engine/lama_plate.py plate_raw.png plate_hole.png plate.jpg lama_fp32.onnx`
5. `python3 -I ../../engine/outline.py a 0 <last> 16 data/outline.json` → `data/outline.js` = `window.OUT=<json>;`
6. `data/tiles/tNN.jpg` = 14 potongan portrait 360×640 dari footage (kartu orbit/couch wall)
7. Copy font dari `../../fonts` + Cardo/Bitter/ComicRelief/Gelasio sistem ke `fonts/`
8. Teks di `text.js` (tunjukkan ke Rhara lewat form dulu). Posisi kepala/badan di `main.js` diukur dari footage contoh — ukur ulang (bbox matte per 0,5 dtk) dan geser angka x/y kartu.
9. Still: `python3 render.py index.html chk/s --stills 0.9,2.1,...` · Video: `python3 render.py index.html out --video` (±5 dtk render per 1 dtk video)
