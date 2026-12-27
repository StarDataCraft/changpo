// 规则引擎：不碰界面，能在 Node 里直接模拟。
import { DEALS, LIFE, JOBS, DREAMS, SECTORS } from './data.js';

export const YEARS = 20, AGE0 = 30, PUNCHES = 10;
const DIV = 0.04, FGROW = 0.04, INFL = 0.03, MARGIN_RATE = 0.08, CARD_RATE = 0.15, CAR_RATE = 0.07;
export const PE = r => Math.round(r * 15);

export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// 二十年的行情：两轮“狂热—崩溃”，中间是平静
function makeMarket(rnd) {
  const r = [], a = 4 + Math.floor(rnd() * 3), b = a + 7 + Math.floor(rnd() * 3);
  let x = 0.95 + rnd() * 0.15;
  for (let y = 1; y <= YEARS; y++) {
    if (y === a - 1 || y === b - 1) x = 1.25 + rnd() * 0.1;
    else if (y === a || y === b) x = 1.55 + rnd() * 0.25;
    else if (y === a + 1 || y === b + 1) x = 0.55 + rnd() * 0.1;
    else if (y === a + 2 || y === b + 2) x = 0.78 + rnd() * 0.12;
    else x = 0.92 + rnd() * 0.24;
    r[y] = x;
  }
  return r;
}
export const mood = r => r > 1.45 ? 'mania' : r > 1.2 ? 'warm' : r < 0.7 ? 'panic' : r < 0.9 ? 'cool' : 'calm';

export class Game {
  constructor(jobId, dreamId, seed = (Math.random() * 2 ** 31) | 0) {
    this.seed = seed; this.rndState = seed; this._r = rng(seed); this.draws = 0;
    const j = JOBS.find(x => x.id === jobId);
    const s = this.s = {
      job: jobId, dream: dreamId, year: 0, cash: j.cash, salary: j.salary, expense: j.expense, base: { ...j },
      circle: [...j.circle], holds: [], fund: 0, F: 1, r: 1, debt: 0, marginLoan: 0, home: null, punches: 0,
      flags: {}, later: [], energy: 3, freeYear: null, quit: null, dreamYear: null, log: [], hard: [], models: [], biases: {},
      seenDeals: [], seenLife: [], hist: [], bankrupt: 0, lessons: { asked: 0 }, over: false,
      sis: { cash: j.cash, fund: 0, salary: j.salary, expense: j.expense, free: null }, zhou: { w: j.cash + 6, salary: j.salary, bust: 0 }, hid: 1,
    };
    s.market = makeMarket(() => this.rnd());
    s.closeHold = undefined;
    this.attach();
  }
  attach() {
    const s = this.s;
    Object.defineProperty(s, 'closeHold', { value: (h, got) => this._close(h, got), enumerable: false, configurable: true, writable: true });
  }
  rnd() { this.draws++; return this._r(); }
  save() { return JSON.stringify({ seed: this.seed, draws: this.draws, s: this.s, card: this.card || null, queue: this.queue || [] }); }
  static load(txt) {
    const o = JSON.parse(txt), g = Object.create(Game.prototype);
    g.seed = o.seed; g._r = rng(o.seed); g.draws = 0; while (g.draws < o.draws) g.rnd();
    g.s = o.s; g.card = o.card; g.queue = o.queue; g.attach(); return g;
  }

