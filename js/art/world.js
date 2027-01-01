// 二十年的长坡。世界是一条连续的线：坡顶在左，每一年走一段。所有位置由存档的种子决定，同一局永远是同一座山。
import { css, mix, clamp, lerp, smooth } from './tokens.js';
import * as F from './flora.js';
export const H = 600, STEP = 4, X0 = -3200; export let SEG = 640; let X1 = 21.5 * SEG;
// 滚雪球版的一年要走更长的路
export const setSeg = v => { SEG = v; X1 = 21.5 * v; };
export const yearX = y => (y - 1 + .35) * SEG, COVER_X = -1720;
// 每一段路的坡度、起伏、近树密度、中景树密度
const REG = [[.21, 9, .25, .1], [.20, 10, .3, .12], [.17, 14, .06, .1], [.16, 13, .05, .12], [.20, 9, .95, .9], [.21, 8, 1, 1], [.28, 20, .22, .35], [.27, 22, .2, .3], [.13, 6, .3, .4], [.10, 5, .35, .55], [.09, 4, .3, .5], [.17, 9, .5, .6], [.18, 9, .45, .6], [.19, 11, .75, .6], [.22, 8, .22, .35], [.21, 7, .2, .3], [.13, 7, .35, .45], [.12, 6, .35, .4], [.11, 7, .4, .35], [.08, 5, .3, .3], [.07, 4, .3, .3]];
const reg = x => REG[clamp(Math.floor(x / SEG), 0, 20)];
export class World {
  constructor(seed = 20) {
    this.seed = seed >>> 0; const r = F.rng(this.seed * 31 + 7), n = Math.ceil((X1 - X0) / STEP) + 1; this.y = new Float32Array(n); const ph = Array.from({ length: 6 }, () => r() * 6.28); let y = 0, am = 9;
    for (let i = 0; i < n; i++) { const x = X0 + i * STEP; let tan; if (x < -260) tan = .47; else { const k = smooth(-260, 240, x), u = x / SEG, a = REG[clamp(Math.floor(u - .5), 0, 20)], b = REG[clamp(Math.floor(u + .5), 0, 20)], f = smooth(0, 1, u - .5 - Math.floor(u - .5)); tan = lerp(.47, lerp(a[0], b[0], f), k); am += ((x < 0 ? 7 : lerp(a[1], b[1], f)) - am) * .02; } y += tan * STEP; this.y[i] = y + am * (Math.sin(x / 211 + ph[0]) + .55 * Math.sin(x / 97 + ph[1]) + .22 * Math.sin(x / 41 + ph[2])) + (x > 0 ? .5 * Math.sin(x / 13 + ph[3]) : 0); }
    this.ph = ph; this.gorge = SEG > 1000 ? [-1e6, -1e6] : [8.30 * SEG, 8.92 * SEG]; this.cells = new Map();
    // 深谷两侧补平，桥面才接得上
  }
  at(x) { const u = clamp((x - X0) / STEP, 0, this.y.length - 2), i = u | 0; return this.y[i] + (this.y[i + 1] - this.y[i]) * (u - i); }
  // 雪球走的线：过谷时走桥面
  path(x) { const [a, b] = this.gorge; if (x < a || x > b) return this.at(x); const k = (x - a) / (b - a); return lerp(this.at(a), this.at(b), k) + Math.sin(k * Math.PI) * 16; }
  ground(x) { const [a, b] = this.gorge; if (x < a || x > b) return this.at(x); const k = (x - a) / (b - a), w = Math.min(k, 1 - k) * (b - a); return this.path(x) + 14 + Math.min(420, w * 3.6) + Math.sin(x / 9) * 5; }
  tan(x) { return (this.path(x + 14) - this.path(x - 14)) / 28; }
  // 近景：按 160 一格生成，树多半在坡线后面，少数在前面
  cell(i) {
    let c = this.cells.get(i); if (c) return c; const r = F.rng(this.seed * 977 + i * 7919 + 11), x0 = i * 160, G = reg(x0 + 80), top = x0 < -200, dens = top ? .30 : G[2], back = [], front = [], rocks = [], drifts = [], [ga, gb] = this.gorge;
    const n = dens > .8 ? 3 + Math.floor(r() * 3) : r() < dens * 1.2 ? 1 + Math.floor(r() * (1 + dens * 3)) : 0, cx = x0 + r() * 100;
    for (let k = 0; k < n; k++) { const x = dens > .8 ? x0 + r() * 160 : cx + (r() - .3) * 80; if (x > ga - 60 && x < gb + 60) continue; const big = r(); back.push({ x, d: -6 + r() * 12, h: 74 + big * big * 120, i: r() < .06 ? F.NTREE : Math.floor(r() * F.NTREE), f: r() < .5 }); }
    if (r() < (top ? .10 : .10 + dens * .22)) { const x = x0 + r() * 160; if ((x < ga - 140 || x > gb + 140) && Math.abs(x - 13.62 * SEG) > 200) front.push({ x, d: 120 + r() * 90, h: 150 + r() * 110, i: Math.floor(r() * F.NTREE), f: r() < .5 }); }
    if (r() < (G[0] > .25 ? .75 : .14)) rocks.push({ x: x0 + r() * 160, d: r() * 20 - 2, w: 10 + r() * (G[0] > .25 ? 34 : 18), s: i * 13 + 5 }); if (r() < .3) rocks.push({ x: x0 + r() * 160, d: 60 + r() * 130, w: 9 + r() * 20, s: i * 17 + 3 });
    for (let k = 0; k < 4; k++) drifts.push({ x: x0 + r() * 160, d: 14 + (k + r()) * 52, w: 70 + r() * 210, h: 3 + r() * 9, a: .25 + r() * .5 }); back.sort((a, b) => a.h - b.h);
    c = { back, front, rocks, drifts }; this.cells.set(i, c); return c;
  }
}
// 中景：另一条更远的地平线，移动得慢一些
const PM = .40, PF = .17;
const midY = (x, w) => 398 + 17 * Math.sin(x / 190 + w.ph[4]) + 9 * Math.sin(x / 71 + w.ph[5]), farY = (x, w) => 366 + 12 * Math.sin(x / 150 + w.ph[2]) + 6 * Math.sin(x / 53 + w.ph[1]);
const place = (y, off = 430) => (yearX(y) - 250) * PM + off;
export function drawFar(x, v, L, S) { // 最远的林带
  const w = v.w, X = v.cx * PF, W = v.uw; x.fillStyle = css(mix(mix(L.pine, L.shade, .35), L.haze, .66 + L.storm * .2)); x.beginPath(); x.moveTo(-10, H + 400); for (let i = -2; i < W + 14; i += 5) { const u = X + i, j = Math.abs(((Math.sin(Math.floor(u / 5) * 12.9898) * 43758.5) % 1)); x.lineTo(i - (X % 5), farY(Math.floor(u / 5) * 5, w) - 3 - j * 9 * (Math.sin(Math.floor(u / 5) / 9) > -.35 ? 1 : .15)); } x.lineTo(W + 20, H + 400); x.fill();
  const g = x.createLinearGradient(0, 372, 0, 420); g.addColorStop(0, css(L.haze, 0)); g.addColorStop(1, css(L.haze, .9)); x.fillStyle = g; x.fillRect(-10, 360, W + 20, 240);
}
export function drawMid(x, v, L, S, time) {
  const w = v.w, X = v.cx * PM, W = v.uw, hz = .30 + L.storm * .35, base = i => midY(X + i, w), seed = w.seed, yr = clamp((v.cx - yearX(1)) / SEG + 1, -4, 21);
  // 湖与城：先画在地面后面的低处
  const lake = place(10.5), lk = lake - X; const g = x.createLinearGradient(0, 380, 0, 560); g.addColorStop(0, css(mix(mix(L.near, L.half, .4), L.haze, hz))); g.addColorStop(.5, css(mix(L.near, L.nearS, .35))); g.addColorStop(1, css(mix(L.near, L.nearS, .2)));
  x.fillStyle = g; x.beginPath(); x.moveTo(-10, H + 400); for (let i = -10; i <= W + 12; i += 10) x.lineTo(i, base(i)); x.lineTo(W + 20, H + 400); x.fill();
  for (const [lx, lw] of [[lk, 330], [place(20.2) - X, 420]]) if (lx > -lw - 40 && lx < W + lw) { // 湖面
    const y = midY(lx + X, w) + 26; x.save(); x.beginPath(); x.moveTo(lx - lw, y + 4); x.bezierCurveTo(lx - lw * .7, y - 13, lx + lw * .5, y - 12, lx + lw * .96, y); x.bezierCurveTo(lx + lw * 1.02, y + 20, lx + lw * .3, y + 38, lx - lw * .3, y + 34); x.bezierCurveTo(lx - lw * .8, y + 32, lx - lw * 1.04, y + 16, lx - lw, y + 4); x.fillStyle = css(mix(mix(L.mid, L.hor, .5), L.shade, .22)); x.fill(); x.clip();
    x.globalAlpha = .30; for (let i = 0; i < 9; i++) { const tx = lx - lw * .8 + i * lw * .2 + Math.sin(i * 7) * 20; x.save(); x.translate(tx, y - 7); x.scale(1, -.5); F.tree(x, S.mid, (i * 5) % F.NTREE, 0, 0, 40 + (i * 13) % 26); x.restore(); } x.globalAlpha = .55; x.strokeStyle = css(mix(L.near, L.lit, .5)); x.lineWidth = 1; for (let i = 0; i < 9; i++) { const a = Math.sin(time * .35 + i * 2.1) * .5 + .5; x.globalAlpha = .18 + a * .4; x.beginPath(); const px = lx - lw * .8 + (i * 137) % (lw * 1.6), py = y + 2 + (i * 11) % 26; x.moveTo(px, py); x.lineTo(px + 24 + (i * 17) % 40, py); x.stroke(); } if (L.lamps > .5) { x.globalAlpha = L.lamps * .5; x.fillStyle = css([246, 206, 140]); for (let i = 0; i < 5; i++) x.fillRect(lx + lw * (.1 + i * .13), y + 2, 1.6, 9 + i % 3 * 5); } x.restore();
  }
  const rail = place(12.6) - X, vx = rail - 150; if (vx < W + 200 && vx > -760) { const y = midY(rail + X, w); F.viaduct(x, vx, y + 44, 400, 58, 8, L, hz * .8, ((time * 26) % 1500) - 420); const tx = vx + 398, gg = x.createLinearGradient(0, y - 80, 0, y + 46); gg.addColorStop(0, css(mix(mix(L.near, L.half, .55), L.haze, hz * .6))); gg.addColorStop(1, css(mix(mix(L.near, L.half, .4), L.haze, hz))); x.fillStyle = gg; x.beginPath(); x.moveTo(tx - 6, y + 40); x.quadraticCurveTo(tx - 8, y - 22, tx + 14, y - 42); x.quadraticCurveTo(tx + 70, y - 88, tx + 150, y - 46); x.quadraticCurveTo(tx + 230, y - 20, tx + 330, y + 16); x.quadraticCurveTo(tx + 180, y + 52, tx - 6, y + 40); x.fill();
    x.fillStyle = css(mix(mix(L.rockL, L.near, .2), L.haze, hz * .8)); x.beginPath(); x.moveTo(tx - 1, y - 8); x.lineTo(tx - 1, y - 23); x.arc(tx + 14, y - 23, 15, Math.PI, 0); x.lineTo(tx + 29, y - 8); x.closePath(); x.fill(); x.fillStyle = css(mix(L.rockS, [16, 26, 38], .5)); x.beginPath(); x.moveTo(tx + 6, y - 13); x.lineTo(tx + 6, y - 23); x.arc(tx + 14, y - 23, 8, Math.PI, 0); x.lineTo(tx + 22, y - 13); x.fill(); }
  // 林子：成片、有疏有密
  const i0 = Math.floor((X - 60) / 13), i1 = Math.ceil((X + W + 60) / 13);
  for (let i = i0; i < i1; i++) { const r = F.rng(seed * 131 + i * 3571), u = i * 13, wy = u / PM / SEG + .9, G = REG[clamp(Math.floor(wy), 0, 20)], cl = Math.sin(u / 118 + w.ph[0]) + .6 * Math.sin(u / 47 + w.ph[3]); if (r() * 1.9 - .9 + cl * .55 > G[3] * 1.7 - .72 && G[3] < .95) continue; const px = u - X + r() * 12, inLake = Math.abs(px - lk) < 300 || Math.abs(px - (place(20.2) - X)) < 390, town = Math.abs(px - (place(17.6) - X)) < 190; if (px > vx + 10 && px < vx + 392) continue; if (town && r() < .8) continue; const d = inLake ? -2 : r() * 24, h = (24 + r() * 26) * (1 + d / 60); F.tree(x, S.mid, Math.floor(r() * F.NTREE), px, midY(u, w) + d + 2, h, r() < .5); }
  // 山谷近处的几丛，和雪面的起伏
  for (let i = Math.floor((X - 200) / 150); i < (X + W + 200) / 150; i++) { const r = F.rng(seed * 57 + i * 911), u = i * 150 + r() * 90, d = 46 + r() * 150, px = u - X, wy = u / PM / SEG + .9, G = REG[clamp(Math.floor(wy), 0, 20)]; const y = midY(u, w) + d, ww = 120 + r() * 220; x.fillStyle = css(mix(L.near, L.nearS, .62), .5); x.beginPath(); x.moveTo(px - ww / 2, y); x.quadraticCurveTo(px, y - 12 - r() * 10, px + ww / 2, y + 4); x.quadraticCurveTo(px + ww * .1, y + 9, px - ww / 2, y); x.fill(); if (Math.abs(px - lk) < 380 || Math.abs(px - (place(20.2) - X)) < 460 || r() > .35 + G[3] * .7) continue; const n = 2 + Math.floor(r() * 5); for (let k = 0; k < n; k++) { const tx = px + (r() - .5) * 90, h = (46 + r() * 34) * (1 + d / 260); F.tree(x, S.mid, Math.floor(r() * F.NTREE), tx, y + r() * 10, h, r() < .5); } }
  // 坡顶的避难小屋、山村、远城
  const h1 = place(1.4) - X; if (h1 > -80 && h1 < W + 80) { const p = F.hut(x, h1, base(h1) + 8, 34, L, { hz: hz * .7, stone: 1 }); if (L.storm < .8) F.smoke(x, p[0], p[1], 9, L, time, hz); }
  const vil = place(17.6) - X; if (vil > -260 && vil < W + 260) { const r = F.rng(seed + 99), hs = Array.from({ length: 11 }, (_, i) => ({ a: vil - 175 + i * 34 + r() * 16, d: 4 + r() * 32, s: 20 + r() * 13, f: r() < .5 })).sort((a, b) => a.d - b.d); F.church(x, vil + 14, base(vil + 14) + 8, 23, L, hz * .6); hs.forEach((o, i) => { const p = F.hut(x, o.a, base(o.a) + o.d, o.s, L, { hz: hz * .55, flip: o.f }); if (i % 3 === 0) F.smoke(x, p[0], p[1], 8, L, time + i * 3, hz); }); }
  const city = place(19.3, 520) * 1 - X; if (city > -400 && city < W + 400 && L.lamps > .05) { const r = F.rng(seed + 5); x.fillStyle = css([250, 214, 150]); for (let i = 0; i < 90; i++) { const a = r() + r() - 1; x.globalAlpha = L.lamps * (.35 + r() * .6) * (.85 + .15 * Math.sin(time * .8 + i)); x.fillRect(city + a * 330, 377 + r() * r() * 17, 1.7, 1.5); } x.globalAlpha = 1; }
  // 缆车索道：坡顶一段，滑雪场一段
  for (const [A0, B0, ya, yb, n] of [[-900, 176, -18, 372, 6], [place(14.1), place(16.9), 70, 380, 7]]) { const A = A0 - X, B = B0 - X; if (B < -40 || A > W + 40) continue; const Y = u => lerp(ya, yb, u) + Math.sin(u * Math.PI) * 14, m = css(mix(L.rockS, L.haze, hz * .8)); x.strokeStyle = m; x.lineWidth = 1; x.beginPath(); for (let u = 0; u <= 1.001; u += .05) { const px = lerp(A, B, u); u ? x.lineTo(px, Y(u)) : x.moveTo(px, Y(u)); } x.stroke(); for (let k = 0; k < n; k++) { const u = ((k / n + time * .0045) % 1), px = lerp(A, B, u); if (px > -20 && px < W + 20) F.cabin(x, px, Y(u), 11, L, hz * .5); } x.fillStyle = m; for (const u of [.8, .93]) { const px = lerp(A, B, u); if (px < -10 || px > W + 10) continue; x.fillRect(px - 1.3, Y(u) - 5, 2.6, Math.max(0, base(px) - Y(u) + 12)); x.fillRect(px - 7, Y(u) - 5, 14, 2); } if (B > -60 && B < W + 60) F.hut(x, B + 8, base(B) + 10, 40, L, { hz: hz * .5, nochim: 1 }); }
  const g2 = x.createLinearGradient(0, 400, 0, 520); g2.addColorStop(0, css(L.haze, 0)); g2.addColorStop(1, css(L.haze, .45 + L.storm * .3)); x.fillStyle = g2; x.fillRect(-10, 398, W + 20, 260);
}
// 近坡。marks：这一局真实发生过、留在路上的东西
export function drawNear(x, v, L, S, time, st) {
  const w = v.w, X = v.cx - v.bx, Yc = v.cy - v.by, W = v.uw, bot = v.uh + 60, i0 = Math.floor((X - 200) / 160), i1 = Math.ceil((X + W + 200) / 160), sx = a => a - X, sy = a => a - Yc, [ga, gb] = w.gorge, near = L.near, hot = mix(near, L.lit, .35);
  const cells = []; for (let i = i0; i <= i1; i++) cells.push(w.cell(i));
  for (const c of cells) for (const t of c.back) F.tree(x, S.near, t.i, sx(t.x), sy(w.at(t.x)) + t.d + 5, t.h, t.f);
  // 废弃的小屋、山腰的木屋
  const cab = 13.62 * SEG; if (cab > X - 200 && cab < X + W + 200) F.hut(x, sx(cab), sy(w.at(cab)) + 9, 92, L, { dark: 1, broken: 1, nochim: 1 });
  // 雪坡本体
  const y0 = sy(w.at(X)), y1 = sy(w.at(X + W)); x.beginPath(); x.moveTo(-20, bot); for (let i = -20; i <= W + 20; i += 6) x.lineTo(i, sy(w.ground(X + i))); x.lineTo(W + 20, bot); x.closePath(); const g = x.createLinearGradient(0, Math.min(y0, y1), 0, bot); g.addColorStop(0, css(hot)); g.addColorStop(.30, css(near)); g.addColorStop(clamp(.5 + .1), css(mix(near, L.page, .5))); g.addColorStop(1, css(L.page)); x.fillStyle = g; x.fill(); x.save(); x.clip();
  // 风吹出来的雪垄：细长的平色
  const dc = mix(near, L.nearS, .55); for (const c of cells) for (const d of c.drifts) { const k = d.d / 230; const a = d.a * (1 - k) * .75; if (a < .03) continue; const px = sx(d.x), py = sy(w.at(d.x)) + d.d, tn = w.tan(d.x) * .8, sg = L.az > 0 ? -1 : 1; x.fillStyle = css(dc, a); x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + d.w * .5, py + d.w * tn * .5 - d.h, px + d.w, py + d.w * tn); x.quadraticCurveTo(px + d.w * (.5 + sg * .18), py + d.w * tn * .5 + d.h * .9, px, py); x.fill(); }
  for (const c of cells) for (const t of c.back) F.treeShadow(x, S.near, t.i, sx(t.x), sy(w.at(t.x)) + t.d + 5, t.h, L, w.tan(t.x));
  // 深谷两壁：沿着崩落的边缘露出岩层
  if (gb > X - 40 && ga < X + W + 40) for (const [a, s, lit] of [[ga, 1, L.az < 0], [gb, -1, L.az > 0]]) for (const [th, col] of [[1, mix(L.rockS, L.haze, .10)], [.52, mix(lit ? L.rockL : mix(L.rockS, [20, 30, 45], .25), L.haze, .10)]]) { x.fillStyle = css(col); x.beginPath(); const E = [], I = []; for (let k = 0; k <= 26; k++) { const q = a + s * k * 5; E.push([sx(q), sy(w.ground(q)) + 1]); const n = Math.abs(Math.sin(k * 12.9 + a) * 43758.5) % 1; I.push([sx(q) - s * Math.min(46, k * 5) * (.55 + n * .75) * th, sy(w.ground(q)) + 6 + n * 9]); } E.forEach((o, k) => k ? x.lineTo(...o) : x.moveTo(...o)); I.reverse().forEach(o => x.lineTo(...o)); x.closePath(); x.fill(); }
  if (st.track) drawTrack(x, v, L, st);
  // 走兽的脚印
  for (const [y, n] of [[3.55, 26], [4.4, 22], [16.7, 24]]) { const a = y * SEG; if (a + 460 < X || a > X + W) continue; x.fillStyle = css(mix(near, L.nearS, .9), .75); for (let k = 0; k < n; k++) { const fx = a + k * 17, fy = sy(w.at(fx)) + 46 + k * 3.4 + Math.sin(k * .7) * 7; x.beginPath(); x.ellipse(sx(fx), fy + (k % 2) * 4, 2.6, 1.3, .3, 0, 7); x.fill(); } }
  x.restore();
  for (const c of cells) for (const o of c.rocks) if ((o.x < ga - 30 || o.x > gb + 30) && !(v.quiet && o.d > 30)) F.rock(x, sx(o.x), sy(w.at(o.x)) + o.d + 3, o.w, L, o.s);
  const Yn = d => px => sy(w.at(px + X)) + d; for (const [y, n, d] of [[2.5, 11, 30], [15.95, 9, 26], [17.3, 12, 34]]) { const a = sx(y * SEG); if (a < W + 40 && a + n * 30 > -40) F.fence(x, a, Yn(d), n, 28, 24, L, y * 10 | 0); }
  for (const y of [.86, 6.2, 11.4]) { const a = y * SEG; if (a > X - 60 && a < X + W + 60) F.signpost(x, sx(a), sy(w.at(a)) + 7, 58, L); } const bn = 19.75 * SEG; if (bn > X - 60 && bn < X + W + 60) F.bench(x, sx(bn), sy(w.at(bn)) + 12, 48, L);
  if (gb > X - 40 && ga < X + W + 40) bridge(x, w, sx, sy, ga, gb, L);
}
function bridge(x, w, sx, sy, a, b, L) { const c = css(mix(L.rockS, [92, 70, 60], .25)), P = u => [sx(lerp(a - 14, b + 14, u)), sy(w.path(lerp(a - 14, b + 14, u)))], top = u => { const p = P(u); return p[1] - 74 + Math.sin(u * Math.PI) * 58; }; x.strokeStyle = c; x.lineWidth = 3; for (const u of [0, 1]) { const p = P(u); x.beginPath(); x.moveTo(p[0], p[1] + 12); x.lineTo(p[0], top(u) - 5); x.stroke(); x.fillStyle = css(mix(L.near, L.lit, .4)); x.beginPath(); x.ellipse(p[0], top(u) - 6, 4, 2.2, 0, 0, 7); x.fill(); } x.lineWidth = 1.5; x.beginPath(); for (let i = 0; i <= 40; i++) { const u = i / 40; i ? x.lineTo(P(u)[0], top(u)) : x.moveTo(P(u)[0], top(u)); } x.stroke(); x.lineWidth = .8; for (let i = 1; i < 26; i++) { const u = i / 26, p = P(u); x.beginPath(); x.moveTo(p[0], top(u)); x.lineTo(p[0], p[1]); x.stroke(); } x.lineWidth = 4; x.beginPath(); for (let i = 0; i <= 40; i++) { const p = P(i / 40); i ? x.lineTo(p[0], p[1] + 3) : x.moveTo(p[0], p[1] + 3); } x.stroke(); x.strokeStyle = css(mix(L.near, L.lit, .4)); x.lineWidth = 2; x.beginPath(); for (let i = 0; i <= 40; i++) { const p = P(i / 40); i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]); } x.stroke(); }
// 雪球留下的沟，宽窄记着它当年的大小
function drawTrack(x, v, L, st) {
  const w = v.w, X = v.cx - v.bx, Yc = v.cy - v.by, [ga, gb] = w.gorge, a = Math.max(st.track[0], X - 20), b = Math.min(st.track[1], X + v.uw + 20); if (b <= a) return; const seg = (p, q) => { if (q - p < 4) return; const up = [], dn = []; for (let i = p; i <= q; i += 6) { const r = st.rAt(i), y = w.at(i) - Yc, f = smooth(p - 1, p + 40, i) * (q >= b - 6 ? smooth(q + 2, q - r * 1.1, i) : 1); up.push([i - X, y + 1.5 + r * .10 * f]); dn.push([i - X, y + 2.5 + r * .58 * f + Math.sin(i / 17) * .8 * f]); } x.beginPath(); up.forEach((o, i) => i ? x.lineTo(...o) : x.moveTo(...o)); dn.reverse().forEach(o => x.lineTo(...o)); x.closePath(); x.fillStyle = css(mix(L.near, L.nearS, .72)); x.fill(); x.beginPath(); up.forEach((o, i) => i ? x.lineTo(...o) : x.moveTo(...o)); x.strokeStyle = css(mix(L.nearS, L.deep, .32)); x.lineWidth = 1.5; x.stroke(); x.beginPath(); dn.forEach((o, i) => i ? x.lineTo(...o) : x.moveTo(...o)); x.strokeStyle = css(mix(L.near, L.lit, .75)); x.lineWidth = 1.8; x.stroke(); }; if (a < ga) seg(a, Math.min(b, ga)); if (b > gb) seg(Math.max(a, gb), b);
}
export function drawFront(x, v, L, S) { const w = v.w, X = v.cx - v.bx, Yc = v.cy - v.by, i0 = Math.floor((X - 200) / 160), i1 = Math.ceil((X + v.uw + 200) / 160); for (let i = i0; i <= i1; i++) for (const t of w.cell(i).front) { const px = t.x - X, py = w.at(t.x) - Yc + t.d; if (Math.abs(px - v.bx) < 120 + t.h * .2 || py - t.h > v.uh || (v.clear && px > v.clear[0] && px < v.clear[1])) continue; F.treeShadow(x, S.near, t.i, px, py, t.h, L, w.tan(t.x), .8); F.tree(x, S.near, t.i, px, py, t.h, t.f); } }
// 雪球：没有描边。球面明暗、雪地反光、粗糙的边缘、会跟着转的雪层纹理
const LUMP = (() => { const r = F.rng(77); return Array.from({ length: 48 }, (_, i) => 1 + .020 * Math.sin(i * .92) + .016 * Math.sin(i * 1.7 + 1) + (r() - .5) * .026); })(), PATCH = (() => { const r = F.rng(12); return Array.from({ length: 11 }, () => ({ a: r() * 6.28, d: .22 + r() * .66, w: .16 + r() * .30, h: .035 + r() * .06, t: r() })); })();
export function drawBall(x, px, py, r, ang, L, o = {}) {
  const sr = L.az > 0 ? 1 : -1, az = clamp(Math.abs(L.az), 0, 1), lx = sr * az * .62, ly = -.35 - .5 * Math.min(1, L.el), s1 = mix(mix(L.near, L.lit, .55), [255, 255, 252], .30), s0 = mix(L.nearS, L.deep, .22), tan = o.tan || 0;
  // 影子：贴地的一圈，加上顺着光拉长的一片
  if (!o.noShadow) { x.save(); x.transform(1, tan, 0, 1, px, py); const len = r * (1.1 + L.len * 1.05), g = x.createLinearGradient(0, 0, -sr * len, 0); g.addColorStop(0, css(mix(L.nearS, L.deep, .5), .62 * (1 - L.storm * .6))); g.addColorStop(1, css(mix(L.nearS, L.deep, .5), 0)); x.fillStyle = g; x.beginPath(); x.ellipse(-sr * len * .46, r * .17, len * .62, r * .20, 0, 0, 7); x.fill(); x.fillStyle = css(mix(L.nearS, L.deep, .62), .55); x.beginPath(); x.ellipse(-sr * r * .08, r * .05, r * .66, r * .13, 0, 0, 7); x.fill(); x.restore(); }
  x.save(); x.translate(px, py - r * .955); x.beginPath(); for (let i = 0; i <= 48; i++) { const a = i / 48 * Math.PI * 2, q = LUMP[i % 48] * r; const X = Math.cos(a + ang) * q, Y = Math.sin(a + ang) * q; i ? x.lineTo(X, Y) : x.moveTo(X, Y); } x.closePath();
  const g = x.createRadialGradient(lx * r * .62, ly * r * .62, r * .05, lx * r * .20, ly * r * .20, r * 1.32); g.addColorStop(0, css(s1)); g.addColorStop(.42, css(mix(s1, L.half, .22))); g.addColorStop(.72, css(mix(L.half, s0, .42))); g.addColorStop(1, css(s0)); x.fillStyle = g; x.fill(); x.save(); x.clip();
  // 滚起来的雪层
  for (const p of PATCH) { const a = p.a + ang, cx = Math.cos(a) * p.d * r, cy = Math.sin(a) * p.d * r, li = (cx * lx + cy * ly) / r; x.save(); x.translate(cx, cy); x.rotate(a + 1.57); x.fillStyle = p.t > .5 ? css(mix(s1, [255, 255, 255], .3), .16 + .18 * Math.max(0, li)) : css(mix(s0, L.half, .45), .17); x.beginPath(); x.ellipse(0, 0, p.w * r, p.h * r * (1.2 - p.d * .5), 0, 0, 7); x.fill(); x.restore(); }
  const b = x.createLinearGradient(0, r * .35, 0, r * 1.0); b.addColorStop(0, css(L.near, 0)); b.addColorStop(1, css(mix(L.near, L.lit, .25), .42)); x.fillStyle = b; x.fillRect(-r * 1.1, 0, r * 2.2, r * 1.1); x.restore(); x.restore();
}
