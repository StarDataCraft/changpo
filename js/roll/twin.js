// 另一个你：从手法里学出一套打法，再让他去滚别的坡。全部在本机完成，不上传。
// 记录的是“什么价、什么天气、手里有多少钱、前面有没有坑”的时候，你按没按。
import { vals, broke } from './values.js?v=8';
import { Run, DT, SPEED, rng } from './sim.js?v=8';
const NP = 8, NR = 3, NS = 4, N = NP * NR * NS, VIS = 760;
export const blank = () => ({ h: Array(N).fill(0), t: Array(N).fill(0), e: { tempt: [0, 0], rush: [0, 0], loan: [0, 0], moment: [0, 0], skill: [0, 0], wish: [0, 0], book: [0, 0], fee: [0, 0] }, c: { good: 0, trap: 0, none: 0 }, n: 0 });
const pb = p => Math.max(0, Math.min(NP - 1, Math.floor((p - .5) / .125))), rb = M => M < .74 ? 0 : M > 1.3 ? 2 : 1;
const pitAhead = r => { for (let i = r.i0; i < r.O.length; i++) { const o = r.O[i]; if (o.x - r.x > VIS) return null; if (o.k === 'pit' && !o.done) return o; } return null; };
function cell(r) { const pit = pitAhead(r), s = pit ? (r.C < r.cost(pit) * 1.25 ? 0 : 1) : r.C < r.expense * .28 ? 2 : 3; return (rb(r.macro(r.x)) * NP + pb(r.price(r.x))) * NS + s; }
const HOPK = ['tempt', 'loan', 'moment', 'skill', 'wish', 'book', 'fee'];
const eta = (o, r) => (o.x - r.x) / (1 + (o.v2 || 0) / SPEED), soon = (r, d) => { for (let i = r.i0; i < r.O.length; i++) { const o = r.O[i]; if (o.x - r.x > d * 1.6) return null; if (!o.done && HOPK.includes(o.k) && o.x > r.x && eta(o, r) < d) return o; } return null; };
// 每一步之前调用：看到什么、按没按
export function watch(log, r, hold, dt) { if (r.hop || r.stop || r.C < .06 || soon(r, 175)) return; const i = cell(r); log.t[i] += dt; if (hold) log.h[i] += dt; }
export function note(log, e) { // 事件
  const add = (k, ok) => { log.e[k][1]++; if (ok) log.e[k][0]++; }; if (e.k === 'tempt') add(e.rush ? 'rush' : 'tempt', 0); else if (e.k === 'dodge') add(e.rush ? 'rush' : 'tempt', 1); else if (e.k === 'loan') add('loan', 1); else if (['moment', 'skill', 'wish', 'book', 'fee'].includes(e.k)) add(e.k, 1); else if (e.k === 'pass') add(e.w, 0);
}
export function pick(log, c) { if (!c) log.c.none++; else if (c.kind === 'trap' || c.kind === 'lot' || (c.kind === 'cash' && c.g < 0)) log.c.trap++; else log.c.good++; }
// 近几局合起来，越近的越算数
export function merge(a, b, k = .55) { if (!a) return b; const o = blank(); for (let i = 0; i < N; i++) { o.h[i] = a.h[i] * k + b.h[i]; o.t[i] = a.t[i] * k + b.t[i]; } for (const q in o.e) o.e[q] = [(a.e[q]?.[0] || 0) * k + b.e[q][0], (a.e[q]?.[1] || 0) * k + b.e[q][1]]; for (const q in o.c) o.c[q] = a.c[q] * k + b.c[q]; o.n = a.n + 1; return o; }
// 数据少的格子，向相邻的、更粗的格子借
export function fit(log) {
  const P = Array(N), g = [0, 0]; for (let i = 0; i < N; i++) { g[0] += log.h[i]; g[1] += log.t[i]; } const G = (g[0] + .2) / (g[1] + .6), by = Array.from({ length: NP }, () => [0, 0]), ps = {}; for (let R = 0; R < NR; R++) for (let p = 0; p < NP; p++) for (let s = 0; s < NS; s++) { const i = (R * NP + p) * NS + s; by[p][0] += log.h[i]; by[p][1] += log.t[i]; const q = ps[p + '_' + s] ??= [0, 0]; q[0] += log.h[i]; q[1] += log.t[i]; }
  const near = p => { let a = 0, b = 0; for (let j = 0; j < NP; j++) { const w = Math.exp(-((j - p) ** 2) / .8); a += by[j][0] * w; b += by[j][1] * w; } return (a + G * .25) / (b + .25); };
  for (let R = 0; R < NR; R++) for (let p = 0; p < NP; p++) { const n = near(p); for (let s = 0; s < NS; s++) { const i = (R * NP + p) * NS + s, q = ps[p + '_' + s], m = (q[0] + n * .4) / (q[1] + .4); P[i] = (log.h[i] + m * .5) / (log.t[i] + .5); } }
  log.e.fee ??= [0, 0]; const rate = (k, d, w = 1.5) => (log.e[k][0] + d * w) / (log.e[k][1] + w), T = rate('tempt', .8), c = log.c, n = c.good + c.trap + c.none; return { P, tempt: T, rush: (log.e.rush[0] + T * 2) / (log.e.rush[1] + 2), loan: rate('loan', .08), moment: rate('moment', .6), skill: rate('skill', .55), wish: rate('wish', .75), book: rate('book', .6), fee: rate('fee', .05), trap: (c.trap + .12) / (n + 1), none: (c.none + .15) / (n + 1) };
}
// —— 可以替他改掉的习惯
export const HABITS = [
  { id: 'days', n: '金色的日子，接得住就过', did: '手里留一点钱，跳起来接日子', ghost: '会过日子的你', need: c => c.mix.moment > 0 },
  { id: 'cushion', n: '手里永远留两个月的开销', did: '现金剩得不多了，就松手', ghost: '手里有底的你', need: c => c.years > 12 },
  { id: 'reserve', n: '过坑的钱，先留出来', did: '看到前面有坑，钱不够就松手', ghost: '留足钱的你', need: c => c.mix.pit > 0 },
  { id: 'ice', n: '蓝冰上，一分不投', did: '踩在蓝冰上就松手', ghost: '不追高的你', need: () => 1 },
  { id: 'deep', n: '钱攒着，等最厚的雪', did: '只在镶金边最粗的地方按', ghost: '更有耐心的你', need: () => 1 },
  { id: 'rope', n: '绳子飘过来，不抓', did: '绳子底下别跳', ghost: '不借钱的你', need: c => c.mix.loan > 0 },
  { id: 'dodge', n: '红色的诱惑，别再撞上', as: '（按二十个躲开十九个算）', did: '早一点跳，别贴着跳', ghost: '不受诱惑的你', need: () => 1 },
  { id: 'skill', n: '蓝色的手艺，见到就学', as: '（按钱够就学算）', did: '留一点钱，跳起来学手艺', ghost: '有手艺的你', need: c => c.mix.skill > 0 },
  { id: 'look', n: '岔路口，先看清再掏钱', did: '岔路口先用放大镜', ghost: '先看清的你', need: c => (c.stops || []).length },
];
// 让“他”走一步。b 是 fit 的结果，h 是改掉的习惯
export class Twin {
  constructor(run, b, h, seed) { this.run = run; this.b = b; this.h = h; this.r = rng(seed * 131 + 77); this.tgt = null; this.will = 0; this.on = false; this.t = 0; }
  act(dt) {
    const r = this.run, b = this.b, h = this.h, q = this.r; while (r.stop) { const s = r.stop, good = s.cards.findIndex(({ c }) => (c.kind === 'cash' && c.g > 0) || (c.kind !== 'trap' && c.kind !== 'lot' && c.kind !== 'cash')), goods = s.cards.map((c, i) => i).filter(i => { const c = s.cards[i].c; return !(c.kind === 'trap' || c.kind === 'lot' || (c.kind === 'cash' && c.g < 0)); }), bads = s.cards.map((c, i) => i).filter(i => !goods.includes(i)), u = q(); const trap = h === 'look' ? b.trap * .12 : b.trap; if (u < trap && bads.length) r.choose(bads[Math.floor(q() * bads.length)]); else if (u < trap + b.none || good < 0) r.choose(null); else r.choose(goods[Math.floor(q() * goods.length)]); }
    const o = soon(r, 98); let hop = false; if (r.exit > 0 && !r.hop) { if (!this.ex) { this.ex = 1; this.jump = q() < (b.tempt + b.rush) / 2 * .9; } if (this.jump && r.exit < 1.25 - .35) hop = true; } else if (r.exit <= 0) this.ex = 0; if (o && o !== this.tgt) { this.tgt = o; let p = o.v2 ? b.rush : b[o.k]; if (o.k === 'tempt' && h === 'dodge') p = Math.max(p, .95); if (o.k === 'loan' && h === 'rope') p = 0; if (o.k === 'moment' && h === 'days') p = Math.max(p, .95); if (o.k === 'skill' && h === 'skill') p = Math.max(p, .95); this.will = q() < p; if (!this.will && o.k === 'tempt') this.will = 0; } if (o && this.will && !r.hop) hop = true;
    this.t -= dt; if (this.t <= 0) { this.t = .16 + q() * .16; const i = cell(r); this.on = q() < b.P[i] * (r.F.gauge && r.macro(r.x) > 1.25 ? .45 : 1); }
    let on = this.on; if (r.F.iceLock && r.price(r.x) > 1.02) on = false; if (on && h) { const p = r.price(r.x); if (h === 'ice' && p > 1.02) on = false; if (h === 'deep' && p > (r.macro(r.x) < .74 ? .7 : .82)) on = false; if (h === 'reserve') { const pit = pitAhead(r); if (r.C < (pit ? r.cost(pit) * 1.03 : r.expense * .3)) on = false; } if (h === 'skill' && r.C < r.expense * .16) on = false; if (h === 'days' && r.C < r.expense * .17) on = false; if (h === 'cushion') { const pit = pitAhead(r); if (r.C < r.expense * .18 + (pit ? r.cost(pit) : 0)) on = false; } }
    if (soon(r, 120)) on = false; r.step(on, hop, dt);
  }
}
const FAST = 1 / 24;
// 滚完一辈子，返回要紧的几个数
export function life(course, job, b, h, seed, sch, goal) { const r = new Run(course, seed, job, sch, goal), t = new Twin(r, b, h, seed); let n = 0; while (!r.over && n++ < 9000) { t.act(FAST); r.ev.length = 0; } return { w: r.worth(), free: r.free || 0, lived: r.m.lived.length + r.m.wish, off: r.m.off, called: r.m.called, v: vals(r), b: broke(r) }; }
export const LIVE_DT = DT;
