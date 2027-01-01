// 从这个人的选择里学出他的倾向，再让“他”把二十年重过一千遍。全部在本机算
import { Life, vals, from, replay } from './engine.js?v=12';
export const GOALS = [
  { id: 'time', say: '不用定闹钟，今天做什么，自己说了算', n: '时间归自己', ok: 1, more: 1.5, cap: 2.8, f: v => `${Math.floor(v * 100 + 1e-6)}%`, unit: '资产带来的钱，够付开销的几成', need: '资产带来的钱，够付全部开销', hud: s => `不上班，也够付 ${Math.round(s.cover() * 100)}% 的开销` },
  { id: 'days', say: '该陪的人都陪到了，该过的日子都过了', n: '日子没错过', ok: 8, more: 11, cap: 15, f: v => `${Math.round(v)} 张`, unit: '墙上的照片', need: '墙上至少有八张照片', hud: s => `墙上 ${s.photos.length} 张照片` },
  { id: 'calm', say: '不管出什么事，心里都不慌', n: '睡得安稳', ok: 17, more: 19, cap: 20, f: v => `${Math.round(v)} 年`, unit: '睡得安稳的年数', need: '二十年里，至少十七年睡得安稳', hud: s => `睡得安稳 ${s.calm} 年` },
  { id: 'love', say: '在做自己喜欢的事，挣多挣少无所谓', n: '做喜欢的事', ok: 8, more: 13, cap: 20, f: v => `${Math.round(v)} 年`, unit: '做喜欢的事的年数', need: '至少八年，在做喜欢的事', hud: s => s.love ? `做喜欢的事 ${s.loveY} 年` : '还没做上喜欢的事' },
  { id: 'family', say: '爸妈和孩子，都不用为钱发愁', n: '家人有靠', ok: 22, more: 35, cap: 50, f: v => `${Math.floor(v + 1e-6)} 年`, unit: '留下的钱，够家人用几年', need: '留下的钱，够家人用二十二年', hud: s => `留下的钱，够家人用 ${Math.round(vals(s).family)} 年` },
];
const TAGS = ['kin', 'joy', 'work', 'buy', 'debt', 'hot', 'save', 'grow', 'skill', 'guard', 'panic', 'care', 'rest', 'lend'];
// 每次选择，都是一种倾向赢了另一种（Bradley–Terry）。近的局更算数
export function learn(log, old) { const P = (old?.p || []).map(([a, b, w]) => [a, b, w * .6]).filter(q => q[2] > .05); for (const l of log) for (const o of [l.other].flat()) P.push([l.tag, o, 1 / [l.other].flat().length]); const m = {}; for (const [a, b, w] of P) { const k = a + '>' + b; m[k] = (m[k] || 0) + w; } return { p: Object.entries(m).map(([k, w]) => [...k.split('>'), +w.toFixed(2)]), n: (old?.n || 0) + 1 }; }
export function taste(L) { const th = Object.fromEntries(TAGS.map(t => [t, 1])), a = .55; for (let it = 0; it < 60; it++) for (const t of TAGS) { let w = a, d = 2 * a / (th[t] + 1); for (const [x, y, n] of L.p) { if (x === y) continue; if (x === t) w += n; if (x === t || y === t) d += n / (th[x] + th[y]); } th[t] = Math.max(.02, Math.min(50, w / d)); } return th; }
export const HABITS = [
  { id: 'kin', n: '家人的事，先去', f: t => { t.kin = 30; }, cnt: ['kin', '去陪了家人'] }, { id: 'grow', n: '剩下的钱，按月投出去，别停', f: t => { t.grow = 30; t.panic = .05; }, cnt: ['grow', '把钱投了出去'] }, { id: 'panic', n: '大跌那年，不卖', f: t => { t.panic = .01; }, cnt: ['panic', '在大跌时卖了'] }, { id: 'hot', n: '催你今天就签的，都不签', f: t => { t.hot = .02; }, cnt: ['hot', '跟了风'] }, { id: 'debt', n: '不借钱买东西', f: t => { t.debt = .02; }, cnt: ['debt', '借了钱'] }, { id: 'buy', n: '不为面子花钱', f: t => { t.buy = .03; }, cnt: ['buy', '为面子花了钱'] }, { id: 'skill', n: '有机会学，就去学', f: t => { t.skill = 30; }, cnt: ['skill', '去学了'] }, { id: 'guard', n: '手里永远留一年的开销', f: t => { t.guard = 30; t.hot *= .5; }, cnt: ['guard', '给自己留了后路'] }, { id: 'joy', n: '真心喜欢的事，答应自己', f: t => { t.joy = 30; }, cnt: ['joy', '答应了自己'] }, { id: 'work', n: '少接一点活，早点回家', f: t => { t.work = .08; }, cnt: ['work', '选了工作'] },
];
const rnd = s => () => (s = (s * 48271) % 2147483647) / 2147483647;
const roll = (th, s, u) => { const w = s.card.o.map(o => th[o.tag] ?? 1); u *= w.reduce((a, b) => a + b, 0); for (let i = 0; i < w.length; i++) { u -= w[i]; if (u <= 0) return i; } return w.length - 1; };
// 换一条路，别的什么也跟着变了：往后的日子里，哪件事的次数变得最多（只是跟着变，不说它是原因）。第四项是“本来就是这件事”的牌，不重复说
const did = (s, n, id, i) => s.log.some((l, k) => k > n && l.id === id && (i == null || l.i === i));
const WHY = [['ai', 'AI 来的那年，丢了工作', (s, n) => did(s, n, 'ai')], ['left', '和阿和分开', s => s.flags.left, ['apart']], ['met', '身边有阿和', s => s.partner, ['meet']], ['kid', '有了小满', s => s.kid, ['kid']], ['ill', '累倒进医院', (s, n) => did(s, n, 'ill'), ['ill']], ['love', '做上了喜欢的事', s => s.love, ['lovejob', 'hobby2']], ['own', '有了自己的小买卖', s => s.own, ['hobby']], ['sold', '大跌那年全卖了', (s, n) => did(s, n, 'crash', 0), ['crash']], ['debt', '五十岁还欠着钱', s => s.debt > 1], ['three', '一周只上三天班', s => s.three, ['three']], ['house', '买了房子', s => s.house, ['house']]];
// 从某一天接着过下去
export function onward(th, snap, first, seed, ev, blind) { const s = from(snap), r = rnd(seed * 97 + 11); s.fast = 1; s.rs = (s.rs + seed * 2654435) >>> 0; if (blind) s.forget(); s.choose(first); let k = 0; while (!s.over && k++ < 80) s.choose(roll(th, s, r())); if (ev) for (const [k, , f] of WHY) ev[k] = (ev[k] || 0) + (f(s, snap.log.length) ? 1 : 0); return vals(s); }
export function live(th, goal, seed) { const s = new Life(seed, goal, 1), r = rnd(seed * 97 + 11); let k = 0; while (!s.over && k++ < 80) { s.choose(roll(th, s, r())); } return vals(s); }
const sum = (a, g) => { const n = a.length || 1, w = a.filter(v => v >= g.ok).length / n, m = a.reduce((x, v) => x + Math.min(g.cap, Math.max(0, v)) / g.cap, 0) / n, b = [...a].sort((x, y) => x - y); return { p: w, m: b[b.length >> 1] || 0, s: w + .5 * m, c: .25 * w + m }; };
// 分小块算，不卡画面
export async function thousand({ L, goal, mine, onDot, alive }) {
  const g = GOALS.find(q => q.id === goal), th = taste(L), N = 1000, M = 260, base = []; let t = performance.now(); const rest = async () => { if (performance.now() - t > 12) { await new Promise(r => setTimeout(r, 6)); t = performance.now(); } return alive(); };
  for (let i = 1; i <= N; i++) { const v = live(th, goal, i * 3 + 1); base.push(v); onDot(v[goal], base.length); if (!await rest()) return null; }
  const own = sum(base.slice(0, M).map(v => v[goal]), g), H = []; for (const h of HABITS) { const q = { ...th }; h.f(q); const a = []; for (let i = 1; i <= M; i++) { a.push(live(q, goal, i * 3 + 1)[goal]); if (!await rest()) return null; } H.push({ h, a, ...sum(a, g) }); } H.sort((a, b) => b.s - a.s);
  const even = Object.fromEntries(TAGS.map(k => [k, 1])), folk = []; for (let i = 1; i <= 300; i++) { folk.push(live(even, goal, i * 5 + 2)); if (!await rest()) return null; } const pct = (k, v) => (folk.filter(f => f[k] < v - 1e-6).length + folk.filter(f => Math.abs(f[k] - v) <= 1e-6).length / 2) / folk.length;
  return { g, own, H, base, above: base.filter(v => v[goal] > mine[goal] + 1e-6).length, same: base.filter(v => Math.abs(v[goal] - mine[goal]) <= 1e-6).length, won: base.filter(v => v[goal] >= g.ok).length, look: GOALS.map(q => ({ q, p: pct(q.id, mine[q.id]) })).sort((a, b) => b.p - a.p) };
}

