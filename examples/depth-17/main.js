// 17 depth effects sample — deterministic render(t) (async, awaits frame decode)
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const E = {
  lin: x => x,
  expoOut: x => x >= 1 ? 1 : 1 - Math.pow(2, -10 * x),
  expoIn: x => x <= 0 ? 0 : Math.pow(2, 10 * x - 10),
  expoInOut: x => x <= 0 ? 0 : x >= 1 ? 1 : x < .5 ? Math.pow(2, 20 * x - 10) / 2 : (2 - Math.pow(2, -20 * x + 10)) / 2,
  cubicInOut: x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2,
  cubicOut: x => 1 - Math.pow(1 - x, 3),
  backOut: x => { const c1 = 1.25, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); },
  sineInOut: x => -(Math.cos(Math.PI * x) - 1) / 2,
};
const P = (t, s, d, e = 'expoOut') => E[e](clamp((t - s) / d));
const lerp = (a, b, k) => a + (b - a) * k;
const smooth = x => { x = clamp(x); return x * x * x * (x * (6 * x - 15) + 10); };
const $ = id => document.getElementById(id);
const pad = n => String(n).padStart(2, '0');
const rnd = s => { const x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
function el(tag, css, html, parent) { const e = document.createElement(tag); if (css) e.style.cssText = css; if (html != null) e.innerHTML = html; if (parent) parent.appendChild(e); return e; }
const NS = 'http://www.w3.org/2000/svg';
function svg(w, h, inner, css = '') { const d = el('div', `position:absolute;left:0;top:0;width:${w}px;height:${h}px;${css}`); d.innerHTML = `<svg xmlns="${NS}" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="position:absolute;left:0;top:0;overflow:visible">${inner}</svg>`; return d; }
const ACC = () => TX.accent;

// ---------- images ----------
const cache = new Map(), order = [];
function img(src, keep) {
  if (cache.has(src)) return cache.get(src);
  const p = new Promise(res => { const i = new Image(); i.onload = () => i.decode().then(() => res(i), () => res(i)); i.onerror = () => res(null); i.src = src; });
  cache.set(src, p);
  if (!keep) { order.push(src); if (order.length > 36) cache.delete(order.shift()); }
  return p;
}
const fsrc = i => `f/${String(i).padStart(4, '0')}.jpg`, asrc = i => `a/${String(i).padStart(4, '0')}.png`;
const FI = t => Math.max(0, Math.min(364, Math.round(t * 30)));

const bg = $('bg').getContext('2d'), fg = $('fg').getContext('2d');
const cutC = document.createElement('canvas'); cutC.width = 1080; cutC.height = 1920; const cx = cutC.getContext('2d');
const silC = document.createElement('canvas'); silC.width = 1080; silC.height = 1920; const sx = silC.getContext('2d');
function cut(F) { cx.globalCompositeOperation = 'source-over'; cx.clearRect(0, 0, 1080, 1920); cx.drawImage(F.f, 0, 0); cx.globalCompositeOperation = 'destination-in'; cx.drawImage(F.a, 0, 0); cx.globalCompositeOperation = 'source-over'; return cutC; }
function sil(F, color) { sx.globalCompositeOperation = 'source-over'; sx.clearRect(0, 0, 1080, 1920); sx.drawImage(F.a, 0, 0); sx.globalCompositeOperation = 'source-in'; sx.fillStyle = color; sx.fillRect(0, 0, 1080, 1920); sx.globalCompositeOperation = 'source-over'; return silC; }
function reset(c) { c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.filter = 'none'; c.globalCompositeOperation = 'source-over'; }
// draw image scaled by s around (ox,oy) then moved by (tx,ty)
function drawS(c, im, s = 1, ox = 540, oy = 960, tx = 0, ty = 0) { c.setTransform(s, 0, 0, s, ox - ox * s + tx, oy - oy * s + ty); c.drawImage(im, 0, 0); c.setTransform(1, 0, 0, 1, 0, 0); }
// radial zoom blur = running average of copies scaled a bit more each
function drawZoom(c, im, s, zx, zy, b, n = 10) {
  for (let i = 0; i < n; i++) { const si = s * (1 + b * i / (n - 1)); c.globalAlpha = 1 / (i + 1); c.setTransform(si, 0, 0, si, zx - zx * si, zy - zy * si); c.drawImage(im, 0, 0); }
  reset(c);
}
function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }

// ---------- effects ----------
const EFX = [];
function fx(o) { o.dur = o.dur || 1.2; EFX.push(o); return o; }

// 1 orbit — cards spring out from behind the body and circle the torso; back half under the cut-out
fx({ src: 0.3, needA: 1,
  build(B, F) {
    this.cards = [];
    for (let i = 0; i < 6; i++) {
      const mk = p => { const c = el('div', 'width:200px;height:350px;left:0;top:0', `<img src="data/tiles/t${pad(i)}.jpg">`, p); c.className = 'card'; return c; };
      this.cards.push({ b: mk(B), f: mk(F) });
    }
  },
  draw(lt, F) {
    bg.drawImage(F.f, 0, 0); fg.drawImage(cut(F), 0, 0);
    this.cards.forEach((c, i) => {
      const ap = P(lt, 0.03 + 0.05 * i, 0.5, 'expoOut');
      const th = i * Math.PI / 3 + 0.55 * lt + 0.35;
      const d = Math.sin(th);
      let x = 400 + 320 * Math.cos(th), y = 990 + 130 * d + 0.16 * (x - 400);
      x = lerp(300, x, ap); y = lerp(1020, y, ap);
      const sc = lerp(0.72, 1.1, (d + 1) / 2) * lerp(0.25, 1, ap);
      const front = d > 0.05;
      const css = `transform:translate(${x - 100}px,${y - 175}px) scale(${sc}) rotate(${5 * Math.cos(th)}deg);opacity:${clamp(ap * 3)};z-index:${Math.round(100 + d * 50)};filter:brightness(${lerp(0.72, 1, (d + 1) / 2)}) blur(${d < 0 ? (-d * 1.6).toFixed(2) : 0}px)`;
      c.b.style.cssText = 'width:200px;height:350px;left:0;top:0;' + css + (front ? ';display:none' : '');
      c.f.style.cssText = 'width:200px;height:350px;left:0;top:0;' + css + (front ? '' : ';display:none');
    });
  } });

// 2 couch wall — the wall behind fills with a grid of tiles that creeps upward
fx({ src: 1.5, needA: 1,
  build(B) {
    this.wrap = el('div', 'position:absolute;left:0;top:0;width:1080px;height:1690px;overflow:hidden;-webkit-mask-image:linear-gradient(#000 92%,transparent)', '', B);
    this.grid = el('div', 'position:absolute;left:0;top:0;width:1080px;height:2400px', '', this.wrap);
    this.tiles = [];
    for (let r = 0; r < 5; r++) for (let c = 0; c < 4; c++) {
      const k = (r * 4 + c * 3 + r) % 14;
      const t = el('div', '', `<img src="data/tiles/t${pad(k)}.jpg" style="width:100%;height:100%;object-fit:cover;display:block">`, this.grid);
      t.style.cssText = `position:absolute;left:${47 + c * 250}px;top:${40 + r * 410}px;width:236px;height:396px;border-radius:18px;overflow:hidden;box-shadow:0 8px 22px rgba(0,0,0,.28)`;
      this.tiles.push({ t, r, c, base: t.style.cssText });
    }
  },
  draw(lt, F) {
    bg.drawImage(F.f, 0, 0); fg.drawImage(cut(F), 0, 0);
    this.grid.style.transform = `translateY(${-lerp(0, 120, P(lt, 0, 1.2, 'sineInOut'))}px)`;
    this.tiles.forEach(o => {
      const ap = P(lt, 0.02 + (o.r + o.c) * 0.04 + rnd(o.r * 9 + o.c) * 0.03, 0.4, 'backOut');
      o.t.style.cssText = o.base + `;transform:scale(${lerp(0.55, 1, ap)});opacity:${clamp(ap * 2.5)}`;
    });
  } });

