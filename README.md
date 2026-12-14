# motionrendang 🍛

Skill motion design punya Rhara. Dipakai buat:

- **Animasi desain**: halaman Canva, foto produk, teks, dan brand jadi video MP4 (kinetic type, product showcase, transisi brand).
- **Overlay konten**: teks, stiker, dan emoji yang bergerak di atas video talking-head (TikTok/IG), dalam versi green screen, preview, dan transparan.
- **Sound effect**: pop, swoosh, ding, dan detak timer yang disintesis sendiri (bebas hak cipta).
- **Efek depth**: tulisan, kartu, UI atau chart di belakang orang, outline doodle, frame break, vertigo, cover majalah (17 resep di SKILL §21). Orangnya dipotong otomatis pakai `engine/matte.py`.
- **"Dengerin" audio**: baca BPM, titik beat, bagian drop, kata per kata dari VO, jeda, dan kata yang diucapkan lebih tinggi/keras, biar animasi pas sama lagu dan suara.

Semua video dirender dari halaman HTML. Tiap frame difoto pakai Chrome, lalu disatukan jadi video oleh ffmpeg.

---

## Isi repo

```
motionrendang/
├── SKILL.md                 # instruksi skill untuk Claude (gaya, aturan gerak, aturan dari Rhara)
├── README.md
├── requirements.txt
├── engine/
│   ├── render.py            # render HTML → MP4 / green screen / preview / MOV transparan / still
│   ├── sfx.py               # bikin sound effect dari daftar event JSON, bisa langsung digabung ke video
│   ├── openverse_sfx.py     # cari & download SFX rekaman asli (CC0) dari Openverse + file kredit
│   ├── audio_scan.py        # analisis lagu/VO: BPM, beat, drop, transkrip per kata, intonasi → JSON + grafik
│   ├── matte.py             # potong orang dari video (alpha matte, --warm 150) buat efek depth (SKILL §21)
│   ├── prep_matte.py        # frame + matte bersih + background kosong mentah
│   ├── lama_plate.py        # isi bagian background yang selalu ketutup orang (LaMa)
│   └── outline.py           # garis outline orang per frame (doodle boil)
├── vendor/
│   └── gsap.min.js          # GSAP 3.12.5, dipakai mode sinematik (offline, tanpa CDN)
├── fonts/                   # Archivo Black, Anton, DM Sans, Crimson Text, Lora Italic, Montserrat (lisensi OFL)
└── examples/
    ├── kinetic-gsap/
    │   ├── index.html               # demo mode sinematik: kinetic typography 10 detik (GSAP + aturan Bang Motion)
    │   └── logo.svg                 # placeholder logo, ganti pakai logo kamu
    ├── depth-17/                 # 17 efek depth di footage talking head (SKILL §21), tanpa footage
    ├── footage-mix-edit/            # edit video sendiri 21 dtk: slam kata + transisi di beat → kolase halftone → foto cetak hidup (SKILL §13)
    └── igs-content-planner/         # IG Story jualan 28 dtk: UI mockup app asli, harga, CTA + placeholder logo/link
        ├── template.html + text.json + build.py   # teks diedit di text.json, lalu build.py → index.html
        ├── ui/*.png                 # screenshot app asli (dirender dari HTML-nya, bukan digambar ulang)
        ├── sfx/*.wav + CREDITS.txt  # SFX rekaman asli CC0 (Openverse/Freesound)
        └── sfx_mix.py               # taruh SFX di timeline, whoosh pas di titik potong
```

---

## Penting: skill ini butuh internet (buat Claude)

Kalau dipakai di Claude (claude.ai / app), Claude perlu akses internet dari "komputer kerjanya" untuk ambil repo ini (GSAP, engine, font), download SFX rekaman asli, dan download model speech-to-text (buat baca kata per kata dari VO). Kalau diblokir, hasilnya tetap jadi tapi pakai cadangan (mesin render bikinan sendiri + SFX sintetis yang kurang natural).

Cara nyalain (akun pribadi Pro/Max):
1. Buka **Settings → Capabilities**.
2. Nyalakan **Use the internet while making files**.
3. Di **Allowed websites** klik **Manage** → **Which sites to allow**:
   - paling aman: **None**, lalu **Add a website**: `github.com`, `api.openverse.org`, `cdn.freesound.org`, `huggingface.co`, `*.hf.co`
   - paling gampang: **Any website**
4. Mulai **chat baru** (pengaturan biasanya kebaca di chat baru).

Akun Team/Enterprise: minta admin atur di **Organization settings → Capabilities** (Allow network egress + Domain allowlist).

---

## Instalasi (sekali aja)

Butuh **Python 3.10+**, **ffmpeg**, dan **Google Chrome** (atau Chromium).

