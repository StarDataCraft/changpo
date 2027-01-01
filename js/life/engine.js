// 二十年的生活。没有比喻：钱是钱，照片是照片，账单是账单。单位：万元，全程按今天的钱算（已扣掉涨价）
import { echo } from './echo.js?v=12';
import { CARDS } from './cards.js?v=12';
// 自己当老板以后，就不会再遇到的事
const JOB = ['boss', 'hop', 'intern', 'cut', 'out', 'leave', 'young', 'three', 'lovejob', 'master', 'bonus', 'partner2'];
const ALL = Object.entries(CARDS), OPEN = ALL.filter(([, c]) => !c.q), NONE = [], KEY = Object.fromEntries(ALL.map(([k, c]) => [k, c.o.map((_, i) => k + i)]));
const cl = (x, a, b) => Math.max(a, Math.min(b, x));
export const YEARS = 20, VER = 3;
export class Life {
  constructor(seed = 1, goal = 'time', fast = 0) {
    Object.assign(this, { seed, goal, fast, rs: (seed * 7919 + 101) >>> 0, y: 0, k: 0, cash: 6, inv: 4, sal: 16, exp: 9.2, debt: 0, house: 0, biz: [], fee: 0, auto: 'save', cush: .5, skill: 0, off: 0, ins: false, body: 5, kin: 5, mate: 0, partner: false, married: 0, kid: 0, dog: false, piano: false, car: false, love: false, three: false, own: 0, stand: 5, kc: 0, focus: '', photos: [], missed: [], calm: 0, loveY: 0, flags: {}, used: {}, cnt: {}, heard: {}, ver: VER, queue: [], note: [], hist: [], log: [], sold: 0, over: false, paid: 0, borrowed: 0, free: 0 });
    // 行情：平常、热闹、大跌、回升
    this.mk = Array(YEARS).fill('calm'); this.ret = Array(YEARS).fill(0); this.weather(0, 2 + Math.floor(this.r() * 3)); this.aiY = 6 + Math.floor(this.r() * 7);
    this.hist.push(this.snap()); this.card = null; this.draw();
  }
  r() { let t = this.rs = (this.rs + 0x6D2B79F5) >>> 0; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  // 从第 a 年起排行情，第 t 年开始热闹
  weather(a, t) { const m = this.mk; for (let y = a; y < YEARS; y++) m[y] = 'calm'; while (t < YEARS) { if (t > YEARS - 5) break; m[t] = 'boom'; if (this.r() < .6) m[++t] = 'boom'; if (t + 1 < YEARS) m[t + 1] = 'crash'; if (t + 2 < YEARS) m[t + 2] = 'back'; t += 5 + Math.floor(this.r() * 4); } this.roll(a); }
  roll(a) { for (let y = a; y < YEARS; y++) this.ret[y] = ({ calm: () => .052 + (this.r() - .5) * .16, boom: () => .14 + this.r() * .1, crash: () => -.38 + this.r() * .08, back: () => .15 + this.r() * .14 })[this.mk[y]](); }
  // 忘掉以后：只留下今天看得见的，往后的行情和那场 AI 重新来过
  forget() { const y = this.y, k = this.market, m = this.mk; let n = y + 1; if (k === 'boom') { if (m[y - 1] !== 'boom' && this.r() < .4) m[n++] = 'boom'; m[n++] = 'crash'; m[n++] = 'back'; } else if (k === 'crash') m[n++] = 'back'; m.length = YEARS; this.weather(n, n + (k === 'calm' ? Math.floor(this.r() * 5) : 2 + Math.floor(this.r() * 4))); this.roll(y); if (!this.used.ai) this.aiY = Math.max(y + 1, 6 + Math.floor(this.r() * 7)); }
  get age() { return 30 + this.y; } get p() { return 1; } get market() { return this.mk[Math.min(this.y, YEARS - 1)]; }
  get kidAge() { return this.kid ? this.age - this.kid : -1; }
  passive() { return this.inv * .04 + this.biz.reduce((a, b) => a + b.v, 0); }
  cover() { return this.passive() / Math.max(1, this.exp); }
  net() { return this.cash + this.inv + this.house - this.debt; }
  snap() { return [this.y, this.net(), this.cover(), this.photos.length, this.market]; }
  months() { return Math.max(0, this.cash / this.exp * 12); }
  // 付钱：先用手里的，再卖投资，还不够就欠着
  pay(n) { n *= this.p; this.paid += n; const a = Math.min(this.cash, n); this.cash -= a; n -= a; if (n > .01) { const b = Math.min(this.inv, n); this.inv -= b; n -= b; if (b > .05) this.soldNow = true; } if (n > .01) { this.debt += n; this.borrowed += n; this.carded = true; } }
  get(n) { this.cash += n * this.p; } more(n) { this.exp += n * this.p; } owe(n) { this.debt += n * this.p; this.borrowed += n * this.p; }
  photo(n, i = 'day') { if (!this.photos.some(q => q.n === n)) this.photos.push({ n, age: this.age, i }); } miss(n) { this.missed.push(n); }
  shop(n, v, die = 0, up = .01) { this.biz.push({ n, v: v * this.p, die: die ? this.y + die : 0, up }); }
  leave() { this.partner = false; this.married = 0; this.exp *= .92; this.flags.left = this.age; this.cash *= .7; this.inv *= .7; }
  give(k) { this.focus = k; }
  later(y, id) { this.queue.push([this.y + y, id]); }
  // 抽下一件事
  draw() {
    const due = this.queue.findIndex(q => q[0] <= this.y); let id = null; if (due >= 0 && !(this.y % 5 === 0 && !this.used['eve' + this.y / 5])) { id = this.queue.splice(due, 1)[0][1]; if (CARDS[id].when && !CARDS[id].when(this)) return this.draw(); }
    else if (this.y === 0) id = this.used.auto ? 'eve0' : 'auto'; else if (this.y % 5 === 0 && !this.used['eve' + this.y / 5]) id = 'eve' + this.y / 5; else if (this.y >= this.aiY && !this.used.ai && !this.love) id = this.skill >= 2 || this.stand >= 8 ? 'aigood' : 'ai';
    else { const L = []; let W = 0; for (const [i, c] of OPEN) { if ( (this.cnt[i] || 0) >= (c.max || 2) || (this.used[i] && !(c.again && this.y - this.used[i] + 1 >= c.again))) continue; if ((this.own === 2 && JOB.includes(i)) || this.age < c.a || this.age > c.b || (c.when && !c.when(this))) continue; const w = (typeof c.w === 'function' ? c.w(this) : c.w || 1) * (c.g?.includes(this.goal) ? 1.8 : 1); if (w > 0) { L.push([i, w]); W += w; } } let u = this.r() * W; for (const [i, w] of L) { u -= w; if (u <= 0) { id = i; break; } } id ??= L.at(-1)?.[0] || Object.keys(CARDS).find(k => !CARDS[k].q && !this.used[k] && this.age >= CARDS[k].a && (!CARDS[k].when || CARDS[k].when(this))) || 'night'; }
    const c = CARDS[id], ord = c.o.map((_, i) => i); if (c.eve) { const k = Math.floor(this.r() * 4); ord.push(...ord.splice(0, k)); } else if (this.r() < .5) ord.reverse(); if (this.fast) { if (c.roll) c.t(this); this.card = { id, eve: !!c.eve, ord, o: ord.map(i => ({ tag: c.o[i][1] })) }; } else this.card = { id, who: typeof c.who === 'function' ? c.who(this) : c.who, text: typeof c.t === 'function' ? c.t(this) : c.t, eve: !!c.eve, ord, o: ord.map(i => c.o[i]).map(o => ({ t: typeof o[0] === 'function' ? o[0](this) : o[0], tag: o[1] })) }; if (!this.fast && this.own === 2 && !JOB.includes(id)) this.card.text = this.card.text.replaceAll('老板', '客户');
    this.used[id] = this.y + 1; this.cnt[id] = (this.cnt[id] || 0) + 1; if (id === 'aigood') this.used.ai = 1;
  }
  clone() { const q = Object.create(Life.prototype); return Object.assign(q, structuredClone({ ...this })); }
  cost(i) { const q = this.clone(); q.paid = 0; q.carded = q.soldNow = false; CARDS[this.card.id].o[this.card.ord[i]][2]?.(q); return { n: q.paid, card: q.carded, sell: q.soldNow }; }
  // 前后一对照，真正变了什么
  mark() { return { kin: this.kin, mate: this.mate, kc: this.kc, stand: this.stand, body: this.body, partner: this.partner, kid: this.kid, cash: this.cash, inv: this.inv, sal: this.sal, exp: this.exp, debt: this.debt, pas: this.biz.reduce((a, b) => a + b.v, 0), ph: this.photos.length, off: this.off }; }
  diff(A) {
    if (this.fast) return NONE; const ch = [], d = (k, v) => v - A[k], f = x => (Math.abs(x) >= 10 ? Math.round(Math.abs(x)) : Math.round(Math.abs(x) * 10) / 10), B = this.biz.reduce((a, b) => a + b.v, 0);
    const di = d('inv', this.inv), dc = d('cash', this.cash); if (Math.abs(dc) >= .05) ch.push([`手里${dc > 0 ? '多了' : '少了'} ${f(dc)} 万`, dc > 0]); if (Math.abs(di) >= .05) ch.push([di > 0 ? `投出去 ${f(di)} 万` : `卖掉投资 ${f(di)} 万`, di > 0]); if (d('debt', this.debt) >= .05) ch.push([`欠了 ${f(d('debt', this.debt))} 万`, false]); if (d('debt', this.debt) <= -.05) ch.push([`还掉 ${f(d('debt', this.debt))} 万`, true]); if (Math.abs(d('sal', this.sal)) >= .05) ch.push([`每年${d('sal', this.sal) > 0 ? '多' : '少'}挣 ${f(d('sal', this.sal))} 万`, d('sal', this.sal) > 0]); if (Math.abs(d('exp', this.exp)) >= .05) ch.push([`每年${d('exp', this.exp) > 0 ? '多' : '少'}花 ${f(d('exp', this.exp))} 万`, d('exp', this.exp) < 0]); if (Math.abs(B - A.pas) >= .05) ch.push([`每年${B > A.pas ? '多' : '少'}进账 ${f(B - A.pas)} 万`, B > A.pas]); if (this.photos.length > A.ph) ch.push(['墙上多了一张照片', true, 'photo']); if (A.partner && this.partner && this.mate !== A.mate) ch.push([this.mate > A.mate ? '阿和更近了' : '阿和远了一点', this.mate > A.mate]); if (A.kid && this.kc !== A.kc) ch.push([this.kc > A.kc ? '小满更近了' : '小满远了一点', this.kc > A.kc]); if (this.kin !== A.kin) ch.push([this.kin > A.kin ? '爸妈很高兴' : '爸妈有点失落', this.kin > A.kin]); if (this.stand !== A.stand && !this.love && !this.moved) ch.push([this.stand > A.stand ? '老板更看重你' : '老板有点不高兴', this.stand > A.stand]); if (this.body !== A.body) ch.push([this.body > A.body ? '你精神了一点' : '你更累了', this.body > A.body]); if (this.off > A.off) ch.push([`${Math.round(this.off * 12)} 个月没有工资`, false]); return ch;
  }
  choose(i) {
    const c = CARDS[this.card.id], j = this.card.ord[i], o = c.o[j], A = this.mark(), eve = this.card.eve; this.carded = this.soldNow = false; this.log.push({ id: this.card.id, i: j, key: KEY[this.card.id][j], a: this.age, who: this.card.who, t: this.card.o[i].t, tag: o[1], other: this.fast ? NONE : c.o.filter(q => q !== o).map(q => q[1]) }); this.say = ''; this.moved = 0; o[2]?.(this); let line = this.fast ? '' : this.say || (typeof o[3] === 'function' ? o[3](this) : o[3]) || ''; if (this.own === 2 && !JOB.includes(this.card.id)) line = line.replaceAll('老板', '客户');
    const chips = this.diff(A), id = this.card.id; let turn = null; if (!(id === 'auto' || (eve && id !== 'eve0') || this.queue[0]?.[2])) turn = this.tick(); if (!this.over) this.draw(); return { line, chips, turn };
  }
  // 过一年
  tick() {
    const news = [], M = this.market, i0 = this.inv, n0 = this.net(); const work = Math.max(0, 1 - this.off); this.off = Math.max(0, this.off - 1); this.cash += this.sal * work - this.exp; const bz = this.biz.reduce((a, b) => a + b.v, 0); this.cash += bz + this.inv * .02; this.inv *= 1 + this.ret[this.y] - .02 - this.fee; this.debt *= this.flags.plan ? 1 : 1.11; if (this.house) this.house *= 1.005;
    if (this.cash < 0) { const b = Math.min(this.inv, -this.cash); this.inv -= b; this.cash += b; if (this.cash < 0) { this.debt -= this.cash; this.borrowed -= this.cash; this.cash = 0; } } if (this.debt > .05 && this.cash > this.exp * .45) { const q = Math.min(this.debt, this.cash - this.exp * .45); this.debt -= q; this.cash -= q; } if (this.debt < .05) this.debt = 0;
    const room = this.cash - this.exp * this.cush; if (room > 0 && this.auto !== 'save') { const q = this.auto === 'index' ? room : M === 'boom' ? room : 0; this.inv += q; this.cash -= q; }
    if (this.months() >= 5 && this.debt < .5 && this.off <= 0 && work > .75 && this.body >= 3) this.calm++; if (this.love) this.loveY++;
    for (const b of this.biz) { b.v *= 1 + b.up; if (b.die && this.y >= b.die) { b.v = 0; b.dead = true; news.push(b.n === '姑妈那份理财' ? '姑妈的理财公司，人去楼空。你那十万，也在里面' : b.n === '那间商铺' ? '包租的三年到了。铺子空着，没人要' : `${b.n}关门了`); } } this.biz = this.biz.filter(b => !b.dead);
    if (this.dog && this.age - this.dog === 12) news.push('狗老了，走得很慢。你陪它，走得更慢');
    this.stand = cl(this.stand - .15, 0, 10); this.body = cl(this.body - .1, 0, 10); this.kin = cl(this.kin - .2, 0, 10); if (this.partner) this.mate = cl(this.mate - .25, 0, 10); if (this.kid) this.kc = cl(this.kc - .25, 0, 10);
    const F = this.focus; if (F === 'work') { this.sal *= 1.016; this.stand = cl(this.stand + .6, 0, 10); this.body = cl(this.body - .25, 0, 10); this.mate = cl(this.mate - .25, 0, 10); } else if (F === 'kin') { const up = (v, n) => v >= 8.5 ? v : v + n; this.kin = up(this.kin, .4); this.mate = this.partner ? up(this.mate, .6) : 0; this.kc = this.kid ? up(this.kc, .5) : 0; this.stand = cl(this.stand - .2, 0, 10); } else if (F === 'skill') { this.sal *= 1.012; this.study = (this.study || 0) + 1; if (this.study % 3 === 0) this.skill++; this.body = cl(this.body - .2, 0, 10); } else if (F === 'joy') { this.body = cl(this.body + .9, 0, 10); this.stand = cl(this.stand - .1, 0, 10); }
    this.y++; this.sal *= 1 + (this.stand - 3.5) * .004; if (!this.free && this.cover() >= 1) this.free = this.age; if (!this.fast) this.hist.push(this.snap()); if (this.y >= YEARS) { this.over = true; this.card = null; } 
    let ec = null; if (!this.over && this.y % 5) { const q = echo(this); if (q) { const [E, l] = q, A = this.mark(); this.heard[E.h] = 1; this.moved = 0; E[3]?.(this); ec = { ago: this.age - l.a, who: l.who, t: l.t, id: l.id, i: l.i, text: this.fast ? '' : typeof E[2] === 'function' ? E[2](this) : E[2], chips: this.diff(A) }; } }
    return { age: this.age, news, echo: ec, work: this.sal * work, inv: this.ret[this.y - 1], up: this.net() - n0, i0 };
  }
}
export const vals = s => ({ time: s.cover(), days: s.photos.length, calm: s.calm, love: s.loveY, family: Math.max(0, s.net()) / 9.2 });
// 同一个种子、同一串选择，能一天不差地重走回去
export function replay(seed, goal, log) { const s = new Life(seed, goal); for (const l of log) { if (s.card.id !== l.id) return null; s.choose(s.card.ord.indexOf(l.i)); } return s; }
// 比整份复制快得多：只有会被改动的才复制
export const from = o => { const s = Object.assign(Object.create(Life.prototype), o); for (const k of ['photos', 'missed', 'queue', 'log', 'mk', 'ret']) s[k] = o[k].slice(); for (const k of ['flags', 'used', 'cnt', 'heard']) s[k] = { ...o[k] }; s.hist = []; s.note = []; s.biz = o.biz.map(b => ({ ...b })); return s; };
export { cl };