// 3 ui world — a light app page drops behind her like a curtain, the prompt types itself
fx({ src: 2.7, needA: 1,
  build(B) {
    this.page = el('div', 'position:absolute;left:0;top:0;width:1080px;height:1920px;background:radial-gradient(120% 70% at 50% 35%,#FAF8F4 0%,#EFECE5 100%)', '', B);
    this.fade = el('div', 'position:absolute;left:0;width:1080px;height:90px;background:linear-gradient(#EFECE5,rgba(239,236,229,0))', '', B);
    this.box = el('div', 'position:absolute;left:110px;top:482px;width:860px;height:150px;background:#fff;border-radius:30px;border:1.5px solid #E4E0D7;box-shadow:0 12px 34px rgba(60,50,30,.10)', '', this.page);
    this.txt = el('div', 'position:absolute;left:36px;top:26px;font:500 36px/1.2 DM;color:#262626;white-space:nowrap', '', this.box);
    el('div', 'position:absolute;left:36px;top:96px;font:400 34px/1 DM;color:#A9A49A', '+&nbsp;&nbsp;&nbsp;⇄', this.box);
    this.send = el('div', 'position:absolute;right:22px;top:84px;width:50px;height:50px;border-radius:25px;background:#262626', `<svg width="50" height="50" viewBox="0 0 50 50"><path d="M25 35V16M17 23l8-8 8 8" stroke="#fff" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`, this.box);
    this.chips = TX.ui_chips.map((c, i) => el('div', `position:absolute;left:${560 + i * 140}px;top:664px;height:56px;padding:0 24px;border-radius:28px;background:#fff;border:1.5px solid #E4E0D7;font:600 28px/56px DM;color:#3a3a3a`, c, this.page));
  },
  draw(lt, F) {
    bg.drawImage(F.f, 0, 0); fg.drawImage(cut(F), 0, 0);
    const h = 1700 * P(lt, 0, 0.45, 'expoOut');
    this.page.style.clipPath = `inset(0 0 ${1920 - h}px 0)`;
    this.fade.style.top = h + 'px'; this.fade.style.opacity = h > 5 ? 1 : 0;
    const bk = P(lt, 0.1, 0.5, 'expoOut');
    this.box.style.transform = `translateY(${lerp(-110, 0, bk)}px) scale(${lerp(0.94, 1, bk)})`; this.box.style.opacity = clamp(bk * 2);
    const n = Math.max(0, Math.floor((lt - 0.42) / 0.024)), s = TX.ui_prompt;
    const caret = (Math.floor(lt * 4) % 2 === 0 || n < s.length) ? '<span style="display:inline-block;width:3px;height:38px;background:#262626;vertical-align:-6px;margin-left:2px"></span>' : '';
    this.txt.innerHTML = n === 0 ? `<span style="color:#A9A49A">${TX.ui_placeholder}</span>` : s.slice(0, n) + caret;
    this.send.style.background = n >= s.length ? '#262626' : '#CFCAC0';
    this.chips.forEach((c, i) => { const a = P(lt, 0.98 + i * 0.05, 0.3, 'backOut'); c.style.transform = `scale(${lerp(0.6, 1, a)})`; c.style.opacity = clamp(a * 3); });
  } });

// 4 frame break — the shot becomes a card; her head breaks out over its top edge
fx({ src: 3.9, needA: 1,
  draw(lt, F) {
    const k = P(lt, 0.04, 0.6, 'expoInOut');
    bg.filter = `blur(${lerp(0, 30, k)}px) brightness(${lerp(1, 0.42, k)})`; drawS(bg, F.f, lerp(1, 1.14, k)); reset(bg);
    const S = { x: 0, y: 740, w: 760, h: 1180 }, s1 = 600 / 760, D = { x: 240, y: 520 + Math.sin(lt * 3.2) * 3 * k, w: 600, h: 1180 * s1 };
    const s = lerp(1, s1, k), tx = lerp(0, D.x - S.x * s1, k), ty = lerp(0, D.y - S.y * s1, k);
    const C = { x: lerp(0, D.x, k), y: lerp(0, D.y, k), w: lerp(1080, D.w, k), h: lerp(1920, D.h, k) }, r = lerp(0, 46, k);
    const rot = lerp(0, -2.2, k) * Math.PI / 180, ccx = C.x + C.w / 2, ccy = C.y + C.h / 2;
    const T = c => { c.translate(ccx, ccy); c.rotate(rot); c.translate(-ccx, -ccy); };
    // shadow + card
    bg.save(); T(bg); bg.shadowColor = 'rgba(0,0,0,.55)'; bg.shadowBlur = 60 * k; bg.shadowOffsetY = 24 * k; rr(bg, C.x, C.y, C.w, C.h, r); bg.fillStyle = '#111'; bg.fill(); bg.restore();
    bg.save(); T(bg); rr(bg, C.x, C.y, C.w, C.h, r); bg.clip(); bg.setTransform(bg.getTransform().multiply(new DOMMatrix([s, 0, 0, s, tx, ty]))); bg.drawImage(F.f, 0, 0); bg.restore();
    bg.save(); T(bg); rr(bg, C.x + 1.5, C.y + 1.5, C.w - 3, C.h - 3, r); bg.strokeStyle = `rgba(255,255,255,${0.55 * k})`; bg.lineWidth = 3; bg.stroke();
    const gr = bg.createLinearGradient(0, C.y, 0, C.y + 160); gr.addColorStop(0, `rgba(255,255,255,${0.22 * k})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); rr(bg, C.x, C.y, C.w, C.h, r); bg.fillStyle = gr; bg.fill(); bg.restore();
    // person: inside the card + everything above its top edge = breaks out of the frame
    fg.save(); T(fg); fg.beginPath(); fg.roundRect(C.x, C.y, C.w, C.h, r); fg.rect(C.x - 70, 0, C.w + 140, C.y + r); fg.clip('nonzero');
    fg.setTransform(fg.getTransform().multiply(new DOMMatrix([s, 0, 0, s, tx, ty]))); fg.drawImage(cut(F), 0, 0); fg.restore();
  } });

// 5 digital zoom — smooth punch-in on the face
fx({ src: 5.1,
  draw(lt, F) {
    const k = P(lt, 0.08, 0.85, 'cubicInOut');
    drawS(bg, F.f, 1 + 0.62 * k, 300, 800, lerp(0, 150, k), lerp(0, 60, k));
  } });

// 6 phone mockup — phone swings in from the right, tasks tick, button turns into Done
fx({ src: 6.0, needA: 1,
  build(B) {
    this.ph = el('div', 'position:absolute;left:548px;top:520px;width:330px;height:680px;border-radius:58px;background:#0E0E10;border:3px solid #2C2C31;box-shadow:0 30px 60px rgba(0,0,0,.45);transform-origin:50% 60%', '', B);
    const sc = el('div', 'position:absolute;left:10px;top:10px;right:10px;bottom:10px;border-radius:48px;background:linear-gradient(#1C1C21,#141417);overflow:hidden', '', this.ph);
    el('div', 'position:absolute;left:50%;top:14px;width:96px;height:26px;margin-left:-48px;border-radius:13px;background:#000', '', sc);
    el('div', 'position:absolute;left:26px;top:150px;right:22px;font:700 30px/1.15 DM;color:#fff', TX.phone_title, sc);
    this.items = TX.phone_items.map((t, i) => {
      const r = el('div', `position:absolute;left:26px;top:${250 + i * 58}px;height:40px;font:500 23px/36px DM;color:#8E8E96;white-space:nowrap`, '', sc);
      r.innerHTML = `<span style="display:inline-block;width:30px;height:30px;border-radius:15px;border:2.5px solid #55555D;vertical-align:-8px;margin-right:12px;position:relative"><svg width="30" height="30" viewBox="0 0 30 30" style="position:absolute;left:-2.5px;top:-2.5px"><path d="M8.5 15.5l4.5 4.5 8.5-9" stroke="#1A1A1A" stroke-width="3.2" fill="none" stroke-linecap="round" stroke-linejoin="round" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="1"/></svg></span>${t}`;
      return r;
    });
    this.btn = el('div', 'position:absolute;left:26px;right:26px;top:470px;height:66px;border-radius:33px;background:#fff;font:700 27px/66px DM;color:#151515;text-align:center', TX.phone_btn, sc);
    this.rip = el('div', 'position:absolute;left:50%;top:503px;width:10px;height:10px;border-radius:50%;border:3px solid #fff;opacity:0', '', sc);
  },
  draw(lt, F) {
    bg.drawImage(F.f, 0, 0); fg.drawImage(cut(F), 0, 0);
    const a = P(lt, 0, 0.5, 'backOut'), v = Math.abs(P(lt + 0.02, 0, 0.5, 'backOut') - P(lt - 0.02, 0, 0.5, 'backOut')) * 25;
    this.ph.style.transform = `translate(${lerp(460, 0, a)}px,${Math.sin(lt * 3) * 4}px) rotate(${lerp(26, -7, a)}deg)`;
    this.ph.style.filter = `blur(${Math.min(12, v * 0.9).toFixed(2)}px)`;
    this.items.forEach((r, i) => {
      const k = P(lt, 0.5 + i * 0.13, 0.14, 'cubicOut'), on = k > 0;
      const box = r.firstChild; box.style.background = on ? ACC() : 'transparent'; box.style.borderColor = on ? ACC() : '#55555D';
      box.querySelector('path').setAttribute('stroke-dashoffset', 1 - k); r.style.color = on ? '#fff' : '#8E8E96';
    });
    const b = lt >= 0.92;
    this.btn.style.background = b ? ACC() : '#fff';
    this.btn.innerHTML = b ? `<svg width="26" height="26" viewBox="0 0 26 26" style="vertical-align:-4px;margin-right:8px"><path d="M6 13.5l4.5 4.5 9-10" stroke="#151515" stroke-width="3.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>${TX.phone_done}` : TX.phone_btn;
    this.btn.style.transform = `scale(${lt >= 0.88 && lt < 0.96 ? 0.94 : 1})`;
    const rk = clamp((lt - 0.92) / 0.3);
    this.rip.style.cssText = `position:absolute;left:${155 - rk * 90}px;top:${498 - rk * 90}px;width:${10 + rk * 180}px;height:${10 + rk * 180}px;border-radius:50%;border:3px solid ${ACC()};opacity:${rk > 0 ? (1 - rk) * 0.8 : 0}`;
  } });