  // —— 账 ——
  fundPrice() { return this.s.F * this.s.r; }
  fundValue() { return this.s.fund * this.fundPrice(); }
  quote(h) {
    const r = this.s.r, d = DEALS.find(x => x.id === h.id);
    if (h.k === 'stock') { const n = this.s.year - h.bought; return h.value * r * (1 + (h.m - 1) * 0.5 ** n); }
    if (h.k === 'paper') return h.value;
    return h.value * (0.62 + 0.38 * Math.min(r, 1.4)) * 0.97 * (d.cls === 'toxic' ? 0.6 : 1);
  }
  interestParts() { const s = this.s; let a = s.debt * CAR_RATE + (s.card || 0) * CARD_RATE + s.marginLoan * MARGIN_RATE; const l = s.holds.reduce((t, h) => t + h.loan * h.rate, 0); return { own: a, asset: l }; }
  passive() { const s = this.s; return s.holds.reduce((t, h) => t + h.flow - h.loan * h.rate, 0) + s.fund * s.F * DIV - s.marginLoan * MARGIN_RATE; }
  outgo() { const s = this.s; return s.expense + s.debt * CAR_RATE + (s.card || 0) * CARD_RATE; }
  // 净资产：按真实价值算，不按市场先生当天的报价
  worth() { const s = this.s; return s.cash + s.fund * s.F + s.holds.reduce((t, h) => t + h.value - h.loan, 0) - s.debt - (s.card || 0) - s.marginLoan + (s.home ? s.home.v - s.home.loan : 0); }
  // 能救急的钱：现金，加上基金打个对折
  cushion() { return this.s.cash + Math.max(0, this.fundValue() - this.s.marginLoan) * 0.5; }
  checkFree() { const s = this.s; if (!s.freeYear && s.year > 1 && this.passive() >= this.outgo()) { s.freeYear = s.year; return true; } return false; }
  liquid() { return this.s.cash + this.fundValue() - this.s.marginLoan; }
  energyInfo() {
    const s = this.s; let e = 3; const why = [];
    if (s.quit) { e += 2; why.push(['+2', '不上班了']); }
    if (s.flags.busy && !s.quit) { e--; why.push(['−1', '电话二十四小时开机']); }
    const w = s.holds.filter(h => h.energy).length; if (w) { e -= w; why.push(['−' + w, '有生意要你亲自盯']); }
    if (this.cushion() < s.expense * 0.4) { e--; why.push(['−1', '手头太紧，睡不踏实']); }
    const i = this.interestParts(); if (i.own + i.asset > (s.salary + Math.max(0, s.holds.reduce((t, h) => t + h.flow, 0))) * 0.25) { e--; why.push(['−1', '欠得太多，总在算账']); }
    return { e: Math.max(1, e), why };
  }

