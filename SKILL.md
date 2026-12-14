---
name: "motionrendang"
description: "Rhara's motion-design style: animate designs (Canva pages, product photos, text, brand) into MP4s, make transparent/green-screen motion overlays for talking-head content, edit talking-head videos podcast-style with B-roll motion graphics, and add depth effects that put text, cards or UI behind the person. Use when asked for motionrendang, to animate a design, for content overlays, for an edit ala podcast, or for effects behind the person."
---

# motionrendang

Rhara's motion style, learned from reference videos (a text-animation explainer, a fast-food product spot, a ride-app promo, two abstract shape-morph loops, and a 17-effect talking-head showcase). Colors, shapes and branding ALWAYS come from the user's own design/brief — never copy the references' colors or logos. What this skill carries is HOW things move, how products are shown, typography behavior, color ROLES and shape language.

Reply to Rhara in Indonesian (casual).

## Workflow

**Before anything: get the tools and check the network.** This skill depends on files in Rhara's repo (`vendor/gsap.min.js` for cinematic mode, `engine/render.py`, `engine/sfx.py`, `engine/openverse_sfx.py`, `engine/audio_scan.py`, `fonts/`, `examples/`). In a fresh session:
1. Test the network once: `curl -s -o /dev/null -w "%{http_code}" -A "Mozilla/5.0" "https://api.openverse.org/v1/audio/?q=pop&license=cc0&page_size=1"` (200 = OK) and `git ls-remote https://github.com/rharabee022/Skill-AI-Motion-Overlay-Motion-Rendang. HEAD`.
2. If both work, attach and clone the repo (add_repo, then `git clone --depth 1 …`) and use its engine, GSAP and fonts. Don't rebuild them by hand.
3. If the network is blocked (proxy 403, "connection refused", 0), say so in one line BEFORE building and tell the user how to turn it on: **claude.ai → Settings → Capabilities → "Use the internet while making files" ON → Allowed websites → Manage → "Which sites to allow"**: either *Any website*, or *None* + add `github.com`, `api.openverse.org`, `cdn.freesound.org`, `huggingface.co`, `*.hf.co` (speech-to-text model, section 14). Team/Enterprise: the admin sets it in Organization settings → Capabilities. The change usually applies to a NEW chat. Meanwhile offer: (a) user uploads `gsap.min.js` / SFX files, or (b) continue with the in-house `render(t)` engine using the same Bang Motion rules and synthesized SFX, flagged as a fallback.
   Re-test the network when the user says they changed the setting — it can start working in the same chat.

**First run / test.** If there is no brief yet (just `/motionrendang`, "coba", "test skill ini", or someone who just installed the skill), first ask what they want to make, with an editable form widget: jenis output (animasi desain Canva/foto · overlay video talking-head · kinetic typography · bumper intro/outro · lainnya), brand/produk/topik mereka sendiri, teks utama, warna/logo, aset (upload). Build the test only from their answers. Never fill a test with a brand from `examples/`, from this repo, or from Rhara's own projects: examples only show techniques.

0. **Style intake (always ask first).** Before storyboarding or building, ask Rhara with an editable form widget (skip any question she already answered in the chat):
   - **Gaya visual** (multi-select — Rhara can tick as many as she wants and mix them across scenes; always show the full list, never only 2–3 options): Stiker/kartu ceria · Editorial minimal / font lockup (big serif/script + small sans tucked under, white, no box) · Kinetic typography slam · Caption karaoke per kata · UI/app mockup (notif, chat, poll, checklist, typing, tap) · Infografis/angka (counter, progress, split-flap, VS card, timeline) · Shape-morph/abstrak pastel · Neon/dark glow · Product showcase · Scrapbook/kolase (kertas, selotip, doodle draw-on) · Bold brand band/wipe · Lower third ala berita/dokumenter · Retro/Y2K (grain, glitch ringan) · Efek depth di footage (tulisan/kartu/UI/chart di belakang orang, outline doodle, frame break, vertigo, cover majalah — section 21).
   - **Energi gerak**: kalem · sedang · heboh.
   - **Font pairing**: Poppins full · Montserrat Black + Poppins · Archivo Black + DM Sans + serif italic aksen · serif italic besar + sans kecil (lockup) · font upload dari Rhara (TTF/OTF).
   - **Palet**: palet brand yang lagi dikerjain (minta kode warna + logo kalau belum ada) · dark mode · pastel · custom.
   - **Preset In/Out CapCut**: aku pilihkan (beda tiap scene) · Rhara pilih per scene.
   - **Sinkron audio**: upload VO/musik (aku scan beat, kata per kata & intonasi — section 14) · belum ada (timing perkiraan).
   - **Posisi**: upload b-roll/screenshot biar kartu nggak nutup muka.
   - **Mesin**: klasik render(t) (overlay stiker) · sinematik GSAP + Bang Motion (section 11).
   - **Edit podcast** (kalau minta "ala podcast"): elemen multi-select — punch-in zoom tiap kalimat · caption besar karaoke per kata · split-screen B-roll · B-roll full-screen · label topik + titik REC · waveform ikut suara · frame vintage. Detail di section 20.
   Then show storyboard images, then the overlay-text form, then render.