// 7 checklist — dark glass card on the wall, three ticks
fx({ src: 8.6, needA: 1,
  build(B) {
    this.c = el('div', 'position:absolute;left:545px;top:520px;width:420px;height:330px;border-radius:30px;background:rgba(18,18,22,.74);border:1.5px solid rgba(255,255,255,.12);backdrop-filter:blur(16px);box-shadow:0 20px 50px rgba(0,0,0,.35)', '', B);
    el('div', `position:absolute;left:28px;top:31px;font:700 16px/1 DM;letter-spacing:.12em;color:#A1A1A8;white-space:nowrap`, `<span style="color:${ACC()}">●</span>&nbsp; ${TX.check_head}`, this.c);
    this.cnt = el('div', 'position:absolute;right:24px;top:22px;height:34px;padding:0 14px;border-radius:17px;background:rgba(255,255,255,.09);font:700 18px/34px DM;color:#E8E8EC', '', this.c);
    this.seg = [0, 1, 2].map(i => { const s = el('div', `position:absolute;left:${28 + i * 126}px;top:72px;width:114px;height:6px;border-radius:3px;background:rgba(255,255,255,.13);overflow:hidden`, '', this.c); return el('div', `width:100%;height:100%;background:${ACC()};transform-origin:0 50%;transform:scaleX(0)`, '', s); });
    this.rows = TX.check_items.map((it, i) => {
      const r = el('div', `position:absolute;left:28px;top:${108 + i * 70}px;height:48px;font:600 33px/48px DM;color:#fff;white-space:nowrap`, '', this.c);
      r.innerHTML = `<span style="display:inline-block;width:38px;height:38px;border-radius:19px;border:3px solid rgba(255,255,255,.45);vertical-align:-9px;margin-right:16px;position:relative"><svg width="38" height="38" viewBox="0 0 38 38" style="position:absolute;left:-3px;top:-3px"><path d="M11 19.5l5.5 5.5 10.5-11" stroke="#141414" stroke-width="3.8" fill="none" stroke-linecap="round" stroke-linejoin="round" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="1"/></svg></span>${it[0]}<span style="color:${ACC()}">${it[1]}</span>`;
      return r;
    });
  },
  draw(lt, F) {
    bg.drawImage(F.f, 0, 0); fg.drawImage(cut(F), 0, 0);
    const a = P(lt, 0.02, 0.42, 'expoOut');
    this.c.style.transform = `translateY(${lerp(30, 0, a)}px) scale(${lerp(0.93, 1, a)})`; this.c.style.opacity = clamp(a * 1.6);
    let done = 0;
    this.rows.forEach((r, i) => {
      const k = P(lt, 0.42 + i * 0.24, 0.14, 'cubicOut'); if (k > 0) done++;
      const b = r.firstChild; b.style.background = k > 0 ? ACC() : 'transparent'; b.style.borderColor = k > 0 ? ACC() : 'rgba(255,255,255,.45)';
      b.querySelector('path').setAttribute('stroke-dashoffset', 1 - k);
      this.seg[i].style.transform = `scaleX(${P(lt, 0.42 + i * 0.24, 0.22, 'expoOut')})`;
    });
    this.cnt.textContent = `${done} ${TX.check_of} 3`;
  } });

// 8 headline wall — cards pop around and behind her head, marker swipes the key words
fx({ src: 9.8, needA: 1,
  build(B) {
    this.dim = el('div', 'position:absolute;left:0;top:0;width:1080px;height:1920px;background:rgba(10,10,14,1)', '', B);
    const h = TX.headline, m = TX.headline_mark, j = h.indexOf(m);
    const hl = j < 0 ? h : `${h.slice(0, j)}<span style="position:relative;white-space:nowrap"><span class="mk" style="position:absolute;left:-6px;right:-6px;top:10%;bottom:4%;background:${ACC()};border-radius:6px;transform-origin:0 50%;transform:scaleX(0);z-index:-1"></span>${m}</span>${h.slice(j + m.length)}`;
    const C = [];
    C.push(el('div', 'position:absolute;left:545px;top:480px;width:345px;padding:24px 26px 28px;background:#FBF8F1;border-radius:10px;box-shadow:0 14px 30px rgba(0,0,0,.3)', `<div style="font:700 15px/1 DM;letter-spacing:.16em;color:#9B968C;margin-bottom:16px">● ${TX.head_src}</div><div style="font:600 40px/1.12 Gelasio;color:#1E1E1E;position:relative;z-index:0">${hl}</div>`, B));
    C.push(el('div', 'position:absolute;left:575px;top:790px;width:305px;padding:20px 22px;box-sizing:border-box;background:#fff;border-radius:20px;box-shadow:0 14px 30px rgba(0,0,0,.28)', `<div style="display:flex;align-items:center;gap:12px;margin-bottom:12px"><div style="width:44px;height:44px;border-radius:22px;background:linear-gradient(135deg,#C9D6F2,#6F8CCB)"></div><div style="font:700 24px/1 DM;color:#1E1E1E">${TX.post_name}<div style="font:500 17px/1.4 DM;color:#999">baru saja</div></div></div><div style="font:500 26px/1.25 DM;color:#2a2a2a">${TX.post_text}</div>`, B));
    this.sb = el('div', 'position:absolute;left:500px;top:1010px;width:380px;height:76px;background:#fff;border-radius:38px;box-shadow:0 12px 28px rgba(0,0,0,.28);font:500 28px/76px DM;color:#2a2a2a;white-space:nowrap;overflow:hidden', '', B);
    C.push(this.sb);
    C.push(el('div', 'position:absolute;left:95px;top:470px;width:220px;height:190px;padding:24px 20px;box-sizing:border-box;background:#F8E57E;box-shadow:0 12px 24px rgba(0,0,0,.28);font:700 34px/1.15 Comic;color:#2b2610', TX.sticky, B));
    C.push(el('div', 'position:absolute;left:560px;top:1110px;width:320px;padding:20px 24px;box-sizing:border-box;background:#fff;border-radius:16px;box-shadow:0 14px 30px rgba(0,0,0,.3)', `<div style="font:700 38px/1.1 Comic;color:#1E1E1E">“${TX.quote}”</div><div style="font:600 20px/1 DM;color:#999;margin-top:12px">${TX.quote_by}</div>`, B));
    this.C = C; this.rot = [3, -3, 0, -6, 2]; this.mk = B.querySelector('.mk');
    C.forEach(c => c.dataset.base = c.style.cssText);
  },
  draw(lt, F) {
    bg.drawImage(F.f, 0, 0); fg.drawImage(cut(F), 0, 0);
    this.dim.style.opacity = 0.2 * P(lt, 0, 0.3, 'cubicOut');
    this.C.forEach((c, i) => {
      const a = P(lt, 0.04 + i * 0.08, 0.36, 'backOut');
      c.style.cssText = c.dataset.base + `;transform:rotate(${this.rot[i] + lerp(5, 0, a)}deg) scale(${lerp(0.8, 1, a)});opacity:${clamp(a * 3)}`;
    });
    const n = Math.max(0, Math.floor((lt - 0.42) / 0.035));
    this.sb.innerHTML = `<span style="color:#888;margin:0 14px 0 26px">⌕</span>${TX.search.slice(0, n)}<span style="display:inline-block;width:3px;height:32px;background:#2a2a2a;vertical-align:-6px;margin-left:2px;opacity:${Math.floor(lt * 5) % 2 ? 0 : 1}"></span>`;
    if (this.mk) this.mk.style.transform = `scaleX(${P(lt, 0.62, 0.3, 'expoOut')})`;
  } });

