// 滚雪球的规则。纯逻辑，固定步长，同一颗种子永远是同一条坡。
// 雪球 B：真实价值（万）。现金 C。按住 = 把现金按当时的雪厚换成雪球。
import { CARDS, TEMPT, PITS, WISH, MOMENTS, SKILLS } from './cards.js?v=6';
import { schoolF } from './schools.js?v=6';
const FEES = ['“专家”替你打理', '“智能理财”托管', '“私人财富管家”'];
export const SPEED = 285, YEAR = 1850, DT = 1 / 60;
export const DIV = .04, GROW = .045, INFL = .03, LOANR = .08;
export const rng = s => () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), sm = k => k * k * (3 - 2 * k);
export const radius = w => clamp(19 + 11 * Math.log1p(Math.max(0, w) / 14) ** 1.06, 19, 86);

export class Run {
  constructor(course, seed, job, school) {
    const r = this.r = rng(seed * 7919 + 13), c = this.c = course, F = this.F = schoolF(school); this.school = school || null; this.r2 = rng(seed * 104729 + 5); this.fee = 0; this.exit = 0; this.top = false; this.seed = seed; this.job = job; this.age0 = c.age0 ?? 30; this.years = c.years; this.len = c.years * YEAR;
    Object.assign(this, { x: 0, t: 0, z: 0, vz: 0, hop: false, B: c.B ?? 0, C: job.cash, salary: job.salary, expense: job.expense, hold: 0, slowed: 0, flows: [], growth: 0, guard: 0, glass: 2, loan: 0, skill: 0, off: 0, over: false, free: null, stop: null, ev: [], busy: 0 });
    this.m = { tight: 0, melt: 0, feePaid: 0, fear: 0, fell: -99, cracks: 0, trims: 0, rode: 0, dumped: 0, seq: 0, in: 0, got: 0, ice: 0, storm: 0, mania: 0, pits: 0, pitOk: 0, lost: 0, hits: 0, hops: 0, expAdd: 0, called: 0, chain: 0, best: 0, wish: 0, lived: [], gone: [], off: 0, offer: { tempt: 0, loan: 0, moment: 0, skill: 0 }, took: { loan: 0 }, close: 0, cheapest: null, dearest: null, picks: [], grown: 0, hist: [[0, this.worth()]], bought: 0 };
    this.cur = null; this.build(r, c);
    const S = c.sis !== false; this.sis = { B: c.B ?? 0, C: job.cash, free: null }; this.zhou = { B: (c.B ?? 0) + 2, C: job.cash, loan: 0, busts: 0, exp: job.expense }; this.hasSis = S; this.hasZhou = c.zhou !== false;
  }
  build(r, c) {
    // 行情：平静 → 狂热 → 风暴 → 复苏
    const K = [[0, 1]]; let y = c.firstMania ?? 3.2 + r() * 1.2; while (c.weather && y < c.years) { K.push([y - .5, 1.02], [y + .3, 1.55 + r() * .2], [y + .95, 1.65 + r() * .2], [y + 1.2, .6], [y + 2.2, .5 + r() * .08], [y + 2.8, .85]); y += 5.1 + r() * 1.6; } K.push([99, 1]); this.K = K;
    this.n1 = r() * 9; this.n2 = r() * 9; this.stops = (c.stops || []).map(y => ({ x: y * YEAR, done: false })); this.wave = c.wave ? (c.wave[0] + r() * (c.wave[1] - c.wave[0])) * YEAR : 0;
    // 坡上的东西
    let bag = []; const pull = () => { if (!bag.length) bag = TEMPT.map(q => [r(), q]).sort((a, b) => a[0] - b[0]).map(a => a[1]); return bag.pop(); }; const O = []; let x = (c.first ?? .55) * YEAR, last = '', used = [], um = [], sk = Math.floor(r() * 2); const W = c.mix;
    while (x < this.len - YEAR * .35) {
      const near = this.stops.some(s => Math.abs(s.x - x) < 420); const p = this.macro(x), storm = p < .72, mania = p > 1.35;
      if (!near) { let k, u = r() * (W.tempt * (mania ? 1.5 : 1) + W.pit * (storm ? 2 : 1) + (W.book || 0) + (W.moment || 0) + (W.skill || 0) + (W.fee || 0) + (mania ? W.loan || 0 : 0)); k = (u -= W.tempt * (mania ? 1.5 : 1)) < 0 ? 'tempt' : (u -= W.pit * (storm ? 2 : 1)) < 0 ? 'pit' : (u -= W.book || 0) < 0 ? 'book' : (u -= W.moment || 0) < 0 ? 'moment' : (u -= W.skill || 0) < 0 ? 'skill' : (u -= W.fee || 0) < 0 ? 'fee' : 'loan'; if (k === 'moment') { const a = this.age0 + x / YEAR, L = MOMENTS.filter(q => a >= q[1] && a < q[2] && !um.includes(q[0])); if (L.length) { const q = L.sort((a, b) => a[2] - b[2])[Math.floor(r() * Math.min(3, L.length))]; um.push(q[0]); O.push({ k, x, w: 40, h: 34, n: q[0], v: q[3] }); } else k = 'tempt'; } if (k === 'fee') O.push({ k, x, w: 40, h: 34, n: FEES[Math.floor(r() * FEES.length)] }); if (k === 'skill') O.push({ k, x, w: 40, h: 34, n: SKILLS[sk++ % SKILLS.length], v: .13 }); if (k === last && r() < .45 && W.tempt && W.pit) k = k === 'pit' ? 'tempt' : 'pit';
        if (k === 'tempt') { const q = pull(); O.push({ k, x, w: 42, h: 26, n: q[0], v: q[1] }); if (r() < (W.double || 0)) { const q2 = pull(); x += 250 + r() * 50; O.push({ k, x, w: 42, h: 26, n: q2[0], v: q2[1] }); } }
        else if (k === 'pit') { const big = r() < .30 && x > YEAR * 2; let pool = PITS.filter(q => (q[1] > .4) === big && !used.includes(q[0])); if (!pool.length) { used = []; pool = PITS.filter(q => (q[1] > .4) === big); } const q = pool[Math.floor(r() * pool.length)]; used.push(q[0]); O.push({ k, x, w: 105 + q[1] * 110, n: q[0], v: q[1] * (.85 + r() * .3) }); }
        else if (k === 'book') O.push({ k, x, w: 34, h: 34, up: 62 }); else if (k === 'loan') O.push({ k, x, w: 40, h: 34, up: 62 }); last = k; }
      x += YEAR * (storm ? .22 : mania ? .25 : .27) + r() * YEAR * (c.gap ?? .22);
    }
    for (let i = 1; i < O.length; i++) { const o = O[i], a = O[i - 1]; if (o.k === 'tempt' && o.x - a.x > 430 && o.x > YEAR * (c.rush ?? 2.2) && r() < (c.rushP ?? .34)) o.v2 = 95 + r() * 50; else if (o.k === 'loan' && a.k === 'tempt' && !a.v2 && r() < .45) o.x = a.x + 165; }
    this.O = O.filter(o => !this.stops.some(s => Math.abs(s.x - o.x) < 330)); this.i0 = 0;
  }
  macro(x) { const y = x / YEAR, K = this.K; let i = 0; while (i < K.length - 2 && y > K[i + 1][0]) i++; const a = K[i], b = K[i + 1]; return a[1] + (b[1] - a[1]) * sm(clamp((y - a[0]) / (b[0] - a[0]))); }
  // 每一小段的雪厚不同：雪堆便宜，冰面贵
  price(x) { if (this.F.flat) return .78 + (this.macro(x) - 1) * .32; const m = 1 + (this.macro(x) - 1) * this.F.vol, a = (this.c.local ?? .34) * (.5 + .5 * this.F.vol), q = Math.sin(x / 205 + this.n1) * .62 + Math.sin(x / 118 + this.n2) * .38; return m * (1 + a * clamp(q * 1.35, -1, 1)); }
  passive() { return this.B * DIV + this.flows.reduce((s, f) => s + f.v, 0) - this.loan * this.F.loanR; }
  need() { const f = this.flows.reduce((s, f) => s + f.v, 0) - this.loan * this.F.loanR; return Math.max(0, (this.expense - f) / DIV); } // 雪球要多大才自由
  worth() { return this.B + this.C - this.loan; }
  income() { return (this.off > 0 ? 0 : this.salary) - this.expense + this.passive(); }
  age() { return this.age0 + this.x / YEAR; }
  say(k, o = {}) { this.ev.push({ k, ...o }); }
  // hold: 是否按住；hop: 这一帧要跳
  step(hold, hop, dt = DT) {
    if (this.over || this.stop) return; const c = this.c, dy = SPEED * dt / YEAR; this.t += dt; const x0 = this.x; this.x += SPEED * dt;
    if (Math.floor(x0 / YEAR) !== Math.floor(this.x / YEAR) && this.x < this.len) { this.say('year', { y: Math.floor(this.x / YEAR) }); if (this.r2() < this.F.hit && this.B > 8) { const l = this.B * .11; this.B -= l; this.m.cracks++; this.m.lost += l; this.say('crack', { lost: l }); } }
    // 跳
    if (hop && !this.hop) { this.hop = true; this.vz = 400; this.m.hops++; this.say('hop'); } if (this.hop) { this.z += this.vz * dt; this.vz -= 1120 * dt; if (this.z <= 0) { this.z = 0; this.hop = false; this.say('land'); } }
    // 一年里的钱
    this.expense *= 1 + INFL * dy; this.salary *= 1 + INFL * dy; for (const f of this.flows) f.v *= 1 + f.g * dy; this.C += this.income() * dy; this.m.melt += this.C * INFL * dy; if (this.C < this.expense * .06) this.m.tight += dy; const M1 = this.macro(this.x), T = this.F.trend && M1 > 1.35 ? this.F.trend : 0, gr = this.B * (GROW + this.growth + this.F.grow + T - this.fee) * dy; this.m.feePaid += this.B * this.fee * dy; if (T) this.m.rode += this.B * T * dy; this.B += gr; this.m.grown += gr + Math.max(0, this.passive()) * dy;
    if (this.C < 0) { const d = -this.C; this.C = 0; this.B = Math.max(0, this.B - d * 1.3); }
    // 反身性：泡沫破的那一下；人弃我取：在高处卖
    if (M1 > 1.5) this.top = true; if (this.F.trend) { if (this.top && M1 < 1.44 && M1 < this.macro(x0 - 30)) { this.top = false; this.exit = 1.25; this.say('burst'); } if (this.exit > 0) { if (hop) { this.exit = 0; this.say('escaped'); } else { this.exit -= dt; if (this.exit <= 0) { const l = this.B * .2; this.B -= l; this.m.dumped += l; this.m.lost += l; this.say('dumped', { lost: l }); } } } }
    if (this.F.trim) { if (M1 > 1.52 && !this.cut && this.B > 5) { this.cut = true; const q = this.B * this.F.trim; this.B -= q; this.C += q * M1; this.m.trims += q * M1; this.say('trim', { got: q * M1, gave: q }); } if (M1 < 1.1) this.cut = false; }
    if (this.F.auto) { const room = this.C - this.expense * .22; if (room > 0) { const q = Math.min(room, Math.max(0, this.income() * this.F.auto * dy) * 1.0); this.C -= q; const g = q / this.price(this.x); this.B += g; this.m.in += q; this.m.got += g; } }
    if (this.free && !this.m.seq && this.age() - this.free < 3 && M1 < .7) this.m.seq = 1;
    // AI 浪潮：手艺够，它是帮手；不够，就得歇一阵重新找活
    if (this.off > 0) { this.off -= dy; this.m.off += dy; if (this.off <= 0) { this.off = 0; this.say('back'); } }
    if (this.wave && x0 < this.wave && this.x >= this.wave) { const a = this.job.ai ?? .5, gap = Math.max(0, a * (1.7 - .45 * this.skill)); if (gap > .12) { this.off = gap; this.say('wave', { off: gap, skill: this.skill }); } else { this.salary *= 1.12; this.say('wave', { off: 0, skill: this.skill }); } this.sis.off = a * .8; this.zhou.off = a * 1.7; }
    // 投
    const p = this.price(this.x); this.p = p; this.holding = hold && !this.hop && this.C > .02; if (this.holding && this.F.iceLock && p > 1.02) { this.holding = false; this.locked = true; } else this.locked = false; if (this.holding && this.F.reserve) { const q = this.nextPit(1000); if (q && this.C < this.cost(q) * 1.03) { this.holding = false; this.saved = true; } } if (this.t - this.m.fell < 5 && p < .82 && this.C > this.expense * .12 && !this.holding && !this.hop) this.m.fear += dt;
    if (this.holding) { const sp = Math.min(this.C, (3.2 + this.C * 2.1) * dt * this.F.rate), g = sp / p * (p < .74 ? this.F.cheap : p > .8 && p < 1.05 ? this.F.mid : 1) * (M1 < .72 ? this.F.storm : 1); this.C -= sp; this.B += g; const m = this.m; m.in += sp; m.got += g; const M = this.macro(this.x); if (M < .72) m.storm += sp; if (M > 1.35) m.mania += sp; if (p > 1.02) m.ice += sp; this.cur ??= { s: 0, g: 0 }; this.cur.s += sp; this.cur.g += g; this.hold += dt; } else { if (this.cur && this.cur.s > .25) { const q = { ...this.cur, r: this.cur.s / this.cur.g, age: this.age() }; this.m.bought++; if (q.s > 1) { if (!this.m.cheapest || q.r < this.m.cheapest.r) this.m.cheapest = q; if (!this.m.dearest || q.r > this.m.dearest.r) this.m.dearest = q; } if (q.s > Math.max(.6, this.worth() * .008)) { if (q.r > 1.05) this.chain(0); else if (q.r < .86 && this.x - (this.cx ?? -999) > 380) { this.cx = this.x; this.chain(1); } } this.say('bought', q); this.cur = null; } this.hold = 0; }
    // 撞上什么
    const rad = radius(this.B) * .5; for (let i = this.i0; i < this.O.length; i++) { const o = this.O[i]; if (o.x - o.w / 2 > this.x + 900) break; if (o.done) { if (o.x < this.x - 900 && i === this.i0) this.i0++; continue; }
      if (o.v2 && o.x - this.x < 880) o.x -= o.v2 * dt; if (o.k === 'tempt' && !o.cnt && o.x - this.x < 60) { o.cnt = 1; this.m.offer.tempt++; } if (o.k === 'tempt') { if (Math.abs(o.x - this.x) < o.w / 2 + rad * .35 && this.z < o.h) { o.done = o.hit = true; const a = this.job.expense * (1 + INFL) ** (this.x / YEAR) * o.v * .85 * this.F.tempt; this.expense += a; this.m.hits++; this.chain(0); this.m.expAdd += a; this.say('tempt', { n: o.n, a, rush: o.v2 }); } else if (o.x + o.w / 2 + rad * .35 < this.x) { o.done = true; if (this.z > 4) { this.chain(1); this.say('dodge', { n: o.n, close: this.z < o.h + 13, rush: o.v2 }); } } }
      else if (o.k === 'book' || o.k === 'loan' || o.k === 'wish' || o.k === 'moment' || o.k === 'skill' || o.k === 'fee') { if (Math.abs(o.x - this.x) < 34 + rad * .5 && this.hop && this.z > 20) { o.done = o.hit = true; if (o.k === 'book') { this.glass += 1; this.say('book'); } else if (o.k === 'wish') { this.m.wish++; this.say('wish', { n: o.n, i: this.m.wish }); } else if (o.k === 'fee') { this.fee += .02; this.say('fee', { n: o.n }); } else if (o.k === 'moment' || o.k === 'skill') { this.m.offer[o.k]++; const q = this.ask(o); if (this.C < q) { o.hit = false; this.say('short', { n: o.n, need: q - this.C }); if (o.k === 'moment') this.m.gone.push(o.n); } else { this.C -= q; if (o.k === 'moment') { this.m.lived.push([o.n, this.age()]); this.expense *= 1 - this.F.dayCut; this.say('moment', { n: o.n, cost: q, i: this.m.lived.length }); } else { this.skill++; this.salary *= 1.04; this.say('skill', { n: o.n, cost: q, i: this.skill }); } } } else { this.m.offer.loan++; this.m.took.loan++; const L = Math.max(3, this.B * this.F.loanSize); this.loan += L; this.B += L / this.macro(this.x); this.say('loan', { L }); } } else if (o.x < this.x - 60) { o.done = true; this.say('pass', { w: o.k }); if (o.k in this.m.offer) this.m.offer[o.k]++; if (o.k === 'moment') { this.m.gone.push(o.n); this.say('gone', { n: o.n }); } } }
      else if (this.x >= o.x - o.w / 2) { o.done = true; const cost = o.cost ?? this.cost(o); this.m.pits++; const full = Math.max(1.2, this.job.expense * (1 + INFL) ** (this.x / YEAR) * o.v), mm = this.macro(this.x); for (const a of [this.sis, this.zhou]) { a.C -= full; if (a.C < 0) { a.B = Math.max(0, a.B + a.C * 1.2 / Math.min(1, mm * 1.2)); a.C = 0; } } if (this.C >= cost) { this.C -= cost; o.ok = true; this.m.pitOk++; this.chain(1); const close = this.C < cost * .25; if (close) this.m.close++; this.say('bridge', { n: o.n, cost, close }); } else { const short = cost - this.C, lost = Math.min(this.B, short * 2 / Math.min(1, this.macro(this.x) * 1.25)); this.C = 0; this.B -= lost; this.m.lost += lost; o.fell = true; this.m.fell = this.t; this.chain(0); this.say('fall', { n: o.n, cost, short, lost }); } } }
    // 生意出事
    for (const f of this.flows) if (f.die && this.x > f.die) { f.v = 0; f.die = 0; f.dead = true; this.say('dead', { n: f.n, t: f.end, id: f.id }); } for (const l of this.lots || []) if (!l.done && this.x > l.at) { l.done = true; if (l.win) { this.C += l.cost * l.x; this.say('win', { t: l.card.win, a: l.cost * l.x }); } else this.say('dead', { n: l.card.n, t: l.card.lose, id: l.card.id }); }
    // 借钱的人，在风暴里会被追债
    const M = this.macro(this.x); if (this.loan > 0 && this.B * M < this.loan * this.F.call) { const sell = Math.min(this.B, this.loan / M); this.B -= sell; this.m.called += sell; this.loan = 0; this.say('call', { sell }); }
    this.rivals(dy, M); if (!this.free && this.x > YEAR * .6 && this.passive() >= this.expense) { this.free = this.age(); this.wishes(); this.say('free', { age: this.free }); }
    if (Math.floor(x0 / YEAR * 4) !== Math.floor(this.x / YEAR * 4)) this.m.hist.push([this.x / YEAR, this.worth(), this.sis.B + this.sis.C, this.zhou.B + this.zhou.C - this.zhou.loan, M]);
    for (const s of this.stops) if (!s.done && this.x >= s.x) { s.done = true; if (!this.F.noFork && this.m.picks.filter(p => p.id).length < this.F.maxPick) this.open(); } if (this.x >= this.len) { this.over = true; this.m.hist.push([this.years, this.worth(), this.sis.B + this.sis.C, this.zhou.B + this.zhou.C - this.zhou.loan, M]); this.say('end'); }
  }
  // 连对：买得便宜、躲开诱惑、搭桥过坑，都算一次；买贵、撞上、摔了就断
  chain(ok) { const m = this.m; if (!ok) { if (m.chain >= 5) this.say('broke', { n: m.chain }); m.chain = 0; return; } m.chain++; m.best = Math.max(m.best, m.chain); this.say('chain', { n: m.chain }); }
  // 自由以后：绳子和一半的诱惑，换成一直想做的事
  wishes() { if (!this.c.ring || this.years < 12) return; const L = WISH.map(n => [this.r(), n]).sort((a, b) => a[0] - b[0]).map(a => a[1]); let i = 0, j = 0; for (const o of this.O) { if (o.done || o.x < this.x + 620) continue; if (o.k === 'loan' || o.k === 'book' || o.k === 'fee' || (o.k === 'tempt' && j++ % 3 < 2)) Object.assign(o, { k: 'wish', n: L[i++ % L.length], v2: 0, w: 40, h: 34 }); } }
  ask(o) { return this.free && o.k === 'moment' ? 0 : this.expense * o.v * (o.k === 'moment' ? this.F.day : 1); }
  cost(o) { return o.cost = Math.max(1.2, this.expense * o.v) * (this.guard ? .4 : 1) * this.F.pit; }
  nextPit(d) { for (let i = this.i0; i < this.O.length; i++) { const o = this.O[i]; if (o.x - this.x > d) return null; if (o.k === 'pit' && !o.done) return o; } return null; }
  rivals(dy, M) {
    const j = this.job, f = (1 + INFL) ** (this.x / YEAR), a = this.sis, z = this.zhou; if (a.off > 0) a.off -= dy; if (z.off > 0) z.off -= dy; a.C += (j.salary * f * (a.off > 0 ? 0 : 1) - j.expense * f + a.B * DIV) * dy; const k = Math.max(0, a.C - j.expense * f * .3) * Math.min(1, dy * 9); if (a.C < 0) { a.B = Math.max(0, a.B + a.C / M); a.C = 0; } else a.C -= k; a.B = a.B * (1 + GROW * dy) + k / M; if (!a.free && a.B * DIV >= j.expense * f) a.free = this.age();
    if (!this.hasZhou) return; z.exp *= 1 + (INFL + .012) * dy; z.C += (j.salary * f * (z.off > 0 ? 0 : 1) - z.exp + z.B * DIV - z.loan * LOANR) * dy; const q = Math.max(0, z.C) * Math.min(1, dy * 12); if (z.C < 0) { z.B = Math.max(0, z.B + z.C / M); z.C = 0; } else z.C -= q; z.B = z.B * (1 + GROW * dy) + q / M; if (M > 1.3 && !z.loan && z.B > 4) { z.loan = z.B * 1.1; z.B += z.loan / M; this.say('zhou', { t: 'loan' }); } if (z.loan && z.B * M < z.loan * 1.3) { const s = Math.min(z.B, z.loan / M); z.B -= s; z.loan = 0; z.busts++; this.say('zhou', { t: 'bust' }); }
  }
  // 岔路口
  open() { const r = this.r, got = this.m.picks.map(p => p.id), pool = CARDS.filter(c => !got.includes(c.id) && !(this.shown || []).includes(c.id)); const take = f => { const a = pool.filter(f); const c = a[Math.floor(r() * a.length)]; if (c) pool.splice(pool.indexOf(c), 1); return c; }; const n = this.stops.filter(s => s.done).length; let cs = [take(c => c.kind === 'cash' && c.real >= 9 && (c.g ?? 0) > 0), take(c => c.kind === 'trap' || (c.kind === 'cash' && c.g < 0)), take(c => n % 2 ? c.kind === 'grow' : c.kind === 'guard' || c.kind === 'lot' || c.kind === 'grow')].filter(Boolean); cs = cs.map(c => [r(), c]).sort((a, b) => a[0] - b[0]).map(a => a[1]); this.shown = [...(this.shown || []), ...cs.map(c => c.id)]; const W = Math.max(4, this.worth()); this.stop = { glass: this.glass, cards: cs.map(c => ({ c, seen: !!(this.F.flag && (c.kind === 'trap' || c.kind === 'lot' || (c.kind === 'cash' && c.g < 0))), cost: W * ({ grow: .16, guard: .06, lot: .15 }[c.kind] ?? .26) })) }; this.say('stop'); }
  peek(i) { const s = this.stop; if (!s || s.glass < 1 || s.cards[i].seen) return false; s.glass--; s.cards[i].seen = true; return true; }
  choose(i) {
    const s = this.stop; if (!s) return; this.stop = null; if (i == null) { this.m.picks.push({ id: null, seen: 0, from: s.cards.map(q => q.c.id) }); return null; } const { c, cost, seen } = s.cards[i]; const fromC = Math.min(this.C, cost); this.C -= fromC; this.B = Math.max(0, this.B - (cost - fromC)); const at = this.x;
    if (c.kind === 'cash' || c.kind === 'trap') this.flows.push({ id: c.id, n: c.n, v: cost * c.real / 100 * (c.kind === 'cash' ? this.F.cash : 1), g: (c.g || 0) / 100, die: c.die ? at + (c.die[0] + this.r() * (c.die[1] - c.die[0])) * YEAR : 0, end: c.end }); if (c.kind === 'grow') this.growth += c.grow / 100 * this.F.growCard; if (c.id === 'insure') this.guard = 1; if (c.id === 'read') this.glass += 2; if (c.kind === 'lot') (this.lots ??= []).push({ card: c, cost, x: c.x, win: this.r() < c.p * this.F.lot, at: at + (.7 + this.r()) * YEAR });
    this.m.picks.push({ id: c.id, kind: c.kind, seen, cost, age: this.age() }); return { c, cost };
  }
}