```bash
# 1. clone repo
git clone <url-repo-kamu> motionrendang
cd motionrendang

# 2. install library Python
pip install -r requirements.txt

# 3. kalau Chrome belum ada di komputer, pakai Chromium bawaan Playwright
python -m playwright install chromium

# 4. cek ffmpeg
ffmpeg -version
```

Cara install ffmpeg kalau belum ada:
- macOS: `brew install ffmpeg`
- Windows: `winget install ffmpeg`
- Linux: `sudo apt install ffmpeg`

---

## Cara pakai

### 1. Cek tampilan dulu (still/gambar)

Render beberapa detik tertentu jadi PNG buat ngecek layout:

```bash
python engine/render.py my-overlay/overlay.html chk/ov01 \
  --mode stills --times 1.5,7,15
```

### 2. Render overlay (green screen + preview)

```bash
python engine/render.py my-overlay/overlay.html out/ov01 \
  --mode overlay --preview-bg foto_contoh.jpg
```

Hasilnya:
- `out/des01_GREENSCREEN.mp4`: buat CapCut (chroma key hijau)
- `out/des01_PREVIEW.mp4`: overlay di atas foto contoh, buat dicek atau dikirim ke atasan

Tambahin `--alpha` kalau mau versi transparan `out/des01_ALPHA.mov` (ProRes 4444, sekitar 60MB, cocok buat CapCut desktop atau Premiere).

### 3. Tambah sound effect

```bash
python engine/sfx.py my-overlay/sfx.json out/ov01_SFX.wav \
  --mux out/ov01_GREENSCREEN.mp4 out/ov01_PREVIEW.mp4
```

Hasilnya `out/des01_SFX.wav`, `out/des01_GREENSCREEN_SFX.mp4`, dan `out/des01_PREVIEW_SFX.mp4`.

Isi file JSON sound:

```json
{"duration": 17, "events": [[0.15, "popS"], [1.2, "pop"], [4.4, "swipeOut"]]}
```

Sound yang tersedia: `pop`, `popS` (pop kecil), `swipe`, `swipeOut`, `thump`, `nope` (bunyi "salah" yang lembut), `ding`, `twinkle`, `bubble` (notif), `tick` (detak timer).

### 3b. Pakai SFX rekaman asli (Openverse, CC0)

Butuh internet. Nggak perlu API key.

```bash
python engine/openverse_sfx.py whoosh pop click "camera shutter" ding --out sfx --max-ms 800
```

Hasilnya file `.wav` per suara plus `sfx/CREDITS.txt` (judul, pembuat, lisensi, link). Semua CC0, jadi aman buat konten jualan. Taruh di detik yang sama dengan animasinya, volume sekitar -13 sampai -17 dB biar nggak nutupin suara.

### 3c. Contoh IG Story jualan (UI mockup + harga + CTA)

```bash
cd examples/igs-content-planner
python build.py                                   # text.json → index.html
mkdir -p out
python ../../engine/render.py index.html out/igs --mode video --size 1080x1920   # 28 dtk (dari setup())
python sfx_mix.py out/igs_SFX.wav                 # SFX CC0, whoosh pas di titik potong
ffmpeg -i out/igs.mp4 -i out/igs_SFX.wav -c:v copy -c:a aac -shortest out/igs_SFX.mp4
```

Highlight di belakang teks diukur dari bentuk huruf asli (`alignBar()`), jadi selalu presisi walau teksnya diganti.

### 3d. "Dengerin" lagu atau VO dulu (audio scan)

```bash
python engine/audio_scan.py lagu.mp3 scan/lagu                                   # BPM, beat, drop
python engine/audio_scan.py vo.m4a scan/vo --words --prompt "Nama Brand, produk"  # + kata per kata & intonasi
```

Hasilnya `scan/*.json` (dipakai buat timing animasi dan SFX) dan `scan/*.png` (waveform + garis beat merah + drop biru, di bawahnya garis nada dengan kata-katanya; kata tebal = diucapkan lebih tinggi/keras). Video (.mp4/.mov) juga bisa langsung, suaranya diambil otomatis. `--prompt` diisi nama brand/produk biar nggak salah dengar (tanpa itu nama brand sering salah dengar). Pertama kali jalan, model speech-to-text (`small`, sekitar 460 MB) diunduh dari Hugging Face; pakai `--model medium` kalau suaranya susah. Lirik di lagu yang musiknya ramai hasilnya kurang akurat, lebih baik paste liriknya.

### 4. Render animasi halaman (non-overlay)

```bash
python engine/render.py my-feed/index.html out/feed \
  --mode video --size 1080x1350 --dur 13.6
```

> Catatan: `my-feed/index.html` dibikin Claude dari desain kamu sendiri (halaman Canva, foto produk, atau brief).