// 9 zoom-through — fast zoom into a dark spot, black, (next effect comes out of a dark spot)
fx({ src: 11.0,
  draw(lt, F) {
    const k = E.expoIn(clamp((lt - 0.78) / 0.42));
    if (k <= 0) { bg.drawImage(F.f, 0, 0); return; }
    drawZoom(bg, F.f, 1 + 7 * k, 700, 941, 0.04 + 0.4 * k);
    bg.fillStyle = `rgba(0,0,0,${clamp((k - 0.5) / 0.5)})`; bg.fillRect(0, 0, 1080, 1920);
  } });

// 10 chart grow — line chart draws behind her head, then climbs in the accent colour
fx({ src: 0.6, needA: 1, dur: 1.6,
  build(B) {
    const pts = [[110, 800], [270, 770], [430, 792], [600, 745], [770, 560], [930, 330]];
    this.pts = pts;
    const L = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
    this.len = pts.slice(1).map((p, i) => L(pts[i], p));
    let grid = '';
    for (let x = 110; x <= 990; x += 110) grid += `<line x1="${x}" y1="300" x2="${x}" y2="1100" />`;
    for (let y = 330; y <= 1100; y += 110) grid += `<line x1="90" y1="${y}" x2="990" y2="${y}" />`;
    const flat = pts.slice(0, 4).map(p => p.join(' ')).join(' L'), climb = pts.slice(3).map(p => p.join(' ')).join(' L');
    this.w = svg(1080, 1920, `
      <defs><radialGradient id="vg" cx="45%" cy="40%" r="75%"><stop offset="45%" stop-color="#000" stop-opacity="0"/><stop offset="100%" stop-color="#000" stop-opacity=".55"/></radialGradient>
      <linearGradient id="ar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${ACC()}" stop-opacity=".42"/><stop offset="1" stop-color="${ACC()}" stop-opacity="0"/></linearGradient>
      <filter id="gl" x="-200%" y="-200%" width="500%" height="500%"><feGaussianBlur stdDeviation="9"/></filter>
      <clipPath id="arc"><rect id="arcr" x="0" y="0" width="0" height="1920"/></clipPath></defs>
      <rect id="vgr" width="1080" height="1920" fill="url(#vg)"/>
      <g id="grid" stroke="#fff" stroke-opacity=".13" stroke-width="2">${grid}</g>
      <path d="M600 745 L770 560 L930 330 L930 880 L600 880 Z" fill="url(#ar)" clip-path="url(#arc)"/>
      <line id="guide" x1="930" y1="880" x2="930" y2="300" stroke="#fff" stroke-opacity=".7" stroke-width="2.5" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="1"/>
      <path id="dia" d="M930 288 l12 12 -12 12 -12 -12z" fill="#fff"/>
      <line id="lead" x1="0" y1="0" x2="990" y2="0" stroke="#fff" stroke-width="2.5" stroke-dasharray="10 10" stroke-opacity=".55"/>
      <path id="pf" d="M${flat}" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="1"/>
      <path id="pc" d="M${climb}" stroke="${ACC()}" stroke-width="8" fill="none" stroke-linecap="round" stroke-linejoin="round" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="1"/>
      <g id="dots">${pts.map((p, i) => `<circle class="rg" cx="${p[0]}" cy="${p[1]}" r="10" fill="none" stroke="${i >= 3 ? ACC() : '#fff'}" stroke-width="3"/><circle class="dt" cx="${p[0]}" cy="${p[1]}" r="10" fill="${i >= 4 ? ACC() : '#fff'}" stroke="#1a1a1a" stroke-width="3"/>`).join('')}</g>
      <circle id="tipg" r="22" fill="#fff" filter="url(#gl)"/><circle id="tip" r="9" fill="#fff"/>`);
    B.appendChild(this.w); this.q = s => this.w.querySelector(s); this.qa = s => [...this.w.querySelectorAll(s)];
  },
  pt(u) { // point along the polyline, u in [0,1] over its length
    const tot = this.len.reduce((a, b) => a + b); let d = u * tot;
    for (let i = 0; i < this.len.length; i++) { if (d <= this.len[i] || i === this.len.length - 1) { const k = clamp(d / this.len[i]); const a = this.pts[i], b = this.pts[i + 1]; return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), i + k]; } d -= this.len[i]; }
  },
  draw(lt, F) {
    if (lt < 0.45) { // comes out of a dark spot (second half of the zoom-through)
      const k = 1 - P(lt, 0, 0.45, 'expoOut');
      drawZoom(bg, F.f, 1 + 5 * k, 600, 1098, 0.32 * k);
      bg.fillStyle = `rgba(0,0,0,${clamp(1 - lt / 0.14)})`; bg.fillRect(0, 0, 1080, 1920);
      this.w.style.opacity = 0; return;
    }
    bg.drawImage(F.f, 0, 0); fg.drawImage(cut(F), 0, 0); this.w.style.opacity = 1;
    this.q('#vgr').setAttribute('opacity', P(lt, 0.45, 0.4, 'cubicOut'));
    this.q('#grid').setAttribute('opacity', P(lt, 0.48, 0.35, 'cubicOut'));
    const kf = P(lt, 0.55, 0.42, 'sineInOut'), kc = P(lt, 0.98, 0.38, 'expoOut');
    this.q('#pf').setAttribute('stroke-dashoffset', 1 - kf); this.q('#pc').setAttribute('stroke-dashoffset', 1 - kc);
    const tot = this.len.reduce((a, b) => a + b), fl = this.len.slice(0, 3).reduce((a, b) => a + b);
    const u = kc > 0 ? (fl + kc * (tot - fl)) / tot : kf * fl / tot; const [tx, ty, seg] = this.pt(u);
    const drawing = lt > 0.55 && kc < 0.995;
    this.q('#tip').setAttribute('cx', tx); this.q('#tip').setAttribute('cy', ty); this.q('#tipg').setAttribute('cx', tx); this.q('#tipg').setAttribute('cy', ty);
    this.q('#tip').setAttribute('fill', seg >= 3 ? ACC() : '#fff'); this.q('#tipg').setAttribute('fill', seg >= 3 ? ACC() : '#fff');
    this.q('#tip').setAttribute('opacity', lt > 0.55 ? 1 : 0); this.q('#tipg').setAttribute('opacity', lt > 0.55 ? 0.9 : 0);
    const ld = this.q('#lead'); ld.setAttribute('x1', tx + 20); ld.setAttribute('y1', ty); ld.setAttribute('y2', ty); ld.setAttribute('opacity', drawing ? 1 : 1 - P(lt, 1.36, 0.15, 'lin'));
    this.q('#guide').setAttribute('stroke-dashoffset', 1 - P(lt, 0.8, 0.25, 'expoOut')); this.q('#dia').setAttribute('opacity', P(lt, 0.98, 0.1, 'lin'));
    this.q('#arcr').setAttribute('width', kc > 0 ? tx : 0);
    const reach = [0, 0.55 + 0.42 * 0.25, 0.55 + 0.42 * 0.6, 0.97, 0.98 + 0.08, 0.98 + 0.3];
    const rg = this.qa('.rg'), dt = this.qa('.dt');
    reach.forEach((r0, i) => {
      const t0 = i === 0 ? 0.56 : r0, a = lt >= t0 ? 1 : 0, p = clamp((lt - t0) / 0.4);
      dt[i].setAttribute('opacity', a); dt[i].setAttribute('r', a ? lerp(4, 10, P(lt, t0, 0.15, 'backOut')) : 0);
      rg[i].setAttribute('r', 10 + 30 * E.expoOut(p)); rg[i].setAttribute('opacity', a ? (1 - p) * 0.8 : 0);
    });
  } });

