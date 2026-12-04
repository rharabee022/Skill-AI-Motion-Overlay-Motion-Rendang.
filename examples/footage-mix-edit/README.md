# footage-mix-edit — edit video sendiri (sample Pinkoverthinking, 21 dtk 9:16)

Gabungan teknik dari HyperFrames, OneTake, Lemo-Opuscar, Collage B-roll, dan Claude Animation Base
(lihat SKILL.md §13). Footage-nya nggak ikut di-commit (video pribadi) — taruh sendiri di `footage/`.

1. `python clips.py` — potong klip dari `footage/*.mov` (in/out di daftar `C`, dipilih dari puncak gerakan).
2. `python halftone.py <frame> <x0,y0,x1,y1> art/p1.png <seed> <lebar>` — potongan kertas halftone (tambah `--colour` untuk versi berwarna).
3. Edit teks di `text.json` (setelah disetujui), `python build.py` → `index.html`.
4. `python ../../engine/render.py index.html out/sample --mode video --size 1080x1920` (render(t) di sini async: tiap frame menunggu gambar footage ter-decode).
5. `python mix.py` → `sample_mix.wav` (musik CC0 + SFX rekaman asli, hening 0,8 dtk sebelum lockup), lalu gabung pakai ffmpeg.

Alur: hook editorial → 3 slam kata di potongan yang jatuh di beat (whip, zoom-through, band, iris) →
video mengecil jadi sobekan kertas (carry) → kolase halftone stop-motion 12 fps → hening → 3 kata slam
menyatu jadi lockup → potongan kaos jadi foto cetak yang hidup → foto membuka ke layar penuh → tagline + handle.
Kredit musik & SFX: `CREDITS.txt`.
