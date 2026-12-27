// 舞台：镜头、时间、天气、粒子与绘制循环。界面只跟这里说“走到哪一年、多大、什么天气”。
import { css, mix, lerp, clamp, smooth, lightAt, WEATHER } from './tokens.js';
import { initBackdrop, drawBackdrop } from './backdrop.js';
import { sprites, rng } from './flora.js';
import { World, SEG, H, yearX, COVER_X, drawFar, drawMid, drawNear, drawFront, drawBall } from './world.js';
export const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
// 雪球半径：净资产取对数。10万约13，100万约27，1000万约50。只影响画面，不影响任何数字
export const radius = w => clamp(8 + 8.6 * Math.log1p(Math.max(0, w) / 14) ** 1.1, 8, 56);
const E = k => k < .5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2, EO = k => 1 - (1 - k) ** 3;
let cv, x, world = new World(20), W = 0, Hh = 0, dpr = 1, q = 1, raf = 0, last = 0, time = 0, dirty = true, bg = null, bgT = -9, slow = 0, seedK = 0;
const s = { cx: COVER_X, r: 20, ang: .4, t: .13, storm: 0, warm: 0, zoom: 1, rect: null, bx: .2, by: .36, hor: .6, track: null, mode: 'cover' }; let tw = [], hist = [], parts = [], chips = [], birds = null, pending = null;
const flakes = (() => { const r = rng(9); return Array.from({ length: 220 }, () => ({ x: r(), y: r(), z: r(), p: r() * 6.28 })); })();
export async function initStage(canvas) { cv = canvas; x = cv.getContext('2d', { alpha: false }); resize(); addEventListener('resize', () => { resize(); layout && layout(true); }); document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else kick(); }); const p = initBackdrop().then(() => { bgT = -9; dirty = true; kick(); }); kick(); await Promise.race([p, new Promise(r => setTimeout(r, 2500))]); }
let layout = null; export const onLayout = f => { layout = f; };
function resize() { W = innerWidth; Hh = innerHeight; dpr = Math.min(devicePixelRatio || 1, 2) * q; if (W * Hh * dpr * dpr > 5.2e6) dpr = Math.sqrt(5.2e6 / W / Hh); cv.width = Math.round(W * dpr); cv.height = Math.round(Hh * dpr); s.rect ??= [0, 0, W, Hh]; bgT = -9; dirty = true; kick(); }
// 画面取景：r 是舞台在窗口里的位置
const FR = { cover: () => W > Hh * .9 ? { rect: [0, 0, W, Hh], bx: .225, by: .37, hor: .63, zoom: W / Hh > 1.2 ? .92 : .84 } : { rect: [0, 0, W, Hh], bx: .27, by: .435, hor: .47, zoom: .74 } };
export function frameTo(name, rect, ms = 1100) { const f = name === 'cover' ? FR.cover() : { rect, bx: rect[2] > 720 ? .34 : .33, by: rect[3] > 520 ? .60 : .64, hor: rect[3] > 520 ? .60 : .67, zoom: rect[3] > 520 ? .80 : 1 }; s.mode = name; const a = { rect: [...s.rect], bx: s.bx, by: s.by, hor: s.hor, zoom: s.zoom }; run(ms, k => { const e = E(k); s.rect = a.rect.map((v, i) => lerp(v, f.rect[i], e)); for (const n of ['bx', 'by', 'hor', 'zoom']) s[n] = lerp(a[n], f[n], e); }, 'frame'); }
function run(ms, f, tag, done) { tw = tw.filter(o => o.tag !== tag || (o.done && o.done(), false)); if (ms <= 0 || reduced()) { f(1); done && done(); dirty = true; return kick(); } tw.push({ t0: performance.now(), ms, f, tag, done }); kick(); }
export function finishTweens() { for (const o of tw) { o.f(1); o.done && o.done(); } tw = []; dirty = true; kick(); }
export const busy = () => tw.some(o => o.tag === 'move');
export const push = (ms = 1300) => { const a = { z: s.zoom, bx: s.bx, by: s.by }; run(ms, k => { const e = E(k); s.zoom = lerp(a.z, a.z * 1.28, e); }, 'frame'); };
export function setWorld(seed) { if (seed === seedK) return; seedK = seed; world = new World(seed); world.seed % 7; dirty = true; }
// 走到某一年。w 是净资产，h 是逐年净资产（用来画轨迹的宽窄）
export function goYear(year, w, h, moodName, instant) {
  hist = h || []; const to = year <= 0 ? yearX(1) - 330 : yearX(year), a = { cx: s.cx, r: s.r, t: s.t, storm: s.storm, warm: s.warm }, r1 = radius(w), T = clamp((Math.max(1, year) - 1) / 19), [st, wm] = WEATHER[moodName] || [0, 0]; s.track = [year <= 0 && s.track == null ? COVER_X : (s.track ? s.track[0] : COVER_X), to]; const d = Math.abs(to - a.cx), ms = instant ? 0 : d < 1 ? 700 : clamp(d * 1.55, 900, 2200);
  if (!instant && r1 < a.r - 1.2) shed(Math.min(26, 6 + (a.r - r1) * 2)); let px = a.cx; run(ms, k => { const e = E(k); s.cx = lerp(a.cx, to, e); s.r = lerp(a.r, r1, e); s.ang += (s.cx - px) / Math.max(6, s.r) * 1.0; if (!instant && Math.abs(s.cx - px) > 1.2 && parts.length < 60 * q) spray(Math.abs(s.cx - px)); px = s.cx; s.t = lerp(a.t, T, EO(k)); s.storm = lerp(a.storm, st, e); s.warm = lerp(a.warm, wm, e); }, 'move');
}
// 同一年里资产变了：雪球慢慢变厚或剥落
export function setWorth(w) { const r1 = radius(w), r0 = s.r; if (Math.abs(r1 - r0) < .15 || busy()) return; if (r1 < r0 - .8) shed(8); run(700, k => { s.r = lerp(r0, r1, EO(k)); }, 'size'); }
export function toCover(instant) { hist = []; s.track = null; s.cx = COVER_X; s.r = 21; s.t = .13; s.storm = 0; s.warm = 0; setWorld(20); frameTo('cover', null, instant ? 0 : 900); }
function spray(v) { for (let i = 0; i < 2; i++) parts.push({ x: s.cx - s.r * .3 + (Math.random() - .5) * s.r, y: world.path(s.cx) - 2, vx: -30 - Math.random() * 60, vy: -18 - Math.random() * 46 - v * 2, l: 0, m: .5 + Math.random() * .6, r: .8 + Math.random() * 1.9 }); }
function shed(n) { if (reduced()) return; for (let i = 0; i < n; i++) { const a = Math.random() * 6.28; parts.push({ x: s.cx + Math.cos(a) * s.r, y: world.path(s.cx) - s.r + Math.sin(a) * s.r, vx: Math.cos(a) * 26 - 12, vy: Math.sin(a) * 18 - 14, l: 0, m: .9 + Math.random() * .8, r: 1.4 + Math.random() * 3.4, b: 1 }); } }
function kick() { if (!raf && cv && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(loop); } }
export const pause = on => { pending = on; if (!on) kick(); };
let acc = 0; function loop(t) {
  raf = 0; if (document.hidden || pending) return; const dt = Math.min(.1, (t - last) / 1000), moving = tw.length > 0 || parts.length > 0, idle = q < .8 ? .1 : .05; acc += dt; last = t;
  if (!moving && !dirty && acc < idle - .004) { raf = requestAnimationFrame(loop); return; } const step = Math.min(acc, .1); acc = 0; if (!reduced()) time += step;
  const now = performance.now(); for (const o of [...tw]) { const k = clamp((now - o.t0) / o.ms); o.f(k); if (k >= 1) { tw = tw.filter(z => z !== o); o.done && o.done(); } }
  for (const p of parts) { p.l += step; p.x += p.vx * step; p.y += p.vy * step; p.vy += (p.b ? 150 : 95) * step; } parts = parts.filter(p => p.l < p.m);
  draw(x, W, Hh, dpr, moving || dirty); dirty = false; const cost = performance.now() - now; slow = slow * .92 + cost * .08; if (slow > 26 && q > .55 && time > 3) { q *= .8; slow = 8; resize(); }
  if (!reduced() || tw.length) raf = requestAnimationFrame(loop);
}
export function draw(c, w, h, d, fresh) {
  const L = lightAt(s.t, s.storm, s.warm); L.warm = s.warm; const [rx, ry, rw, rh] = s.rect, k = rh / H * s.zoom, uw = rw / k, uh = rh / k, S = sprites(L, clamp(k * d * .85, .5, 1.5)), bx = uw * s.bx, by = uh * s.by, py = world.path(s.cx), hz = uh * s.hor - 398; // hz：地平线放在画面的哪个高度
  const gw = Math.max(2, Math.round(rw * d)), gh = Math.max(2, Math.round(rh * d)), hy = uh * s.hor * k * d; if (fresh || time - bgT > (q < .8 ? .4 : .2) || !bg) { const wide = s.mode === 'cover', my = hy + (wide ? 26 : 12) * k * d, ms = (my - rh * d * (rw > rh * .9 ? .085 : .12)) / 405; const mx = lerp(600 * ms - rw * d * (rw > rh * .9 ? .66 : .62), 250 * ms, clamp((s.cx - COVER_X) / 1900)) + Math.max(0, s.cx) * .085 * k * d; bg = drawBackdrop({ w: gw, h: gh, dpr: d, horY: hy, mx, my, ms, fx: mx * .45 + 500, fy: hy - 20 * k * d, fs: ms * .92, sunX: gw * (.55 + Math.sin(L.az) * .40), sunY: hy * .86 - Math.sin(L.el * 1.35) * hy * .82, sunR: 11.5 * k * d, moonX: gw * .2, moonY: hy * .24, time, seed: (seedK % 97) * .37 + s.cx * .00016 }, L); bgT = time; }
  c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = css(L.page); c.fillRect(0, 0, w * d, h * d); c.drawImage(bg, Math.round(rx * d), Math.round(ry * d));
  c.save(); c.beginPath(); c.rect(rx * d, ry * d, rw * d, h * d); c.clip(); const U = k * d, base = () => c.setTransform(U, 0, 0, U, rx * d, ry * d); base(); const v = { w: world, cx: s.cx, cy: py, bx, by, uw, uh: Math.max(uh, (h - ry) / k), clear: s.mode === 'cover' ? [0, uw * (rw > rh ? .52 : 1)] : rh > 520 ? [0, uw * .62] : null, quiet: s.mode === 'cover' || rh > 520 };
  c.save(); c.translate(0, hz); drawFar(c, v, L, S); drawMid(c, v, L, S, time); c.restore(); snow(c, uw, uh, L, 0);
  const st = { track: s.track && s.track[0] < s.cx - 4 ? [s.track[0], s.cx] : null, rAt }; drawNear(c, v, L, S, time, st);
  drawBall(c, bx, by, s.r * (s.mode === 'cover' ? .62 : 1), s.ang, L, { tan: world.tan(s.cx) }); c.fillStyle = css(mix(L.near, L.lit, .4)); for (const p of parts) { c.globalAlpha = (1 - p.l / p.m) * .9; c.beginPath(); c.arc(p.x - s.cx + bx, p.y - py + by, p.r, 0, 7); c.fill(); } c.globalAlpha = 1;
  drawFront(c, v, L, S); flock(c, uw, L); snow(c, uw, uh, L, 1); c.restore(); c.setTransform(1, 0, 0, 1, 0, 0);
  const pg = css(L.page); if (pg !== draw.pg) { draw.pg = pg; document.documentElement.style.setProperty('--page', pg); }
}
function rAt(X) { const y = (X - yearX(1)) / SEG + 1; if (y < 1 || !hist.length) return radius(hist[0] || 9) * clamp(.6 + (X - COVER_X) / 5000, .5, 1); const i = clamp(Math.floor(y) - 1, 0, hist.length - 1), j = Math.min(i + 1, hist.length - 1); return X > s.cx - 90 ? s.r : radius(lerp(hist[i], hist[j], y - Math.floor(y))); }
function snow(c, uw, uh, L, near) { if (reduced() && L.storm < .3) return; const n = Math.round((L.storm * 190 + 15) * (q < .8 ? .5 : 1)); c.fillStyle = css(mix([255, 255, 255], L.near, .35)); for (let i = 0; i < n; i++) { const f = flakes[i % flakes.length], z = f.z; if ((z > .6) !== !!near) continue; const wind = .012 + L.storm * .16, sp = (.035 + z * .06) * (1 + L.storm * 1.6), Y = (f.y + time * sp) % 1, X = (((f.x - time * wind * (.4 + z) + Math.sin(time * .6 + f.p) * .012) % 1) + 1) % 1; c.globalAlpha = (.25 + z * .55) * (L.storm > .3 ? .9 : .75); c.beginPath(); c.arc(X * uw, Y * uh, .8 + z * z * 2.3, 0, 7); c.fill(); } c.globalAlpha = 1; }
function flock(c, uw, L) { if (reduced() || L.storm > .4) return; const p = (time % 58) / 17; if (p > 1 || time < 12) return; c.strokeStyle = css(mix(L.rockS, L.haze, .15), .8); c.lineWidth = 1.2; c.lineCap = 'round'; for (let i = 0; i < 6; i++) { const X = uw * (1.08 - p * 1.25) + [0, 17, 30, 46, 40, 62][i], Y = 86 + [0, 9, -3, 6, 19, 14][i] - p * 34, a = Math.sin(time * 5.2 + i * 1.3) * 2.6; c.beginPath(); c.moveTo(X - 5, Y - a); c.quadraticCurveTo(X - 2, Y - 1.2, X, Y); c.quadraticCurveTo(X + 2, Y - 1.2, X + 5, Y - a); c.stroke(); } }
export const debug = { s, set(o) { Object.assign(s, o); dirty = true; bgT = -9; draw(x, W, Hh, dpr, true); }, get q() { return q; }, get cost() { return slow; }, time: t => { time = t; } };
export const state = s;