// 11 pull-back — the shot pulls back into an editor window, steps get ticked
fx({ src: 8.6, dur: 1.4,
  build(B, Fr) {
    this.panel = el('div', 'position:absolute;left:110px;top:640px;width:370px;padding:24px 24px 18px;background:#fff;border-radius:22px;box-shadow:0 20px 50px rgba(40,30,10,.22);box-sizing:border-box', '', Fr);
    el('div', 'font:600 24px/1 DM;color:#2B2B2B;white-space:nowrap', `<span style="color:#2F4A8A">●</span>&nbsp; ${TX.pull_head}`, this.panel);
    const bar = el('div', 'margin:16px 0 10px;height:5px;border-radius:3px;background:#ECE9E2;overflow:hidden', '', this.panel);
    this.bar = el('div', 'height:100%;width:0;background:#2F4A8A', '', bar);
    this.steps = TX.pull_steps.map(s => el('div', 'height:50px;font:500 25px/50px DM;color:#A5A198;white-space:nowrap', `<span class="ic" style="display:inline-block;width:28px;height:28px;vertical-align:-7px;margin-right:14px"></span>${s}`, this.panel));
  },
  draw(lt, F) {
    const k = P(lt, 0, 0.55, 'expoInOut');
    bg.fillStyle = '#E9E6DF'; bg.fillRect(0, 0, 1080, 1920);
    const vg = bg.createRadialGradient(540, 900, 300, 540, 960, 1250); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.22)'); bg.fillStyle = vg; bg.fillRect(0, 0, 1080, 1920);
    const W = { x: 300, y: 370, w: 540, h: 960 }, R = { x: lerp(0, W.x, k), y: lerp(0, W.y, k), w: lerp(1080, W.w, k), h: lerp(1920, W.h, k) };
    const ca = P(lt, 0.28, 0.3, 'cubicOut');
    if (ca > 0) { // window chrome
      bg.save(); bg.globalAlpha = ca; bg.shadowColor = 'rgba(40,30,10,.28)'; bg.shadowBlur = 50; bg.shadowOffsetY = 18;
      rr(bg, R.x, R.y - 48, R.w, R.h + 48 + 140, 26); bg.fillStyle = '#fff'; bg.fill(); bg.restore();
      bg.save(); bg.globalAlpha = ca;
      ['#FF6159', '#FFBD2E', '#28C941'].forEach((c, i) => { bg.beginPath(); bg.arc(R.x + 30 + i * 26, R.y - 24, 8, 0, 7); bg.fillStyle = c; bg.fill(); });
      bg.font = '600 20px DM'; bg.fillStyle = '#4A4A4A'; bg.textAlign = 'right'; bg.fillText(TX.pull_app, R.x + R.w - 22, R.y - 17);
      const py = R.y + R.h; bg.textAlign = 'left'; bg.font = '600 18px DM'; bg.fillStyle = '#2F4A8A'; bg.fillText('●', R.x + 22, py + 36); bg.fillStyle = '#6B6860'; bg.fillText(TX.pull_render, R.x + 44, py + 36);
      const prog = lerp(0, 0.62, clamp((lt - 0.55) / 0.85)), n = 46, bw = (R.w - 44) / n;
      for (let i = 0; i < n; i++) { const h = 10 + 46 * Math.abs(Math.sin(i * 1.7) * Math.sin(i * 0.43 + 1)); bg.fillStyle = (i + 0.5) / n < prog ? '#2F4A8A' : '#D3CFC6'; rr(bg, R.x + 22 + i * bw, py + 92 - h / 2, bw * 0.62, h, 2); bg.fill(); }
      bg.fillStyle = '#2F4A8A'; bg.fillRect(R.x + 22 + prog * (R.w - 44) - 1.5, py + 52, 3, 80); bg.beginPath(); bg.arc(R.x + 22 + prog * (R.w - 44), py + 52, 7, 0, 7); bg.fill();
      bg.restore();
    }
    bg.drawImage(F.f, R.x, R.y, R.w, R.h);
    const sa = P(lt, 0.5, 0.42, 'expoOut');
    this.panel.style.transform = `translateX(${lerp(-460, 0, sa)}px)`; this.panel.style.opacity = sa > 0 ? 1 : 0;
    const done = [0.85, 1.05, 9, 9, 9], spin = [0.62, 0.85, 1.05, 9, 9];
    this.bar.style.width = (lerp(0, 0.2, P(lt, 0.6, 0.3)) + 0.2 * P(lt, 0.85, 0.2) + 0.2 * P(lt, 1.05, 0.2)) * 100 + '%';
    this.steps.forEach((s, i) => {
      const ic = s.querySelector('.ic');
      if (lt >= done[i]) { ic.innerHTML = `<svg width="28" height="28" viewBox="0 0 28 28"><circle cx="14" cy="14" r="14" fill="#2F4A8A"/><path d="M8 14.5l4 4 8-8.5" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`; s.style.color = '#2B2B2B'; }
      else if (lt >= spin[i]) { ic.innerHTML = `<svg width="28" height="28" viewBox="0 0 28 28" style="transform:rotate(${lt * 540}deg)"><circle cx="14" cy="14" r="11" stroke="#D3CFC6" stroke-width="3" fill="none"/><path d="M14 3a11 11 0 0 1 11 11" stroke="#2F4A8A" stroke-width="3" fill="none" stroke-linecap="round"/></svg>`; s.style.color = '#2B2B2B'; }
      else { ic.innerHTML = `<svg width="28" height="28" viewBox="0 0 28 28"><circle cx="14" cy="14" r="11" stroke="#D3CFC6" stroke-width="3" fill="none"/></svg>`; s.style.color = '#A5A198'; }
    });
  } });

// 12 green screen — she moves to the bottom on a dark backdrop, another clip unblurs above
fx({ src: 2.0, needA: 1,
  pre(lt) { return img(fsrc(FI(9.3 + lt))); },
  draw(lt, F, X) {
    const k = P(lt, 0, 0.4, 'cubicInOut');
    bg.drawImage(F.f, 0, 0); bg.fillStyle = `rgba(20,21,24,${k})`; bg.fillRect(0, 0, 1080, 1920);
    const vg = bg.createRadialGradient(540, 700, 100, 540, 900, 1100); vg.addColorStop(0, `rgba(255,255,255,${0.05 * k})`); vg.addColorStop(1, 'rgba(0,0,0,0)'); bg.fillStyle = vg; bg.fillRect(0, 0, 1080, 1920);
    const ck = P(lt, 0.12, 0.42, 'expoOut');
    if (ck > 0 && X) {
      const s = lerp(0.94, 1, ck), C = { x: 190, y: 290, w: 700, h: 680 };
      bg.save(); bg.globalAlpha = clamp(ck * 2); bg.translate(540, 630); bg.scale(s, s); bg.translate(-540, -630);
      rr(bg, C.x, C.y, C.w, C.h, 34); bg.clip(); bg.filter = `blur(${lerp(26, 0, ck)}px)`;
      bg.drawImage(X, 50, 531, 760, 738, C.x, C.y, C.w, C.h); bg.restore(); reset(bg);
    }
    const m = P(lt, 0, 0.5, 'expoInOut'), s = lerp(1, 0.6, m), X0 = lerp(300, 540, m);
    fg.setTransform(s, 0, 0, s, X0 - 300 * s, 1920 - 1920 * s); fg.drawImage(cut(F), 0, 0); reset(fg);
  } });