### 5. Mode sinematik (GSAP + aturan Bang Motion)

Buat video full-frame yang lebih luwes: huruf masuk per karakter dengan motion blur, kamera virtual yang zoom dan bernapas, transisi beda tiap scene, dan background yang selalu bergerak.

```bash
python engine/render.py examples/kinetic-gsap/index.html out/kinetic --mode video --size 1080x1920
```

Cara kerjanya: animasi disusun di satu timeline GSAP yang di-pause, lalu `render(t)` memanggil `tl.seek(t)` per frame. Jadi engine yang sama tetap dipakai. Aturan lengkapnya ada di `SKILL.md` bagian 11.

### Semua opsi `render.py`

| Opsi | Fungsi |
|---|---|
| `--mode video / overlay / stills` | jenis output |
| `--size 1080x1920` | ukuran kanvas (story/TikTok 1080x1920, feed 1080x1350) |
| `--fps 30` | frame per detik |
| `--dur 17` | durasi detik (default diambil dari `setup()` di HTML) |
| `--query c=2` | parameter ke halaman, misal pilih konten ke-2 |
| `--times 1,5,9` | detik yang mau difoto (mode stills) |
| `--preview-bg foto.jpg` | latar buat file PREVIEW |
| `--alpha` | ikut bikin MOV transparan |
| `--chrome /path/chrome` | lokasi Chrome kalau nggak ketemu otomatis |

---

## Pakai di CapCut

1. Masukin video asli sebagai track utama.
2. Pilih **Overlay**, lalu **Tambah overlay**, terus pilih file `_GREENSCREEN_SFX.mp4`.
3. Pilih **Chroma key** (Hapus warna), terus tap warna hijau. Intensity sekitar 10–20 biasanya udah bersih.
4. Atur posisi atau ukuran layer kalau overlay nutupin muka talent.
5. Volume sound bisa diatur di klip overlay. Kalau mau diatur terpisah, pakai file `_GREENSCREEN.mp4` (tanpa suara) dan masukin `_SFX.wav` sebagai audio sendiri.

---

## Pasang sebagai skill Claude

- **Claude.ai:** Settings, lalu Capabilities, lalu Skills. Upload folder ini (atau zip yang isinya `SKILL.md`).
- **Claude Code:** copy folder ini ke `~/.claude/skills/motionrendang/`, jadi isinya `~/.claude/skills/motionrendang/SKILL.md`.

Cara manggilnya: `/motionrendang` lalu brief-nya, misalnya `/motionrendang overlay buat video review skincare`.

### Baru install? Coba dulu

Ketik `/motionrendang` aja (atau "coba skill ini"). Claude bakal **nanya dulu kamu mau bikin apa** (animasi desain, overlay buat video talking-head, kinetic typography, bumper, dll), brand/produk/topik kamu, teks, warna, dan aset yang ada. Hasil tesnya dibikin dari jawaban kamu sendiri, bukan dari brand lain. Folder `examples/` cuma contoh teknik.

---

## Bikin overlay baru (alur kerja)

1. Ambil isi konten (Hook, Script, Caption) dari content calendar brand kamu, atau tulis brief-nya langsung.
2. **Konfirmasi semua teks overlay ke Rhara dulu** lewat form yang bisa diedit. Teks baru dipakai setelah disetujui.
3. Claude bikin `overlay.html` baru dari teks yang udah disetujui (teks dan timing per konten ada di satu blok).
4. Cek pakai `--mode stills`, render `--mode overlay`, tambah sound pakai `sfx.py`.

Aturan gaya (lengkapnya di `SKILL.md`):
- Warna boleh banyak asal selaras (satu keluarga warna dingin + aksen hangat + krem + satu warna gelap buat teks), diambil dari palet brand kamu.
- Font ada tiga, masing-masing punya peran: Archivo Black (judul), DM Sans (label), Crimson Italic (1 kata aksen).
- Jangan pakai "#1 / #2" atau tulisan aneh lain tanpa konfirmasi.
- Jangan pakai emoji tangan menunjuk (bisa kebaca jari tengah). Ganti panah bulat.
- Gerak commercial tapi santai: nggak bikin pusing, nggak ada guncangan atau kedip.

---

## Lisensi

- Kode: milik Rhara (Ira Sarimadhani).
- Font di `fonts/`: SIL Open Font License, file lisensinya ada di folder yang sama.

---

## Kredit

- [GSAP](https://gsap.com) 3.12.5 (`vendor/gsap.min.js`), dipakai sesuai lisensi standar GSAP yang gratis.
- Aturan mode sinematik diadaptasi dari skill **Bang Motion** oleh Bang Tutorial (lisensi MIT).
- Font: lisensi SIL Open Font License, lihat `fonts/OFL-*.txt`.