1. **Get the source.** Usually a Canva design + page numbers ("06 Okt feed hal 19–21").
   - `search-designs` (sort modified_descending) → find by title.
   - `read-design` with `filter.fields=[design_metadata,page_metadata,design_content,thumbnails]` + `page_indices` → page size, text, thumbnails (thumbnails are saved locally under /tmp/claude-tool-results/*/ — usable as image source).
   - `read-design` with `open_transaction:true` → full element JSON: positions (top/left/width/height in page px), font sizes, colors, lineHeight, letterSpacing, textAlign, z-order, shapes (SVG paths), image mediaIds. Use this to rebuild every text as a live layer.
   - Export/download URLs and asset downloads are usually blocked in this sandbox (proxy 403). Fallback: crop photos from the 400×500 page thumbnails, upscale with LANCZOS + light UnsharpMask. Tell Rhara the photos are soft and ask for the original photos / logo (PNG/SVG, cut-out version if a shape sits between background and model) for an HD version.
   - If assets are uploaded instead, use them directly.
2. **Rebuild the page as layers** in one HTML file (stage = page size, e.g. 1080×1350 feed, 1080×1920 story/TikTok). Text = real text with local fonts; photos = images; shapes = SVG; logo = SVG (redraw as strokes so it can draw-on if no file).
3. **Choreograph** with the rules below; write a deterministic `render(t)` (no CSS animations/transitions).
4. **Render** with Playwright + system Chrome, frame by frame, piped into ffmpeg (script below). 30fps. ~13s for 3 pages renders in ~25s.
5. **Check**: render stills at key times into a contact sheet and look at them; then render the MP4 and make a 4fps tile sheet of it and look again. For 9:16 TikTok/IG overlays, put the safe-area guide over the stills (section 8) — "aman di preview" is not enough. Fix and re-render before sending.
6. **Deliver** with SendUserFile (display render). Say in a few lines: flow per scene, what was substituted (fonts, logo redraw, soft photos), what to send for HD, offer to sync to a song/tempo.

For **content overlays** (text/stickers over Rhara's own videos) follow the "Overlay mode" section instead of steps 1–2; content plans usually come from the brand's content-calendar Google Sheet (ask which one; usually a tab per month with Content Plan, Hook, Script, Caption columns) — build the overlay text from the hook, script beats and caption CTA, never invent facts (e.g. which day the next episode airs).

## Fonts available locally (no network)
Montserrat (variable 100–900), Archivo Black, Anton, Inter/Inter Display, DM Sans, Poppins, Fira Sans, Crimson Text (+Italic), Cardo, Lora, Bitter, Roboto, Open Sans, Source Sans 3. No script fonts → substitute elegant serif italic and say so. Paths under /usr/share/fonts/truetype/google-fonts/ofl/<family>/ — load with @font-face file:// URLs.
To match a Canva font that is wider/taller than the substitute: set font-size from the measured cap height (cap ≈ 0.72em), then `scaleX` an inner span to the measured width. Place by cap-top using canvas measureText (actualBoundingBoxAscent).

## 1. Motion rules (measured from refs)
- Entrances 0.13–0.33s (bigger hero moves 0.5–1.1s). Section transitions ~0.25s out + 0.3–0.7s in. Hold 2–5s. ~4–7s per scene.
- Stagger: letters 0.05–0.09s, words 0.1–0.25s, list/pills/lines 0.08–0.15s; rows cascade L→R.
- Easing: expoOut for snaps; backOut (overshoot) for pills/stickers/CTA/products; cubicInOut / expoInOut for big scale changes and transitions; sineInOut for color fades. Never plain linear fades.
- Offset properties: change size first, position ~0.25–0.4s later (frame shrinks in place, then slides). Never all props in sync.
- Fast moves get directional motion blur: SVG `feGaussianBlur stdDeviation="X 0"` on the element, X proportional to eased velocity.
- Depth: focused element sharp + slightly larger; others blurred. Product overlaps text; props both behind and in front.
- Holds are alive: slow zoom (+3%), gentle float (±4px sine), pulse once on a beat.
- Hook in the first 1–2s. Cuts/pops on beats (~0.4–0.7s grid; 120bpm = 0.5s).

## 2. Transition library
- **Title-box wipe**: accent box grows from its anchored edge, text slides in behind (clipped).
- **Brand band**: wide band in the brand color with wavy (sine) leading and trailing edges sweeps L→R (cubicInOut ~1.1s, blur by velocity); switch scenes when it fully covers. Take the wave from a shape in the user's design if there is one.
- **Box expand → frame shrink**: a small CTA/label box expands to fill the screen (expoInOut ~0.55s), then shrinks into the next scene's photo frame (size first, then position), brand tint fades off revealing the photo.
- **Radial soft-edge wipe**: big circle of next bg color grows from an edge.
- **Shape-shrink to anchor**: full frame → card → small badge kept on screen (brand mark as anchor).
- **Logo-as-mask zoom**: giant logo shape filled with previous scene scales down fast (expoOut ~0.6s) revealing new bg; inside cross-fades to solid logo.
- **Thick rounded swoosh** stroke sweeping across, carrying a card.
- **Button morph**: pill CTA collapses to its icon circle → circle scales to fill screen = next bg.
- **Whip-pan** with heavy horizontal blur; **sequential blur-out** of words in reading order; **camera push-in** while bg color floods.

## 3. Typography behaviors
- Line reveal: each line in an overflow-hidden mask, words translateY(110%)→0, stagger 0.1s.
- Tracking-in: subtitle letter-spacing 0.55em→0.04em + fade.
- Kinetic slam: punch word scale 1.35–1.45→1 + blur→0 + fast opacity, on beat; mix small connector words with huge punch words, alternate accent colors.
- Letter stagger: each char fade + rise 14–18px + unblur 6px, 0.05–0.09s/char (great for italic/serif/script).
- Scramble/decrypt (monospace, random glyphs resolve L→R), split-flap (cells flip & settle staggered; countdown 1 flip/s), draw-on (stroke-dashoffset + pen object, then fill), highlight marker (bar swipes L→R behind key phrase, rest dims), counter (count-up with expoOut then underline draws), typing with caret.
- Slide-in from mask with horizontal motion blur for bold stacked headlines; two lines can come from opposite sides.
- A section title can animate in the style of its own content.
- **Highlight bars / cards behind text must be measured from the real glyphs**, never estimated from word widths (Rhara: "font sama card-nya ga presisi"). Horizontal: union of the first and last char boxes. Vertical: canvas `measureText` with the same font → `fontBoundingBoxAscent/Descent` to find the baseline inside a `line-height:1` box, then `actualBoundingBoxAscent/Descent` for the ink top/bottom. Equal padding on all sides (≈0.3em x, 0.2em y), no tilt unless asked. On 9:16 TikTok overlays keep every bar/card inside the safe area in section 8 (≥90px from the left/right edges, more beside the right rail); elsewhere keep ≥40px from the frame edge. Shrink the word if needed. See `alignBar()` in `examples/igs-content-planner/template.html`. Rhara finds plain rectangles boring: offer card-free emphasis instead — brush-marker swipe, hand-drawn circle/squiggle, scattered letters (rotate/offset per char, when the word means chaos), echo outline, organic morphing blob (superellipse + sine wobble, `blobD()` in the same example), editorial serif italic + underline. Show a 6-option still grid and let her pick/mix; she chose scattered letters + blob for the hook and plain letters on blobs for product name/CTA.
- Measure only when it can be measured: the scene must be `display:block` during `setup()` (hidden scenes return width 0), and every font face must be loaded first (`engine/render.py` force-loads all faces; with a custom renderer, put hidden spans for each font/weight in the page). `fit()` must measure with `width:auto` — `scrollWidth` of a full-width block is never smaller than the block.

## 4. Showcase recipes
- **Fashion/product feed page**: photo reveals (clip wipe) with zoom 1.14→1 then slow drift; logo draws on; headline line-reveal; subtitle tracking-in; body fades up.
- **Promo page**: photo enters from the side with motion blur; label box wipes in; headline slams word by word; CTA/"NOW!" box pops with overshoot then pulses once.
- **Closing/CTA page**: photo frame from transition + float; script/italic letter stagger; bold words slide from left with blur; quote lines stagger; CTA bar wipes L→R, then tap: press scale 0.95, ring ripple, shine sweep.
- **Food/product spot**: brand mark grows from a stroke and morphs; shrinks to anchor badge; headline from both sides with blur; product drops from top with overshoot; props fly out radially (some behind, some in front of letters); float; logo-mask zoom outro.
- **Real app/UI showcase (template, tool, dashboard you built)**: don't redraw the UI — open the real HTML in Playwright with a mocked backend (e.g. a `Proxy` that answers `google.script.run.withSuccessHandler(f).getData()` with sample data), screenshot each view at `device_scale_factor=2`, and put the PNGs in a laptop/phone frame. The hero shape of the previous scene can morph into the device bezel (size + radius + colour together), then the screen clips open. Switch screens with a slide-push + horizontal blur; a pointer cursor (never a hand) can click a real button with a ripple. Example: `examples/igs-content-planner/`.
- **App/UI promo**: phone rises with blur + glow bloom; UI cards float with soft shadow; search types; list stagger; focused row enlarged, others blurred; cursor click; CTA morph → logo draws itself → end card.

## 5. Color roles (use the user's palette)
- Background (white / dark / brand flat), 1 main accent (boxes, bands, transitions — usually the design's strongest brand color), 1–2 secondary accents (alt headline line, CTA), neutral text, muted caption color.
- Accent on max 1–2 elements per frame. Transitions reuse the main accent so scenes feel connected.
- Modes: dark (dark bg + dot grid + vignette glow), bold brand (two flat brand colors alternate as full-frame bgs), soft (light bg, brand only in logo/punch words/glows/swooshes), neon chapters (dark navy/purple + one gradient palette per chapter, palette switch carried by a transition), pastel flat (bg flat + 2–3 contrasting shape colors, bg changes every ~2 beats).
- Multi-color without clashing (Rhara likes this, not one flat color): one family of cool colors (e.g. denim blue, light blue) + complementary warm accents (butter yellow, coral, soft pink) + cream cards + one dark ink for text/outlines/shadows. Use soft 2-stop gradients on fills.

## 6. Shape language
Rounded rects, pills/chips, sticker labels; thick rounded strokes/swooshes; circles that grow to fill; burst tick lines; soft blurred glow blobs behind hero objects; logos rebuilt as strokes for draw-on.

## 7. Shape-morph & loop motion (refs D/E)
- One hero shape travels the whole piece and keeps transforming (continuous match-cut), almost no dead holds.
- Morph = interpolate size + corner radius + rotation + color together: square → rounded → circle, circle → tall capsule (equalizer bar), bar → dot, thin line → thick pill that pushes neighbours apart.
- Echo/ghost layer: copy of the shape at 30–50% opacity, slightly bigger and rotated a few degrees, lagging behind.
- Orbiting dot particles with a fading tail; dots merge/absorb into one; one shape clones into two.
- Transitions are shapes: zoom-into-shape (shape scales to fill = new bg), flood circle, iris ring (ring radius grows, then stroke width grows inward until solid), split-slice (shape cut by a center seam, halves slide opposite ways), bead chain scrolling sideways.
- Ball physics: drop in with expoOut (~1.8s), hang, leave with easeIn; next motion starts before the previous ends; small squash on landings.
- Sync every morph/bg switch to beats (~0.46s at 130bpm, bg every ~2 beats). Design as a seamless loop when possible (last frame = first frame).

## 8. Overlay mode (motion overlays for talking-head content)
Use when Rhara wants overlays for her own videos (TikTok/IG talking-head content for a brand she handles). Approach: commercial edit but calm — easy to watch, never dizzying.
- Canvas 1080×1920, transparent page (`html,body{background:transparent}`), screenshot with `omit_background=True`.
- IG Story (full-frame 1080×1920): keep text and key elements between y≈250 and y≈1580 (top = progress bar + profile, bottom = reply bar). When Rhara asks for a "dummy" or will add her own logo / link sticker later, draw dashed placeholders labelled "Tempat logo" / "Tempat link sticker" where they belong, sized for an IG link sticker (~760×220).
- **TikTok safe area (measured Dec 2026 from Rhara's posted screenshots, iPhone).** A preview of the full 1080×1920 frame lies: on tall phones TikTok zooms the video to fill the screen and crops ≈50px off EACH side, and the UI is bigger than generic templates say. Every text, card, pill, sticker and CTA (including its shadow and any overshoot) stays inside: top ≥270px (status bar + search bar), bottom ≤ y 1480 (location tag, "Repost to followers", username, caption), left ≥90px, right ≤ x 990 above y≈900 and ≤ x 880 from y≈900 down (avatar, like, comment, save, share rail). Nothing may touch or bleed off a frame edge, not even as a design choice. A "Search this image" pill can appear mid-frame (≈y 1110–1170, x 350–730) when the video is paused, so don't park the key word there. Hook in y≈280–800, lists/tags y≈900–1450 left-aligned, lower-third CTA ends by y 1480. Before showing stills, composite the guide `assets/TikTok_SafeArea_1080x1920.png` (red = covered, green dashed = safe) over every check frame and fix anything outside the green line. Remind Rhara she can move/scale the layer if it covers the face.
- Structure per video: label pill + hook lines (0–4.5s) → hook collapses, compact header pill stays at top → beat-by-beat cards following the script (numbered tags, do/don't cards, checklist, timer…) → CTA (follow / chat admin lower third with brand badge + pill growing out of it, address line).
- Font trio with fixed roles: heavy display (Archivo Black) for hook lines; friendly sans (DM Sans 600–800) for labels/body/meta; bold serif italic (Crimson Text Bold Italic) for ONE emotional accent word per line in an accent color, with a butter highlight bar swiping in behind it.
- Sticker look (ONE option, not the default): cream cards with 4px ink border + hard offset ink shadow (no blur — keeps chroma key clean), slight alternating tilt (±1–2°), gentle float. Rhara disliked every design being a card and a dark outline on every element. Ask the visual style first; card-free options: kinetic typography (text straight on the video, mixed sizes, white + palette accents, soft shadow — her pick for a 12.12 promo video), marker/highlight per line (TikTok text style), editorial lockup. Outline is her choice: none + soft shadow, dark-red, white, or ink. Red text sinks into busy shop backgrounds — keep text white/yellow there.
- Emoji: never use system emoji. Draw them as SVG in one style (palette gradients + ink outline): eyes (pupils glance), grimace (sweat drop), worried face, pointing hand, fist (squeeze pulse), check (tick draws on), cross, pin, chat bubble, 4-point sparkles (twinkle). Pin each emoji to the corner of the card it belongs to every frame (`stick()` from offsetLeft/offsetWidth) so it never covers text.
- Motion: entrances expoOut 0.55–0.6s; backOut overshoot kept small (c1≈1.2); dot → pill morphs for labels; stagger 0.12–0.2s; holds float ±3–6px; exits scaleY/scale + fade 0.35–0.4s; no shake, no flashing.
- Countdown timer: cream disc + track ring + gradient progress ring + big number sliding per second + orbiting dots; at 0 iris-close, then circle → pill result ("LEPAS!").
- Deliver per video: `_PREVIEW.mp4` (overlay on her own footage when she sent it, otherwise a blurred sample photo), a key-colour file (`_GREENSCREEN.mp4`, pure #00FF00, CapCut: Overlay → Chroma key/Hapus warna) and ALWAYS `_ALPHA.mov` (ProRes 4444, CapCut desktop; 80–150MB for ~20s). When she sends the raw video, also deliver `_EDIT.mp4` with the overlay burned in (same resolution, her audio copied).
- Key colour must not appear in the overlay: if the palette has green, use magenta #FF00FF (`_MAGENTASCREEN.mp4`); also avoid a key colour that appears in the brand logo (e.g. no blue key with a blue logo). Soft shadows leave a fringe on any key colour — recommend the ALPHA file then. One ffmpeg call with `split=3` makes all three from the PNG pipe:
```
[0:v]format=rgba,split=3[a][b][c];color=c=0x00FF00:s=1080x1920:r=30[g];[g][a]overlay=shortest=1,format=yuv420p[gs];
[1:v]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,boxblur=6,loop=-1:1,fps=30[bg];[bg][b]overlay=shortest=1,format=yuv420p[pv];[c]format=yuva444p10le[al]
```
(`-c:v prores_ks -profile:v 4444 -qscale:v 12` for the alpha output.) Never use green in the overlay palette.
- Placeholders the plan leaves open (model names, numbers) stay generic and are flagged in the reply.

## 9. CapCut In/Out preset library (from Rhara's preset pack)
Measured from the keyframes of Rhara's CapCut preset pack (Drive folder "In" 42 presets, "Out" 14 presets + Tutorial_Preset_Animation_In_Out_CapCut_v4.pdf). When Rhara names a preset ("pakai Rotate Zoom in", "out bounce up"), reproduce it with these numbers. Mirrored versions (Left/Right, Up/Down) use the same numbers with the sign flipped.

Unit conversion for a 1080×1920 stage: CapCut PositionX 1.0 = 540px, PositionY 1.0 = 960px, and CapCut +Y is UP (so CSS translateY = −Y×960). CapCut scale 1.22 in these presets is the resting size: use scale relative to it (0.404 → 0.33×). Curve names: "Rebound In" = ease into an overshoot point, "Rebound Out" = settle back with a soft spring, "Circular Ease" ≈ circOut. A curve name belongs to the segment that ends at that keyframe.

Shared habits worth copying even when no preset is named:
- The fade is offset from the move: alpha starts 0.17–0.5s AFTER the movement starts and finishes at or before the overshoot peak, so the element is already moving when it appears.
- Bounces use 3 keyframes: start → overshoot past rest → rest. The overshoot is 25–45% of the travel, in the opposite direction.
- In-animations last 0.6–1.25s; out-animations last 0.53s and start about 1.1s before the clip ends.
- Out fades are faster than the move (0.3–0.37s) and "2" variants hold full opacity for 0.2s before fading.
- Out-bounces anticipate: move 0.2s the opposite way first, then shoot out.

IN presets (t in seconds from clip start):
| Preset | Move | Fade |
|---|---|---|
| Basic Up/Down | y +121px→0 (Up rises from below), 0.03→0.60, Rebound Out | 0→1 over 0.03→0.60, very fast start |
| Keyboard / Blur / Star (Up/Down) | same as Basic + per-char text anim: Typewriter 0.5s, Blur Fade-In 0.77s, Star Emphasis 1.0s | as Basic |
| Basic Zoom In / Zoom Out | scale 0.33× (or 1.88×) → 1, 0→1.07, circOut | 0.17→1.07 |
| Light Zoom In/Out | Basic Zoom + per-char "Firefly River-In" 1.0s | as Basic Zoom |
| Left/Right Basic | x ±440px→0, 0→1.07, circOut | 0.17→1.07 |
| Left/Right Hazy, Keyboard | Left/Right Basic + per-char Hazy Drop 1.27s / Typewriter 1.07s | as Basic |
| Up/Down Long | y ±475px→0, 0→1.07, circOut (+ "Line Up": per-char Peppy Lineup 1.03s) | 0.17→1.07 |
| Left/Right Bounce – Fast | x ±215px → ∓74px at 0.67 → 0 at 1.07 | 0.37→1.07 |
| Left/Right Bounce – Fade | x ±172px → ∓104px at 0.70 → 0 at 1.00 + per-char Fade In 1.0s | via text anim |
| Up/Down Bounce (Basic/Peppy) | y −158px → +94px at 0.50 (cubic) → −84px at 0.80 → 0 at 1.07 (damped spring); Peppy adds Peppy Lineup | 0.30→0.50 |
| Rotate Up/Down | rot 19°→−19° at 0.63→0 at 1.07; y −203px→+112px→0; scale 0.65×→1 (0.63→1.07) | 0.37→0.63 |
| Rotate Zoom in | scale 0.55×→1.47× at 0.73→1 at 1.07; rot 0→15.6°→0 | 0.53→0.73 |
| Left/Right Bounce it up | x ±266px→∓98px at 0.73→0 at 1.07; rot −8.4°→14.5°→0; slight y lift | 0.50→0.73 |
| Tap Zoom in | scale 1.41×→0.43× at 0.80 (press) → 1 at 1.10 (pop) | 0.63→0.80 |
| Zoom Bounce it | scale 0.29×→1.65× at 0.80→1 at 1.10 | 0.67→0.80 |
| Fall Bounce down | y +154px→+106px at 0.87→0 at 1.23; rot 0→−12.6°→0 | 0.73→0.87 |
| Swing Bounce Up | y +154px→−108px at 0.87→0 at 1.23; rot →9.5°→0 | 0.73→0.87 |
| Zoom Out – Up/Down | y −153px→+79px at 0.83→0 at 1.20; a backing shape scales 0.96×→0.63× (0.5→1.27, cubic) | 0.43→0.83 |

OUT presets (relative to out start; total 0.53s):
| Preset | Move | Fade |
|---|---|---|
| Up/Down 1 | y ±180px, circOut 0.53s | 1→0 over 0→0.33 |
| Left/Right 1 | x ±242px, circOut 0.53s | 1→0 over 0→0.37 |
| Up/Down/Left/Right 2 | same move | hold 0.2s, then 1→0 by 0.37 |
| Bounce Up/Down | anticipate y ∓73px (0→0.2), then ±147px (0.2→0.53, Rebound Out) | hold to 0.2, 0 by 0.43 |
| Bounce Left/Right | anticipate x ∓133px (0→0.23), then ±200px (→0.53) | hold to 0.23, 0 by 0.43 |
| Zoom in / Zoom out | scale 1→1.54× / 1→0.72×, circOut 0.53s | 0→0.30–0.37 |

Per-char text anims: rebuild them in HTML (Typewriter = chars appear L→R with caret; Blur Fade-In = per-char unblur+fade; Hazy Drop = per-char drop from above with blur; Peppy Lineup = per-char rise with small overshoot, staggered; Firefly River-In = chars twinkle in with a glow pass; Star Emphasis = star sparkles burst on the word). Keep the blur light in overlay mode so the chroma key stays clean.

When the result goes into CapCut instead of being rendered, point Rhara to the matching preset name and the install steps from her PDF (CapCut ≥ 9.2.0 Beta Test 7, paste the preset folders into …/Combination/Presets via Settings → Preset save path, use Copy/Paste Attributes and "Stretch to fit" for Out presets).

## 10. Sound effects (synthesized, copyright-free)
- Every visible event gets a soft SFX, generated with numpy (`engine/sfx.py`, no downloads): `pop`/`popS` (card, emoji, label appears), `swipe`/`swipeOut` (hook in/out, card exits), `thump` (big title), `nope` (soft "wrong" for don't-cards), `ding` (check / result), `twinkle` (sparkles), `bubble` (comment/notification), `tick` (each countdown second).
- Event list = the same timestamps used in `render(t)`; keep it in a JSON next to the overlay. Peak ≈ -6 dBFS so it sits under the voice-over.
- Deliver `_SFX.wav` separately plus muxed `_PREVIEW_SFX.mp4` / `_GREENSCREEN_SFX.mp4`. Background music: suggest CapCut's licensed library; if Rhara gives a track, snap pops to its beats.
- **Real recordings (preferred when the network is on):** `python engine/openverse_sfx.py whoosh pop click --out sfx/` searches Openverse (no API key, CC0 only), downloads short previews as 48 kHz wav and writes `CREDITS.txt`. Anonymous calls are rate-limited (~1 request/s, HTTP 429 if faster). Pick short takes (whoosh 0.4–0.5s, pop/click 0.1–0.25s, notif 0.3–0.7s, ding ~0.5s, thud trimmed to 0.6s with a fade) and mix at -13 to -17 dB per event. Always deliver the credits file.
- Event map that worked (Dec 2026 overlay): card in → pop/bubble at the overshoot peak; check tick → click; phone/photo beat → camera shutter; every scene transition (circle wipe, whip, panel, iris, diagonal wipe) → whoosh; punch word / object landing → trimmed thud; logo reveal → ding; chat mockup → bubble per sent message, soft clicks while "mengetik...", notif when the reply lands. Duck SFX ×0.6 while Rhara speaks. Claude can measure the mix (section 14: levels, waveform) but not judge how it feels — say so and ask her to check by ear.
- **Placing recordings:** trim leading silence (start at the first sample above ~3% of peak) before placing; align each whoosh so its LOUDEST point lands on the cut, not its start; pops/clicks start on the overshoot peak / press frame. After mixing, render a waveform (`ffmpeg … showwavespic`) and look at it: no single event (e.g. a bright ding) should tower over the rest — pull it down 5–7 dB. Fewer, meaningful events sound more professional than one sound per text line.
- **Synthesized fallback is second best.** Raw filtered noise + bare sine pops sound "aneh" (Rhara rejected them). If you must synthesize, use brown-noise whooshes with a moving low-pass and stereo pan, pitched pops with a soft click, sub thuds, bell partials (1, 2, 3.01, 4.2) for chimes, a light room reverb — and tell the user real recordings need the network setting above.
- earshot (Leonxlnx) can make/judge sounds, but installing it was blocked in the sandbox; don't rely on it.

## 11. Cinematic mode: GSAP + Bang Motion rules
Use for full-frame pieces (showreels, explainers, feed/promo videos, openers) or whenever Rhara picks "sinematik" in the intake. Overlay mode (section 8) keeps the sticker look; borrow only the motion-blur and easing ideas there, and keep blur light so the chroma key stays clean. Rules adapted from the MIT-licensed Bang Motion skill (Bang Tutorial); approved by Rhara after the "Kinetic sebelum vs sesudah" test (`examples/kinetic-gsap/`).

**Engine.** Load GSAP locally (`vendor/gsap.min.js`, copy it next to the HTML; CDNs are blocked in the sandbox). Build one `gsap.timeline({paused:true})`, use `immediateRender:false` on every `fromTo`, pad the end with `tl.set({},{},DUR)`, and expose `window.render=t=>{tl.seek(t,false); …per-frame extras…}` so `engine/render.py` works unchanged. Everything must be a function of t: no `Math.random()` at render time, no CSS animations. Never put an HTML comment inside `<style>` (it kills the first @font-face).

**Write a style brief first** (in the reply, 3–5 lines): mood, palette roles, font pair, camera plan, transition per cut. Then code.

**Anti-PPT rules (it is a video, not slides):**
- Never a static background. Pick one: slow gradient drift, grain texture (`feTurbulence`, offset stepped ~12×/s from t), giant ghost word scrolling at 5–10% opacity, soft blobs. Use ≥2 layers (bg + texture/ghost).
- Camera rig: a `CAM={s,fx,fy}` proxy tweened by the timeline; the world layer gets `translate+scale` each frame, clamped to the frame edges, plus ±0.5–1% breathing (sine). Change shot size between scenes (wide → medium → close-up); cut on a jump (`tl.set`) then ease back out, or push into the text as the transition.
- Every cut uses a different transition from the menu: whip/wipe with blur, circle reveal, push-through (camera zooms into the text while the next bg floods), rack focus (old layer scales down + blurs + fades), panel rising from an edge, rotateY card flip, mask reveal (logo/photo through a growing `clip-path`). Overlap: the next scene starts before the old one has finished leaving.
- Text: sentence case, weight 500–600 for body, no default end period, one accent word per line (serif italic or highlight bar). Caps display (Anton/Archivo Black) only for one short punch line. Minimum sizes on 1080 wide: body ≥ 44px, headline ≥ 96px.
- Split text into chars (wrap words in `white-space:nowrap` spans). Entrances `power4.out` 0.7–0.9s with stagger 0.025–0.035s; exits `power2.in` 0.3–0.4s, stagger 0.01s. Vary entry direction per scene (up, left, scale-down from 1.25).
- Directional motion blur: a per-group SVG filter `<feGaussianBlur stdDeviation="x y">` with a widened filter box (x/y −70%, w/h 240%); tween the deviation from 30–55 → 0 on enter and 0 → 45–55 on exit along the travel axis (other axis ≈ 8%).
- Contrast: text on a background "pocket" with luminance ≤25% or ≥80%; check stills for this.
- Highlight bar: set its initial `scaleX:0` and rotation with `gsap.set`, not in CSS (GSAP overwrites the CSS transform).
- Logo reveal: white rounded card opening with `clipPath: circle(0%→75%)` while the logo inside settles from scale 1.4 / −6° to 1 / 0°; address line tracks in (`letterSpacing 0.5em→0.02em`).
- Check: contact sheet of stills at each scene + mid-transition, then a 3fps tile sheet of the MP4; read every word for typos before sending.
- When Rhara compares versions, deliver a side-by-side (`hstack`, 540×960 each, labelled "SEBELUM / SESUDAH").

## Render engine

HTML skeleton notes:
- One `#stage` (page size, overflow hidden). Scenes as absolutely positioned divs; toggle with `display:block/none` (NOT visibility — a child with visibility:visible shows through a hidden parent). If a child's visibility must be toggled, restore it with `inherit`.
- `window.setup()` runs once after fonts load (measure/fit text). `window.render(t)` sets every style from t.
- Helpers:
```js
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const E={expoOut:x=>x>=1?1:1-Math.pow(2,-10*x),
 expoInOut:x=>x<=0?0:x>=1?1:x<.5?Math.pow(2,20*x-10)/2:(2-Math.pow(2,-20*x+10))/2,
 cubicInOut:x=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2,
 backOut:x=>{const c1=1.70158,c3=c1+1;return 1+c3*Math.pow(x-1,3)+c1*Math.pow(x-1,2)},
 sineInOut:x=>-(Math.cos(Math.PI*x)-1)/2};
const P=(t,s,d,e='expoOut')=>E[e](clamp((t-s)/d));
const lerp=(a,b,k)=>a+(b-a)*k;
const vel=(t,s,d,e)=>Math.abs(P(t+1/60,s,d,e)-P(t-1/60,s,d,e))*30; // for motion blur
```
- Draw-on: `<path pathLength="1">`, `strokeDasharray='1 1'`, `strokeDashoffset=1-k`.

render.py:
```python
import subprocess, sys
from playwright.sync_api import sync_playwright
FPS=30; OUT=sys.argv[1]; DUR=float(sys.argv[2])
ONLY=[float(x) for x in sys.argv[3].split(',')] if len(sys.argv)>3 else None
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--allow-file-access-from-files','--disable-web-security'])
    pg=b.new_page(viewport={'width':1080,'height':1350})  # set to stage size
    pg.goto('file:///ABS/PATH/index.html'); pg.evaluate('document.fonts.ready'); pg.wait_for_timeout(500); pg.evaluate('setup()')
    if ONLY:
        for t in ONLY: pg.evaluate(f'render({t})'); pg.screenshot(path=f'{OUT}_{t:05.2f}.png')
    else:
        ff=subprocess.Popen(['ffmpeg','-v','error','-y','-f','image2pipe','-framerate',str(FPS),'-i','-','-c:v','libx264','-preset','veryfast','-crf','18','-pix_fmt','yuv420p','-movflags','+faststart',OUT],stdin=subprocess.PIPE)
        for i in range(int(DUR*FPS)): pg.evaluate(f'render({i/FPS})'); ff.stdin.write(pg.screenshot(type='jpeg',quality=94))
        ff.stdin.close(); ff.wait()
    b.close()
```
Usage: `python3 render.py chk/f 0 "0.5,2,4.2"` for stills; `python3 render.py out.mp4 13.6` for the video. Write check stills into a fresh folder each round (don't bulk-delete). Check sheet: `ffmpeg -i out.mp4 -vf "fps=4,scale=180:-1,tile=11x5" sheet.jpg`.

Audio: no music unless Rhara gives a track; if given, run the audio scan (section 14) and snap slams/pops/cuts to its `beats`/`onsets` (big moments on `drops`), then mux with ffmpeg.

## Rules from Rhara
- Colors, shapes and branding change per project — adapt, never copy the references.
- This skill (and its public repo) stays brand-neutral: never write the name, logo, address, phone number, palette, content calendar or approved answers of a brand Rhara handles into it. Those come from the brand's brief or the chat each time.
- Colors: not one flat color — several colors are fine as long as they harmonize; pay attention to font pairing and to emoji shape and color.
- Motion should make people want to keep watching: commercial but not stiff, never dizzying.
- Ignore platform end-cards (TikTok outro) in reference videos — they are not material.
- When animating a character illustration: keep the original design as-is, only add supplementary effects on top.
- Don't reproduce third-party brand logos from the references.
- Vary the motion every time: each new video/theme gets its own motion set — never fall back to one favourite entrance (e.g. pop + small bounce on every card). Within one video, give each scene a different In and Out preset from section 9; across videos pick a dominant motion family that fits the theme (playful/plot twist → bouncy & rotate; edukasi/tips → slides, wipes, line reveals; promo/CTA → zoom & tap). List which preset goes on which scene before rendering. Cap big-overshoot presets (e.g. Zoom Bounce it 1.65×) on large cards so they never leave the frame.
- When a VO file is given, sync every card entrance, stamp, highlight and chip to the VO (word timestamps + pauses from the audio scan, section 14) and start entrances early enough that the card is fully visible when its phrase starts.
- Poll/voting cards that the VO asks as a question stay unanswered: highlight each option as it is spoken, then a "?" — never a tap that picks one.
- Don't draw clothing as stickers; use the brand's real logo (vector) and neutral icons (chat bubble, sparkles) instead.
- Overlay text approval: before rendering, show EVERY text that will appear as an editable form widget (one field per element, prefilled) and render only after Rhara submits it. Placeholders from the content plan (model names, results, proof) must be flagged.
- No "#1 / #2" style numbering or other unusual typing unless Rhara confirms it first (use words like "PERTAMA", or icons instead of numbers when she asks).
- No pointing-hand emoji (can read as a middle finger) — use round arrow badges. Check face emoji expressions read correctly (worried ≠ angry: brows rise toward the center).
- Keep Rhara's own typing exactly as she wrote it in the form (spacing, "!!", spelling).
- Show the design before rendering: a storyboard image of EVERY scene (stills of the real overlay over her footage), wait for her OK, and when she asks for a change re-show the design instead of re-rendering everything.
- CTA arrows point at the TikTok profile avatar on the right rail (≈ x 986, y 866 on 1080×1920, above like/comment): curved arrow drawn on from the CTA + pulsing ring around the avatar. CTA wording comes from the content plan or the brand's approved phrase; don't improvise slang (e.g. "cus").
- Never add text she didn't approve (no extra labels like "notes curhat"); emoji she types become SVG icons.
- No system emoji anywhere (also not in showreels); draw icons as SVG.
- Rhara's GitHub repo (rharabee022/Skill-AI-Motion-Overlay-Motion-Rendang., branch main) and this skill must stay IDENTICAL (she asked for sync, Dec 2026). Whenever this SKILL.md changes: propose the update, and once she has saved it, push the exact same SKILL.md (plus any engine/example file it mentions, README if usage changed) to main in the same chat. Before pushing, diff the saved skill against the repo copy; they must match exactly (a missing final newline is fine).

## 12. Editing Rhara's own footage (cut + inserts)
When she sends a raw video and says "cut aja, yang penting jangan sampai dihapus semua":
- Map the footage first: 2 fps tile sheet for beats, a grid still (red lines every 200 px) for face/product position, audio scan with `--words` (section 14) for where and what she speaks (often only the first seconds). Match it to the content-calendar row for that date (hook, script beats, caption).
- Keep every beat she filmed; trim long holds and place 2–3s full-frame cinematic inserts (section 11) between beats, plus an end card. Let inserts cover the tail of one shot and the head of the next, so the base edit is mostly straight cuts of her clip. Unseen parts of a shot (covered by an insert) can be reused later, e.g. as live footage behind the end card.
- Build: base edit with ffmpeg trim/concat, then one HTML page rendered as transparent PNG → `qtrle` .mov (opaque during inserts, stickers over footage), overlay onto the base, keep her audio.
- **Check the base length against the motion timeline** (`ffprobe -count_frames`); pad with `tpad=stop_mode=clone` so the end card is never cut off (the WA number went missing once).
- Text and picture must tell the same thing: "contohnya supplier satu ini" needs the visual to point at the brand (arrow → logo card → iris into the store shot), not a generic icon. Compute iris/mask centers from the element's on-screen rect (`getBoundingClientRect`) while the camera rig moves.
- End cards need a payoff, not a static hold. Chat-app ending that worked: phone mockup (brand logo avatar + WA number in the header, image bubble cropped from her footage, skeleton bubbles without text, "mengetik...", ticks turn blue), then zoom out: the coral background fades while the phone shrinks to 60% and floats over live store footage, and a cream WA pill with the number pops below it. No real app logo.

## 13. Lessons from HyperFrames, OneTake, Lemo-Opuscar, Collage B-roll, Claude Animation Base
Studied Dec 2026 (HeyGen HyperFrames Apache-2.0; OneTake PolyForm **Noncommercial** — use its ideas, never copy its code or looks into paid work; Lemo-Opuscar docs CC BY-NC, code MIT, films you make are yours; gbro-collage-broll MIT but needs Gemini + Codex image_gen; Claude Animation Base MIT, its Clawd mascot is Anthropic's — never draw it). Worked example: `examples/footage-mix-edit/`.

**Plan before building (all five agree).**
- Three concepts that differ in their central idea (one element transforming through everything / one camera move through scale / before-after split / chain reaction / collage / a UI reel…), each with its hook frame, what carries every boundary and its look. Rhara picks (or says "gabungan" — then combine them as chapters of one film, each chapter keeping its own grammar).
- Beat sheet: `t · beat · what moves · what is still · what carries into the next beat`. Lock cuts to the music grid (`beats` from the audio scan, section 14) but never cut on every beat; vary shot length ≥4×.
- Write the "reads" (Animation Base): what the viewer must understand per moment, one read at a time. Hold text ≥ letters/15 + 1.5 s after it lands (Lemo). A typed label must be finished long before it leaves — Rhara caught "outfit h" as a typo.

**Carry, don't replace (OneTake).** At every boundary something on screen survives and becomes the next beat: the video shrinks (size first, then position) into a torn paper piece of the collage; three slam words fly back and close up into the lockup; a collage piece (the shirt) grows into a printed photo whose image comes alive as video, then the print opens to full frame. Mutually exclusive scenes swapped with display:none are slides. Hard cuts only for bursts of hits.

**Footage edits.**
- Measure the footage first: frame-difference motion energy → peaks = hand flips / hair flips = cut points (cut on action). Map 4 fps strips around the peaks to pick in/out.
- Phone `.mov` files are often stored landscape with rotation metadata: let ffmpeg auto-rotate when extracting (`-vf scale=1080:1920`), then work in 1080×1920.
- Footage in HTML: extract frames as JPG per clip, `render(t)` is async and awaits `img.decode()` for the current frame (deterministic, no `<video>` seeking). `engine/render.py` awaits it.
- Each cut gets its own transition on the beat: whip pan with directional blur, zoom-through (outgoing scales 1→2.4 with blur, incoming 1.4→1), wavy brand band (`bandPath`), iris from the face. Punch-in 1.08→1 on every incoming clip, slow push while holding.
- Kinetic slam words sit on the lower third (shirt area, never the face), fitted to ≤900px wide, white/pink with a soft plum shadow.

**Collage look without AI (from gbro-collage-broll).** Halftone duotone (plum dots on cream, cell 8px, contrast up) cut out with torn edges (`examples/footage-mix-edit/halftone.py`), one piece kept in colour for the product (the shirt print), flat paper ground from the palette, colour-paper accents, tape strips. Pieces enter on a **12 fps stepped clock** (stop-motion), backOut, alternating sides, then leave the same way. Don't add hand-drawn circles/doodles around the product unless Rhara asks (she removed one).

**Camera (OneTake/Lemo).** Every shot has a reason; ≥4 different moves; key the subject slightly ahead, hold dead still on the important read; rests make moves land. Zoom never shows past the footage edge.

**Sound (Lemo/OneTake).** Judge order: sound, rhythm, camera, picture. One CC0 music bed (Openverse, credit it) at about −17 dB under the SFX; recorded foley only on visible actions (whoosh peak on the cut, a soft thud on each slam word, pops on collage landings, keys while a label types); at least one real silence (~0.8 s, music gated to 0) right before the reveal, and the first sound after it is the most important one (a chime on the lockup). Fewer events than beats. Never synthesised imitations when recordings are reachable.

**Check before showing.** Contact sheet of stills at every beat and mid-transition, then a 2 fps tile sheet of the MP4; look for text crossing the frame edge, text over a same-colour background (white tagline on a white shirt → put it in a dark pill), and pieces covering the read.

## 14. Listening: audio scan (beat, words, intonation)
Claude can't hear, but it can measure. Run this on every song, VO or raw video Rhara sends, before timing anything. Same script as `engine/audio_scan.py` in Rhara's repo.

**Setup (once per session):** `pip install --break-system-packages -q librosa soundfile faster-whisper matplotlib`. The speech-to-text model downloads from Hugging Face on first use (`small` ≈ 460 MB, ~9 s for 10 s of audio on 2 CPUs; `--model medium` for hard audio). Needs `huggingface.co` and `*.hf.co` in Allowed websites (Rhara added them Dec 2026). If blocked: beat and pitch still work; ask her to paste the script/lyrics or CapCut auto-captions and align them to the pauses.

**What to read from it:**
- Song: `tempo`, `beats` (cut/pop grid), `onsets` (drum hits for small pops), `drops` (energy jumps → hero moment / scene change), `energy` per 0.5 s (calm vs busy parts), `key` (mood hint only). Ignore tempo/key/drops on a VO-only file.
- VO / talking head (`--words`): word timestamps `s`/`e`, `pauses` ≥ 0.3 s (scene boundaries), `emph` = words she says clearly higher or louder than her average → candidates for the punch word / accent highlight. Still offer them in the overlay-text form; never decide for her.
- Always pass the brand and product words with `--prompt "<nama brand>, <produk>"` — without it a brand name came out as gibberish. Whisper can drop or mishear words: the approved overlay text and the content-plan script win, the scan only gives timing.
- Lyrics over loud music transcribe poorly (no vocal separation here); prefer lyrics she pastes, aligned to beats.
- When timing matters, show Rhara the `.png` (waveform + red beats + blue drops; pitch line with the words, bold = emphasised) so she can say "drop-nya bukan di situ".
- Taste stays hers: report what was measured, ask her to check the feel by ear.

```python
# audio_scan.py — python3 audio_scan.py <song|vo|video> <out_prefix> [--words] [--model small|medium] [--prompt "Nama Brand, produk"]
# -> <out>.json (tempo, beats, onsets, energy, drops, key, words w/ pitch+loudness, pauses) + <out>.png
import sys, json, subprocess, numpy as np, librosa
src, out = sys.argv[1], sys.argv[2]
WORDS = '--words' in sys.argv
MODEL = sys.argv[sys.argv.index('--model')+1] if '--model' in sys.argv else 'small'
PROMPT = sys.argv[sys.argv.index('--prompt')+1] if '--prompt' in sys.argv else None  # brand/product words
wav = out + '_16k.wav'
subprocess.run(['ffmpeg','-v','error','-y','-i',src,'-vn','-ac','1','-ar','16000',wav], check=True)
y, sr = librosa.load(wav, sr=16000)
dur = len(y)/sr; R = {'duration': round(dur,2)}

# beat / tempo / hits
tempo, beats = librosa.beat.beat_track(y=y, sr=sr, units='time', hop_length=128)  # 8 ms grid
R['tempo'] = round(60/float(np.median(np.diff(beats))),1) if len(beats) > 3 else round(float(np.atleast_1d(tempo)[0]),1)
R['beats'] = [round(float(b),3) for b in beats]
R['onsets'] = [round(float(o),3) for o in librosa.onset.onset_detect(y=y, sr=sr, units='time', backtrack=True, hop_length=128)]

# energy per 0.5 s (0..1) + biggest rises = drop / chorus candidates
hop = sr//2; rms = np.array([np.sqrt(np.mean(y[i:i+hop]**2)) for i in range(0, len(y), hop)])
e = rms/(rms.max()+1e-9); R['energy'] = [round(float(v),3) for v in e]
rise = np.convolve(np.diff(e, prepend=e[0]), np.ones(4), 'same')
D = []
for i in np.argsort(rise)[::-1]:  # strongest rises, at least 4 s apart
    if rise[i] > 0.15 and all(abs(i-j) >= 8 for j in D): D.append(i)
    if len(D) == 3: break
R['drops'] = sorted(round(float(i*0.5),1) for i in D)

# key (Krumhansl)
ch = librosa.feature.chroma_cqt(y=y, sr=sr).mean(1)
maj = np.array([6.35,2.23,3.48,2.33,4.38,4.09,2.52,5.19,2.39,3.66,2.29,2.88]); mnr = np.array([6.33,2.68,3.52,5.38,2.60,3.53,2.54,4.75,3.98,2.69,3.34,3.17])
N = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B']
sc = [(np.corrcoef(ch, np.roll(p,k))[0,1], N[k]+m) for k in range(12) for p,m in ((maj,' major'),(mnr,' minor'))]
R['key'] = max(sc)[1]

# intonation: pitch (Hz) + loudness every 10 ms
f0, vf, _ = librosa.pyin(y, fmin=70, fmax=500, sr=sr, hop_length=160)
loud = librosa.feature.rms(y=y, hop_length=160)[0]; ft = librosa.times_like(f0, sr=sr, hop_length=160)

if WORDS:
    from faster_whisper import WhisperModel
    m = WhisperModel(MODEL, device='cpu', compute_type='int8')
    segs, _ = m.transcribe(y.astype(np.float32), language='id', word_timestamps=True, vad_filter=True, initial_prompt=PROMPT)  # array, not path (PyAV clash)
    W = [{'w': w.word.strip(), 's': round(w.start,2), 'e': round(w.end,2)} for s in segs for w in s.words]
    for w in W:
        k = (ft >= w['s']) & (ft <= w['e']); p = f0[k]; p = p[~np.isnan(p)]
        w['pitch'] = round(float(np.median(p)),1) if len(p) else None
        w['loud'] = round(float(loud[k].mean()),4) if k.any() else 0
    P = np.array([w['pitch'] for w in W if w['pitch']]); L = np.array([w['loud'] for w in W])
    for w in W:  # emphasis = clearly higher or louder than her average -> punch word candidate
        zp = (w['pitch']-P.mean())/(P.std()+1e-9) if w['pitch'] and len(P) > 2 else 0
        zl = (w['loud']-L.mean())/(L.std()+1e-9) if len(L) > 2 else 0
        w['emph'] = bool(zp > 1 or zl > 1)
    R['words'] = W
    R['pauses'] = [[W[i]['e'], W[i+1]['s']] for i in range(len(W)-1) if W[i+1]['s']-W[i]['e'] >= 0.3]

json.dump(R, open(out+'.json','w'), ensure_ascii=False, indent=1)

import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
fig, ax = plt.subplots(2, 1, figsize=(14,5), sharex=True)
ax[0].plot(np.arange(len(y))/sr, y, lw=.3, c='#888'); [ax[0].axvline(b, c='#e4572e', lw=.6) for b in R['beats']]
[ax[0].axvline(d, c='#2e86ab', lw=2) for d in R['drops']]; ax[0].set_title(f"{R['tempo']} BPM · {R['key']} · merah = beat, biru = drop")
ax[1].plot(ft, f0, c='#c2185b', lw=1.2); ax[1].set_ylabel('nada (Hz)')
for w in R.get('words', []):
    if w['pitch']: ax[1].text(w['s'], w['pitch'], w['w'], fontsize=7, color='#000' if w['emph'] else '#999', weight='bold' if w['emph'] else 'normal')
plt.tight_layout(); plt.savefig(out+'.png', dpi=110)
print(json.dumps({k: R[k] for k in ('duration','tempo','key','drops')}), len(R['beats']), 'beats', len(R.get('words',[])), 'words')
```
Tested Dec 2026: 120 BPM click track → 120.0 BPM, drop found at the right second; Indonesian test VO → full word timing, pauses and pitch line.

## 15. Small graphics & icons (so they never look "aneh")
- Never hand-draw complex objects (clothes, people, products) as stickers. Use: (a) open-source icon sets, (b) crops of Rhara's own footage (e.g. a product photo inside a chat bubble), (c) the brand's real assets (logo SVG).
- Icon sources (network on): Phosphor (`npm pack @phosphor-icons/core`, weights thin…fill + duotone, MIT) for general icons; Material Design Icons (`npm pack @iconify-json/mdi`, Apache 2.0) when Phosphor lacks it (lipstick, mirror-variant, lotion, spray, brush, hair-dryer, face-woman-shimmer). Microsoft Fluent Emoji (raw.githubusercontent.com, MIT) only if its colors fit the palette. The iconify.design API is blocked.
- Rhara's default icon style = **solid badge**: filled icon centered in a solid circle (icon ≈ 55% of the badge). Colors come from the brand palette and must contrast: dark/strong badge → light icon, pastel badge → deep icon of the same family; never two light colors. Example (beauty): rose #E86A92 / blush #F7C6D0 / plum #6B2D5C / nude #E9C9B1. Any other palette she sends gets the same role mapping + contrast check.
- One set = one style per video (same weight, corner radius, palette). Meaning must match the line of text; if nothing fits, use no graphic.
- Before building a set, show an icon sheet (labels + which items become 3D) and wait for approval.
- Lessons from the Anatomy skill (wheresryan22, MIT; its build scripts are blocked here, use the ideas only): a real recognisable object beats abstract shapes; build from many small purposeful parts (screws, seams, labels); volume = 4-tone faces + lighter top + bevel + soft shadow under; calm palette with ONE accent; every line ends on something; no text inside the drawing; one consistent camera; check crops at 4× before sending.

## 16. 3D items (Three.js, rendered headless)
- Engine: `npm pack three@0.170.0`, page with an importmap to `package/build/three.module.js` + `examples/jsm/`, Chrome flags `--use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist --allow-file-access-from-files`, `preserveDrawingBuffer:true`, deterministic `window.render(t)`, screenshot per frame → ffmpeg. For overlays use `alpha:true` + `omit_background`. Blender is not installed.
- Look: ACES tone mapping exposure ~0.8, RoomEnvironment env intensity 0.55–0.6, one warm directional sun with PCF soft shadows (radius 6), floor in a tint of the background, fog to hide the horizon, cream/blush background. Build with RoundedBoxGeometry, LatheGeometry (bottles, brushes, mascara, teardrop blender), ExtrudeGeometry with bevel (bubbles, coins, badges, tags), canvas textures for labels/cardboard/bills/screens/bubble text.
- Good subjects: parcels, bags, racks + hangers (no clothes), phone with chat screen, hang tags, wallet (opens, bills fan out), cash stack, coins, 3D question mark, megaphone, calendar, pin, chat bubble, check badge; beauty: lipstick (slanted bullet via vertex-edited cylinder), compact (hinged lid + mirror), brush, pump bottle, perfume, mascara, beauty blender, nail polish. Clothes/fabric come out like pillows → use her footage.
- Pitfalls fixed: thin glossy tubes (clearcoat) show a white streak → build marks like the check as an extruded flat shape, matte. Paper (bills) = thin boxes, parallel, spaced in z, kept inside their pocket; angled planes intersect and look see-through. A hinged lid/flap moves its pivot in z so the closed state sits in front of the inner parts. Objects whose front matters face the camera (rotation.y = camera azimuth).
- Camera: front / three-quarter view (elevation ≈0.26–0.34 rad), NOT top-down (Rhara: "kok top view semua?"). For many items put the back row on a podium/step. Keep pins/tags/strings inside the frame.
- Text goes in an HTML layer on top of the canvas (same page) or a separate overlay, not modelled in 3D (except labels/bubble faces).

## 17. Natural motion & precise text (default for everything)
- Pops/bounces use a damped spring, not piecewise keyframes: `spring(t,f,z)=1−e^(−zωt)(cos ωd t + zω/ωd · sin ωd t)`, ω=2πf. Typical: card scale f 1.8–2.0 z 0.55–0.6; position f 1.3–1.6 z 0.7; rotation lags 0.05–0.1s. Start from scale 0.6–0.85, never 0. Fades use C2-smooth `x³(x(6x−15)+10)`.
- Offset properties (scale → position → rotation), big things move slower than small, exits faster (0.3–0.35s), paths arc a little, motion blur and squash follow real velocity.
- 3D physics: precompute drops at 480 Hz (g = −18, restitution 0.28–0.35 heavy, 0.55 spongy), squash on each landing from impact speed (≤15%, decays ~9/s), damped pendulum for swinging tags/megaphones, staggered entries with a different entrance per item (drop, slide, rain, pop-spin, swing, flip, rise, open, roll, spin).
- Text inside cards: measure glyphs (canvas `measureText` actualBoundingBox, cap height from "H") and place SVG text by baseline: x = (W − inkWidth)/2 + left bearing, y = (H + capHeight)/2. Padding scales with font size. Badges/icons sit outside the text box; check stills for overlaps.
- Strike-through price: line from the measured ink box, at half the digit height, 5% past each side, thickness ≈ 8.5% of font size, drawn left→right, old price dims, new price springs in. (Only for brands that allow it — some forbid price breakdowns; check the brand's rules.)
- Reference samples: Sample_Gerakan_Natural.mp4 (before/after), Sample_3D_Gerakan.mp4.

## 18. Speed ramp edits from Rhara's clips
- Map clips (6 stills each), build a story order (e.g. warehouse → fabric → pattern → packed → racks), cut on beats (≈136–140 BPM, 0.43–0.44s per beat).
- Time-remap each clip with a speed curve and blend source frames per output frame (real motion blur when fast, linear interpolation when slow). Curves: "montage" fast–slow–fast (hi 5×, lo 0.35×, |2u−1|²); "cinematic" slow→fast into the cut (lo + (hi−lo)·u^2.5); constant whip; ending decelerates to ~0.1×. 2-beat holds for hero shots with deeper slow-mo. 240 fps clips give the best slow-mo; 24 fps 4K clips need `minterpolate` (mention possible smearing). Landscape clips get center-cropped (soft).
- Stutter bursts: 4 micro-cuts in one beat at 2×. Zoom punch 1.05–1.07 → 1 on each cut.
- Never color-grade her footage unless she asks (she was upset when it was graded). Deliver a version with a 136/140 BPM tempo-guide beat (kick, snare, hats, hat rolls on stutters) and a no-audio version.
- Text on speed ramps ("sinematik bersih"): white DM Sans with soft shadow, per-char entrances with motion blur on the beats, words slamming on stutter sub-beats; extend the ending ~2s so address/WA can be read.

## 19. Packs: bubble chat & bumper out
- Bubble-chat styles: WA chat (white incoming left, typing dots, green reply right with blue ticks → magenta key), sticker card (cream card + accent "?" badge, brand-colour answer card + logo badge), TikTok comment reply (white card, avatar, heart; grey reply with the brand avatar), 3D bubble (extruded accent question with ink text, brand-colour answer). Only answers the brand approved; unanswered questions show the question only.
- Bumper out (5s, 1080×1920) styles: Minimal (cream bg + light grain, thin rounded frame drawing on, big logo rising from a mask, address per word, small "WA" + big number), Sinematik (brand-colour gradient + grain + ghost word, logo card circle reveal, address per letter, WA pill with shine), Stiker (dotted bg, tilted logo sticker, address card + pin badge, WA pill, sparkles), 3D (parcel with logo label drops, pin lands). If the brand already has bumpers, offer those first and ask which one; show stills before generating a new one. Logo, address and WA number come from the brand's brief, never from this skill.

## 20. Podcast edit (talking head → podcast-style edit with B-roll motion)
Use when the user wants their own talking-head video (often with an SRT) edited "ala podcast". Learned from a 40 s edit (Dec 2026). The main deliverable is a full `_EDIT.mp4`; overlay files are extras.

**Intake.** The podcast elements question from section 0, plus the usual visual-style multi-select, fonts, outline and bumper. A palette given "for the text": the darkest colour is the main text colour (white outline), light colours go on dark pills/cards, never straight on a white wall.

**Map first.**
- Cuts: `ffmpeg -i in.mp4 -vf "scale=270:-1,select='gt(scene,0.08)',showinfo" -f null -` (needs the default log level). Jump cuts usually sit on sentence pauses = places for zoom changes.
- Face and free space: grid stills (lines every 100 px) at 3–4 times; note the face box, the free wall areas and the chest area.
- Words: audio scan `--words` (section 14). If an SRT is given its text wins: align SRT tokens to the whisper words with `difflib.SequenceMatcher` on normalised words and interpolate unmatched ones inside the block's time span.

**Build: one HTML page with the footage inside.** Extract every frame as JPG (`-q:v 3`); `render(t)` is async and awaits `img.decode()` of the current frame; frames past the end clamp to the last one (end hold). Layers bottom→top: split-panel bg · camera wrap (footage) · white seam · split graphics · full-screen B-roll · kinetic lockups · lower thirds · CTA · captions · topic pill.
- Camera: keyframes `[t, scale, fx, fy, jump|ease, dur]`. Jump at every cut (alternate wide 1.0 ↔ close 1.15–1.25 around the face), eased 0.25 s punches (+5%) on emphasised words, +1.2% slow drift per shot. transform-origin = the face, so zoom never shows an edge.
- Split-screen: shrink the camera wrap's height 1920→1000 first (expoOut 0.5 s), then move the footage up ~160 px (0.22 s later) so the face re-centres; bottom corners round to 56 px, a white seam follows the edge, the panel bg sits below. Exit in reverse. A full-screen B-roll can end by sliding its top edge down to the seam, becoming the split panel (same colour).
- Full-screen B-roll transitions, a different one per cut: radial wipe from a corner, iris with a white ring, panel pushing up from the bottom, whip-pan with horizontal motion blur, slide down with blur.
- B-roll graphics come from the script, one idea per beat: money runs out → calendar counting up + draining bar + rubber stamp; "second income" → kinetic lockup; job title → lower third with icon badge; "no need to go to the store" → store badge + X stamp that morphs into a phone; online wholesale → boxes flying out of the phone; store name → logo card reveal; catalogue → product photos in a scrolling row + pointer taps with ripple + check; order by chat → chat mockup (image bubble, skeleton bubbles, typing dots, ticks); goods arrive → parcel drop with bounce and squash; CTA → stacked card.
- Topic pill: blinking REC dot, topic typed in, 7 waveform bars driven by per-frame STFT band energy (log, normalised to the 97th percentile).
- Product photos: ask for the brand's catalogue photos and use them as portrait 4:5 tiles in a scrolling row (3 visible + pagination dots), not crops of the footage.
- A logo always sits on white (card or badge), centred with flex; verify on a still by measuring the ink margins (left ≈ right, top ≈ bottom).
- Stamps (HABIS, SOLD…) look like real rubber stamps: white card, dark double border (outer solid, inner dashed), text centred from measured glyphs, tilt about −7°; slam in from 1.9× with a spring, the thing under it shakes, small ticks burst out.

**Captions + kinetic without doubles.**
- Chunks of ≤3 words / ≤15 chars; the active-word pill (measured from glyphs, section 3) slides from word to word, and the active word changes colour only when the pill arrives (spring > 0.6).
- Every kinetic lockup or full-screen title is a caption-hide window `[a,b]`. A chunk that starts inside a window more than 0.3 s before its end is dropped (its words are already on screen); a chunk that starts in the last 0.3 s waits for `b` and pops in then. Kinetic exits are short (≤0.3 s) and finish before `b`. Check the frame right after every window for doubled text.
- Caption y follows the layout: chest (~1250) normally, ~1150 under a lower third, inside the video (~885) during split, ~1300 over full-screen B-roll.

**Placement.** Text never covers the face. The CTA goes into the empty wall beside the speaker (measure it on a grid still at the final zoom; ease the end zoom down so the space stays free), stacked vertically: logo badge → kicker + name card → address (2 lines) → phone number. An arrow to the profile avatar that would cross the face is replaced by a red heart popping on the like icon (estimated ≈ x 986, y 1012 on 1080×1920, below the avatar; say it is an estimate).

**Bugs met (check for them).**
- Animating a wrapper's width while measuring its child every frame creates a feedback loop and the width sticks at 0. Stills looked fine; only the sequential render broke. Set the wrapper to `auto` before measuring, or measure once in setup.
- A `fit()` that clears the inline font-size falls back to 16 px: keep the original size in `dataset`.
- Measure only after `document.fonts.load(...)` for every face.
- Stills always start from a fresh state, so also render 5–7 consecutive stills through every animated element in one session before the full render.
- No local web server or browser-security flags (they were refused): embed the fonts as base64 in a CSS file and the data as `data.js` (`window.D=…`), then open the page from file://.

**Deliver.** `_EDIT.mp4` with the user's audio (`apad` + `-t`, ~1.3 s hold at the end when there is no bumper so the address can be read), plus `_GREENSCREEN.mp4` and `_ALPHA.mov` with the graphics only; say that zoom and split exist only in the EDIT. Render the EDIT (JPEG frames) and the overlay (PNG, omit_background) in parallel: ~2.5 min each for 41 s. Check with a 2 fps tile sheet of the EDIT. Send the EDIT as soon as it is ready and the overlays after.

## 21. Depth effects on talking-head footage (person matte)
Learned Dec 2026 from a 9:16 showcase reel: 17 effects on one talking-head take, ~1.1 s each. Twelve of them put graphics BETWEEN the background and the person (text, cards, UI behind the head; an outline around the body), and that is what makes them look expensive. Ignore the reel's branding, its creator and the TikTok end card. Combine with section 20 when the whole video is edited.

**Matte first.** `engine/matte.py` (RobustVideoMatting MobileNetV3, ONNX on CPU). Setup: `pip install --break-system-packages onnxruntime opencv-python-headless`; model `rvm_mobilenetv3_fp32.onnx` (15 MB) from the GitHub release `PeterL1n/RobustVideoMatting` v1.0.0 (`https://github.com/PeterL1n/RobustVideoMatting/releases/download/v1.0.0/rvm_mobilenetv3_fp32.onnx`, needs github.com allowed). Output = grayscale alpha video (white = person); recurrent states keep it from flickering.
- `--dr` sets the internal size: aim for about 700 px on the long side (0.36 for 1920 tall, 0.7 for 1024 tall). Tested on a 576×1024 clip: dr 0.375 lost dark legs on a dark floor (14 fps); dr 0.7 kept the whole body (4.5 fps). Expect ~2–5 fps at 1080×1920, so run it in the background while building.
- Check a 4-still grid of the matte before building. Head + shoulders must be clean for behind-the-head effects; the whole body for outlines and cut-outs. Text burned into the source shows up as holes: use the raw footage.
- Cut-outs: `ffmpeg -i in.mp4 -i alpha.mp4 -filter_complex "[1]format=gray,gblur=sigma=1[a];[0][a]alphamerge" cut/%05d.png` next to the JPG frames (section 20, async render awaiting `img.decode()`). Page layers: footage → graphics BEHIND → cut-out → graphics IN FRONT (labels, captions, counter, away from the face). Decide front/back per element.
- Background without the person (vertigo, moving the person): ask for 2–3 s of the empty set (clean plate); otherwise `cv2.inpaint` with the dilated matte, or hide the hole with blur.
- If github.com is blocked or the matte fails, say so and offer the effects that need no matte (digital zoom, zoom-through, pull-back, phone mockup, checklist on free wall).

```python
# matte.py (minimal copy; the repo's engine/matte.py adds --warm 150 — always use that one) — python3 -I matte.py in.mp4 alpha.mp4 [--dr 0.36] [--ss 0] [--t 0] [--model rvm_mobilenetv3_fp32.onnx]
import sys, subprocess, json, numpy as np, onnxruntime as ort, time
a = sys.argv; src, out = a[1], a[2]
opt = lambda k, d: a[a.index(k)+1] if k in a else d
ss, tt, dr = opt('--ss','0'), opt('--t','0'), float(opt('--dr','0.36'))
model = opt('--model', 'rvm_mobilenetv3_fp32.onnx')
info = json.loads(subprocess.run(['ffprobe','-v','error','-select_streams','v:0','-show_entries','stream=width,height,r_frame_rate','-of','json',src],capture_output=True,text=True).stdout)['streams'][0]
W, H, fps = info['width'], info['height'], info['r_frame_rate']
rd = subprocess.Popen(['ffmpeg','-v','error','-ss',ss] + (['-t',tt] if tt!='0' else []) + ['-i',src,'-f','rawvideo','-pix_fmt','rgb24','-'], stdout=subprocess.PIPE)
wr = subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','gray','-s',f'{W}x{H}','-r',fps,'-i','-','-c:v','libx264','-crf','12','-pix_fmt','yuv420p',out], stdin=subprocess.PIPE)
so = ort.SessionOptions(); so.intra_op_num_threads = 2
s = ort.InferenceSession(model, so, providers=['CPUExecutionProvider'])
rec = [np.zeros([1,1,1,1], np.float32)]*4; drr = np.array([dr], np.float32); n = 0; t0 = time.time()
while True:
    b = rd.stdout.read(W*H*3)
    if len(b) < W*H*3: break
    x = np.frombuffer(b, np.uint8).reshape(H,W,3).transpose(2,0,1)[None].astype(np.float32)/255
    fgr, pha, *rec = s.run(None, {'src':x,'r1i':rec[0],'r2i':rec[1],'r3i':rec[2],'r4i':rec[3],'downsample_ratio':drr})
    wr.stdin.write((pha[0,0]*255+.5).clip(0,255).astype(np.uint8).tobytes()); n += 1
wr.stdin.close(); wr.wait()
print(f'{n} frames {W}x{H} in {time.time()-t0:.1f}s')
```

**Showcase / listicle format.**
- HUD: title lockup at the top (big accent line + small white line under it); small white counter + effect name big in the accent color at chest height. The label jumps to free space when the effect needs it (left column, inline between two panels, inside a window). A counter like "01/17" is numbering: ask Rhara before using it.
- One effect per ~1.0–1.3 s, cut on the speech phrases (pauses from the audio scan, section 14); the label switches hard on the cut. The title leaves once with a blur-out during a big transition and the rest runs without it.
- Ending: two-line caption lockups (small white connector line + big accent punch line that unblurs in), lifted to the top when a UI mockup takes the middle. CTA: profile mockup → comments sheet slides up → keyword typed and sent → back to profile, Follow → Following. Generic UI, no real app logo.

**Effect recipes** (measured from the reel; ✓ = needs the matte):
1. Orbit ✓ — 5–6 phone-shaped cards (thin white rim, clip or screenshot inside) spring out from behind the body (scale 0.3→1, expoOut 0.25 s, stagger 0.04 s) and drift around the torso on a tilted ellipse (~0.15 turn/s). Per card angle θ: x = cx + Rx·cosθ, y = cy + Ry·sinθ, scale 0.75 + 0.3·sinθ; back cards (sinθ < 0) dimmer, slightly blurred and under the cut-out, front cards over it.
2. Couch wall ✓ — the wall behind the speaker fills with a grid of video tiles/photos (pop in staggered 0.03 s within ~0.25 s), then the grid creeps upward slowly. Clip the grid with a hand-placed "wall" polygon (above the furniture line); it sits under the cut-out.
3. UI world ✓ — the background is replaced by a light app page that drops from the top like a curtain (~0.3 s expoOut, soft bottom edge); a prompt box glides into place and the request types in with a caret; the person stays in front.
4. Frame break ✓ — the frame shrinks into a phone-shaped card (glass rim highlight, rotateY 6–10°) over a blurred, darker copy of the footage; the cut-out is drawn again on top, clipped to the card PLUS everything above the card's top edge, so the head breaks out of the frame.
5. Digital zoom — punch-in 1→1.6 on the face, cubicInOut ~0.8 s, origin at the face.
6. Phone mockup — a dark phone swings in from the right edge (rotate ~25°→8°, motion blur, backOut ~0.35 s) and stays tilted beside the head; on screen a task card ticks item by item and its button turns into the accent "Done" with a ripple ring.
7. Checklist — dark glass card on free wall beside the head: header with "0 of 3" + a 3-segment progress bar, 3 rows with circle checkboxes and one accent word each; every ~0.3 s a circle fills, the tick draws, counter and segment update.
8. Headline wall ✓ — 5–7 mixed cards (serif headline paper, social post, search bar that types, sticky note, handwritten quote) pop in 0.1 s apart with ±3–6° tilt behind the head; a marker bar swipes behind one key word; a dark overlay dims the footage ~15% while they are up (overlay, not grading).
9. Zoom-through cut — the outgoing shot zooms fast into a dark spot (expoIn ~0.25 s, scale 1→6, growing radial zoom blur) until black for 2–3 frames; the next shot comes out of the same point (scale ~4→1, expoOut ~0.3 s, streaks fading). Radial blur = 8–12 copies scaled 1…1+k around the point, averaged on a canvas.
10. Chart grow ✓ — faint grid on the wall; a line chart draws behind the head: flat white part with dots (each lands with a ring pulse, a glowing head leads the line, a dashed leader runs ahead) ~0.25 s, then the line turns accent and climbs to the top-right with a gradient fill underneath (~0.3 s), peak dot with ripples; a thin vertical guide with a small diamond marks the peak just before. Darken with a vignette overlay, never grade the footage.
11. Pull-back reveal — the full frame shrinks (expoInOut ~0.4 s) into an editor window (title-bar dots + name) on a light vignetted backdrop; under it a timeline with a waveform and a playhead filling in accent; a "working on" steps panel slides in from the left over the window, steps go spinner → check.
12. Green screen ✓ — the cut-out moves to the bottom half on a dark flat background; the top half holds another clip/photo in a rounded card that unblurs in (blur 20→0, ~0.25 s); label inline between them.
13. Paper cut ✓ — a torn-paper edge wipes in from the left (~0.15 s); collage ground (torn kraft, a yellow strip, grid paper, paper texture); the person as a sticker (thick white outline from the dilated matte + paper shadow); crayon scribbles, X marks and loops; title in ransom-note letters, each on its own paper square (own color, font and tilt), slamming in 0.08 s apart, a tape strip and a hand-drawn underline. 12 fps stepped clock (section 13).
14. Doodle boil ✓ — a rough chalk outline ~12 px outside the person draws on (~0.3 s), doodles draw on around the head (4-point star, small sparkles, a heart that gets a scribble fill, emphasis ticks), and every line boils. Build: `cv2.findContours` on the matte, smooth and offset the points, one SVG path per frame; chalk = `feTurbulence` + `feDisplacementMap` (scale 2–4) + a grainy stroke; boil = change the turbulence seed every 1/12 s (cycle 3 seeds).
15. Vertigo ✓ — dolly zoom: the person stays the same size while the background plate grows 1→1.3 (sineInOut over the whole shot, origin behind the head). Needs the clean or inpainted plate.
16. Cover story ✓ — magazine cover: a hairline frame draws around the edges; the masthead in big high-contrast serif rises letter by letter from a line mask BEHIND the head (stagger ~0.04 s); small tracked caps cover lines with short rules on both sides; bottom-left kicker + big italic serif headline with a line reveal; the label moves to the left column.
17. Glass type ✓ — a big extruded glass word mounted on the wall behind the head, in the wall's perspective, refracting the wall, bright rim, soft shadow on the wall, fading/rising in ~0.3 s. Build in Three.js (section 16): extruded text, MeshPhysicalMaterial (transmission 1, roughness ~0.05, thickness ~0.5, ior 1.45) with the footage frame as the scene background so it refracts the wall; render with alpha under the cut-out; shadow = blurred dark copy offset down. (Not test-rendered yet.)

Tested Dec 2026: the matte at both dr values, text behind the head and an outline around the person, on stills. Effects 1–17 are measured recipes: render a still grid of each new one and show it before the full render.

**Runbook (follow in this order; tested end to end Dec 2026 on Rhara's 12 s iPhone clip, all 17 effects in 21 s: `examples/depth-17/`).** Don't rebuild the effects from scratch: copy that example and adapt it.
1. Footage: iPhone `.MOV` is HEVC, often stored 1920×1080 with rotation 90 and 60 fps. `ffmpeg -i in.MOV -vf "fps=30,scale=1080:1920" -c:v libx264 -crf 14 -pix_fmt yuv420p -c:a aac src/base.mp4` (ffmpeg auto-rotates). Look at a 2 fps tile sheet.
2. Matte: `python3 -I engine/matte.py src/base.mp4 src/alpha.mp4 --dr 0.4 --warm 150 --model rvm_mobilenetv3_fp32.onnx`, in the background (≈ 2.2 fps at 1080×1920: a 30 s clip ≈ 7 min). Without `--warm` the first 1–2 s also grabbed a mannequin jacket next to her.
3. `python3 -I engine/prep_matte.py src/base.mp4 src/alpha.mp4 .` → `f/NNNN.jpg`, `a/NNNN.png` (black + alpha), `plate_raw.png`, `plate_hole.png`. If something hanging right behind her (dark denim on a rack) stays in the matte, rerun with `--roi x0,x1,y0,y1` around it. Check 4–5 cut-outs composited on flat green side by side.
4. Plate: `python3 -I engine/lama_plate.py plate_raw.png plate_hole.png plate.jpg lama_fp32.onnx` (LaMa ONNX, 208 MB, `huggingface.co/Carve/LaMa-ONNX`). Areas she never leaves are invented by LaMa: fine under a light blur, never sharp. When vertigo or green screen is planned, ask for a 3 s clip of the empty set.
5. Measure her before placing anything: every 0.5 s take the alpha bbox, head top (first row of the mask) and head centre x (mean of the top 260 px). Every card, chart point and text position comes from these numbers, never guessed.
6. Copy `examples/depth-17/` (`index.html`, `main.js`, `text.js`, `render.py`), keep only the `fx({...})` blocks the video uses, set each one's `src` (footage second) and `dur`, and move coordinates to the measured head/body. An effect is `{ src, dur, needA, pre(lt), build(B, F), draw(lt, F, X) }`; B = layer behind the person, F = in front; the cut-out is drawn on the `fg` canvas between them.
7. Text: fill `text.js` from the content plan, then show EVERY text to Rhara in a prefilled editable form. Numbering ("01/17") only when she picks it; left empty = no numbers.
8. Stills: one per effect at t0 + 0.9 s plus mid-transitions → contact sheet → storyboard image to Rhara. On a fix, re-render only the changed effects' stills.
9. Render: `python3 render.py index.html Out --video` (JPEG frames, ≈ 5 s of render per second of video). Before sending, look at a 3 fps tile sheet and 4 mid-transition frames.

**Pitfalls met (check every time)**
- HUD title zone y ≈ 290–460: no card, phone or chart may enter it (they collided in the first round). Cards start at y ≥ 470.
- Bright footage (white wall, white tee) swallows a yellow label: add soft dark radial scrims behind the title and the label (`#scT`, `#scB`, rgba(0,0,0,.34–.40)) plus a double text-shadow. A scrim is an overlay, not grading. Turn it off on dark or flat backgrounds (green screen, paper collage, pull-back window).
- Give `#behind` and `#front` `isolation:isolate`, or card z-indexes jump over the HUD.
- She usually stands on one side of the frame: whatever should sit BEHIND the head must overlap the measured head area; everything else goes on the free side inside the TikTok safe area (section 8).
- Doodle outline: offset 10–16 px, stroke 10, chalk alpha matrix `0 0 0 -1.5 1.55`; thinner reads as nothing.
- Glass type: keep the face fill almost clear (.26 → .02) with the current frame as the refracted image; a white fill reads as plastic. It is a 2D/CSS fake: say so.
- Paper cut: the ransom-note title is the label, so hide the effect name and number there.
- Footage shorter than the effects: reuse segments, alternating wide and close shots, never the same seconds back to back. ≈ 1.2 s per effect; 1.3–1.6 s for chart grow, pull-back, paper cut and cover story.
- Openverse can be blocked (403): deliver silent and say so; no synthesized SFX unless she asks.
- Shots for depth effects (tell Rhara before a shoot): tripod, AE/AF lock, 3–4 s per shot, about 1 m in front of racks, head not touching the top, the free side of the frame empty, slow gestures, plus 3 s of the empty set per setup.