// 13 paper cut — torn-paper wipe into a collage, she becomes a sticker, ransom-note title
fx({ src: 9.6, needA: 1, dur: 1.3,
  build(B, Fr) {
    const jag = (pts, amp, seed) => pts.map((p, i) => `${p[0] + (rnd(seed + i) - 0.5) * amp} ${p[1] + (rnd(seed + i * 3.1) - 0.5) * amp}`).join(' L');
    const edge = (x0, y0, x1, y1, n, amp, seed) => { const a = []; for (let i = 0; i <= n; i++) a.push([lerp(x0, x1, i / n), lerp(y0, y1, i / n)]); return jag(a, amp, seed); };
    let gridl = ''; for (let x = 560; x < 1100; x += 36) gridl += `<line x1="${x}" y1="1040" x2="${x}" y2="1600"/>`; for (let y = 1040; y < 1600; y += 36) gridl += `<line x1="540" y1="${y}" x2="1100" y2="${y}"/>`;
    this.col = svg(1080, 1920, `
      <defs><filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="4"/><feColorMatrix values="0 0 0 0 .35  0 0 0 0 .3  0 0 0 0 .22  0 0 0 .22 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>
      <filter id="cray" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".05" numOctaves="2" seed="2"/><feDisplacementMap in="SourceGraphic" scale="6"/></filter>
      <clipPath id="gp"><path d="M540 1040 L${edge(540, 1050, 1100, 1030, 16, 18, 7)} L1100 1600 L540 1600 Z"/></clipPath></defs>
      <rect width="1080" height="1920" fill="#EEE9DD"/>
      <path d="M0 0 L1080 0 L1080 560 L${edge(1080, 560, 0, 590, 22, 22, 3)} Z" fill="#F7F4EC"/>
      <path d="M220 650 L${edge(260, 640, 1100, 600, 18, 20, 11)} L1100 880 L${edge(1100, 880, 230, 930, 18, 20, 21)} Z" fill="#F1DE58" transform="rotate(-2 640 760)"/>
      <g clip-path="url(#gp)"><rect x="540" y="1030" width="560" height="580" fill="#FBFBF8"/><g stroke="#8FA7D6" stroke-opacity=".55" stroke-width="2">${gridl}</g></g>
      <path d="M0 1200 L${edge(0, 1200, 600, 1250, 14, 26, 31)} L620 1920 L0 1920 Z" fill="#C79D63"/>
      <rect width="1080" height="1920" fill="#000" filter="url(#grain)" opacity=".9"/>
      <g filter="url(#cray)" fill="none" stroke-linecap="round" stroke-linejoin="round">
        <path class="dr" d="M700 690 L820 650 L730 760 L870 700 L750 830 L930 740 L780 900 L950 800 L820 950" stroke="#3B5BB5" stroke-width="16" stroke-opacity=".85" pathLength="1" stroke-dasharray="1 1"/>
        <path class="dr" d="M760 1110 L860 1090 L770 1150 L890 1130 L780 1200 L880 1190" stroke="#C2213F" stroke-width="14" pathLength="1" stroke-dasharray="1 1"/>
        <path class="dr" d="M870 990 l40 40 M910 990 l-40 40" stroke="#1C1C1C" stroke-width="7" pathLength="1" stroke-dasharray="1 1"/>
        <path class="dr" d="M700 1300 c20 -40 60 -20 40 10 c-20 30 -60 0 -20 -30 c40 -30 70 10 50 30 c-20 20 -40 -10 0 -30 c40 -20 60 20 40 30" stroke="#1C1C1C" stroke-width="6" pathLength="1" stroke-dasharray="1 1"/>
      </g>`);
    B.appendChild(this.col); this.dr = [...this.col.querySelectorAll('.dr')];
    // ransom-note title
    const words = TX.paper_title.split(/\s+/), bgs = ['#2B4FA3', '#F7F3EA', '#B3123A', '#121212', '#F2E15C', '#FFFFFF', '#2B4FA3', '#B3123A', '#F7F3EA'];
    const fgs = ['#fff', '#111', '#fff', '#fff', '#111', '#B3123A', '#F2E15C', '#fff', '#2B4FA3'];
    const fonts = ['900 1em Archivo', '700 1em Cardo', '400 1em Anton', '900 1em Bitter', '700 1em Comic', '700 1em Gelasio', '400 1em Archivo', '700 1em Cardo', '400 1em Anton'];
    this.L = []; let li = 0;
    const row = (w, y, right) => {
      const n = w.length, sz = Math.min(170, (860 - (n - 1) * 10) / n), tw = n * sz + (n - 1) * 10, x0 = right ? 970 - tw : 110;
      [...w].forEach((ch, i) => {
        const r = (rnd(li * 7.3) - 0.5) * 12, dy = (rnd(li * 3.7) - 0.5) * 16;
        const d = el('div', `position:absolute;left:${x0 + i * (sz + 10)}px;top:${y + dy}px;width:${sz}px;height:${sz * 1.06}px;background:${bgs[li % 9]};color:${fgs[li % 9]};font:${fonts[li % 9]};font-size:${sz * 0.78}px;line-height:${sz * 1.06}px;text-align:center;box-shadow:3px 5px 0 rgba(0,0,0,.18)`, ch, Fr);
        d.dataset.base = d.style.cssText; d.dataset.r = r; this.L.push(d); li++;
      });
      return sz;
    };
    const s1 = row(words[0], 290, false); this.s2y = 290 + s1 * 1.06 + 22;
    const s2 = words[1] ? row(words.slice(1).join(''), this.s2y, true) : 0;
    this.tape = el('div', `position:absolute;left:84px;top:270px;width:130px;height:40px;background:rgba(222,210,170,.8);transform:rotate(-22deg)`, '', Fr);
    this.ul = svg(1080, 1920, `<path d="M560 ${this.s2y + s2 * 1.06 + 30} q120 -14 220 4 t200 -6" stroke="#B3123A" stroke-width="7" fill="none" stroke-linecap="round" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="1"/>`);
    Fr.appendChild(this.ul);
    this.band = svg(1080, 1920, `<path id="bnd" fill="#C79D63"/>`); Fr.appendChild(this.band);
    this.jag = Array.from({ length: 25 }, (_, i) => (rnd(i * 5.7) - 0.5) * 50);
  },
  draw(lt, F) {
    const tq = Math.floor(lt * 12) / 12; // stop-motion clock
    const w = P(lt, 0, 0.24, 'cubicInOut'), X = lerp(-120, 1220, w);
    bg.drawImage(F.f, 0, 0);
    const pts = this.jag.map((j, i) => `${X + j}px ${i * 80}px`);
    this.col.style.clipPath = `polygon(0 0, ${pts.join(',')}, 0 1920px)`;
    const lft = this.jag.map((j, i) => `${X + j} ${i * 80}`), rgt = this.jag.map((j, i) => `${X + j + 44 + rnd(i * 2.3) * 16} ${i * 80}`).reverse();
    this.band.querySelector('#bnd').setAttribute('d', w > 0 && w < 1 ? 'M' + lft.join(' L') + ' L' + rgt.join(' L') + ' Z' : '');
    // sticker: white outline + paper shadow + person
    const oa = P(lt, 0.08, 0.14, 'cubicOut');
    if (oa > 0) {
      fg.save(); fg.globalAlpha = 0.35 * oa; fg.filter = 'blur(14px)'; fg.drawImage(F.a, 10, 16); fg.restore(); reset(fg);
      const s = sil(F, '#FFFFFF'); fg.globalAlpha = oa;
      for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; fg.drawImage(s, Math.cos(a) * 17, Math.sin(a) * 17); }
      reset(fg);
    }
    fg.drawImage(cut(F), 0, 0);
    this.L.forEach((d, i) => {
      const a = clamp((tq - (0.28 + i * 0.07)) / 0.17);
      d.style.cssText = d.dataset.base + `;transform:rotate(${d.dataset.r}deg) scale(${a <= 0 ? 0 : lerp(1.7, 1, E.expoOut(a))});opacity:${a > 0 ? 1 : 0}`;
    });
    this.tape.style.opacity = tq >= 0.42 ? 1 : 0;
    this.ul.querySelector('path').setAttribute('stroke-dashoffset', 1 - clamp((tq - 0.95) / 0.2));
    this.dr.forEach((p, i) => p.setAttribute('stroke-dashoffset', 1 - clamp((tq - (0.3 + i * 0.12)) / 0.3)));
  } });