  // —— 一年的开始 ——
  nextYear() {
    const s = this.s, news = [], prevR = s.r;
    s.year++;
    if (s.year > YEARS) { s.year = YEARS; s.over = true; return { over: true }; }
    s.r = s.market[s.year];
    const first = s.year === 1; let bill = null;
    if (!first) {
      s.F *= 1 + FGROW;
      if (!s.quit) s.salary *= 1 + INFL; s.expense *= 1 + INFL;
      if (s.home) s.home.v *= 1.02;
      for (const h of [...s.holds]) {
        h.value *= 1 + h.g; h.flow *= 1 + h.g; h.age++;
        for (const f of h.fates.filter(f => f.at === s.year)) {
          if (f.vm !== undefined) h.value *= f.vm; if (f.fm !== undefined) h.flow *= f.fm;
          if (f.cash) { s.cash += f.cash * h.scale; h.got += f.cash * h.scale; }
          news.push({ t: f.txt, tone: (f.vm || 0) > 1 ? 'up' : 'down' });
        }
      }
      for (const l of s.later.filter(l => l.y === s.year)) { s.cash += l.cash; if (l.salaryMul) s.salary *= l.salaryMul; news.push({ t: l.txt, tone: l.cash > 0 ? 'up' : 'down' }); }
      if (s.flags.unfit && s.year >= 11 && !s.flags.sick) { s.flags.sick = 1; const c = s.flags.ins ? 4 : 15; s.cash -= c; news.push({ t: `那三个箭头变成了一次手术，花掉 ${c} 万，也花掉了大半年。`, tone: 'down' }); }
      let flows = 0, li = 0;
      for (const h of s.holds) { flows += h.flow; li += h.loan * h.rate; h.got += h.flow - h.loan * h.rate; }
      const div = s.fund * s.F * DIV, own = s.debt * CAR_RATE + (s.card || 0) * CARD_RATE + s.marginLoan * MARGIN_RATE, bank = Math.max(0, s.cash) * 0.01;
      bill = { salary: s.quit ? 0 : s.salary, flows, div, bank, li, own, expense: s.expense };
      s.cash += bill.salary + flows + div + bank - li - own - s.expense;
      if (s.debt > 0) { const pay = Math.min(s.debt, 3.6); s.debt -= pay; s.cash -= pay; bill.car = pay; }
      if ((s.card || 0) > 0 && s.cash > s.expense * 0.3) { const pay = Math.min(s.card, s.cash - s.expense * 0.3); s.card -= pay; s.cash -= pay; bill.card = pay; }
      if (s.marginLoan > 0 && s.fund * this.fundPrice() < s.marginLoan * 1.35) {
        const v = s.fund * this.fundPrice(), left = v - s.marginLoan; s.fund = 0; s.marginLoan = 0; s.cash += left; s.flags.called = 1;
        news.push({ t: `券商强行平仓：基金全部卖出还了借款，${left > 0.05 ? `只剩 ${left.toFixed(1)} 万` : '一分没剩'}。`, tone: 'down' });
      }
      this.rescue(news);
    }
    // 林姐：和你同样的起点，留够半年开销，其余全买指数，再也不动
    const z = s.sis; if (!first) { z.salary *= 1 + INFL; z.expense *= 1 + INFL; z.cash += z.salary - z.expense + z.fund * s.F * DIV; }
    const put = Math.max(0, z.cash - z.expense * 0.5); z.cash -= put; z.fund += put / this.fundPrice(); if (!z.free && z.fund * s.F * DIV >= z.expense) z.free = s.year;
    // 老周：哪里热去哪里，还借一倍
    const q = s.zhou; if (!first) {
      const ret = s.r * 1.04 / prevR - 1; q.salary *= 1 + INFL; const before = q.w; q.w = q.w * Math.max(0, 1 + 2.1 * ret + 0.02) + q.salary * 0.12;
      if (before * Math.max(0, 1 + 2.1 * ret) < before * 0.12) { q.w = q.salary * 0.1; q.bust++; }
    }
    const m = mood(s.r); s.mood = m; s.prevR = prevR;
    if (s.punches >= PUNCHES) s.flags.nopunch = 1;
    const e = this.energyInfo(); s.energy = e.e; s.energyMax = e.e; s.energyWhy = e.why;
    s.hist.push({ y: s.year, w: this.worth(), p: this.passive(), o: this.outgo(), sis: z.cash + z.fund * s.F, zhou: q.w, r: s.r });
    const freed = this.checkFree();
    this.queue = this.drawCards(); this.card = null;
    return { bill, news, mood: m, energy: e, freed, prevR };
  }

  rescue(news) {
    const s = this.s; if (s.cash >= 0) return;
    if (s.fund > 0) { const need = Math.min(this.fundValue(), -s.cash); s.fund -= need / this.fundPrice(); s.cash += need; news.push({ t: `现金不够付账，被迫卖掉 ${need.toFixed(1)} 万基金。`, tone: 'down' }); }
    while (s.cash < -0.01) {
      const h = s.holds.filter(h => this.quote(h) * 0.85 - h.loan > 0.5).sort((a, b) => (a.k === 'stock' ? 0 : 1) - (b.k === 'stock' ? 0 : 1) || a.value - b.value)[0]; if (!h) break;
      const got = this.quote(h) * (h.k === 'stock' ? 1 : 0.85) - h.loan; s.cash += got; this._close(h, got, true); news.push({ t: `现金不够付账，「${h.n}」只能低价卖掉。`, tone: 'down' });
    }
    if (s.cash < 0) { s.card = (s.card || 0) - s.cash; news.push({ t: `差的 ${(-s.cash).toFixed(1)} 万刷了信用卡，年息 15%。`, tone: 'down' }); s.cash = 0; }
    if (s.card > Math.max(12, s.salary * 1.6)) { s.bankrupt++; s.card = 0; s.debt = 0; s.marginLoan = 0; for (const h of [...s.holds]) this._close(h, 0, true); s.fund = 0; s.home = null; s.cash = 1; news.push({ t: '还不上了。你和银行坐下来谈，资产清空，从头再来。', tone: 'down' }); }
  }