// 关键的一天：每一天的两条路，都让“他”往后过几十遍，看哪一天把机会改得最多
export async function keyDays({ L, s, goal, alive }) {
  const g = GOALS.find(q => q.id === goal), th = taste(L), A = []; let t = performance.now(); const rest = async () => { if (performance.now() - t > 12) { await new Promise(r => setTimeout(r, 6)); t = performance.now(); } return alive(); };
  const run = async (snap, i, a, b) => { const v = [], ev = {}; for (let k = a; k <= b; k++) { v.push(onward(th, snap, i, k, ev)[goal]); if (!await rest()) return null; } return { ...sum(v, g), ev, n: v.length }; };
  const now = new Life(s.seed, goal); for (let k = 0; k < s.log.length; k++) { const l = s.log[k]; if (now.card?.id !== l.id) return null; const me = now.card.ord.indexOf(l.i); if (!now.card.eve && l.a < 47) { const snap = structuredClone({ ...now }), ot = 1 - me, x = await run(snap, me, 1, 26), y = await run(snap, ot, 1, 26); if (!x || !y) return null; A.push({ k, id: l.id, age: l.a, who: now.card.who, text: now.card.text, did: now.card.o[me].t, not: now.card.o[ot].t, snap, me, ot, d: y.c - x.c }); } now.choose(me); }
  const top = async (w, n) => { const C = A.filter(q => q.d * w > 0).sort((a, b) => (b.d - a.d) * w).slice(0, n); for (const q of C) { q.x = await run(q.snap, q.me, 101, 260); q.y = await run(q.snap, q.ot, 101, 260); if (!q.x || !q.y) return null; q.d = q.y.c - q.x.c; const W = WHY.filter(w => !w[3]?.includes(q.id)).map(w => [w[1], q.x.ev[w[0]] / q.x.n, q.y.ev[w[0]] / q.y.n]).sort((a, b) => Math.abs(b[2] - b[1]) - Math.abs(a[2] - a[1]))[0]; q.why = Math.abs(W[2] - W[1]) >= .15 ? W : null; } return C.sort((a, b) => (b.d - a.d) * w).find(q => (q.y.p - q.x.p) * w >= .05); };
  const lost = await top(1, 4), won = await top(-1, 3); return alive() ? { lost, won } : null;
}
export { replay };