// 14 doodle boil — chalk outline around her + doodles, every line boils at 12 fps
fx({ src: 3.2, needA: 1,
  build(B, Fr) {
    const star = (x, y, r) => `M${x} ${y - r} Q${x + r * .18} ${y - r * .18} ${x + r} ${y} Q${x + r * .18} ${y + r * .18} ${x} ${y + r} Q${x - r * .18} ${y + r * .18} ${x - r} ${y} Q${x - r * .18} ${y - r * .18} ${x} ${y - r} Z`;
    const heart = 'M175 610 C120 570 95 535 110 505 C125 478 160 480 175 510 C190 480 225 478 240 505 C255 535 230 570 175 610 Z';
    let zz = 'M105 500'; for (let i = 0; i < 9; i++) zz += ` L${118 + i * 15} ${i % 2 ? 495 : 610}`;
    this.w = svg(1080, 1920, `
      <defs><filter id="chalk" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence id="bt" type="fractalNoise" baseFrequency="0.03" numOctaves="2" seed="1" result="w"/><feDisplacementMap in="SourceGraphic" in2="w" scale="9" xChannelSelector="R" yChannelSelector="G" result="d"/><feTurbulence type="fractalNoise" baseFrequency="1.3" numOctaves="1" seed="5" result="g"/><feColorMatrix in="g" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.5 1.55" result="ga"/><feComposite in="d" in2="ga" operator="in"/></filter>
      <clipPath id="hc"><path d="${heart}"/></clipPath></defs>
      <g filter="url(#chalk)" fill="none" stroke-linecap="round" stroke-linejoin="round">
        <path id="ol" stroke="#F6F3EA" stroke-width="10" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="1"/>
        <path class="dd" d="${star(610, 560, 62)}" stroke="${ACC()}" stroke-width="7" pathLength="1" stroke-dasharray="1 1"/>
        <path class="df" d="${star(610, 560, 62)}" fill="${ACC()}" stroke="none" opacity="0"/>
        <path class="dd" d="${star(705, 468, 24)}" stroke="#fff" stroke-width="5" pathLength="1" stroke-dasharray="1 1"/>
        <path class="dd" d="${star(700, 640, 17)}" stroke="#fff" stroke-width="5" pathLength="1" stroke-dasharray="1 1"/>
        <path class="dd" d="${heart}" stroke="#F4A3BE" stroke-width="7" pathLength="1" stroke-dasharray="1 1"/>
        <path class="dz" d="${zz}" stroke="#F4A3BE" stroke-width="12" clip-path="url(#hc)" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="1"/>
        <path class="dd" d="M250 478 l22 -20 M262 510 l30 -4 M238 456 l6 -28" stroke="${ACC()}" stroke-width="6" pathLength="1" stroke-dasharray="1 1"/>
      </g>`);
    Fr.appendChild(this.w); this.ol = this.w.querySelector('#ol'); this.dd = [...this.w.querySelectorAll('.dd')]; this.bt = this.w.querySelector('#bt');
  },
  draw(lt, F) {
    bg.drawImage(F.f, 0, 0); fg.drawImage(cut(F), 0, 0);
    const st = Math.floor(lt * 12); this.bt.setAttribute('seed', 1 + st % 3);
    this.ol.setAttribute('d', OUT[F.fi]); this.ol.setAttribute('stroke-dashoffset', 1 - P(lt, 0.02, 0.42, 'cubicInOut'));
    const at = [0.22, 0.38, 0.46, 0.3, 0.78];
    this.dd.forEach((p, i) => p.setAttribute('stroke-dashoffset', 1 - P(lt, at[i], 0.22, 'cubicOut')));
    this.w.querySelector('.df').setAttribute('opacity', 0.9 * P(lt, 0.42, 0.12, 'lin'));
    this.w.querySelector('.dz').setAttribute('stroke-dashoffset', 1 - P(lt, 0.55, 0.35, 'lin'));
  } });

// 15 vertigo — dolly zoom: she stays, the empty room behind her grows
fx({ src: 10.8, needA: 1,
  pre() { return img('plate.jpg', true); },
  draw(lt, F, PL) {
    const k = P(lt, 0, 1.2, 'sineInOut');
    bg.filter = `blur(${(2.2 * k).toFixed(2)}px)`; drawS(bg, PL, 1 + 0.34 * k, 335, 780); reset(bg);
    fg.drawImage(cut(F), 0, 0);
  } });

// 16 cover story — magazine cover, masthead rises behind her head
fx({ src: 4.5, needA: 1, dur: 1.3,
  build(B, Fr) {
    const c = document.createElement('canvas').getContext('2d'); let fs = 250; c.font = `400 ${fs}px Cardo`;
    const w = c.measureText(TX.cover_mast).width * 1.04; fs = Math.min(260, fs * 880 / w);
    this.mast = el('div', `position:absolute;left:0;top:${700 - fs * 0.78}px;width:1080px;height:${fs * 0.82}px;overflow:hidden;text-align:center;font:400 ${fs}px/1 Cardo;color:#FBF7EE;letter-spacing:.02em;white-space:nowrap`, '', B);
    this.ch = [...TX.cover_mast].map(ch => el('span', 'display:inline-block;position:relative', ch === ' ' ? '&nbsp;' : ch, this.mast));
    this.mast.style.textShadow = '0 4px 24px rgba(0,0,0,.25)';
    this.frame = svg(1080, 1920, `<rect x="60" y="60" width="960" height="1800" fill="none" stroke="#fff" stroke-opacity=".85" stroke-width="2.5" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="1"/>`); Fr.appendChild(this.frame);
    const two = s => { const w = s.split(' '); const h = Math.ceil(w.length / 2); return w.slice(0, h).join(' ') + '<br>' + w.slice(h).join(' '); };
    const cl = 'font:600 22px/1.45 DM;letter-spacing:.26em;color:#fff;text-shadow:0 2px 10px rgba(0,0,0,.35)';
    this.l = el('div', `position:absolute;left:100px;top:735px;${cl}`, `<div style="width:44px;height:2.5px;background:#fff;margin-bottom:14px"></div>${two(TX.cover_l)}`, Fr);
    this.r = el('div', `position:absolute;right:100px;top:735px;text-align:right;${cl}`, `<div style="width:44px;height:2.5px;background:#fff;margin:0 0 14px auto"></div>${two(TX.cover_r)}`, Fr);
    this.kick = el('div', `position:absolute;left:100px;top:1215px;${cl}`, `<div style="width:44px;height:2.5px;background:#fff;margin-bottom:14px"></div>${TX.cover_kicker}`, Fr);
    const hw = TX.cover_head.split(' '), hh = Math.ceil(hw.length / 2);
    this.hl = [hw.slice(0, hh).join(' '), hw.slice(hh).join(' ')].map((s, i) => { const m = el('div', `position:absolute;left:96px;top:${1290 + i * 88}px;height:92px;overflow:hidden;white-space:nowrap`, '', Fr); return el('div', 'font:italic 400 80px/92px Cardo;color:#fff;text-shadow:0 3px 16px rgba(0,0,0,.35)', s, m); });
  },
  draw(lt, F) {
    bg.drawImage(F.f, 0, 0); fg.drawImage(cut(F), 0, 0);
    this.ch.forEach((s, i) => { const a = P(lt, 0.12 + i * 0.05, 0.6, 'expoOut'); s.style.transform = `translateY(${lerp(105, 0, a)}%)`; });
    this.frame.querySelector('rect').setAttribute('stroke-dashoffset', 1 - P(lt, 0, 0.6, 'cubicInOut'));
    [this.l, this.r].forEach((d, i) => { const a = P(lt, 0.5 + i * 0.06, 0.4, 'expoOut'); d.style.opacity = a; d.style.transform = `translateY(${lerp(18, 0, a)}px)`; });
    const ka = P(lt, 0.62, 0.4, 'expoOut'); this.kick.style.opacity = ka; this.kick.style.transform = `translateX(${lerp(-20, 0, ka)}px)`;
    this.hl.forEach((d, i) => { d.style.transform = `translateY(${lerp(100, 0, P(lt, 0.7 + i * 0.1, 0.5, 'expoOut'))}%)`; });
  } });