  // —— 抽卡 ——
  drawCards() {
    const s = this.s, q = [], m = mood(s.r), y = s.year;
    const eff = (c, k) => typeof c[k] === 'function' ? c[k](s) : c[k];
    const lifeOk = LIFE.filter(c => !(c.once && s.seenLife.includes(c.id)) && (!c.when || c.when === m) && (!c.y || (y >= c.y[0] && y <= c.y[1])) && !c.idle && (!c.cond || c.cond(s)));
    const must = lifeOk.filter(c => c.when || c.id === 'sunk'); const due = lifeOk.filter(c => c.y && c.y[1] - y <= 1);
    let life = null;
    if (must.length) life = must[0]; else if (due.length && this.rnd() < 0.7) life = due[Math.floor(this.rnd() * due.length)]; else if (lifeOk.length && this.rnd() < 0.62) life = lifeOk[Math.floor(this.rnd() * lifeOk.length)];
    let deal = null;
    if (!s.flags.nopunch) deal = this.drawDeal(m);
    const quiet = m === 'calm' && y > 3 && !must.length && !(s.flags.lastIdle > y - 6) && this.rnd() < 0.3;
    if (quiet) { s.flags.lastIdle = y; life = LIFE.find(c => c.idle); deal = null; }
    if (s.flags.nopunch && !life && this.rnd() < 0.5 && !(s.flags.lastIdle > y - 4)) { life = LIFE.find(c => c.idle); s.flags.lastIdle = y; }
    if (life) { s.seenLife.push(life.id); q.push({ type: 'life', id: life.id }); }
    if (deal) q.push(deal);
    return q;
  }
  drawDeal(m) {
    const s = this.s, liq = Math.max(3, this.liquid());
    let pool = DEALS.filter(d => !s.seenDeals.includes(d.id) && (!d.panicOnly || m === 'panic') && !(d.hot === 2 && m !== 'mania' && m !== 'warm'));
    pool = pool.filter(d => { if (d.k === 'stock' || d.k === 'paper') return s.cash > 3; const down = d.p * (1 - (d.ltv || 0)); return down < liq * 1.25; });
    if (!pool.length) return null;
    const w = d => { let x = 1; if (d.hot) x *= (m === 'mania' ? 6 : m === 'warm' ? 3 : 0.9); if (d.cheap) x *= (m === 'panic' ? 4 * d.cheap : m === 'cool' ? 3 : 0.6); if (d.k === 'biz' || d.k === 'prop') { const down = d.p * (1 - (d.ltv || 0)); x *= Math.min(1.6, 0.25 + 1.8 * down / liq); } if (s.year <= 5 && d.p && d.p <= 15 && d.cls !== 'toxic') x *= 2.2; if (s.circle.includes(d.s)) x *= 1.35; return x; };
    let t = this.rnd() * pool.reduce((a, d) => a + w(d), 0), d = pool[pool.length - 1]; for (const c of pool) { t -= w(c); if (t <= 0) { d = c; break; } }
    s.seenDeals.push(d.id);
    let mult = 1; const u = this.rnd();
    if (d.k === 'stock') { const i = [0.75, 0.95, 1.1, 1.4]; mult = i[u < 0.28 ? 0 : u < 0.6 ? 1 : u < 0.8 ? 2 : 3] * (0.35 + 0.65 * s.r); if (d.id === 'evhot' || d.id === 'airline') mult = Math.max(1, mult); }
    else if (d.k !== 'paper' && d.cls !== 'toxic') mult = (u < 0.35 ? 0.85 : u < 0.75 ? 1 : 1.25) * (0.7 + 0.3 * Math.min(s.r, 1.4));
    if (d.id === 'zhouflat') mult = 1;
    let scale = 1; if ((d.k === 'biz' || d.k === 'prop')) { const down = d.p * (1 - (d.ltv || 0)); scale = !d.unit ? 1 : Math.max(1, Math.min(4, Math.floor(liq * 0.45 / down))); }
    return { type: 'deal', id: d.id, m: +mult.toFixed(3), scale, asked: {}, nudge: this.rnd() };
  }

  // —— 交易 ——
  // 返回这张卡的全部数字。股票按“每 100 元市价”折算
  terms(c) {
    const d = DEALS.find(x => x.id === c.id), inC = this.s.circle.includes(d.s), infl = 1;
    if (d.k === 'stock' || d.k === 'paper') { const m = d.k === 'paper' ? 1 : c.m; return { d, inC, flex: true, claim: d.c / 100 / m, real: d.t / 100 / m, ratio: d.v / 100 / m }; }
    const k = c.scale * infl; const price = d.p * k * c.m;
    return { d, inC, flex: false, price, claim: d.c * k / price, real: d.t * k / price, cflow: d.c * k, flow: d.t * k, value: d.v * k, ratio: d.v * k / price, down: price * (1 - (d.ltv || 0)), loan: price * (d.ltv || 0) };
  }
  grade(c) { const { d, ratio } = this.terms(c); if (d.cls === 'toxic') return 'toxic'; if (d.cls === 'hard') return 'hard'; if (d.energy) return ratio > 1.0 ? 'ok' : 'poor'; if (d.cls === 'ok') return ratio < 0.8 ? 'poor' : 'ok'; return ratio >= 1.12 ? 'good' : ratio >= 0.9 ? 'ok' : 'poor'; }
  range(c) { const { d, inC, ratio, price } = this.terms(c); if (d.cls === 'hard') return null; const w = inC ? 0.07 : 0.24, sh = (c.nudge - 0.5) * (inC ? 0.04 : 0.2); return [ratio * (1 - w + sh), ratio * (1 + w + sh)]; }
  ask(c, k) { const s = this.s; if (c.asked[k] || s.energy < 1) return false; s.energy--; c.asked[k] = 1; s.lessons.asked++; return true; }
  study(sec) { const s = this.s, cost = this.studyCost(sec); if (s.energy < cost || s.circle.includes(sec)) return false; s.energy -= cost; s.circle.push(sec); this.learn('circle'); return true; }
  studyCost(sec) { return Math.max(1, 3 - this.s.hard.filter(h => h.s === sec).length); }
  sidejob() { const s = this.s; if (s.energy < 1) return 0; s.energy--; const a = s.base.salary * 0.045 * 1.03 ** s.year; s.cash += a; return a; }
  learnRandom() { const s = this.s, left = SECTORS.filter(x => !s.circle.includes(x)); if (!left.length) return null; const x = left[Math.floor(this.rnd() * left.length)]; s.circle.push(x); return x; }
  learn(id) { const s = this.s; if (!s.models.includes(id)) { s.models.push(id); return true; } return false; }