// 17 glass type — extruded glass word on the wall behind her head
fx({ src: 5.8, needA: 1,
  build(B) {
    const t = TX.glass, fs = Math.min(260, 900 / (t.length * 0.86));
    this.fs = fs;
    let ext = ''; for (let i = 10; i >= 1; i--) ext += `<text x="${540 + i * 1.6}" y="${700 + i * 2.6}" text-anchor="middle" font-family="Archivo" font-size="${fs}" fill="rgba(255,255,255,${0.012 + i * 0.002})" stroke="rgba(255,255,255,.2)" stroke-width="1.4">${t}</text>`;
    this.w = svg(1080, 1920, `
      <defs><clipPath id="gt"><text x="540" y="700" text-anchor="middle" font-family="Archivo" font-size="${fs}">${t}</text></clipPath>
      <filter id="rf" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".012 .03" numOctaves="2" seed="8"/><feDisplacementMap in="SourceGraphic" scale="34" xChannelSelector="R" yChannelSelector="G"/></filter>
      <filter id="sh" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="12"/></filter>
      <linearGradient id="gf" x1="0" y1="520" x2="0" y2="720" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff" stop-opacity=".26"/><stop offset=".55" stop-color="#fff" stop-opacity=".02"/><stop offset="1" stop-color="#fff" stop-opacity=".14"/></linearGradient>
      <linearGradient id="sw" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".75"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
      <text x="${540 + 18}" y="${700 + 30}" text-anchor="middle" font-family="Archivo" font-size="${fs}" fill="#000" opacity=".28" filter="url(#sh)">${t}</text>
      ${ext}
      <g clip-path="url(#gt)"><image id="rim" href="" x="0" y="0" width="1080" height="1920" filter="url(#rf)" style="filter:brightness(1.08) contrast(1.05)"/><rect width="1080" height="1920" fill="url(#gf)"/><rect id="swp" x="-300" y="440" width="260" height="360" fill="url(#sw)" transform="skewX(-20)"/></g>
      <text x="540" y="700" text-anchor="middle" font-family="Archivo" font-size="${fs}" fill="none" stroke="#000" stroke-opacity=".16" stroke-width="7">${t}</text><text x="540" y="700" text-anchor="middle" font-family="Archivo" font-size="${fs}" fill="none" stroke="#fff" stroke-opacity=".92" stroke-width="2.4">${t}</text>`,
      'transform-origin:540px 620px');
    B.appendChild(this.w);
  },
  draw(lt, F) {
    bg.drawImage(F.f, 0, 0); fg.drawImage(cut(F), 0, 0);
    this.w.querySelector('#rim').setAttribute('href', fsrc(F.fi));
    const a = P(lt, 0.06, 0.5, 'expoOut');
    this.w.style.transform = `perspective(1500px) rotateY(-20deg) rotateX(9deg) translateY(${lerp(40, 0, a)}px)`;
    this.w.style.opacity = clamp(a * 1.4); this.w.style.filter = `blur(${lerp(8, 0, a).toFixed(2)}px)`;
    this.w.querySelector('#swp').setAttribute('x', lerp(-300, 1300, P(lt, 0.45, 0.6, 'cubicInOut')));
  } });

// ---------- HUD + timeline ----------
let TOT = 0;
const LABEL = {
  def: { cx: 485, cy: 1258, ny: 1300, size: 104, maxW: 790 },
  10: { cx: 570, cy: 1180, ny: 1215, size: 66, maxW: 500 },
  11: { inline: 1, y: 1030, size: 78 },
  12: { counterOnly: 1, x: 760, y: 1418 },
  15: { left: 1, x: 100, cy: 1012, ny: 1052, size: 72 },
};
function setup() {
  document.documentElement.style.setProperty('--acc', TX.accent);
  $('ttl').textContent = TX.title; $('sub').textContent = TX.subtitle;
  EFX.forEach((e, i) => {
    e.gB = el('div', '', '', $('behind')); e.gB.className = 'g';
    e.gF = el('div', '', '', $('front')); e.gF.className = 'g';
    e.t0 = TOT; TOT += e.dur; e.i = i;
    if (e.build) e.build(e.gB, e.gF);
  });
  return TOT;
}
function hud(k, lt) {
  const e = EFX[k];
  // title leaves once with a blur-out during the zoom-through
  let q = k < 8 ? 0 : k === 8 ? P(lt, 0.8, 0.3, 'cubicOut') : 1;
  [$('ttl'), $('sub')].forEach((d, i) => { d.style.opacity = 1 - q; d.style.filter = `blur(${12 * q}px)`; d.style.transform = `translateY(${-14 * q}px)`; });
  if (k === 2) { $('ttl').style.textShadow = '0 2px 6px rgba(0,0,0,.55),0 4px 22px rgba(0,0,0,.35)'; $('sub').style.textShadow = $('ttl').style.textShadow; } else { $('ttl').style.textShadow = ''; $('sub').style.textShadow = ''; }
  $('scT').style.opacity = (1 - q) * (k === 2 ? 0.7 : 1);
  $('scB').style.opacity = [10, 11, 12].includes(k) ? 0 : k === 15 ? 0.8 : 1;
  $('scB').style.left = k === 15 ? '-260px' : '0px'; $('scB').style.top = k === 15 ? '880px' : '1130px';
  const L = LABEL[k] || LABEL.def, cnt = $('cnt'), nm = $('nm');
  const num = TX.numbering === 'none' ? '' : `${pad(k + 1)}/${EFX.length}`;
  const pop = P(lt, 0, 0.22, 'expoOut');
  cnt.style.cssText = ''; nm.style.cssText = '';
  cnt.textContent = num; nm.textContent = TX.names[k];
  if (L.counterOnly) {
    nm.style.display = 'none';
    cnt.style.cssText = `left:${L.x}px;top:${L.y}px;color:#1C1C1C;text-shadow:none;font-size:40px`;
    if (!num) cnt.style.display = 'none'; // the ransom-note title already names it
  } else if (L.inline) {
    nm.style.fontSize = L.size + 'px'; nm.style.left = '0px'; nm.style.top = L.y + 'px';
    const w = nm.offsetWidth, cw = cnt.offsetWidth, tot = w + (num ? cw + 18 : 0), x0 = 540 - tot / 2;
    cnt.style.left = x0 + 'px'; cnt.style.top = (L.y + L.size * 0.46) + 'px'; nm.style.left = (x0 + (num ? cw + 18 : 0)) + 'px';
  } else if (L.left) {
    nm.style.fontSize = L.size + 'px'; nm.style.whiteSpace = 'normal'; nm.style.width = '420px'; nm.style.lineHeight = '0.95';
    nm.style.left = L.x + 'px'; nm.style.top = L.ny + 'px'; cnt.style.left = L.x + 'px'; cnt.style.top = L.cy + 'px';
  } else {
    let fs = L.size; nm.style.fontSize = fs + 'px'; nm.style.left = '0px';
    if (nm.offsetWidth > L.maxW) { fs = fs * L.maxW / nm.offsetWidth; nm.style.fontSize = fs + 'px'; }
    nm.style.left = (L.cx - nm.offsetWidth / 2) + 'px'; nm.style.top = L.ny + 'px';
    cnt.style.left = (L.cx - cnt.offsetWidth / 2) + 'px'; cnt.style.top = L.cy + 'px';
    if (k === 10) cnt.style.fontSize = '30px';
  }
  nm.style.transform = `scale(${lerp(1.1, 1, pop)})`; nm.style.transformOrigin = '50% 60%'; nm.style.opacity = lerp(0.2, 1, pop);
  cnt.style.opacity = lerp(0.3, 1, pop);
}
async function render(t) {
  let k = 0; while (k < EFX.length - 1 && t >= EFX[k].t0 + EFX[k].dur) k++;
  const e = EFX[k], lt = t - e.t0, fi = FI(e.src + lt);
  const [f, a, X] = await Promise.all([img(fsrc(fi)), e.needA ? img(asrc(fi)) : null, e.pre ? e.pre(lt) : null]);
  reset(bg); reset(fg); bg.clearRect(0, 0, 1080, 1920); fg.clearRect(0, 0, 1080, 1920);
  EFX.forEach((x, i) => { const on = i === k; x.gB.style.display = on ? 'block' : 'none'; x.gF.style.display = on ? 'block' : 'none'; });
  e.draw(lt, { f, a, fi }, X);
  reset(bg); reset(fg);
  hud(k, lt);
  await new Promise(r => requestAnimationFrame(() => r()));
  // make sure every <img> in the active effect is decoded before the screenshot
  await Promise.all([...e.gB.querySelectorAll('img'), ...e.gF.querySelectorAll('img')].map(i => i.complete ? null : i.decode().catch(() => null)));
  return k;
}
window.setup = setup; window.render = render;