  buy(c, { frac = 0.5, loan = false } = {}) {
    const s = this.s, t = this.terms(c), d = t.d, g = this.grade(c), asked = Object.keys(c.asked).length;
    let pay, h = { hid: s.hid++, id: d.id, n: d.n + (c.scale > 1 ? `（${c.scale} ${d.unit}）` : ''), k: d.k, s: d.s, bought: s.year, age: 0, g: d.g / 100, loan: 0, rate: d.rate || 0, got: 0, energy: d.energy || 0, m: c.m, scale: c.scale || 1 };
    if (t.flex) { pay = s.cash * frac; h.scale = pay / 100; h.value = d.k === 'paper' ? pay : pay * t.ratio; h.flow = pay * t.real; if (d.k === 'stock') h.m = Math.max(0.3, 1 / (t.ratio * s.r)); }
    else { pay = loan ? t.down : t.price; h.loan = loan ? t.loan : 0; h.value = d.cls === 'toxic' ? t.price : t.value; h.flow = t.flow; }
    if (pay > s.cash + 0.001) return null;
    s.cash -= pay; h.cost = pay; h.fates = [];
    for (const f of d.fates) { const at = s.year + f.y[0] + Math.floor(this.rnd() * (f.y[1] - f.y[0] + 1)); if (f.one) { let u = this.rnd(); for (const o of f.one) { u -= o.p; if (u <= 0) { h.fates.push({ ...o, at }); break; } } } else if (this.rnd() < f.p) h.fates.push({ ...f, at }); }
    s.holds.push(h); s.punches++;
    const thin = this.cushion() < s.expense * 0.3, heavy = t.flex && frac > 0.7;
    let v = 'right', why = '看清楚了，价钱也合适。';
    if (g === 'toxic') { v = 'wrong'; why = '这门生意从根上就有问题，线索里都写着。'; }
    else if (g === 'hard') { v = t.inC && !heavy ? 'even' : 'wrong'; why = t.inC ? '你懂这一行，但这件事没人能预测。小注可以。' : '结果没人算得出来，你也不懂这一行。'; }
    else if (g === 'poor') { v = 'wrong'; why = d.t / (d.p || 100) < 0.03 ? '价钱高过了它实际值的钱。' : '付出的价钱，换不回同样多的价值。'; }
    else if (!asked && !t.inC) { v = 'blind'; why = '东西不错，可你一个问题也没问。这次是运气。'; }
    else if (thin) { v = 'thin'; why = '东西对，但没给自己留余地。再来一个坏消息就得贱卖。'; }
    else if (g === 'ok') { v = 'even'; why = '中规中矩。不会后悔，也用掉了一个孔。'; }
    h.v = v; h.why = why; h.grade = g; if (v === 'wrong' && d.bias) this.bias(d.bias);
    s.log.push({ y: s.year, kind: 'buy', id: d.id, n: h.n, hid: h.hid, v, why, cost: pay, asked });
    this.learn('punch'); d.models.forEach(m => this.learn(m)); if (thin) this.learn('oxygen');
    return { h, v, why, g, pay };
  }
  pass(c, hard) {
    const s = this.s, t = this.terms(c), g = this.grade(c), d = t.d; let v = 'even', why = '放过它没有什么可惜。';
    const can = t.flex ? s.cash > s.expense * 0.4 : (s.cash - t.down) > s.expense * 0.25;
    if (g === 'toxic' || g === 'poor') { v = 'dodge'; why = g === 'toxic' ? '你躲开了一个坑。它不会出现在账本上，却是这一年最好的一笔。' : '价钱不对，不买就是对的。'; }
    else if (g === 'hard') { v = hard ? 'dodge' : 'even'; why = hard ? '承认看不懂，这一条很多专业人士都做不到。' : '没人算得出来的事，放过很正常。'; }
    else if (g === 'good') { if (hard && !t.inC) { why = '其实是好东西，可你确实还看不懂。记进清单，回头去学。'; } else if (can) { v = 'miss'; why = '这是好东西，价钱也合适，你也买得起。这叫“没做的错”。'; this.learn('omission'); } else why = '是好东西，但眼下买它会掏空你。'; }
    if (hard) { s.hard.push({ id: d.id, s: d.s, n: d.n, y: s.year, g }); this.learn('toohard'); }
    s.log.push({ y: s.year, kind: 'pass', id: d.id, n: d.n, v, why, hard: !!hard }); d.models.forEach(m => this.learn(m));
    return { v, why, g, hard };
  }
  bias(b) { this.s.biases[b] = (this.s.biases[b] || 0) + 1; this.learn(b === 'idle' ? 'twaddle' : b); }
  lifeCard(c) { return LIFE.find(x => x.id === c.id); }
  lifeOpts(c) { const s = this.s, L = this.lifeCard(c); return L.opts.map((o, i) => ({ ...o, i, hidden: o.cond && !o.cond(s), off: (o.need && s.cash < o.need) || (o.needHalfYear && s.cash < s.salary * 0.75) })).filter(o => !o.hidden); }
  choose(c, i) {
    const s = this.s, L = this.lifeCard(c), o = L.opts[i], n0 = s.cash; const txt = o.eff(s, this) || ''; if (o.bias) this.bias(o.bias); L.models.forEach(m => this.learn(m));
    s.log.push({ y: s.year, kind: 'life', id: L.id, n: L.n, v: o.j === 'good' ? 'right' : o.j === 'bad' ? 'wrong' : 'even', pick: o.t }); const news = []; this.rescue(news);
    return { txt, j: o.j, delta: s.cash - n0, news };
  }
  _close(h, got, forced) { const s = this.s, i = s.holds.indexOf(h); if (i < 0) return; s.holds.splice(i, 1); const L = s.log.find(l => l.hid === h.hid); if (L) { L.end = { y: s.year, got: h.got + got, forced: !!forced }; } }
  sell(hid) { const s = this.s, h = s.holds.find(x => x.hid === hid); if (!h) return 0; const a = this.quote(h) - h.loan; s.cash += a; this._close(h, a); return a; }
  buyFund(a) { const s = this.s; a = Math.min(a, s.cash); if (a <= 0) return 0; s.cash -= a; s.fund += a / this.fundPrice(); this.learn('index'); this.learn('mrmarket'); return a; }
  sellFund(a) { const s = this.s; a = Math.min(a, this.fundValue()); if (a <= 0) return 0; s.fund -= a / this.fundPrice(); if (s.fund < 1e-9) s.fund = 0; const pay = Math.min(a, s.marginLoan); s.marginLoan -= pay; s.cash += a - pay; this.learn('mrmarket'); return a; }
  payDebt() { const s = this.s; let a = Math.min(s.cash, s.card || 0); s.card = (s.card || 0) - a; s.cash -= a; const b = Math.min(s.cash, s.debt); s.debt -= b; s.cash -= b; const c = Math.min(s.cash, s.marginLoan); s.marginLoan -= c; s.cash -= c; return a + b + c; }
  payLoan(hid) { const s = this.s, h = s.holds.find(x => x.hid === hid); const a = Math.min(s.cash, h.loan); h.loan -= a; s.cash -= a; h.cost += a; return a; }
  quitJob() { const s = this.s; s.quit = s.year; s.salary = 0; }
  dreamCost() { return DREAMS.find(d => d.id === this.s.dream).cost * 1.02 ** (this.s.year - 1); }
  doDream() { const s = this.s, c = this.dreamCost(); if (s.dreamYear || s.cash < c) return false; s.cash -= c; s.dreamYear = s.year; return true; }

  // —— 结局 ——
  report() {
    this.checkFree(); const s = this.s, W = this.worth(), z = s.sis, sis = z.cash + z.fund * s.F;
    const list = s.log.filter(l => l.kind === 'buy').map(l => {
      const h = s.holds.find(h => h.hid === l.hid); const back = h ? h.got + h.value - h.loan : l.end ? l.end.got : 0; const yrs = Math.max(1, (h ? s.year : l.end.y) - l.y);
      return { ...l, back, yrs, held: !!h, rate: (Math.max(0, back) / l.cost) ** (1 / yrs) - 1 };
    });
    const ok = l => ['right', 'even', 'thin'].includes(l.v), won = l => l.rate >= 0.03;
    const quad = { skill: list.filter(l => ok(l) && won(l)), luck: list.filter(l => !ok(l) && won(l)), unlucky: list.filter(l => ok(l) && !won(l)), fair: list.filter(l => !ok(l) && !won(l)) };
    const judged = s.log.filter(l => l.v !== 'even'), goodN = judged.filter(l => ['right', 'dodge'].includes(l.v)).length;
    return { W, sis, zhou: s.zhou.w, zhouBust: s.zhou.bust, sisFree: z.free, list, quad, dodged: s.log.filter(l => l.v === 'dodge'), missed: s.log.filter(l => l.v === 'miss'), judge: judged.length ? goodN / judged.length : 0.5,
      biases: Object.entries(s.biases).sort((a, b) => b[1] - a[1]), passive: this.passive(), outgo: this.outgo(), free: s.freeYear, quit: s.quit, dream: s.dreamYear, punches: s.punches, bankrupt: s.bankrupt };
  }
}
